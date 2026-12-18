from django.db import migrations


DEFAULT_PERMISSIONS = [
    ('manage_companies', 'Manage Companies'),
    ('manage_company_admins', 'Manage Company Admins'),
    ('view_reports', 'View Reports'),
    ('manage_support_tickets', 'Manage Support Tickets'),
    ('send_notifications', 'Send Notifications'),
    ('manage_roles_permissions', 'Manage Roles & Permissions'),
    ('system_settings', 'System Settings'),
    ('manage_employees', 'Manage Employees'),
    ('mark_attendance', 'Mark Attendance'),
    ('generate_payroll', 'Generate Payroll'),
    ('company_profile_settings', 'Company Profile Settings'),
]

DEFAULT_ROLES = [
    {
        'name': 'Super Admin',
        'description': 'Full access to all platform features',
        'is_default': True,
        'permission_codenames': [
            'manage_companies', 'manage_company_admins', 'view_reports',
            'manage_support_tickets', 'send_notifications',
            'manage_roles_permissions', 'system_settings',
        ],
    },
    {
        'name': 'Company Admin',
        'description': 'Access to manage their own company',
        'is_default': True,
        'permission_codenames': [
            'manage_employees', 'mark_attendance', 'generate_payroll',
            'view_reports', 'manage_support_tickets', 'company_profile_settings',
        ],
    },
]


def seed_data(apps, schema_editor):
    Permission = apps.get_model('myapp', 'Permission')
    Role = apps.get_model('myapp', 'Role')

    perm_map = {}
    for codename, name in DEFAULT_PERMISSIONS:
        perm, _ = Permission.objects.get_or_create(
            codename=codename,
            defaults={'name': name},
        )
        perm_map[codename] = perm

    for role_data in DEFAULT_ROLES:
        role, created = Role.objects.get_or_create(
            name=role_data['name'],
            defaults={
                'description': role_data['description'],
                'is_default': role_data['is_default'],
            },
        )
        if created:
            perms = Permission.objects.filter(codename__in=role_data['permission_codenames'])
            role.permissions.set(perms)


def reverse_seed(apps, schema_editor):
    Permission = apps.get_model('myapp', 'Permission')
    Role = apps.get_model('myapp', 'Role')
    Role.objects.filter(is_default=True).delete()
    Permission.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('myapp', '0044_add_permission_role_models'),
    ]

    operations = [
        migrations.RunPython(seed_data, reverse_seed),
    ]
