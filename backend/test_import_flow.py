#!/usr/bin/env python
"""
Test Import Flow - Simulate what happens during Excel import
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import Employee, Organization
from myapp.serializers import EmployeeSerializer
from rest_framework.test import APIRequestFactory
from myapp.views import EmployeeViewSet
import json

print("\n" + "="*80)
print("SIMULATING EXCEL IMPORT PROCESS")
print("="*80)

org = Organization.objects.first()

# Simulate what frontend sends after import
test_data = {
    'organization': org.id,
    'emp_id': 'IMPORT001',
    'name': 'Import Test Employee',
    'email': '',  # Empty from Excel
    'role': 'Developer',
    'status': 'Active',
    'phone': '',
    'basic_salary': 25000,  # Fixed - should be number now
    'hra': 10000,
    'conv_allow': 2000,
    'other_allow': 500,
    'medical_allow': 1000,
}

print(f"\n[Step 1] Simulating Frontend Data")
print("-" * 80)
print("Data being sent to API:")
print(json.dumps(test_data, indent=2, default=str))

# Create request
factory = APIRequestFactory()
request = factory.post('/api/employees/', test_data, format='json')
request.user = None  # No auth for this test

# Create viewset and call create
print(f"\n[Step 2] Calling EmployeeViewSet.create()")
print("-" * 80)

viewset = EmployeeViewSet()
viewset.request = request
viewset.format_kwarg = None

try:
    response = viewset.create(request)
    print(f"\n✓ SUCCESS - Response status: {response.status_code}")
    print(f"Response data: {response.data}")
except Exception as e:
    print(f"\n✗ ERROR: {type(e).__name__}")
    print(f"Message: {str(e)}")

# Verify database
print(f"\n[Step 3] Checking Database")
print("-" * 80)
try:
    emp = Employee.objects.get(emp_id='IMPORT001')
    print(f"✓ Employee found in database!")
    print(f"  - Name: {emp.name}")
    print(f"  - Email: {emp.email}")
    print(f"  - Basic Salary: {emp.basic_salary}")
except Employee.DoesNotExist:
    print(f"✗ Employee NOT found in database!")

print("\n" + "="*80)
print("TEST COMPLETE")
print("="*80 + "\n")
