from unittest import mock

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Contact


@mock.patch('contacts.services.send_contact_notifications')
class PropertyInquiryAPITests(TestCase):
    """The 'Request information' form on a property page posts here."""

    payload = {
        'name': 'Ada Obi',
        'email': 'ada@example.com',
        'phone': '+2348012345678',
        'message': 'Is the duplex still available?',
        'contact_type': 'property',
        'listing': 'Lekki Duplex',
        'listing_id': 1,
        'subject': 'Inquiry about Lekki Duplex',
    }

    def test_inquiry_is_saved_and_notifies(self, notify):
        with self.captureOnCommitCallbacks(execute=True):
            response = APIClient().post('/api/contacts/', self.payload, format='json')
        self.assertEqual(response.status_code, 201, response.content)
        contact = Contact.objects.get()
        self.assertEqual((contact.listing_id, contact.contact_type), (1, 'property'))
        notify.assert_called_once()

    def test_missing_fields_return_field_errors(self, notify):
        response = APIClient().post('/api/contacts/', {'contact_type': 'property'}, format='json')
        self.assertEqual(response.status_code, 400)
        errors = response.json()['errors']
        for field in ('name', 'email', 'phone'):
            self.assertIn(field, errors)
        notify.assert_not_called()

    def test_anonymous_cannot_spoof_status_or_user_id_and_invalid_email_rejected(self, notify):
        victim = get_user_model().objects.create_user(username='victim', password='test-password')
        bad_email = APIClient().post('/api/contacts/', {
            'name': 'Bad', 'email': 'not-an-email', 'phone': '+2348012345678',
        }, format='json')
        self.assertEqual(bad_email.status_code, 400)
        self.assertIn('email', bad_email.json()['errors'])

        spoof = APIClient().post('/api/contacts/', {
            'name': 'Spoofer', 'email': 'spoofer@example.com', 'phone': '+2348012345678',
            'status': 'resolved', 'user_id': victim.id,
        }, format='json')
        self.assertEqual(spoof.status_code, 201)
        saved = Contact.objects.get(pk=spoof.json()['contact_id'])
        self.assertEqual(saved.status, 'new')
        self.assertIsNone(saved.user_id)

        client = APIClient()
        client.force_authenticate(user=victim)
        authed = client.post('/api/contacts/', {
            'name': 'Victim', 'email': 'victim@example.com', 'phone': '+2348012345678',
        }, format='json')
        self.assertEqual(authed.status_code, 201)
        self.assertEqual(Contact.objects.get(pk=authed.json()['contact_id']).user_id, victim.id)


class ContactManagementPermissionTests(TestCase):
    def setUp(self):
        self.contact = Contact.objects.create(
            name='Ada Obi',
            email='ada@example.com',
            phone='+2348012345678',
            message='Please share more information.',
        )
        user_model = get_user_model()
        self.staff_user = user_model.objects.create_user(
            username='staff-admin',
            password='test-password',
            is_staff=True,
        )
        self.regular_user = user_model.objects.create_user(
            username='buyer',
            password='test-password',
        )
        self.client = APIClient()

    def test_contact_management_endpoints_reject_non_staff_users(self):
        self.client.force_authenticate(user=self.regular_user)

        for path in (
            '/api/contacts/list/',
            f'/api/contacts/{self.contact.id}/',
            '/api/contacts/stats/',
        ):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path).status_code, 403)

    def test_staff_users_can_list_and_update_contact_records(self):
        self.client.force_authenticate(user=self.staff_user)

        response = self.client.get('/api/contacts/list/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)

        response = self.client.patch(
            f'/api/contacts/{self.contact.id}/',
            {'status': 'contacted'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.contact.refresh_from_db()
        self.assertEqual(self.contact.status, 'contacted')

    def test_user_contacts_returns_only_authenticated_users_inquiries(self):
        Contact.objects.create(
            name='Buyer',
            email='buyer@example.com',
            phone='+2348099999999',
            message='My inquiry',
            user_id=self.regular_user.id,
        )
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.get('/api/contacts/user/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['message'], 'My inquiry')

        # Detail view ignores list query filters
        self.client.force_authenticate(user=self.staff_user)
        detail_res = self.client.get(f'/api/contacts/{self.contact.id}/?status=closed')
        self.assertEqual(detail_res.status_code, 200)
