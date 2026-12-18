import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
django.setup()

from myapp.models import Organization, CustomUser, Employee
from rest_framework.test import APIRequestFactory, force_authenticate
from myapp.views import SuperAdminDashboardStats

print('ORGANIZATIONS_COUNT=', Organization.objects.count())
print('EMPLOYEES_COUNT=', Employee.objects.count())
print('ACTIVE_USERS_COUNT=', CustomUser.objects.filter(is_active=True).count())
print('SUPER_ADMIN_EXISTS=', CustomUser.objects.filter(role='super_admin').exists())
sa = CustomUser.objects.filter(role='super_admin').first()
print('SUPER_ADMIN_EMAIL=', getattr(sa, 'email', None))

# Call the view directly
arf = APIRequestFactory()
req = arf.get('/api/super-admin/dashboard-stats/')
if sa:
    force_authenticate(req, user=sa)

view = SuperAdminDashboardStats.as_view()
try:
    resp = view(req)
    # DRF Response may not be fully rendered, attempt to access data
    data = getattr(resp, 'data', None)
    status_code = getattr(resp, 'status_code', None)
    print('VIEW_RESPONSE_STATUS=', status_code)
    print('VIEW_RESPONSE_DATA=', data)
except Exception as e:
    print('VIEW_CALL_ERROR=', e)
