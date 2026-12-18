#!/usr/bin/env python
"""
Advanced Database Diagnostics - Database save issues detect karne ke liye
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import Organization, CustomUser, Employee, Attendance, AppointmentLetter
from myapp.serializers import EmployeeSerializer, RegistrationSerializer
from rest_framework.test import APIRequestFactory
import json

print("\n" + "="*70)
print("ADVANCED DATABASE & API DIAGNOSTICS")
print("="*70)

# ============================================================================
# TEST 1: Employee Create via Serializer (Frontend API ke through)
# ============================================================================
print("\n[TEST 1] Employee Create via Serializer (API ke through)")
print("-" * 70)

org = Organization.objects.first()
if not org:
    org = Organization.objects.create(
        name="Diagnostic Org",
        business_type="Test",
        email="diagnostic@test.com",
        mobile="1234567890"
    )

emp_data = {
    'organization': org.id,
    'emp_id': 'DIAG001',
    'name': 'Test Employee',
    'email': 'test.emp@example.com',
    'role': 'Developer',
    'status': 'Active',
    'phone': '9876543210',
}

serializer = EmployeeSerializer(data=emp_data)
if serializer.is_valid():
    emp = serializer.save()
    print(f"✓ Employee Save SUCCESS: {emp.name} (ID: {emp.emp_id})")
    print(f"  - Data saved to database correctly")
else:
    print(f"✗ Serializer Validation FAILED")
    print(f"  Errors: {json.dumps(serializer.errors, indent=2)}")

# ============================================================================
# TEST 2: Organization Registration (Register API)
# ============================================================================
print("\n[TEST 2] Organization Registration (Register API)")
print("-" * 70)

reg_data = {
    'companyName': 'Diagnostic Test Company',
    'businessType': 'Consulting',
    'email': f'register-test-{os.urandom(2).hex()}@test.com',
    'mobileNumber': '9876543210',
    'companyAddress': '123 Test Lane',
    'adminName': 'Test Admin',
    'password': 'TestPass123!'
}

reg_serializer = RegistrationSerializer(data=reg_data)
if reg_serializer.is_valid():
    user = reg_serializer.save()
    print(f"✓ Registration SUCCESS: {user.full_name}")
    print(f"  - Organization created: {user.organization.name}")
    print(f"  - User account created: {user.email}")
else:
    print(f"✗ Registration FAILED")
    print(f"  Errors: {json.dumps(reg_serializer.errors, indent=2)}")

# ============================================================================
# TEST 3: Database Connection & Tables
# ============================================================================
print("\n[TEST 3] Database Connection & Table Status")
print("-" * 70)

from django.db import connection
print(f"✓ Database Engine: {connection.settings_dict['ENGINE']}")
print(f"✓ Database Name: {connection.settings_dict['NAME']}")

tables = {
    'Organizations': Organization.objects.count(),
    'Users': CustomUser.objects.count(),
    'Employees': Employee.objects.count(),
    'Appointments': AppointmentLetter.objects.count(),
    'Attendance': Attendance.objects.count(),
}

for table, count in tables.items():
    print(f"  - {table}: {count} records")

# ============================================================================
# TEST 4: Email Validation Issue (Common Frontend Problem)
# ============================================================================
print("\n[TEST 4] Email Field Validation Test")
print("-" * 70)

test_emails = [
    ('valid@example.com', 'Valid email'),
    ('', 'Empty string'),
    (None, 'None value'),
    ('null', 'String "null"'),
    ('undefined', 'String "undefined"'),
    ('invalid-email', 'Invalid format'),
]

for email_val, desc in test_emails:
    emp_test_data = {
        'organization': org.id,
        'emp_id': f'TEST-{desc[:5]}',
        'name': f'Test {desc}',
        'email': email_val,
        'role': 'Test',
        'status': 'Active',
    }
    ser = EmployeeSerializer(data=emp_test_data)
    if ser.is_valid():
        emp = ser.save()
        print(f"✓ {desc:20} -> Saved (email={emp.email})")
    else:
        print(f"✗ {desc:20} -> Error: {str(ser.errors.get('email', ['Unknown']))}")

print("\n" + "="*70)
print("DIAGNOSTICS COMPLETE")
print("="*70)
print("\nNOTE: अगर कोई error दिख रही है, तो frontend से भेजे गए data को")
print("      Network tab में देखें और validate करें कि data format सही है।")
print("="*70 + "\n")
