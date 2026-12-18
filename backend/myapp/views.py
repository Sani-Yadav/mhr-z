from django.shortcuts import render
from django.http import JsonResponse, HttpResponse, HttpResponseServerError
from django.views.generic import TemplateView
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from django.contrib.auth import authenticate
from django.template.exceptions import TemplateDoesNotExist
import logging

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.parsers import JSONParser, FormParser, MultiPartParser
from rest_framework.pagination import PageNumberPagination
from rest_framework_simplejwt.tokens import RefreshToken
from django.db.models import Count

import random
import os
import re
from datetime import timedelta

from .models import Organization, CustomUser, Employee, AppointmentLetter, SupportTicket, TicketReply, Attendance, PasswordResetOTP, HRChecklist, LandingPageContent, Notification, Permission, Role
from .serializers import RegistrationSerializer, EmployeeSerializer, OrganizationSerializer, AppointmentLetterSerializer, SupportTicketSerializer, TicketReplySerializer, AttendanceSerializer, HRChecklistSerializer, LandingPageContentSerializer, NotificationSerializer, PermissionSerializer, RoleSerializer

logger = logging.getLogger(__name__)

class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        org_id = self.request.query_params.get('organization', None)
        if org_id is not None:
            return self.queryset.filter(organization_id=org_id).order_by('-date')
        return self.queryset.order_by('-date')

    def perform_create(self, serializer):
        attendance = serializer.save()
        self._send_attendance_email(attendance, is_new=True)

    def perform_update(self, serializer):
        attendance = serializer.save()
        self._send_attendance_email(attendance, is_new=False)

    def _send_attendance_email(self, attendance, is_new):
        organization = attendance.organization
        if not organization or not organization.attendance_email_notifications:
            return

        recipient = (attendance.email or getattr(attendance.employee, 'email', '') or '').strip()
        if not recipient:
            return

        from_email = getattr(settings, 'EMAIL_HOST_USER', None)
        if not from_email:
            logger.warning("Attendance email skipped because EMAIL_HOST_USER is not configured.")
            return

        employee_name = (attendance.name or getattr(attendance.employee, 'name', '') or 'Employee').strip()
        action_label = "marked" if is_new else "updated"
        subject = f"Attendance {action_label.title()} - {organization.name}"
        message = (
            f"Hello {employee_name},\n\n"
            f"Your attendance has been {action_label}.\n\n"
            f"Date: {attendance.date}\n"
            f"Status: {attendance.status}\n"
            f"Time In: {attendance.time_in or '-'}\n"
            f"Time Out: {attendance.time_out or '-'}\n"
            f"Updated By: {attendance.admin_action or 'System'}\n\n"
            f"Organization: {organization.name}"
        )

        try:
            send_mail(
                subject=subject,
                message=message,
                from_email=from_email,
                recipient_list=[recipient],
                fail_silently=False,
            )
        except Exception:
            logger.exception("Failed to send attendance email for attendance_id=%s", attendance.id)



class OrganizationViewSet(viewsets.ModelViewSet):
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]
    # Allow PATCH/PUT with multipart form-data (e.g. logo uploads)
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    @action(detail=False, methods=['get'], permission_classes=[permissions.AllowAny], authentication_classes=[])
    def branding(self, request):
        organization = Organization.objects.order_by('id').first()
        if organization is None:
            return Response({
                "name": "",
                "logo": "",
            })

        serializer = self.get_serializer(organization)
        data = serializer.data
        return Response({
            "id": data.get("id"),
            "name": data.get("name", ""),
            "logo": data.get("logo", ""),
        })


class LandingPageContentView(APIView):
    permission_classes = [permissions.AllowAny]
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def _get_content(self):
        content = LandingPageContent.objects.order_by('id').first()
        if content is None:
            content = LandingPageContent.objects.create()
        return content

    def _can_manage_content(self, request):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'super_admin')

    def get(self, request):
        content = LandingPageContent.objects.order_by('id').first()
        if content is None:
            return Response({
                "navbar_logo": "",
                "hero_badge_text": "",
                "hero_title": "",
                "hero_highlight_text": "",
                "hero_description": "",
                "hero_image": "",
                "interface_preview_label": "",
                "interface_preview_title": "",
                "interface_preview_subtitle": "",
                "interface_preview_image": "",
            })

        serializer = LandingPageContentSerializer(content, context={'request': request})
        return Response(serializer.data)

    def patch(self, request):
        if not self._can_manage_content(request):
            return Response({"detail": "Super admin access required."}, status=status.HTTP_403_FORBIDDEN)

        content = self._get_content()
        serializer = LandingPageContentSerializer(content, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def put(self, request):
        return self.patch(request)


class ContactMessageView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        name = (request.data.get('name') or '').strip()
        email = (request.data.get('email') or '').strip()
        subject = (request.data.get('subject') or '').strip()
        message = (request.data.get('message') or '').strip()

        if not name or not email or not subject or not message:
            return Response({"error": "Name, email, subject, and message are required."}, status=status.HTTP_400_BAD_REQUEST)

        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', None) or getattr(settings, 'EMAIL_HOST_USER', None)
        recipient = (getattr(settings, 'REGISTRATION_ADMIN_EMAIL', None) or getattr(settings, 'EMAIL_HOST_USER', None) or '').strip()
        if not from_email or not recipient:
            logger.warning("Contact message email skipped because email settings are not configured.")
            return Response({"error": "Email service is not configured."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        email_subject = f"Website Contact: {subject}"
        email_message = (
            f"A new contact message was submitted from the website.\n\n"
            f"Name: {name}\n"
            f"Email: {email}\n"
            f"Subject: {subject}\n\n"
            f"Message:\n{message}"
        )

        try:
            send_mail(
                subject=email_subject,
                message=email_message,
                from_email=from_email,
                recipient_list=[recipient],
                fail_silently=False,
            )
        except Exception:
            logger.exception("Failed to send website contact message from %s", email)
            return Response({"error": "Failed to send message. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"message": "Message sent successfully."}, status=status.HTTP_200_OK)

class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Filter employees by organization if provided in query params
        org_id = self.request.query_params.get('organization', None)
        emp_id = self.request.query_params.get('emp_id', None)
        emp_status = self.request.query_params.get('status', None)
        queryset = self.queryset
        if org_id is not None:
            queryset = queryset.filter(organization_id=org_id)
        if emp_id is not None:
            queryset = queryset.filter(emp_id=emp_id)
        if emp_status:
            queryset = queryset.filter(status__iexact=emp_status.strip())
        return queryset

    @action(detail=False, methods=['get'])
    def get_by_code(self, request):
        emp_id = (request.query_params.get('emp_id') or '').strip()
        org_id_raw = request.query_params.get('organization', None)

        if not emp_id or org_id_raw in (None, '', 'undefined'):
            return Response({"error": "Employee ID and Organization ID are required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            org_id = int(org_id_raw)
        except (TypeError, ValueError):
            return Response({"error": "Organization ID must be an integer"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            employee = Employee.objects.get(emp_id=emp_id, organization_id=org_id)
            serializer = self.get_serializer(employee)
            return Response(serializer.data)
        except Employee.DoesNotExist:
            return Response({"error": "Employee not found"}, status=status.HTTP_404_NOT_FOUND)

class AppointmentLetterViewSet(viewsets.ModelViewSet):
    queryset = AppointmentLetter.objects.all()
    serializer_class = AppointmentLetterSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        org_id = self.request.query_params.get('organization', None)
        if org_id and org_id.strip(): # Check if it's not empty or just whitespace
            try:
                return self.queryset.filter(organization_id=org_id).order_by('-created_at')
            except (ValueError, TypeError):
                # If org_id is invalid (like a string when it should be int), return empty
                return self.queryset.none()
        return self.queryset.order_by('-created_at')
    

class SupportTicketPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class SupportTicketViewSet(viewsets.ModelViewSet):
    queryset = SupportTicket.objects.all()
    serializer_class = SupportTicketSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = SupportTicketPagination

    def get_queryset(self):
        queryset = self.queryset
        org_id = self.request.query_params.get('organization', None)
        search = self.request.query_params.get('search', None)
        status_filter = self.request.query_params.get('status', None)
        priority_filter = self.request.query_params.get('priority', None)

        if org_id and org_id.strip() and org_id != 'undefined':
            try:
                queryset = queryset.filter(organization_id=org_id)
            except (ValueError, TypeError):
                return self.queryset.none()

        if search and search.strip():
            from django.db.models import Q
            q = Q(subject__icontains=search.strip()) | Q(full_name__icontains=search.strip()) | Q(category__icontains=search.strip()) | Q(message__icontains=search.strip())
            try:
                q |= Q(id=int(search.strip()))
            except (ValueError, TypeError):
                pass
            queryset = queryset.filter(q)

        if status_filter and status_filter.strip() and status_filter != 'all':
            queryset = queryset.filter(status__iexact=status_filter.strip())

        if priority_filter and priority_filter.strip() and priority_filter != 'all':
            queryset = queryset.filter(priority__iexact=priority_filter.strip())

        return queryset.order_by('-created_at')

    def perform_update(self, serializer):
        previous_status = (serializer.instance.status or '').strip().lower()
        ticket = serializer.save()
        current_status = (ticket.status or '').strip().lower()

        if previous_status != 'resolved' and current_status == 'resolved':
            self._send_resolution_email(ticket)

    @action(detail=True, methods=['post'], url_path='reply')
    def reply(self, request, pk=None):
        ticket = self.get_object()
        message = (request.data.get('message') or '').strip()
        if not message:
            return Response({'error': 'Reply message is required.'}, status=status.HTTP_400_BAD_REQUEST)

        reply_obj = TicketReply.objects.create(
            ticket=ticket,
            sender_name=request.user.full_name or request.user.email or 'Super Admin',
            sender_role=request.user.role or 'super_admin',
            message=message,
        )
        ticket.admin_reply = message
        ticket.save(update_fields=['admin_reply', 'updated_at'])

        return Response(TicketReplySerializer(reply_obj).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        ticket = self.get_object()
        new_status = (request.data.get('status') or '').strip()
        valid_statuses = ['Open', 'In Progress', 'Resolved', 'Closed']
        if new_status not in valid_statuses:
            return Response({'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}, status=status.HTTP_400_BAD_REQUEST)

        previous_status = (ticket.status or '').strip().lower()
        ticket.status = new_status
        ticket.save(update_fields=['status', 'updated_at'])

        if previous_status != 'resolved' and new_status.lower() == 'resolved':
            self._send_resolution_email(ticket)

        return Response(self.get_serializer(ticket).data, status=status.HTTP_200_OK)

    def _send_resolution_email(self, ticket):
        recipient = (ticket.email or '').strip()
        if not recipient:
            return

        from_email = getattr(settings, 'EMAIL_HOST_USER', None)
        if not from_email:
            logger.warning("Support ticket email skipped because EMAIL_HOST_USER is not configured.")
            return

        organization_name = ticket.organization.name if ticket.organization else 'our team'
        reply_text = (ticket.admin_reply or '').strip()
        subject = f"Your Support Ticket Has Been Resolved - TKT-{ticket.id}"
        message = (
            f"Hello {ticket.full_name},\n\n"
            f"Your support ticket has been resolved by the admin team.\n\n"
            f"Ticket ID: TKT-{ticket.id}\n"
            f"Category: {ticket.category}\n"
            f"Priority: {ticket.priority}\n"
            f"Status: {ticket.status}\n\n"
            f"Admin Response:\n{reply_text or 'Your issue has been reviewed and resolved.'}\n\n"
            f"Thank you,\n"
            f"{organization_name}"
        )

        try:
            send_mail(
                subject=subject,
                message=message,
                from_email=from_email,
                recipient_list=[recipient],
                fail_silently=False,
            )
        except Exception:
            logger.exception("Failed to send support ticket resolution email for ticket_id=%s", ticket.id)


class HRChecklistViewSet(viewsets.ModelViewSet):
    queryset = HRChecklist.objects.all()
    serializer_class = HRChecklistSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        org_id = self.request.query_params.get('organization', None)
        emp_code = self.request.query_params.get('emp_code', None)
        
        queryset = self.queryset
        
        if org_id and org_id.strip() and org_id != 'undefined':
            try:
                queryset = queryset.filter(organization_id=org_id)
            except (ValueError, TypeError):
                return self.queryset.none()
        
        if emp_code:
            queryset = queryset.filter(emp_code=emp_code)
            
        return queryset.order_by('-updated_at')

    def create(self, request, *args, **kwargs):
        org_id = request.data.get('organization')
        emp_code = request.data.get('emp_code')

        if org_id and emp_code:
            existing = HRChecklist.objects.filter(organization_id=org_id, emp_code=emp_code).first()
            if existing:
                serializer = self.get_serializer(existing, data=request.data, partial=False)
                serializer.is_valid(raise_exception=True)
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)

        return super().create(request, *args, **kwargs)


class RegisterView(APIView):
    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            self._send_registration_emails(user)
            return Response({"message": "Registration Successful!"}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def _send_registration_emails(self, user):
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', None) or getattr(settings, 'EMAIL_HOST_USER', None)
        if not from_email:
            logger.warning("Registration emails skipped because EMAIL_HOST_USER is not configured.")
            return

        organization = user.organization
        organization_name = organization.name if organization else 'your company'
        admin_name = (user.full_name or user.email or 'User').strip()
        client_email = (user.email or '').strip()
        admin_email = (getattr(settings, 'REGISTRATION_ADMIN_EMAIL', None) or '').strip()

        if client_email:
            client_message = (
                f"Hello {admin_name},\n\n"
                f"Thank you for registering {organization_name} with Mahima HR Consultancy.\n"
                f"Your account has been created successfully.\n\n"
                f"Login Email: {client_email}\n\n"
                f"You can now sign in to your dashboard and start using the HRM system.\n\n"
                f"Regards,\n"
                f"Mahima HR Consultancy"
            )
            try:
                send_mail(
                    subject="Registration Successful - Mahima HR Consultancy",
                    message=client_message,
                    from_email=from_email,
                    recipient_list=[client_email],
                    fail_silently=False,
                )
            except Exception:
                logger.exception("Failed to send registration welcome email to %s", client_email)

        if admin_email:
            admin_message = (
                f"A new client has registered on Mahima HR Consultancy HRM.\n\n"
                f"Client/Admin Name: {admin_name}\n"
                f"Company Name: {organization_name}\n"
                f"Business Type: {organization.business_type if organization else '-'}\n"
                f"Email: {client_email or '-'}\n"
                f"Mobile: {organization.mobile if organization else '-'}\n"
                f"Address: {organization.address if organization and organization.address else '-'}\n"
                f"Registered At: {timezone.localtime(timezone.now()).strftime('%d-%m-%Y %I:%M %p')}"
            )
            try:
                send_mail(
                    subject=f"New Client Registration - {organization_name}",
                    message=admin_message,
                    from_email=from_email,
                    recipient_list=[admin_email],
                    fail_silently=False,
                )
            except Exception:
                logger.exception("Failed to send registration admin email to %s", admin_email)

def hello_api(request):
    return JsonResponse({"message": "Hello from Django!"})

class LoginView(APIView):
    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')

        if not email or not password:
            return Response(
                {"error": "Email and password are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        
        # Determine username from email if possible
        username_to_use = email
        try:
            user_obj = CustomUser.objects.filter(email=email).first()
            if not user_obj:
                # More helpful than a generic "Invalid Credentials" during local usage.
                return Response(
                    {"error": "User with this email does not exist"},
                    status=status.HTTP_404_NOT_FOUND,
                )

            username_to_use = user_obj.username
        except Exception:
            logger.exception("Error finding user by email during login lookup.")

        # Check if user is approved
        if not user_obj.is_approved and user_obj.role != 'super_admin':
            return Response(
                {"error": "Your account is pending approval by super admin"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Authenticate
        user = authenticate(username=username_to_use, password=password)
        
        if user:
            # --- RENDER FIX: Auto-Link fallback ---
            # If user has no organization linked, link them to the default one (ID: 1)
            if not user.organization:
                # Get or create the default organization
                org, created = Organization.objects.get_or_create(
                    id=1,
                    defaults={
                        'name': 'Main Organization',
                        'business_type': 'Consultancy',
                        'email': 'admin@mhc.com',
                        'mobile': '0000000000'
                    }
                )
                user.organization = org
                user.save()

            refresh = RefreshToken.for_user(user)
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    'email': user.email,
                    'name': user.full_name,
                    'organizationId': user.organization.id if user.organization else None,
                    'organizationName': user.organization.name if user.organization else None,
                    'organizationAddress': user.organization.address if user.organization else None,
                    'role': user.role
                }
            })

        # If the email exists but auth failed, give a targeted message.
        try:
            if not user_obj.is_active:
                return Response({"error": "Account is disabled"}, status=status.HTTP_401_UNAUTHORIZED)
            if user_obj.check_password(password) is False:
                return Response({"error": "Invalid password"}, status=status.HTTP_401_UNAUTHORIZED)
        except Exception:
            pass

        return Response({"error": "Invalid Credentials"}, status=status.HTTP_401_UNAUTHORIZED)

# OTP Views
class RequestPasswordResetOTP(APIView):
    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({"error": "Email is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Use filter().first() instead of get() to avoid MultipleObjectsReturned error
        user = CustomUser.objects.filter(email=email).first()
        if not user:
            # Check Employee if needed, but usually login is for CustomUser (Admin). 
            # If employees can also login, check Employee model too.
            # For now, we assume only Admins login.
            return Response({"error": "User with this email does not exist"}, status=status.HTTP_404_NOT_FOUND)

        # Generate 6-digit OTP
        otp = str(random.randint(100000, 999999))
        
        # Save or Update OTP
        obj, created = PasswordResetOTP.objects.update_or_create(
            email=email,
            defaults={'otp': otp, 'created_at': timezone.now()}
        )
        
        # Send Email
        try:
            send_mail(
                subject="Password Reset OTP - MHC HRM",
                message=f"Your OTP for password reset is: {otp}\n\nThis OTP is valid for 10 minutes.",
                from_email=settings.EMAIL_HOST_USER,
                recipient_list=[email],
                fail_silently=False,
            )
            return Response({"message": "OTP sent to your email address."}, status=status.HTTP_200_OK)
        except Exception:
            logger.exception("Error sending password reset OTP email to %s", email)
            return Response({"error": "Failed to send email. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ResetPasswordWithOTP(APIView):
    def post(self, request):
        email = request.data.get('email')
        otp = request.data.get('otp')
        new_password = request.data.get('new_password')
        
        if not email or not otp or not new_password:
            return Response({"error": "Email, OTP, and New Password are required"}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            reset_entry = PasswordResetOTP.objects.get(email=email)
        except PasswordResetOTP.DoesNotExist:
            return Response({"error": "Invalid OTP request"}, status=status.HTTP_400_BAD_REQUEST)
            
        # Check OTP match
        if reset_entry.otp != otp:
             return Response({"error": "Invalid OTP"}, status=status.HTTP_400_BAD_REQUEST)
             
        # Check Expiration (e.g., 10 mins)
        if timezone.now() > reset_entry.created_at + timedelta(minutes=10):
            return Response({"error": "OTP has expired"}, status=status.HTTP_400_BAD_REQUEST)
            
        # Reset Password
        try:
            user = CustomUser.objects.get(email=email)
            user.set_password(new_password)
            user.save()
            
            # Delete OTP after successful reset
            reset_entry.delete()
            
            return Response({"message": "Password reset successful! You can now login."}, status=status.HTTP_200_OK)
        except CustomUser.DoesNotExist:
             return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)


class UpdateAdminProfile(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        user = request.user
        
        # 1. Update Email / Username
        new_email = request.data.get('email')
        if new_email and new_email != user.email:
            if CustomUser.objects.filter(email=new_email).exists():
                return Response({"error": "This email is already taken."}, status=status.HTTP_400_BAD_REQUEST)
            user.email = new_email
            user.username = new_email # Since we use email as username
            user.save()

        # 2. Update Password
        new_password = request.data.get('new_password')
        if new_password:
            user.set_password(new_password)
            user.save()
            
        return Response({"message": "Profile updated successfully! If you changed your password or email, please login again."}, status=status.HTTP_200_OK)

class SuperAdminDashboardStats(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from django.db.models import Count, Q
        from django.utils import timezone
        from datetime import timedelta

        # Statistics Cards
        total_companies = Organization.objects.count()
        active_companies = Organization.objects.filter(
            customuser__role='company_admin',
            customuser__is_approved=True,
            customuser__is_active=True
        ).distinct().count()
        pending_companies = Organization.objects.filter(
            customuser__role='company_admin',
            customuser__is_approved=False,
            customuser__is_active=True
        ).distinct().count()
        inactive_companies = max(0, total_companies - active_companies - pending_companies)

        total_employees = Employee.objects.count()
        active_users = CustomUser.objects.filter(is_active=True).count()

        # Recent Companies (last 5)
        recent_companies = Organization.objects.order_by('-created_at')[:20]
        recent_companies_data = [
            {
                "id": org.id,
                "name": org.name,
                "email": org.email,
                "created_at": org.created_at.isoformat()
            }
            for org in recent_companies
        ]

        # Top Companies by Employees (top 5)
        top_companies = Organization.objects.annotate(
            employee_count=Count('employees')
        ).order_by('-employee_count')[:5]
        top_companies_data = [
            {
                "id": org.id,
                "name": org.name,
                "employee_count": org.employee_count
            }
            for org in top_companies
        ]

        # New Employees per month (last 6 months)
        now = timezone.now()
        months = []
        new_employees_data = []
        for i in range(5, -1, -1):
            month_start = (now - timedelta(days=i*30)).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(seconds=1)
            months.append(month_start.strftime('%b'))
            count = Employee.objects.filter(
                Q(joining_date__gte=month_start) & Q(joining_date__lte=month_end)
            ).count()
            new_employees_data.append(count)

        latest_employee = Employee.objects.exclude(joining_date__isnull=True).order_by('-joining_date').first()
        latest_org = Organization.objects.exclude(created_at__isnull=True).order_by('-created_at').first()
        latest_ticket = SupportTicket.objects.exclude(created_at__isnull=True).order_by('-created_at').first()
        latest_report_date = now

        recent_reports_data = [
            {
                "id": "emp-count",
                "name": "Employee Count Report",
                "icon": "bi-people",
                "color": "primary",
                "date": (latest_employee.joining_date if latest_employee else latest_report_date).isoformat()
            },
            {
                "id": "company-activity",
                "name": "Company Activity Report",
                "icon": "bi-building",
                "color": "success",
                "date": (latest_org.created_at if latest_org else latest_report_date).isoformat()
            },
            {
                "id": "attendance-summary",
                "name": "Attendance Summary",
                "icon": "bi-calendar-check",
                "color": "info",
                "date": (latest_employee.joining_date if latest_employee else latest_report_date).isoformat()
            },
            {
                "id": "support-tickets",
                "name": "Support Tickets Overview",
                "icon": "bi-ticket",
                "color": "warning",
                "date": (latest_ticket.created_at if latest_ticket else latest_report_date).isoformat()
            },
            {
                "id": "payroll-overview",
                "name": "Payroll Overview",
                "icon": "bi-cash",
                "color": "danger",
                "date": (latest_employee.joining_date if latest_employee else latest_report_date).isoformat()
            }
        ]

        return Response({
            "statistics": {
                "total_companies": total_companies,
                "active_companies": active_companies,
                "inactive_companies": inactive_companies,
                "pending_companies": pending_companies,
                "total_employees": total_employees,
                "active_users": active_users
            },
            "recent_companies": recent_companies_data,
            "top_companies": top_companies_data,
            "monthly_new_employees": {
                "labels": months,
                "data": new_employees_data
            },
            "recent_reports": recent_reports_data
        })

class ListPendingApprovalsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != 'super_admin':
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        pending_users = CustomUser.objects.filter(
            role='company_admin',
            is_approved=False
        ).select_related('organization')

        # Modify response to include organization details
        pending_data = []
        for user in pending_users:
            pending_data.append({
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name,
                "organization": {
                    "id": user.organization.id if user.organization else None,
                    "name": user.organization.name if user.organization else None,
                    "email": user.organization.email if user.organization else None,
                    "mobile": user.organization.mobile if user.organization else None
                },
                "date_joined": user.date_joined.isoformat()
            })

        return Response(pending_data)

class ApproveUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, user_id):
        if request.user.role != 'super_admin':
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = CustomUser.objects.get(id=user_id, role='company_admin')
            user.is_approved = True
            user.save()

            # Send approval email
            try:
                send_mail(
                    subject="Your account has been approved - Mahima HR Consultancy",
                    message=f"Hello {user.full_name},\n\nYour account has been approved by the super admin. You can now log in to the dashboard.\n\nBest regards,\nMahima HR Consultancy Team",
                    from_email=settings.EMAIL_HOST_USER,
                    recipient_list=[user.email],
                    fail_silently=False
                )
            except Exception as e:
                logger.exception(f"Failed to send approval email to {user.email}: {e}")

            return Response({"message": "User approved successfully"}, status=status.HTTP_200_OK)
        except CustomUser.DoesNotExist:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)

class RejectUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, user_id):
        if request.user.role != 'super_admin':
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = CustomUser.objects.get(id=user_id, role='company_admin')
            user.is_active = False
            user.save()

            # Send rejection email
            try:
                send_mail(
                    subject="Your account has been rejected - Mahima HR Consultancy",
                    message=f"Hello {user.full_name},\n\nYour account has been rejected by the super admin. Please contact support for more details.\n\nBest regards,\nMahima HR Consultancy Team",
                    from_email=settings.EMAIL_HOST_USER,
                    recipient_list=[user.email],
                    fail_silently=False
                )
            except Exception as e:
                logger.exception(f"Failed to send rejection email to {user.email}: {e}")

            return Response({"message": "User rejected successfully"}, status=status.HTTP_200_OK)
        except CustomUser.DoesNotExist:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)


class DeleteCompanyAdminView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, user_id):
        if request.user.role != 'super_admin':
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)

        try:
            user = CustomUser.objects.get(id=user_id, role='company_admin')
        except CustomUser.DoesNotExist:
            return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)

        organization = user.organization
        user.delete()

        # Delete the organization if no other users reference it
        if organization and not CustomUser.objects.filter(organization=organization).exists():
            organization.delete()

        return Response({"message": "Company Admin deleted successfully"}, status=status.HTTP_200_OK)


class NotificationPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = NotificationPagination

    def get_queryset(self):
        queryset = self.queryset
        search = self.request.query_params.get('search', None)
        type_filter = self.request.query_params.get('type', None)
        unread_filter = self.request.query_params.get('unread', None)

        if search and search.strip():
            from django.db.models import Q
            q = Q(title__icontains=search.strip()) | Q(message__icontains=search.strip())
            queryset = queryset.filter(q)

        if type_filter and type_filter.strip() and type_filter != 'all':
            queryset = queryset.filter(notification_type__iexact=type_filter.strip())

        if unread_filter and unread_filter.strip() == 'true':
            queryset = queryset.filter(is_read=False)

        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='read')
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=['is_read'])
        return Response(self.get_serializer(notification).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        count = Notification.objects.filter(is_read=False).update(is_read=True)
        return Response({"message": f"{count} notifications marked as read"}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'], url_path='delete-all')
    def delete_all(self, request):
        count = Notification.objects.count()
        Notification.objects.all().delete()
        return Response({"message": f"{count} notifications deleted"}, status=status.HTTP_200_OK)


# Override FrontendAppView with robust asset-link normalization to avoid stale hashed static paths.


class PermissionViewSet(viewsets.ModelViewSet):
    queryset = Permission.objects.all()
    serializer_class = PermissionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.order_by('name')


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.prefetch_related('permissions').order_by('name')

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        roles_data = []
        for role in queryset:
            roles_data.append(RoleSerializer(role).data)
        return Response(roles_data)

    def retrieve(self, request, *args, **kwargs):
        role = self.get_object()
        return Response(RoleSerializer(role).data)

    def destroy(self, request, *args, **kwargs):
        role = self.get_object()
        if role.is_default:
            return Response(
                {"error": "Cannot delete a default role."},
                status=status.HTTP_400_BAD_REQUEST
            )
        if CustomUser.objects.filter(role=role.name).exists():
            return Response(
                {"error": "Cannot delete a role that is assigned to users."},
                status=status.HTTP_400_BAD_REQUEST
            )
        role.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class FrontendAppView(APIView):
    def _get_latest_asset_name(self, assets_dir, prefix, extension):
        try:
            files = [
                name for name in os.listdir(assets_dir)
                if name.startswith(prefix) and name.endswith(extension)
            ]
        except Exception:
            return None

        if not files:
            return None

        files.sort(key=lambda name: os.path.getmtime(os.path.join(assets_dir, name)), reverse=True)
        return files[0]

    def _normalize_index_html(self, html, dist_dir):
        assets_dir = os.path.join(dist_dir, 'assets')
        latest_js = self._get_latest_asset_name(assets_dir, 'index-', '.js')
        latest_css = self._get_latest_asset_name(assets_dir, 'index-', '.css')

        if latest_js:
            html = re.sub(r'/(?:static/)?assets/index(?:\.es)?-[^"\']+\.js', f'/assets/{latest_js}', html)
        if latest_css:
            html = re.sub(r'/(?:static/)?assets/index-[^"\']+\.css', f'/assets/{latest_css}', html)

        return html.replace('/static/img/', '/img/')

    def get(self, request):
        root = str(settings.BASE_DIR.parent)
        dist_dir = os.path.join(root, 'frontend', 'hr-consultancy-react', 'dist')
        index_path = os.path.join(dist_dir, 'index.html')

        if os.path.exists(index_path):
            try:
                with open(index_path, encoding='utf-8') as f:
                    html = self._normalize_index_html(f.read(), dist_dir)
                    response = HttpResponse(html, content_type='text/html')
                    response['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
                    response['Pragma'] = 'no-cache'
                    response['Expires'] = '0'
                    return response
            except Exception as e:
                return HttpResponse(f"Error reading index.html: {str(e)}", status=500)

        debug_info = f"<h1>index.html not found</h1><p>Checked path: {index_path}</p>"
        debug_info += f"<p>BASE_DIR: {settings.BASE_DIR}</p>"
        frontend_path = os.path.join(root, 'frontend', 'hr-consultancy-react')
        if os.path.exists(frontend_path):
            debug_info += f"<p>Frontend folder contents: {os.listdir(frontend_path)}</p>"
            if os.path.exists(dist_dir):
                debug_info += f"<p>Dist folder contents: {os.listdir(dist_dir)}</p>"
            else:
                debug_info += "<p>Dist folder DOES NOT EXIST</p>"
        else:
            debug_info += f"<p>Frontend folder DOES NOT EXIST at {frontend_path}</p>"
            debug_info += f"<p>Root contents: {os.listdir(root)}</p>"

        return HttpResponse(debug_info, status=404)
