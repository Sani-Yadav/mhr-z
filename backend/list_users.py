import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

from myapp.models import CustomUser

print("Database mein existing users:")
print("-" * 60)
for user in CustomUser.objects.all():
    print(f"ID: {user.id}, Email: {user.email}, Name: {user.full_name}, Role: {user.role}")
print("-" * 60)
