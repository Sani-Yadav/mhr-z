from django.test import TestCase
from myapp.models import Organization, CustomUser
from myapp.serializers import RegistrationSerializer


class RegistrationSerializerTests(TestCase):
    def setUp(self):
        self.existing_org = Organization.objects.create(
            name='Existing Org',
            business_type='IT Services',
            email='existing@test.com',
            mobile='1234567890',
        )
        self.existing_user = CustomUser.objects.create_user(
            username='existinguser',
            email='user@test.com',
            password='SafePass123',
            full_name='Existing User',
            organization=self.existing_org,
        )

    def test_valid_registration_data(self):
        data = {
            'companyName': 'Test Company',
            'businessType': 'Consulting',
            'email': 'new@test.com',
            'mobileNumber': '+91 98765 43210',
            'companyAddress': '123 Test Road',
            'adminName': 'Admin User',
            'password': 'Password123',
        }
        serializer = RegistrationSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(serializer.validated_data['mobileNumber'], '+919876543210')

    def test_invalid_mobile_number(self):
        data = {
            'companyName': 'Test Company',
            'businessType': 'Consulting',
            'email': 'new2@test.com',
            'mobileNumber': '9876-ABCD',
            'companyAddress': '123 Test Road',
            'adminName': 'Admin User',
            'password': 'Password123',
        }
        serializer = RegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('mobileNumber', serializer.errors)

    def test_invalid_password(self):
        data = {
            'companyName': 'Test Company',
            'businessType': 'Consulting',
            'email': 'new3@test.com',
            'mobileNumber': '9876543210',
            'companyAddress': '123 Test Road',
            'adminName': 'Admin User',
            'password': 'short',
        }
        serializer = RegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)

    def test_blank_business_type_rejected(self):
        data = {
            'companyName': 'Test Company',
            'businessType': '',
            'email': 'new4@test.com',
            'mobileNumber': '9876543210',
            'companyAddress': '123 Test Road',
            'adminName': 'Admin User',
            'password': 'Password123',
        }
        serializer = RegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('businessType', serializer.errors)

    def test_duplicate_email_rejected(self):
        data = {
            'companyName': 'Another Org',
            'businessType': 'Consulting',
            'email': 'existing@test.com',
            'mobileNumber': '9876543210',
            'companyAddress': '123 Test Road',
            'adminName': 'Admin User',
            'password': 'Password123',
        }
        serializer = RegistrationSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('email', serializer.errors)
