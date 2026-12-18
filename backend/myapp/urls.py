from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import hello_api, RegisterView, EmployeeViewSet, OrganizationViewSet, AppointmentLetterViewSet, LoginView, SupportTicketViewSet, AttendanceViewSet, RequestPasswordResetOTP, ResetPasswordWithOTP, UpdateAdminProfile, HRChecklistViewSet, LandingPageContentView, ContactMessageView, SuperAdminDashboardStats, ListPendingApprovalsView, ApproveUserView, RejectUserView, DeleteCompanyAdminView, NotificationViewSet, PermissionViewSet, RoleViewSet
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

router = DefaultRouter()
router.register(r'employees', EmployeeViewSet)
router.register(r'organizations', OrganizationViewSet)
router.register(r'appointment-letters', AppointmentLetterViewSet)
router.register(r'support-tickets', SupportTicketViewSet)
router.register(r'attendance', AttendanceViewSet)
router.register(r'hr-checklists', HRChecklistViewSet)
router.register(r'super-admin/notifications', NotificationViewSet, basename='super-admin-notifications')
router.register(r'super-admin/roles', RoleViewSet, basename='super-admin-roles')
router.register(r'super-admin/permissions', PermissionViewSet, basename='super-admin-permissions')


urlpatterns = [
    path('', include(router.urls)),
    path('hello/', hello_api),
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    # Standard JWT views (optional if using custom LoginView)
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # Password Reset
    path('auth/request-reset-otp/', RequestPasswordResetOTP.as_view(), name='request-reset-otp'),
    path('auth/reset-password/', ResetPasswordWithOTP.as_view(), name='reset-password'),
    path('auth/update-profile/', UpdateAdminProfile.as_view(), name='update-profile'),
    path('landing-page-content/', LandingPageContentView.as_view(), name='landing-page-content'),
    path('contact-message/', ContactMessageView.as_view(), name='contact-message'),
    
    # Super Admin
    path('super-admin/dashboard-stats/', SuperAdminDashboardStats.as_view(), name='super-admin-dashboard-stats'),
    path('super-admin/pending-approvals/', ListPendingApprovalsView.as_view(), name='super-admin-pending-approvals'),
    path('super-admin/approve-user/<int:user_id>/', ApproveUserView.as_view(), name='super-admin-approve-user'),
    path('super-admin/reject-user/<int:user_id>/', RejectUserView.as_view(), name='super-admin-reject-user'),
    path('super-admin/delete-user/<int:user_id>/', DeleteCompanyAdminView.as_view(), name='super-admin-delete-user'),
]
