import os
import django
from django.core.management import call_command
from django.db.utils import OperationalError
from django.contrib.auth import get_user_model
import time

# Setup Django environment
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "myproject.settings")
django.setup()

User = get_user_model()

def wait_for_db():
    """Wait for database to be available"""
    db_conn = None
    for i in range(10):
        try:
            # Try to query the DB (this will fail if tables don't exist, which is fine, 
            # we just want to know DB is reachable)
            django.db.connections['default'].cursor()
            db_conn = True
            break
        except Exception:
            print("Waiting for database...")
            time.sleep(1)
    
    if not db_conn:
        print("Database unavailable, proceeding anyway (might be SQLite)")

def init_app():
    print("--- Starting App Initialization ---")
    
    # 1. Run Migrations
    print("Running Migrations...")
    try:
        call_command('migrate', interactive=False)
        print("Migrations completed successfully.")
    except Exception as e:
        print(f"Error during migration: {e}")
        # Continue mostly creates more issues, but let's try to proceed to see if user creation helps
    
    # 2. Create Superuser
    email = os.environ.get('DJANGO_SUPERUSER_EMAIL')
    password = os.environ.get('DJANGO_SUPERUSER_PASSWORD')
    
    if not email or not password:
        print("Skipping superuser creation: DJANGO_SUPERUSER_EMAIL or DJANGO_SUPERUSER_PASSWORD not set.")
        return

    username = email.strip()
    email = email.strip()
    
    try:
        user = User.objects.filter(username=username).first()
        if user:
            print(f"User {username} already exists. Updating super admin access.")
            
            # Ensure organization exists
            from myapp.models import Organization
            org, created = Organization.objects.get_or_create(
                id=1,
                defaults={
                    'name': 'Main Organization',
                    'business_type': 'Consultancy',
                    'email': 'admin@mhc.com',
                    'mobile': '0000000000'
                }
            )
            
            user.email = email
            user.full_name = user.full_name or "Super Admin"
            user.role = 'super_admin'
            user.is_approved = True
            user.is_staff = True
            user.is_superuser = True
            if not user.organization:
                user.organization = org
            user.set_password(password)
            user.save()
            print(f"Updated {username} as a Django and app super admin.")
        else:
            print(f"Creating superuser {username}...")
            # Ensure organization exists before creating user
            from myapp.models import Organization
            org, created = Organization.objects.get_or_create(
                id=1,
                defaults={
                    'name': 'Main Organization',
                    'business_type': 'Consultancy',
                    'email': 'admin@mhc.com',
                    'mobile': '0000000000'
                }
            )
            
            user = User.objects.create_superuser(
                username=username, 
                email=email, 
                password=password,
                full_name="Super Admin",
                organization=org,
                role='super_admin'
            )
            user.is_approved = True
            user.is_staff = True
            user.is_superuser = True
            user.save()
            print("Superuser created and linked to Organization successfully.")
    except OperationalError as e:
        print(f"OperationalError during user creation (Tables might be missing): {e}")
    except Exception as e:
        print(f"Error creating superuser: {e}")

    print("--- Initialization Complete ---")

if __name__ == "__main__":
    wait_for_db()
    init_app()
