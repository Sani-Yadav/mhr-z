#!/usr/bin/env python
"""
Test Employee Import Process - Diagnose where data is failing
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import Employee, Organization
from myapp.serializers import EmployeeSerializer

print("\n" + "="*70)
print("TESTING EMPLOYEE IMPORT - FINDING VALIDATION ISSUES")
print("="*70)

org = Organization.objects.first()

# Simulate import data from Excel (common format)
import_data = {
    'organization': org.id,
    'emp_id': 'E0005',
    'name': 'Test Employee',
    'email': '',  # Empty email from Excel
    'role': 'Developer',
    'status': 'Active',
    'phone': '',  # Empty phone from Excel
    'basic_salary': None,  # Missing salary
}

print(f"\n[TEST 1] Missing Basic Salary (Common Excel Issue)")
print("-" * 70)

serializer = EmployeeSerializer(data=import_data)
if serializer.is_valid():
    emp = serializer.save()
    print(f"✓ Saved: {emp.name}")
else:
    print(f"✗ VALIDATION ERRORS:")
    for field, errors in serializer.errors.items():
        print(f"  {field}: {errors}")

# Test 2: With salary data
import_data2 = {
    'organization': org.id,
    'emp_id': 'E0010',
    'name': 'Excel Import Test',
    'email': 'test@test.com',
    'role': 'Manager',
    'status': 'Active',
    'phone': '9876543210',
    'basic_salary': 30000,
    'hra': 10000,
    'dob': '1990-05-15',
    'joining_date': '2020-01-01',
}

print(f"\n[TEST 2] Complete Data (Proper Format)")
print("-" * 70)

serializer2 = EmployeeSerializer(data=import_data2)
if serializer2.is_valid():
    emp2 = serializer2.save()
    print(f"✓ Saved: {emp2.name} ({emp2.emp_id})")
else:
    print(f"✗ VALIDATION ERRORS:")
    for field, errors in serializer2.errors.items():
        print(f"  {field}: {errors}")

# Test 3: Check database
print(f"\n[TEST 3] Database Check")
print("-" * 70)
total = Employee.objects.count()
print(f"Total employees in DB: {total}")
print(f"Sample employees:")
for emp in Employee.objects.all()[:5]:
    print(f"  - {emp.emp_id}: {emp.name}")

print("\n" + "="*70)
print("DIAGNOSIS COMPLETE")
print("="*70)
print("\nCOMMON IMPORT ISSUES:")
print("1. ❌ Email Field: Empty Excel cells cause issues")
print("   ✓ FIX: Leave empty or put valid email")
print("\n2. ❌ Salary Fields: If null, validation may fail")
print("   ✓ FIX: Put numeric value (0 if unknown)")
print("\n3. ❌ Date Format: Excel dates may be wrong format")
print("   ✓ FIX: Use DD-MM-YYYY or DD/MM/YYYY format")
print("\n4. ❌ Organization ID: Must match logged-in user's org")
print("   ✓ FIX: Frontend automatically sets from user.organizationId")
print("\n" + "="*70 + "\n")
