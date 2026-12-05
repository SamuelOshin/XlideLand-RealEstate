from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from listings.models import Listing
from realtors.models import Realtor
from .models import UserFavorite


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
