from django import forms
from django.contrib import admin
from django.contrib import messages
from django.contrib.auth.admin import UserAdmin
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.utils.html import escape
from django.utils.safestring import mark_safe
from django.utils.html import format_html

from .models import (
    AppointmentLetter,
    Attendance,
    CustomUser,
    Employee,
    HRChecklist,
    LandingPageContent,
    Notification,
    Organization,
    PasswordResetOTP,
    SupportTicket,
    TicketReply,
)


class OrganizationAdminForm(forms.ModelForm):
    admin_full_name = forms.CharField(
        max_length=255,
        required=False,
        help_text="Linked admin user ka full name.",
        label="Admin Full Name",
    )
    admin_email = forms.EmailField(
        required=False,
        help_text="Linked admin user ka login email.",
        label="Admin Login Email",
    )
    admin_password = forms.CharField(
        required=False,
        widget=forms.PasswordInput(render_value=True),
        help_text="Naya password set karne ke liye bharein. Blank chhodne par purana password rahega.",
        label="Admin Password",
    )
    admin_password_confirm = forms.CharField(
        required=False,
        widget=forms.PasswordInput(render_value=True),
        help_text="Password dobara likhein.",
        label="Confirm Admin Password",
    )

    class Meta:
        model = Organization
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        linked_user = self._get_linked_user()
        if linked_user:
            self.fields["admin_full_name"].initial = linked_user.full_name
            self.fields["admin_email"].initial = linked_user.email
        elif self.instance and self.instance.pk and self.instance.email:
            self.fields["admin_email"].initial = self.instance.email

    def _get_linked_user(self):
        if self.instance and self.instance.pk:
            return CustomUser.objects.filter(organization=self.instance).order_by("id").first()
        return None

    def clean(self):
        cleaned_data = super().clean()
        admin_full_name = (cleaned_data.get("admin_full_name") or "").strip()
        admin_email = (cleaned_data.get("admin_email") or cleaned_data.get("email") or "").strip().lower()
        admin_password = cleaned_data.get("admin_password") or ""
        admin_password_confirm = cleaned_data.get("admin_password_confirm") or ""
        linked_user = self._get_linked_user()

        cleaned_data["admin_email"] = admin_email

        if not self.instance.pk:
            if not admin_full_name:
                self.add_error("admin_full_name", "Admin full name required hai.")
            if not admin_email:
                self.add_error("admin_email", "Admin login email required hai.")
            if not admin_password:
                self.add_error("admin_password", "Admin password required hai.")

        if admin_password or admin_password_confirm:
            if admin_password != admin_password_confirm:
                self.add_error("admin_password_confirm", "Password match nahi kar raha.")

        if admin_email:
            duplicate_user = CustomUser.objects.filter(email__iexact=admin_email)
            if linked_user:
                duplicate_user = duplicate_user.exclude(pk=linked_user.pk)
            if duplicate_user.exists():
                self.add_error("admin_email", "Is email par pehle se user bana hua hai.")

        return cleaned_data


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    form = OrganizationAdminForm
    list_display = ("name", "business_type", "email", "mobile", "attendance_email_notifications", "linked_admin_email", "logo_status", "created_at")
    search_fields = ("name", "email")
    readonly_fields = ("logo_preview", "created_at")
    fields = (
        "name",
        "business_type",
        "email",
        "mobile",
        "esic_code",
        "attendance_email_notifications",
        "address",
        "logo",
        "logo_preview",
        "admin_full_name",
        "admin_email",
        "admin_password",
        "admin_password_confirm",
        "created_at",
    )

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)

        admin_email = (form.cleaned_data.get("admin_email") or obj.email or "").strip().lower()
        admin_full_name = (form.cleaned_data.get("admin_full_name") or obj.name or "").strip()
        admin_password = form.cleaned_data.get("admin_password") or ""

        linked_user = CustomUser.objects.filter(organization=obj).order_by("id").first()
        created = False

        if linked_user is None:
            if not admin_email:
                messages.warning(request, "Organization save ho gaya, lekin linked admin user create nahi hua kyunki email missing tha.")
                return
            linked_user = CustomUser(organization=obj)
            created = True

        linked_user.organization = obj
        linked_user.full_name = admin_full_name or linked_user.full_name or obj.name
        linked_user.email = admin_email
        linked_user.username = admin_email

        if created:
            linked_user.is_staff = True

        if admin_password:
            linked_user.set_password(admin_password)
        elif created:
            linked_user.set_unusable_password()

        linked_user.save()

        if created:
            messages.success(request, "Organization ke saath linked admin user bhi create ho gaya.")
        elif admin_password:
            messages.success(request, "Linked admin user update ho gaya aur password bhi change ho gaya.")
        else:
            messages.success(request, "Linked admin user details update ho gayi.")

    def linked_admin_email(self, obj):
        user = CustomUser.objects.filter(organization=obj).order_by("id").first()
        return user.email if user else "No linked user"

    linked_admin_email.short_description = "Admin Login"

    def logo_status(self, obj):
        return "Uploaded" if obj.logo else "Default"

    logo_status.short_description = "Logo"

    def logo_preview(self, obj):
        if not obj.logo:
            return "No logo uploaded"
        return format_html('<img src="{}" style="max-height: 80px; border-radius: 8px;" alt="Organization logo" />', obj.logo.url)

    logo_preview.short_description = "Current Logo"


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = ("username", "email", "full_name", "organization", "is_staff", "is_active")
    search_fields = ("username", "email", "full_name", "organization__name")
    list_filter = ("is_staff", "is_superuser", "is_active", "organization")
    ordering = ("username",)

    fieldsets = (
        (None, {"fields": ("username", "password")}),
        ("Personal info", {"fields": ("first_name", "last_name", "full_name", "email", "organization")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("username", "email", "full_name", "organization", "password1", "password2", "is_staff", "is_active"),
            },
        ),
    )


class DatalistTextInput(forms.TextInput):
    def __init__(self, datalist_id=None, choices=(), *args, **kwargs):
        self.datalist_id = datalist_id
        self.choices = [str(choice) for choice in choices]
        super().__init__(*args, **kwargs)

    def render(self, name, value, attrs=None, renderer=None):
        attrs = attrs or {}
        if self.datalist_id:
            attrs['list'] = self.datalist_id
        attrs['autocomplete'] = 'off'
        attrs['class'] = attrs.get('class', '') + ' vTextField'
        input_html = super().render(name, value, attrs, renderer)
        options_html = ''.join(
            f'<option value="{escape(option)}"></option>' for option in self.choices
        )
        datalist_html = mark_safe(
            f'<datalist id="{escape(self.datalist_id)}">{options_html}</datalist>'
        )
        return mark_safe(input_html + datalist_html)


class EmployeeAdminForm(forms.ModelForm):
    class Meta:
        model = Employee
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        department_choices = [
            'HR',
            'Finance',
            'IT',
            'Sales',
            'Marketing',
            'Operations',
            'Admin',
            'Support',
        ]
        self.fields['department'].widget = DatalistTextInput(
            datalist_id='department-options',
            choices=department_choices,
        )


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    form = EmployeeAdminForm
    list_display = ("name", "emp_id", "organization", "role", "status")
    list_filter = ("organization", "status")


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ("name", "emp_id", "date", "status", "organization")
    list_filter = ("organization", "date", "status")
    search_fields = ("name", "emp_id")


@admin.register(AppointmentLetter)
class AppointmentLetterAdmin(admin.ModelAdmin):
    list_display = ("applicant_name", "organization", "status", "created_at")
    list_filter = ("organization", "status")


@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = ("full_name", "email", "category", "priority", "status", "created_at")
    list_filter = ("status", "priority", "category")
    search_fields = ("full_name", "email", "message", "subject")


@admin.register(TicketReply)
class TicketReplyAdmin(admin.ModelAdmin):
    list_display = ("ticket", "sender_name", "sender_role", "created_at")
    list_filter = ("sender_role",)
    search_fields = ("sender_name", "message")


@admin.register(PasswordResetOTP)
class PasswordResetOTPAdmin(admin.ModelAdmin):
    list_display = ("email", "otp", "created_at")
    search_fields = ("email",)


@admin.register(HRChecklist)
class HRChecklistAdmin(admin.ModelAdmin):
    list_display = ("emp_code", "emp_name", "organization", "updated_at")
    list_filter = ("organization",)
    search_fields = ("emp_code", "emp_name")


@admin.register(LandingPageContent)
class LandingPageContentAdmin(admin.ModelAdmin):
    list_display = ("id", "hero_title", "updated_at")
    list_display_links = ("id", "hero_title")
    readonly_fields = (
        "navbar_logo_preview",
        "hero_image_preview",
        "interface_preview_image_preview",
        "created_at",
        "updated_at",
    )
    fieldsets = (
        ("Navbar", {
            "fields": ("navbar_logo", "navbar_logo_preview"),
        }),
        ("Hero Section", {
            "fields": (
                "hero_badge_text",
                "hero_title",
                "hero_highlight_text",
                "hero_description",
                "hero_image",
                "hero_image_preview",
            ),
        }),
        ("Interface Preview Section", {
            "fields": (
                "interface_preview_label",
                "interface_preview_title",
                "interface_preview_subtitle",
                "interface_preview_image",
                "interface_preview_image_preview",
            ),
        }),
        ("Timestamps", {
            "fields": ("created_at", "updated_at"),
        }),
    )

    def has_add_permission(self, request):
        if LandingPageContent.objects.exists():
            return False
        return super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        content = LandingPageContent.objects.order_by("id").first()
        if content is not None:
            change_url = reverse(
                f"admin:{content._meta.app_label}_{content._meta.model_name}_change",
                args=[content.pk]
            )
            return HttpResponseRedirect(change_url)
        return super().changelist_view(request, extra_context=extra_context)

    def navbar_logo_preview(self, obj):
        return self._image_preview(obj, "navbar_logo")

    navbar_logo_preview.short_description = "Current Navbar Logo"

    def hero_image_preview(self, obj):
        return self._image_preview(obj, "hero_image")

    hero_image_preview.short_description = "Current Hero Image"

    def interface_preview_image_preview(self, obj):
        return self._image_preview(obj, "interface_preview_image")

    interface_preview_image_preview.short_description = "Current Interface Preview Image"

    def _image_preview(self, obj, field_name):
        image = getattr(obj, field_name, None)
        if not image:
            return "No image uploaded"
        return format_html('<img src="{}" style="max-height: 120px; border-radius: 10px;" alt="Preview" />', image.url)


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("title", "notification_type", "recipient_type", "company", "is_read", "created_by", "created_at")
    list_filter = ("notification_type", "recipient_type", "is_read")
    search_fields = ("title", "message")
