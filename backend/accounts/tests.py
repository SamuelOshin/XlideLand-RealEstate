from datetime import timedelta

from django.contrib.auth.models import User
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient, APIRequestFactory

from core.permissions import (
    IsListingOwnerOrAdmin,
    IsRealtorSelfOrAdmin,
    IsRealtorUserOrAdmin,
)
from listings.models import Listing
from realtors.models import Realtor
from .models import Notification, Tour, UserFavorite, UserProfile
from .services.auth import login_or_register_google_user


class UserFavoriteAPITests(TestCase):
    """Save / unsave a property from the property detail page."""

    @classmethod
    def setUpTestData(cls):
        realtor = Realtor.objects.create(
            name='Test Realtor', photo='photos/test.jpg', phone='0800', email='r@example.com'
        )
        cls.listing = Listing.objects.create(
            realtor=realtor, title='Lekki Duplex', address='1 Test Road', city='Lekki',
            state='Lagos', zipcode='100001', price=200000, bedrooms=3, bathrooms=3, sqft=2000
        )
        cls.user = User.objects.create_user('buyer', 'buyer@example.com', 'pass12345')

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_requires_login(self):
        response = APIClient().post('/api/accounts/favorites/', {'listing_id': self.listing.id})
        self.assertEqual(response.status_code, 401)

    def test_save_then_unsave(self):
        response = self.client.post('/api/accounts/favorites/', {'listing_id': self.listing.id}, format='json')
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()['listing']['id'], self.listing.id)
        favorite_id = response.json()['id']

        response = self.client.delete(f'/api/accounts/favorites/{favorite_id}/')
        self.assertEqual(response.status_code, 204, response.content)
        self.assertFalse(UserFavorite.objects.exists())

    def test_saving_twice_returns_existing(self):
        first = self.client.post('/api/accounts/favorites/', {'listing_id': self.listing.id}, format='json')
        second = self.client.post('/api/accounts/favorites/', {'listing_id': self.listing.id}, format='json')
        self.assertEqual(second.status_code, 200, second.content)
        self.assertEqual(first.json()['id'], second.json()['id'])
        self.assertEqual(UserFavorite.objects.count(), 1)

    def test_unknown_listing_is_rejected(self):
        response = self.client.post('/api/accounts/favorites/', {'listing_id': 999999}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('listing_id', response.json())

    def test_filter_by_listing(self):
        self.client.post('/api/accounts/favorites/', {'listing_id': self.listing.id}, format='json')
        found = self.client.get(f'/api/accounts/favorites/?listing_id={self.listing.id}').json()['results']
        self.assertEqual(len(found), 1)
        self.assertEqual(self.client.get('/api/accounts/favorites/?listing_id=424242').json()['results'], [])
        self.assertEqual(self.client.get('/api/accounts/favorites/?listing_id=abc').json()['results'], [])

    def test_list_orders_newest_favorites_first(self):
        other_listing = Listing.objects.create(
            realtor=self.listing.realtor, title='Ikoyi Apartment', address='2 Test Road',
            city='Ikoyi', state='Lagos', zipcode='100002', price=300000,
            bedrooms=2, bathrooms=2, sqft=1500
        )
        older = UserFavorite.objects.create(user=self.user, listing=self.listing)
        newer = UserFavorite.objects.create(user=self.user, listing=other_listing)
        UserFavorite.objects.filter(pk=older.pk).update(
            created_at=older.created_at.replace(year=2000)
        )

        response = self.client.get('/api/accounts/favorites/')

        self.assertEqual(
            [favorite['id'] for favorite in response.json()['results']],
            [newer.pk, older.pk],
        )


class TourAPITests(TestCase):
    """Scheduling and cancelling tours via /api/accounts/tours/."""

    @classmethod
    def setUpTestData(cls):
        cls.seller_user = User.objects.create_user('seller', 'seller@example.com', 'pass12345')
        cls.buyer_user = User.objects.create_user('buyer_tour', 'buyer_tour@example.com', 'pass12345')
        cls.realtor = Realtor.objects.create(
            user=cls.seller_user,
            name='Seller Agent',
            photo='photos/agent.jpg',
            phone='0800',
            email='seller@example.com',
        )
        cls.listing = Listing.objects.create(
            realtor=cls.realtor,
            title='Victoria Island Penthouse',
            address='10 VI Way',
            city='Lagos',
            state='Lagos',
            zipcode='100001',
            price=500000,
            bedrooms=4,
            bathrooms=4,
            sqft=3200,
        )

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.buyer_user)

    def test_schedule_and_cancel_tour_notifies_realtor_user(self):
        scheduled_at = (timezone.now() + timedelta(days=2)).isoformat()
        response = self.client.post(
            '/api/accounts/tours/',
            {'listing_id': self.listing.id, 'date': scheduled_at, 'tour_type': 'in-person'},
            format='json',
        )
        self.assertEqual(response.status_code, 201, response.content)
        tour_id = response.json()['id']

        notification = Notification.objects.get(user=self.seller_user)
        self.assertEqual(notification.listing_id, self.listing.id)

        cancel_res = self.client.post(f'/api/accounts/tours/{tour_id}/cancel/')
        self.assertEqual(cancel_res.status_code, 200, cancel_res.content)
        self.assertEqual(Tour.objects.get(pk=tour_id).status, 'cancelled')


class DashboardStatsAPITests(TestCase):
    """Ensure seller dashboard stats accurately count listings linked to their Realtor profile."""

    @classmethod
    def setUpTestData(cls):
        cls.seller = User.objects.create_user('dash_seller', 'dash_seller@example.com', 'pass12345')
        cls.buyer = User.objects.create_user('dash_buyer', 'dash_buyer@example.com', 'pass12345')
        cls.realtor = Realtor.objects.create(
            user=cls.seller,
            name='Dash Agent',
            photo='photos/dash.jpg',
            phone='0800',
            email='dash_seller@example.com',
        )
        Listing.objects.create(
            realtor=cls.realtor, title='Published Home', address='1 Rd', city='Lagos',
            state='Lagos', zipcode='100001', price=100000, bedrooms=2, bathrooms=2, sqft=1000,
            is_published=True,
        )
        Listing.objects.create(
            realtor=cls.realtor, title='Draft Home', address='2 Rd', city='Lagos',
            state='Lagos', zipcode='100001', price=120000, bedrooms=3, bathrooms=2, sqft=1200,
            is_published=False,
        )

    def test_seller_sees_own_listing_counts(self):
        client = APIClient()
        client.force_authenticate(self.seller)
        response = client.get('/api/accounts/dashboard/stats/')
        self.assertEqual(response.status_code, 200)
        props = response.json()['properties']
        self.assertEqual(props['total_listings'], 2)
        self.assertEqual(props['active_listings'], 1)

    def test_buyer_without_realtor_sees_zero_listings(self):
        client = APIClient()
        client.force_authenticate(self.buyer)
        response = client.get('/api/accounts/dashboard/stats/')
        self.assertEqual(response.status_code, 200)
        props = response.json()['properties']
        self.assertEqual(props['total_listings'], 0)
        self.assertEqual(props['active_listings'], 0)


class GoogleOAuthServiceTests(TestCase):
    """Unit tests for login_or_register_google_user service."""

    def test_creates_new_user_and_logs_in_returning_user(self):
        google_data = {
            'google_id': 'gid-12345',
            'email': 'oauth@example.com',
            'given_name': 'Ada',
            'family_name': 'Obi',
            'picture': 'https://example.com/pic.jpg',
            'email_verified': True,
        }
        first = login_or_register_google_user(google_data)
        self.assertIn('access', first)
        self.assertEqual(first['user']['email'], 'oauth@example.com')
        self.assertEqual(User.objects.filter(email='oauth@example.com').count(), 1)

        second = login_or_register_google_user(google_data)
        self.assertEqual(second['user']['id'], first['user']['id'])
        self.assertEqual(User.objects.filter(email='oauth@example.com').count(), 1)

    def test_links_existing_email_user(self):
        existing = User.objects.create_user('existing', 'existing@example.com', 'pass12345')
        payload = login_or_register_google_user({
            'google_id': 'gid-99999',
            'email': 'existing@example.com',
            'picture': '',
            'email_verified': True,
        })
        self.assertEqual(payload['user']['id'], existing.id)
        profile = UserProfile.objects.get(user=existing)
        self.assertEqual(profile.google_id, 'gid-99999')
        self.assertTrue(profile.is_google_user)


class CorePermissionsTests(TestCase):
    """Unit tests for shared object-level ownership permissions in core.permissions."""

    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user('perm_owner', 'owner@example.com', 'pass12345')
        cls.other = User.objects.create_user('perm_other', 'other@example.com', 'pass12345')
        cls.admin = User.objects.create_user('perm_admin', 'admin@example.com', 'pass12345', is_staff=True)
        cls.realtor = Realtor.objects.create(
            user=cls.owner, name='Owner Agent', photo='photos/o.jpg', phone='0800', email='owner@example.com'
        )
        cls.listing = Listing.objects.create(
            realtor=cls.realtor, title='Perm House', address='1 St', city='Lagos',
            state='Lagos', zipcode='100001', price=100000, bedrooms=2, bathrooms=2, sqft=1000,
        )

    def _req(self, user, method='PATCH'):
        factory = APIRequestFactory()
        req = getattr(factory, method.lower())('/')
        req.user = user
        return req

    def test_listing_owner_or_admin_permission(self):
        perm = IsListingOwnerOrAdmin()
        self.assertTrue(perm.has_object_permission(self._req(self.owner), None, self.listing))
        self.assertTrue(perm.has_object_permission(self._req(self.admin), None, self.listing))
        self.assertFalse(perm.has_object_permission(self._req(self.other), None, self.listing))
        self.assertTrue(perm.has_object_permission(self._req(self.other, 'GET'), None, self.listing))

    def test_realtor_self_or_admin_permission(self):
        perm = IsRealtorSelfOrAdmin()
        self.assertTrue(perm.has_object_permission(self._req(self.owner), None, self.realtor))
        self.assertTrue(perm.has_object_permission(self._req(self.admin), None, self.realtor))
        self.assertFalse(perm.has_object_permission(self._req(self.other), None, self.realtor))

    def test_realtor_user_or_admin_permission(self):
        perm = IsRealtorUserOrAdmin()
        self.assertTrue(perm.has_permission(self._req(self.owner, 'POST'), None))
        self.assertTrue(perm.has_permission(self._req(self.admin, 'POST'), None))
        self.assertFalse(perm.has_permission(self._req(self.other, 'POST'), None))
