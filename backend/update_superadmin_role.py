import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

from myapp.models import CustomUser

# Tum apna email yahan daalo
YOUR_EMAIL = "replace-with-your-email@example.com"

try:
    user = CustomUser.objects.get(email=YOUR_EMAIL)
    user.role = 'super_admin'
    user.is_approved = True
    user.save()
    print(f"✅ User {YOUR_EMAIL} ka role 'super_admin' set ho gaya!")
    print(f"Ab logout karke phir se login karo, tumhe super admin panel dikhega!")
except CustomUser.DoesNotExist:
    print(f"❌ User {YOUR_EMAIL} database mein nahi mila!")
except Exception as e:
    print(f"❌ Error: {e}")
