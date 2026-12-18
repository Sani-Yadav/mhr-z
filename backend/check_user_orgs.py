#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import CustomUser, Organization

print("\n" + "="*80)
print("CHECKING USER ORGANIZATION LINKS")
print("="*80)

users = CustomUser.objects.all()
print(f"\nTotal Users: {users.count()}\n")

for user in users:
    org = user.organization
    org_info = f"ID: {org.id}, Name: {org.name}" if org else "NO ORGANIZATION"
    status_emoji = "✓" if org else "✗"
    print(f"{status_emoji} {user.email:40} → {org_info}")

print("\n" + "="*80)
print("ORGANIZATIONS")
print("="*80 + "\n")

orgs = Organization.objects.all()
for org in orgs:
    user_count = org.employee_set.count()
    admin_count = org.customuser_set.count()
    print(f"ID {org.id}: {org.name} ({admin_count} admins, {user_count} employees)")

print("\n" + "="*80 + "\n")
