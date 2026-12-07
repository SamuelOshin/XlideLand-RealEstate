from unittest import mock

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import UserProfile
from listings.models import Listing

from .models import Realtor
from .services import create_realtor_profile


class RealtorViewSetTests(TestCase):
    """Tests for RealtorViewSet filtering, MVP endpoint, ownership, and provisioning."""

    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user('r_admin', 'radmin@example.com', 'pass12345', is_staff=True)
        cls.owner = User.objects.create_user('r_owner', 'rowner@example.com', 'pass12345')
        cls.other = User.objects.create_user('r_other', 'rother@example.com', 'pass12345')
        cls.realtor_owner = Realtor.objects.create(
            user=cls.owner,
            name='Owner Agent',
            photo='photos/owner.jpg',
            phone='0801',
            email='rowner@example.com',
            is_mvp=True,
        )
        cls.realtor_other = Realtor.objects.create(
            user=cls.other,
            name='Other Agent',
            photo='photos/other.jpg',
            phone='0802',
            email='rother@example.com',
            is_mvp=False,
        )

    def setUp(self):
        self.client = APIClient()

    def test_filter_by_user_id_returns_only_matching_realtor(self):
        res = self.client.get(f'/api/realtors/?user_id={self.owner.id}')
        self.assertEqual(res.status_code, 200)
        results = res.json()['results']
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['id'], self.realtor_owner.id)

        self.assertEqual(self.client.get('/api/realtors/?user_id=999999').json()['results'], [])
        self.assertEqual(self.client.get('/api/realtors/?user_id=abc').json()['results'], [])
        self.assertEqual(self.client.get('/api/realtors/?user_id=99999999999999999999').json()['results'], [])

    def test_mvp_action_returns_only_mvp_realtors(self):
        res = self.client.get('/api/realtors/mvp/')
        self.assertEqual(res.status_code, 200)
        ids = [item['id'] for item in res.json()]
        self.assertEqual(ids, [self.realtor_owner.id])

    def test_ownership_permissions_on_update_and_delete(self):
        self.client.force_authenticate(self.other)
        patch_forbidden = self.client.patch(
            f'/api/realtors/{self.realtor_owner.id}/',
            {'phone': '0999'},
            format='json',
        )
        self.assertEqual(patch_forbidden.status_code, 403)

        delete_forbidden = self.client.delete(f'/api/realtors/{self.realtor_other.id}/')
        self.assertEqual(delete_forbidden.status_code, 403)

        self.client.force_authenticate(self.owner)
        patch_ok = self.client.patch(
            f'/api/realtors/{self.realtor_owner.id}/',
            {'phone': '0999', 'is_mvp': False},
            format='json',
        )
        self.assertEqual(patch_ok.status_code, 200, patch_ok.content)
        self.realtor_owner.refresh_from_db()
        self.assertEqual(self.realtor_owner.phone, '0999')
        # Non-staff cannot alter is_mvp
        self.assertTrue(self.realtor_owner.is_mvp)

    @mock.patch('realtors.services._send_realtor_credentials_email')
    def test_create_realtor_profile_provisions_non_staff_seller(self, send_email):
        with self.captureOnCommitCallbacks(execute=True):
            realtor = create_realtor_profile(validated_data={
                'name': 'New Agent',
                'photo': 'photos/new.jpg',
                'phone': '0803',
                'email': 'newagent@example.com',
            })
        self.assertIsNotNone(realtor.user)
        self.assertFalse(realtor.user.is_staff)
        self.assertEqual(UserProfile.objects.get(user=realtor.user).role, 'seller')
        send_email.assert_called_once()

    def test_admin_create_email_validation_and_delete_guard(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(
            self.client.post('/api/realtors/', {'name': 'X', 'phone': '0800', 'email': 'x@example.com'}).status_code,
            403,
        )

        self.client.force_authenticate(self.admin)
        bad_email = self.client.post('/api/realtors/', {
            'name': 'Bad Email',
            'phone': '0800',
            'email': 'not-an-email',
            'photo': SimpleUploadedFile('agent.jpg', b'img', content_type='image/jpeg'),
        }, format='multipart')
        self.assertEqual(bad_email.status_code, 400)
        self.assertIn('email', bad_email.json())

        # Cannot delete a realtor who still owns listings
        Listing.objects.create(
            realtor=self.realtor_owner, title='Owned', address='1 Rd', city='Lekki',
            state='Lagos', zipcode='100001', price=100000, bedrooms=2, bathrooms=2, sqft=1000,
        )
        blocked_del = self.client.delete(f'/api/realtors/{self.realtor_owner.id}/')
        self.assertEqual(blocked_del.status_code, 400)

        # Realtor with no listings deletes cleanly
        ok_del = self.client.delete(f'/api/realtors/{self.realtor_other.id}/')
        self.assertEqual(ok_del.status_code, 204)

    def test_detail_endpoints_ignore_list_filters_and_reject_negative_experience(self):
        self.assertEqual(
            self.client.get(f'/api/realtors/{self.realtor_owner.id}/?user_id=999999').status_code,
            200,
        )
        self.client.force_authenticate(self.owner)
        self.assertEqual(
            self.client.patch(
                f'/api/realtors/{self.realtor_owner.id}/?is_active=false',
                {'phone': '0777'},
                format='json',
            ).status_code,
            200,
        )
        bad_exp = self.client.patch(
            f'/api/realtors/{self.realtor_owner.id}/',
            {'years_experience': -5},
            format='json',
        )
        self.assertEqual(bad_exp.status_code, 400)
        self.assertIn('years_experience', bad_exp.json())
