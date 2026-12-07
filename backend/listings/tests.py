from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from realtors.models import Realtor
from .models import Listing, ListingAnalytics, PriceHistory, PropertyModeration
from .serializers import PropertyModerationUpdateSerializer


class ListingListFilterTests(TestCase):
    """Filters used by the /properties search page (GET /api/listings/)."""

    @classmethod
    def setUpTestData(cls):
        realtor = Realtor.objects.create(
            name='Test Realtor', photo='photos/test.jpg', phone='0800', email='r@example.com'
        )

        def make(title, city, price, bedrooms, bathrooms, sqft, property_type='house', **extra):
            return Listing.objects.create(
                realtor=realtor, title=title, address='1 Test Road', city=city,
                state='Lagos', zipcode='100001', price=price, bedrooms=bedrooms,
                bathrooms=bathrooms, sqft=sqft, property_type=property_type, **extra
            )

        cls.lekki = make('Lekki Duplex', 'Lekki', 200000, 3, 3, 2000)
        cls.ikeja = make('Ikeja Flat', 'Ikeja', 80000, 1, 1, 600, property_type='apartment')
        cls.abuja = make('Maitama Villa', 'Abuja', 900000, 5, 4.5, 5000, property_type='villa',
                         neighborhood='Maitama', is_featured=True)

    def setUp(self):
        self.client = APIClient()

    def titles(self, query=''):
        response = self.client.get(f'/api/listings/{query}')
        self.assertEqual(response.status_code, 200, response.content)
        return [item['title'] for item in response.json()['results']]

    def test_text_search_matches_city_and_neighborhood(self):
        self.assertEqual(self.titles('?search=Lekki'), ['Lekki Duplex'])
        self.assertEqual(self.titles('?search=Maitama'), ['Maitama Villa'])

    def test_search_with_no_match_returns_empty(self):
        self.assertEqual(self.titles('?search=castle'), [])

    def test_price_range(self):
        self.assertEqual(sorted(self.titles('?min_price=100000&max_price=500000')), ['Lekki Duplex'])

    def test_min_bedrooms_and_bathrooms_are_at_least(self):
        self.assertEqual(sorted(self.titles('?min_bedrooms=3')), ['Lekki Duplex', 'Maitama Villa'])
        self.assertEqual(self.titles('?min_bathrooms=4'), ['Maitama Villa'])

    def test_property_type(self):
        self.assertEqual(self.titles('?property_type=apartment'), ['Ikeja Flat'])

    def test_invalid_numbers_are_ignored_not_500(self):
        self.assertEqual(len(self.titles('?min_price=abc&max_sqft=-5&min_bedrooms=nan')), 3)

    def test_ordering(self):
        self.assertEqual(self.titles('?ordering=price'), ['Ikeja Flat', 'Lekki Duplex', 'Maitama Villa'])
        self.assertEqual(self.titles('?ordering=-bedrooms')[0], 'Maitama Villa')
        self.assertEqual(self.titles('?ordering=-is_featured')[0], 'Maitama Villa')


class PropertyModerationUpdateSerializerTests(TestCase):
    """Ensure PropertyModerationUpdateSerializer targets PropertyModeration and sets reviewed_date."""

    def test_meta_model_and_update_sets_reviewed_date(self):
        self.assertIs(PropertyModerationUpdateSerializer.Meta.model, PropertyModeration)
        realtor = Realtor.objects.create(
            name='Test Realtor', photo='photos/test.jpg', phone='0800', email='mod@example.com'
        )
        listing = Listing.objects.create(
            realtor=realtor, title='Moderation Duplex', address='1 Mod Road', city='Lekki',
            state='Lagos', zipcode='100001', price=250000, bedrooms=3, bathrooms=3, sqft=2100
        )
        moderation = PropertyModeration.objects.create(listing=listing)
        self.assertIsNone(moderation.reviewed_date)

        serializer = PropertyModerationUpdateSerializer(
            instance=moderation,
            data={'status': 'approved', 'notes': 'Verified'},
            partial=True,
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        updated = serializer.save()
        self.assertEqual(updated.status, 'approved')
        self.assertEqual(updated.notes, 'Verified')
        self.assertIsNotNone(updated.reviewed_date)


class ListingViewSetCrudAndPermissionsTests(TestCase):
    """Tests for RESTful ListingViewSet CRUD, ownership, PriceHistory, and moderation actions."""

    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user('l_admin', 'ladmin@example.com', 'pass12345', is_staff=True)
        cls.seller = User.objects.create_user('l_seller', 'lseller@example.com', 'pass12345')
        cls.other_seller = User.objects.create_user('l_other', 'lother@example.com', 'pass12345')
        cls.buyer = User.objects.create_user('l_buyer', 'lbuyer@example.com', 'pass12345')
        cls.realtor = Realtor.objects.create(
            user=cls.seller, name='Seller Agent', photo='photos/s.jpg', phone='0800', email='lseller@example.com'
        )
        cls.other_realtor = Realtor.objects.create(
            user=cls.other_seller, name='Other Agent', photo='photos/o.jpg', phone='0801', email='lother@example.com'
        )
        cls.listing = Listing.objects.create(
            realtor=cls.realtor, title='Initial House', address='1 Rd', city='Lekki',
            state='Lagos', zipcode='100001', price=200000, bedrooms=3, bathrooms=2, sqft=1800,
        )

    def setUp(self):
        self.client = APIClient()

    def test_buyer_cannot_create_listing(self):
        self.client.force_authenticate(self.buyer)
        res = self.client.post('/api/listings/', {
            'title': 'Buyer Attempt', 'address': '2 Rd', 'city': 'Lekki',
            'state': 'Lagos', 'zipcode': '100001', 'price': 100000,
            'bedrooms': 2, 'bathrooms': 2, 'sqft': 1200,
        }, format='json')
        self.assertEqual(res.status_code, 403)

    def test_seller_create_binds_own_realtor_and_initializes_analytics_and_history(self):
        self.client.force_authenticate(self.seller)
        res = self.client.post('/api/listings/', {
            'realtor': self.other_realtor.id,  # Attempted spoof should be ignored
            'title': 'Seller Villa', 'address': '3 Rd', 'city': 'Ikoyi',
            'state': 'Lagos', 'zipcode': '100002', 'price': 500000,
            'bedrooms': 4, 'bathrooms': 4, 'sqft': 3200, 'is_featured': True,
        }, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        created = Listing.objects.get(pk=res.json()['id'])
        self.assertEqual(created.realtor_id, self.realtor.id)
        self.assertFalse(created.is_featured)
        self.assertTrue(ListingAnalytics.objects.filter(listing=created).exists())
        self.assertTrue(PriceHistory.objects.filter(listing=created, event_type='listed', price=500000).exists())

    def test_update_and_delete_require_ownership_and_track_price_history(self):
        self.client.force_authenticate(self.other_seller)
        self.assertEqual(
            self.client.patch(f'/api/listings/{self.listing.id}/', {'price': 250000}, format='json').status_code,
            403,
        )
        self.assertEqual(self.client.delete(f'/api/listings/{self.listing.id}/').status_code, 403)

        self.client.force_authenticate(self.seller)
        patch_res = self.client.patch(
            f'/api/listings/{self.listing.id}/',
            {'price': 250000, 'is_featured': True},
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200, patch_res.content)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.price, 250000)
        self.assertFalse(self.listing.is_featured)
        self.assertTrue(
            PriceHistory.objects.filter(listing=self.listing, event_type='price_increase', price=250000).exists()
        )

        del_res = self.client.delete(f'/api/listings/{self.listing.id}/')
        self.assertEqual(del_res.status_code, 204)
        self.assertFalse(Listing.objects.filter(pk=self.listing.id).exists())

    def test_moderation_approve_reject_flag_actions(self):
        moderation = PropertyModeration.objects.create(listing=self.listing)
        self.client.force_authenticate(self.seller)
        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/approve/').status_code,
            403,
        )

        self.client.force_authenticate(self.admin)
        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/reject/', {'reason': 'Incomplete'}, format='json').status_code,
            200,
        )
        self.listing.refresh_from_db()
        self.assertFalse(self.listing.is_published)

        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/approve/').status_code,
            200,
        )
        self.listing.refresh_from_db()
        self.assertTrue(self.listing.is_published)

        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/flag/', {'reason': 'Check'}, format='json').status_code,
            200,
        )
        moderation.refresh_from_db()
        self.assertEqual((moderation.status, moderation.priority), ('flagged', 'high'))

        # Null reason coerces to empty string; non-dict body returns 400 (never 500)
        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/reject/', {'reason': None}, format='json').status_code,
            200,
        )
        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/flag/', ['bad'], format='json').status_code,
            400,
        )

    def test_features_over_100_chars_rejected_and_featured_cascade_preserves_priority(self):
        self.client.force_authenticate(self.seller)
        bad_feat = self.client.post('/api/listings/', {
            'title': 'Long Feat', 'address': '9 Rd', 'city': 'Lekki',
            'state': 'Lagos', 'zipcode': '100001', 'price': 150000,
            'bedrooms': 2, 'bathrooms': 2, 'sqft': 1200,
            'features': ['F' * 150],
        }, format='json')
        self.assertEqual(bad_feat.status_code, 400)
        self.assertIn('features', bad_feat.json())

        # Create 1 older featured listing and 6 newer regular listings
        older_featured = Listing.objects.create(
            realtor=self.realtor, title='Older Featured', address='10 Rd', city='Lekki',
            state='Lagos', zipcode='100001', price=300000, bedrooms=3, bathrooms=3, sqft=2000,
            is_featured=True,
        )
        Listing.objects.filter(pk=older_featured.pk).update(
            list_date=older_featured.list_date.replace(year=2020)
        )
        for i in range(6):
            Listing.objects.create(
                realtor=self.other_realtor, title=f'Regular {i}', address=f'{i} Rd', city='Lekki',
                state='Lagos', zipcode='100001', price=100000, bedrooms=2, bathrooms=2, sqft=1000,
                is_featured=False,
            )

        feat_res = self.client.get('/api/listings/featured/?limit=6')
        self.assertEqual(feat_res.status_code, 200)
        titles = [item['title'] for item in feat_res.json()['results']]
        self.assertEqual(titles[0], 'Older Featured')

    def test_detail_endpoints_ignore_list_filters_and_price_max_and_negative_bounds(self):
        # Detail endpoint ignores list filters
        self.assertEqual(
            self.client.get(f'/api/listings/{self.listing.id}/?city=Abuja').status_code,
            200,
        )
        moderation = PropertyModeration.objects.create(listing=self.listing)
        self.client.force_authenticate(self.admin)
        self.assertEqual(
            self.client.post(f'/api/listings/admin/moderation/{moderation.id}/approve/?status=rejected').status_code,
            200,
        )

        # ?max_price=&price_max=200000 applies price_max, and ?q= matches neighborhood
        self.listing.neighborhood = 'Maitama'
        self.listing.save(update_fields=['neighborhood'])
        Listing.objects.create(
            realtor=self.realtor, title='Expensive', address='9 Rd', city='Lekki',
            state='Lagos', zipcode='100001', price=400000, bedrooms=3, bathrooms=2, sqft=1800,
        )
        price_res = self.client.get('/api/listings/?max_price=&price_max=200000')
        self.assertEqual([item['title'] for item in price_res.json()['results']], ['Initial House'])
        q_res = self.client.get('/api/listings/search/?q=Maitama')
        self.assertEqual([item['title'] for item in q_res.json()['results']], ['Initial House'])

        # Negative bounds rejected on create & update
        self.client.force_authenticate(self.seller)
        bad_create = self.client.post('/api/listings/', {
            'title': 'Neg', 'address': '1 Rd', 'city': 'Lekki', 'state': 'Lagos',
            'zipcode': '100001', 'price': 100000, 'bedrooms': 2, 'bathrooms': 2,
            'sqft': 1000, 'garage': -1, 'floors': 0, 'year_built': 1200,
            'lot_size': '-1.00', 'hoa_fee': '-5.00',
        }, format='json')
        self.assertEqual(bad_create.status_code, 400)
        for field in ('garage', 'floors', 'year_built', 'lot_size', 'hoa_fee'):
            self.assertIn(field, bad_create.json())

        bad_patch = self.client.patch(
            f'/api/listings/{self.listing.id}/',
            {'parking_spaces': -2, 'property_taxes': '-10.00'},
            format='json',
        )
        self.assertEqual(bad_patch.status_code, 400)
        self.assertIn('parking_spaces', bad_patch.json())
        self.assertIn('property_taxes', bad_patch.json())
