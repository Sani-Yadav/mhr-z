import os
import django
from django.contrib.auth import get_user_model

# Setup Django environment
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

User = get_user_model()

# Update all existing super admins to have is_approved=True
super_admins = User.objects.filter(role='super_admin')
for user in super_admins:
    if not user.is_approved:
        user.is_approved = True
        user.save()
        print(f"Set is_approved=True for user: {user.email}")

print("Done!")
