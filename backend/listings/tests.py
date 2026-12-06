from django.test import TestCase
from rest_framework.test import APIClient

from realtors.models import Realtor
from .models import Listing, PropertyModeration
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
