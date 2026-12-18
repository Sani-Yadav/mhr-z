#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import Organization, CustomUser, Employee
from django.utils import timezone

print("=" * 60)
print("DATABASE SAVE TEST - Testing if data saves correctly")
print("=" * 60)

# Test: Create an organization
try:
    org = Organization.objects.create(
        name="Test Company",
        business_type="IT Services",
        email="test@company.com",
        mobile="9876543210",
        address="123 Test Street"
    )
    print(f"✓ Organization created: {org.name} (ID: {org.id})")
except Exception as e:
    print(f"✗ Error creating organization: {e}")
    exit(1)

# Test: Create an employee
try:
    emp = Employee.objects.create(
        organization=org,
        emp_id="EMP001",
        name="John Doe",
        email="john@example.com",
        role="Developer",
        status="Active",
        joining_date=timezone.now().date()
    )
    print(f"✓ Employee created: {emp.name} (Employee ID: {emp.emp_id})")
except Exception as e:
    print(f"✗ Error creating employee: {e}")
    exit(1)

# Verify data is saved by querying again
try:
    org_check = Organization.objects.get(email="test@company.com")
    emp_check = Employee.objects.get(emp_id="EMP001")
    print(f"\n✓ Data verification successful!")
    print(f"  - Organization found in DB: {org_check.name}")
    print(f"  - Employee found in DB: {emp_check.name}")
except Exception as e:
    print(f"✗ Error verifying data: {e}")
    exit(1)

# Show totals
print(f"\nDatabase Summary:")
print(f"  Total Organizations: {Organization.objects.count()}")
print(f"  Total Users: {CustomUser.objects.count()}")
print(f"  Total Employees: {Employee.objects.count()}")

print("\n" + "=" * 60)
print("✓ DATABASE IS WORKING - DATA IS BEING SAVED CORRECTLY")
print("=" * 60)
