import re
from datetime import datetime

from django.conf import settings
from rest_framework import serializers

from .models import (
    AppointmentLetter,
    Attendance,
    CustomUser,
    Employee,
    HRChecklist,
    LandingPageContent,
    Notification,
    Organization,
    Permission,
    Role,
    SupportTicket,
    TicketReply,
)


def _normalize_media_value(value, request=None):
    """
    Normalize stored media values so serializers always return a stable URL/path.
    """
    if not value or not isinstance(value, str):
        return value

    if value.startswith(('http://', 'https://', 'data:')):
        return value

    cleaned = value.strip().replace('\\', '/')
    media_url = (getattr(settings, 'MEDIA_URL', '/media/') or '/media/').rstrip('/') + '/'

    if cleaned.startswith('/media/'):
        cleaned = media_url + cleaned[len('/media/'):].lstrip('/')
    elif cleaned.startswith('media/'):
        cleaned = media_url + cleaned[len('media/'):].lstrip('/')
    elif cleaned.startswith('/company_logos/') or cleaned.startswith('/landing_page/'):
        cleaned = media_url + cleaned[len('/'):].lstrip('/')
    elif cleaned.startswith('company_logos/') or cleaned.startswith('landing_page/'):
        cleaned = media_url + cleaned.lstrip('/')
    elif not cleaned.startswith('/'):
        cleaned = media_url + cleaned

    return request.build_absolute_uri(cleaned) if request is not None else cleaned


def _normalize_phone_number(value):
    if value is None:
        return value

    cleaned = re.sub(r'[\s\-\(\)\.]+', '', str(value).strip())
    if not cleaned:
        return cleaned

    if cleaned.startswith('+'):
        digits = cleaned[1:]
        if not digits.isdigit():
            raise serializers.ValidationError("Mobile number may contain digits and an optional leading '+'.")
        if len(digits) < 7 or len(digits) > 15:
            raise serializers.ValidationError("Mobile number must contain between 7 and 15 digits.")
        return '+' + digits

    if not cleaned.isdigit():
        raise serializers.ValidationError("Mobile number may contain digits only.")
    if len(cleaned) < 7 or len(cleaned) > 15:
        raise serializers.ValidationError("Mobile number must contain between 7 and 15 digits.")
    return cleaned


class AttendanceSerializer(serializers.ModelSerializer):
    def _parse_employee_exit_date(self, employee):
        raw_exit_date = str(getattr(employee, 'prev_exit_date', '') or '').strip()
        if not raw_exit_date:
            return None

        for fmt in ('%d-%m-%Y', '%d/%m/%Y', '%Y-%m-%d', '%Y/%m/%d'):
            try:
                return datetime.strptime(raw_exit_date, fmt).date()
            except ValueError:
                continue
        return None

    def validate(self, attrs):
        """
        Attendance validation rules:
        - Can't mark before joining date
        - Inactive employee can only be marked up to exit date
        Works for both create (attrs) and update (instance fallback).
        """
        employee = attrs.get('employee')
        if employee is None and getattr(self, 'instance', None) is not None:
            employee = self.instance.employee
        attendance_date = attrs.get('date')
        if attendance_date is None and getattr(self, 'instance', None) is not None:
            attendance_date = self.instance.date

        if employee is not None and attendance_date is not None:
            joining_date = getattr(employee, 'joining_date', None)
            if joining_date and attendance_date < joining_date:
                raise serializers.ValidationError("Attendance cannot be marked before joining date.")

            is_inactive = (employee.status or '').strip().lower() == 'inactive'
            if is_inactive:
                exit_date = self._parse_employee_exit_date(employee)
                if exit_date and attendance_date <= exit_date:
                    return attrs
                if exit_date:
                    raise serializers.ValidationError("Inactive employee attendance can only be marked up to exit date.")
                raise serializers.ValidationError("Inactive employee attendance cannot be marked until a valid exit date is set.")

        return attrs

    class Meta:
        model = Attendance
        fields = '__all__'


class AppointmentLetterSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentLetter
        fields = '__all__'


class TicketReplySerializer(serializers.ModelSerializer):
    class Meta:
        model = TicketReply
        fields = '__all__'


class SupportTicketSerializer(serializers.ModelSerializer):
    replies = TicketReplySerializer(many=True, read_only=True)
    organization_name = serializers.CharField(source='organization.name', read_only=True, default='')

    class Meta:
        model = SupportTicket
        fields = '__all__'


class HRChecklistSerializer(serializers.ModelSerializer):
    class Meta:
        model = HRChecklist
        fields = '__all__'


class EmployeeSerializer(serializers.ModelSerializer):
    org_esic_code = serializers.CharField(source='organization.esic_code', read_only=True)
    email = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def validate_email(self, value):
        """
        Custom email validation:
        - If empty/None -> return None (save as NULL in database)
        - If has value -> validate email format
        """
        if not value or value.strip() == '' or value.lower() == 'null' or value.lower() == 'undefined':
            return None
        
        # Validate email format only if value exists
        from django.core.validators import validate_email as django_validate_email
        from django.core.exceptions import ValidationError as DjangoValidationError
        
        try:
            django_validate_email(value)
            return value
        except DjangoValidationError:
            raise serializers.ValidationError("Enter a valid email address.")

    def _derive_status_from_exit_date(self, validated_data, current_instance=None):
        """
        Keep employee status in sync with previous-exit-date field:
        - exit date present  -> Inactive
        - exit date empty    -> Active
        """
        if 'prev_exit_date' in validated_data:
            exit_date = validated_data.get('prev_exit_date')
        elif current_instance is not None:
            exit_date = current_instance.prev_exit_date
        else:
            exit_date = ''

        return 'Inactive' if str(exit_date or '').strip() else 'Active'

    def create(self, validated_data):
        validated_data['status'] = self._derive_status_from_exit_date(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data['status'] = self._derive_status_from_exit_date(validated_data, instance)
        return super().update(instance, validated_data)
    
    class Meta:
        model = Employee
        fields = '__all__'


class OrganizationSerializer(serializers.ModelSerializer):
    def to_representation(self, instance):
        rep = super().to_representation(instance)
        request = self.context.get('request')
        rep['logo'] = _normalize_media_value(rep.get('logo'), request)
        return rep

    class Meta:
        model = Organization
        fields = '__all__'


class RegistrationSerializer(serializers.Serializer):
    companyName = serializers.CharField(max_length=255)
    businessType = serializers.CharField(max_length=100)
    email = serializers.EmailField()
    mobileNumber = serializers.CharField(max_length=30)
    companyAddress = serializers.CharField(required=False, allow_blank=True)
    adminName = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_companyName(self, value):
        cleaned = str(value or '').strip()
        if not cleaned or cleaned.lower() in {'undefined', 'null'}:
            raise serializers.ValidationError("Company name is required.")
        return cleaned

    def validate_businessType(self, value):
        cleaned = str(value or '').strip()
        if not cleaned or cleaned.lower() in {'undefined', 'null'}:
            raise serializers.ValidationError("Business type is required.")
        return cleaned

    def validate_adminName(self, value):
        cleaned = str(value or '').strip()
        if not cleaned or cleaned.lower() in {'undefined', 'null'}:
            raise serializers.ValidationError("Owner / admin name is required.")
        return cleaned

    def validate_companyAddress(self, value):
        if value is None:
            return ''
        cleaned = str(value).strip()
        if cleaned.lower() in {'undefined', 'null'}:
            return ''
        return cleaned

    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        if not any(c.isdigit() for c in value):
            raise serializers.ValidationError("Password must include at least one digit.")
        if not any(c.isalpha() for c in value):
            raise serializers.ValidationError("Password must include at least one letter.")
        return value

    def validate_mobileNumber(self, value):
        return _normalize_phone_number(value)

    def validate_email(self, value):
        if Organization.objects.filter(email=value).exists():
            raise serializers.ValidationError("An organization with this email already exists.")
        if CustomUser.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        org = Organization.objects.create(
            name=validated_data['companyName'],
            business_type=validated_data['businessType'],
            email=validated_data['email'],
            mobile=validated_data['mobileNumber'],
            address=validated_data.get('companyAddress', '')
        )

        user = CustomUser.objects.create_user(
            username=validated_data['email'],
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data['adminName'],
            organization=org
        )

        return user


class LandingPageContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = LandingPageContent
        fields = '__all__'

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        request = self.context.get('request')
        media_fields = (
            'navbar_logo',
            'hero_image',
            'interface_preview_image',
        )

        for field_name in media_fields:
            rep[field_name] = _normalize_media_value(rep.get(field_name), request)

        return rep


class NotificationSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True, default='')
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True, default='')

    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['is_read', 'created_by', 'created_at']


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = '__all__'


class RoleSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True, read_only=True)
    permission_ids = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Permission.objects.all(), source='permissions', write_only=True
    )
    user_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Role
        fields = ['id', 'name', 'description', 'is_default', 'permissions', 'permission_ids', 'user_count', 'created_at', 'updated_at']
        read_only_fields = ['is_default', 'created_at', 'updated_at']
