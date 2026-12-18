#!/usr/bin/env python
import os
# pyrefly: ignore [missing-import]
import django
from datetime import date

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import Organization, Employee

# Get the organization
org = Organization.objects.first()
if not org:
    print(" No organization found. Please register first!")
    exit(1)

print(f"Creating employee for: {org.name}")
print("=" * 60)

# Create employee E0001 with complete data
emp = Employee.objects.create(
    organization=org,
    emp_id='E0001',
    name='Raaj Kumar',
    surname='Singh',
    email='raaj.kumar@company.com',
    role='Senior Developer',
    status='Active',
    phone='9876543210',
    father_name='Rajesh Singh',
    dob=date(1990, 5, 15),
    gender='Male',
    marital_status='Married',
    religion='Hindu',
    
    # Job Details
    department='IT',
    joining_date=date(2020, 6, 1),
    branch='Delhi',
    location='New Delhi',
    
    # Salary Details (for Appointment Letter)
    basic_salary=25000.00,
    hra=10000.00,
    conv_allow=2000.00,
    medical_allow=1500.00,
    other_allow=1500.00,
    
    # Address
    permanent_address='123 New Street, Delhi, India',
    present_address='123 New Street, Delhi, India',
    post_office='Delhi Main',
    district='Delhi',
    state='Delhi',
    pincode='110001',
    
    # Documents
    aadhar_no='1234 5678 9012',
    pan_no='ABCDE1234F',
    bank_name='HDFC Bank',
    account_no='12345678901234',
    ifsc_code='HDFC0001234'
)

print(f"\n✓ Employee Created Successfully!")
print(f"━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
print(f"  Employee ID: {emp.emp_id}")
print(f"  Name: {emp.name} {emp.surname}")
print(f"  Email: {emp.email}")
print(f"  Role: {emp.role}")
print(f"  Department: {emp.department}")
print(f"  Joining Date: {emp.joining_date}")
print(f"\n  Salary Details:")
print(f"  - Basic: ₹{emp.basic_salary}")
print(f"  - HRA: ₹{emp.hra}")
print(f"  - Conveyance: ₹{emp.conv_allow}")
print(f"  - Medical: ₹{emp.medical_allow}")
print(f"  - Other: ₹{emp.other_allow}")
print(f"━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")

print(f"\n✓ Ab appointment letter generator mein 'E0001' search kar")
print(f"  Employee ka data automatically fill hoga!")
