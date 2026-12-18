from django.db import models
from django.contrib.auth.models import AbstractUser

# 1. Organization Model - Registration Page ka Company data save karega
class Organization(models.Model):
    name = models.CharField(max_length=255) # Company Name
    business_type = models.CharField(max_length=255) # Business Type
    email = models.EmailField(unique=True) # Company Email
    mobile = models.CharField(max_length=20) # Mobile Number
    esic_code = models.CharField(max_length=50, null=True, blank=True) # Employer Code No.
    attendance_email_notifications = models.BooleanField(default=False)
    address = models.TextField(null=True, blank=True) # Full Company Address
    logo = models.ImageField(upload_to='company_logos/', null=True, blank=True) # Company Logo
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

# 2. Custom User Model - Owner/Admin ke login aur details ke liye
class CustomUser(AbstractUser):
    ROLE_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('company_admin', 'Company Admin'),
    ]
    # Har Admin ek Organization (Company) se juda hoga
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, null=True, blank=True)
    full_name = models.CharField(max_length=255) # Owner / admin Name
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='company_admin')
    is_approved = models.BooleanField(default=False)

    def __str__(self):
        return self.username

# 3. Employee Model - Staff management ke liye
class Employee(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='employees')
    emp_id = models.CharField(max_length=50) # Staff ID (EMP001)
    name = models.CharField(max_length=100)
    surname = models.CharField(max_length=100, null=True, blank=True) # Added Surname
    email = models.EmailField(null=True, blank=True)
    role = models.CharField(max_length=100) # Designation
    status = models.CharField(max_length=20, default='Active')

    # Personal Details
    father_name = models.CharField(max_length=255, null=True, blank=True)
    gender = models.CharField(max_length=20, null=True, blank=True)
    marital_status = models.CharField(max_length=20, null=True, blank=True)
    religion = models.CharField(max_length=50, null=True, blank=True)
    dob = models.DateField(null=True, blank=True)
    phone = models.CharField(max_length=15, null=True, blank=True)
    photo = models.ImageField(upload_to='employee_photos/', null=True, blank=True)

    # Job & Deployment Details
    department = models.CharField(max_length=100, null=True, blank=True)
    joining_date = models.DateField(null=True, blank=True)
    branch = models.CharField(max_length=100, null=True, blank=True)
    location = models.CharField(max_length=255, null=True, blank=True)
    shift = models.CharField(max_length=50, null=True, blank=True)
    employer_code = models.CharField(max_length=50, null=True, blank=True) # Specific Employer Code for this employee
    shift_from = models.TimeField(null=True, blank=True)
    shift_to = models.TimeField(null=True, blank=True)
    lunch_start = models.TimeField(null=True, blank=True)
    lunch_end = models.TimeField(null=True, blank=True)

    # Identity & Bank Details
    aadhar_no = models.CharField(max_length=20, null=True, blank=True)
    pan_no = models.CharField(max_length=20, null=True, blank=True)
    uan_no = models.CharField(max_length=50, null=True, blank=True)
    esic_no = models.CharField(max_length=50, null=True, blank=True)
    esic_branch_office = models.CharField(max_length=100, null=True, blank=True) # Added for Form 1
    esi_dispensary = models.CharField(max_length=100, null=True, blank=True) # Added for Form 1
    previous_esic_no = models.CharField(max_length=50, null=True, blank=True) # Added field
    previous_employer_name_address = models.TextField(null=True, blank=True) # Added field for Form 1 (c)
    previous_employer_email = models.EmailField(null=True, blank=True) # Added field for Form 1 e-mail address
    pf_details = models.TextField(null=True, blank=True)
    bank_name = models.CharField(max_length=255, null=True, blank=True)
    account_no = models.CharField(max_length=50, null=True, blank=True)
    ifsc_code = models.CharField(max_length=20, null=True, blank=True)

    # Address Details
    present_address = models.TextField(null=True, blank=True)
    permanent_address = models.TextField(null=True, blank=True)
    village = models.CharField(max_length=100, null=True, blank=True)
    post_office = models.CharField(max_length=100, null=True, blank=True)
    thana = models.CharField(max_length=100, null=True, blank=True)
    sub_division = models.CharField(max_length=100, null=True, blank=True)
    state = models.CharField(max_length=100, null=True, blank=True)
    district = models.CharField(max_length=100, null=True, blank=True)
    pincode = models.CharField(max_length=10, null=True, blank=True)
    permanent_pincode = models.CharField(max_length=10, null=True, blank=True) # Added for separate permanent address pin

    # Education & Experience
    educational_qualification = models.TextField(null=True, blank=True)
    work_experience = models.TextField(null=True, blank=True)

    # Previous Employment Details (For Form 11 & Other EPF/EPS Documents)
    prev_company_name = models.CharField(max_length=255, null=True, blank=True)
    prev_pf_account = models.CharField(max_length=100, null=True, blank=True)
    prev_exit_date = models.CharField(max_length=50, null=True, blank=True)  # DD/MM/YYYY format
    prior_company_name = models.CharField(max_length=255, null=True, blank=True)
    prior_pf_account = models.CharField(max_length=100, null=True, blank=True)
    prior_from_date = models.CharField(max_length=50, null=True, blank=True)  # DD/MM/YYYY format
    prior_to_date = models.CharField(max_length=50, null=True, blank=True)  # DD/MM/YYYY format
    
    # Pension Fund Details (For Form 11)
    pension_from_date = models.CharField(max_length=50, null=True, blank=True)  # DD/MM/YYYY format
    pension_to_date = models.CharField(max_length=50, null=True, blank=True)  # DD/MM/YYYY format
    
    # Form 11 Declaration Fields (PF/Pension Status)
    has_withdrawn_pf = models.BooleanField(default=False)  # (c) Withdrawn PF/Pension Fund
    has_drawn_pension_benefits = models.BooleanField(default=False)  # (d) Drawn Pension Scheme benefits
    has_been_pf_member = models.BooleanField(default=False)  # (e) Ever been a member of PF/Pension Fund

    # Nomination Details (Form 2)
    nominee_name = models.CharField(max_length=255, null=True, blank=True)
    nominee_relation = models.CharField(max_length=100, null=True, blank=True)
    nominee_dob = models.CharField(max_length=50, null=True, blank=True)  # DD/MM/YYYY or YYYY-MM-DD

    nominee_address = models.TextField(null=True, blank=True)

    # Gratuity Nominee 1 (Form F)
    gratuity_nominee1_name = models.CharField(max_length=255, null=True, blank=True)
    gratuity_nominee1_relation = models.CharField(max_length=100, null=True, blank=True)
    gratuity_nominee1_age = models.CharField(max_length=20, null=True, blank=True)
    gratuity_nominee1_share = models.CharField(max_length=20, null=True, blank=True)

    # Gratuity Nominee 2 (Form F)
    gratuity_nominee2_name = models.CharField(max_length=255, null=True, blank=True)
    gratuity_nominee2_relation = models.CharField(max_length=100, null=True, blank=True)
    gratuity_nominee2_age = models.CharField(max_length=20, null=True, blank=True)
    gratuity_nominee2_share = models.CharField(max_length=20, null=True, blank=True)

    # Witnesses (Form F & others)
    witness1_name = models.CharField(max_length=255, null=True, blank=True) # Name & Address combined or separate? Usually explicit
    witness1_address = models.TextField(null=True, blank=True)
    witness2_name = models.CharField(max_length=255, null=True, blank=True)
    witness2_address = models.TextField(null=True, blank=True)

    # Background / Questionnaire
    related_company_employment = models.TextField(null=True, blank=True)
    criminal_case = models.TextField(null=True, blank=True)
    misconduct_discharge = models.TextField(null=True, blank=True)
    strike_participation = models.TextField(null=True, blank=True)

    # References / Previous Employers
    prev_emp1_address = models.TextField(null=True, blank=True)
    prev_emp1_contact = models.CharField(max_length=100, null=True, blank=True)
    prev_emp1_known_person = models.CharField(max_length=255, null=True, blank=True)
    prev_emp2_address = models.TextField(null=True, blank=True)
    prev_emp2_contact = models.CharField(max_length=100, null=True, blank=True)
    prev_emp2_known_person = models.CharField(max_length=255, null=True, blank=True)

    # Family Details (For ESI Form 1)
    # Member 1
    fam_mem1_name = models.CharField(max_length=255, null=True, blank=True)
    fam_mem1_dob = models.DateField(null=True, blank=True)
    fam_mem1_relation = models.CharField(max_length=100, null=True, blank=True)
    fam_mem1_residing = models.CharField(max_length=10, default='Yes')
    fam_mem1_town = models.CharField(max_length=100, null=True, blank=True)
    fam_mem1_state = models.CharField(max_length=100, null=True, blank=True)

    # Member 2
    fam_mem2_name = models.CharField(max_length=255, null=True, blank=True)
    fam_mem2_dob = models.DateField(null=True, blank=True)
    fam_mem2_relation = models.CharField(max_length=100, null=True, blank=True)
    fam_mem2_residing = models.CharField(max_length=10, default='Yes')
    fam_mem2_town = models.CharField(max_length=100, null=True, blank=True)
    fam_mem2_state = models.CharField(max_length=100, null=True, blank=True)

    # Member 3
    fam_mem3_name = models.CharField(max_length=255, null=True, blank=True)
    fam_mem3_dob = models.DateField(null=True, blank=True)
    fam_mem3_relation = models.CharField(max_length=100, null=True, blank=True)
    fam_mem3_residing = models.CharField(max_length=10, default='Yes')
    fam_mem3_town = models.CharField(max_length=100, null=True, blank=True)
    fam_mem3_state = models.CharField(max_length=100, null=True, blank=True)

    # Member 4
    fam_mem4_name = models.CharField(max_length=255, null=True, blank=True)
    fam_mem4_dob = models.DateField(null=True, blank=True)
    fam_mem4_relation = models.CharField(max_length=100, null=True, blank=True)
    fam_mem4_residing = models.CharField(max_length=10, default='Yes')
    fam_mem4_town = models.CharField(max_length=100, null=True, blank=True)
    fam_mem4_state = models.CharField(max_length=100, null=True, blank=True)

    # Salary Structure
    basic_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    hra = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    conv_allow = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    other_allow = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    medical_allow = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    medical_allow_label = models.CharField(max_length=100, default='Medical', null=True, blank=True)
    gross_salary = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    exit_reason = models.TextField(null=True, blank=True)

    class Meta:
        unique_together = ('organization', 'emp_id') # Ek company mein same ID nahi ho sakti

    def __str__(self):
        return f"{self.name} ({self.organization.name})"

# 4. Appointment Letter Model - Generated letters ki history ke liye
class AppointmentLetter(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='appointment_letters')
    emp_code = models.CharField(max_length=50, null=True, blank=True) # E0001, E0002

    
    # Personal Information
    applicant_name = models.CharField(max_length=255)
    father_husband_name = models.CharField(max_length=255)
    date_of_birth = models.DateField()
    permanent_address = models.TextField()
    temporary_address = models.TextField(null=True, blank=True)
    photo = models.ImageField(upload_to='appointment_photos/', null=True, blank=True)
    
    # Educational & Work
    educational_qualification = models.TextField(null=True, blank=True)
    work_experience = models.TextField(null=True, blank=True)
    
    # Questionnaire
    esi_insurance = models.CharField(max_length=20, null=True, blank=True)
    esi_number = models.CharField(max_length=100, null=True, blank=True)
    provident_fund = models.CharField(max_length=20, null=True, blank=True)
    pf_number = models.CharField(max_length=100, null=True, blank=True)
    pf_details = models.TextField(null=True, blank=True)
    related_company_employment = models.TextField(null=True, blank=True)
    criminal_case = models.TextField(null=True, blank=True)
    misconduct_discharge = models.TextField(null=True, blank=True)
    strike_participation = models.TextField(null=True, blank=True)
    recruited_by_known_person = models.CharField(max_length=20, null=True, blank=True)
    known_person_name = models.CharField(max_length=255, null=True, blank=True)
    
    # References
    previous_employer1_address = models.TextField(null=True, blank=True)
    previous_employer1_contact = models.CharField(max_length=100, null=True, blank=True)
    previous_employer1_known_person = models.CharField(max_length=255, null=True, blank=True)
    previous_employer2_address = models.TextField(null=True, blank=True)
    previous_employer2_contact = models.CharField(max_length=100, null=True, blank=True)
    previous_employer2_known_person = models.CharField(max_length=255, null=True, blank=True)
    
    # Declaration
    declaration_date = models.DateField()
    signature = models.CharField(max_length=255, null=True, blank=True)
    
    # Meta Info
    status = models.CharField(max_length=20, default='Sent') # Draft, Sent
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.applicant_name} ({self.organization.name})"


# 5. Support Ticket Model - Help Desk Support ke liye
class SupportTicket(models.Model):
    STATUS_CHOICES = [
        ('Open', 'Open'),
        ('In Progress', 'In Progress'),
        ('Resolved', 'Resolved'),
        ('Closed', 'Closed'),
    ]
    PRIORITY_CHOICES = [
        ('Low', 'Low'),
        ('Normal', 'Normal'),
        ('Medium', 'Medium'),
        ('High', 'High'),
        ('Urgent', 'Urgent'),
    ]

    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='support_tickets', null=True, blank=True)
    subject = models.CharField(max_length=255, null=True, blank=True)
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    category = models.CharField(max_length=100)
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='Normal')
    message = models.TextField()
    admin_reply = models.TextField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Open')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"TKT-{self.id} - {self.subject or self.category}"


# 5b. Ticket Reply Model - Support conversation thread ke liye
class TicketReply(models.Model):
    ticket = models.ForeignKey(SupportTicket, on_delete=models.CASCADE, related_name='replies')
    sender_name = models.CharField(max_length=255)
    sender_role = models.CharField(max_length=50, default='super_admin')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Reply by {self.sender_name} on TKT-{self.ticket.id}"

# 6. Attendance Model - Daily attendance tracking ke liye
class Attendance(models.Model):
    STATUS_CHOICES = [
        ('Present', 'Present'),
        ('Absent', 'Absent'),
        ('Late', 'Late'),
        ('Earn Leave', 'Earn Leave'),
        ('Sick Leave', 'Sick Leave'),
        ('Casual Leave', 'Casual Leave'),
        ('Half Day', 'Half Day'),
        ('Pending Approval', 'Pending Approval'),
    ]

    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='attendances')
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendances', null=True, blank=True)
    
    # Redundant fields for easy display and fallback
    emp_id = models.CharField(max_length=50, null=True, blank=True)
    name = models.CharField(max_length=255, null=True, blank=True)
    email = models.EmailField(null=True, blank=True)
    
    date = models.DateField()
    time_in = models.CharField(max_length=50, null=True, blank=True)
    time_out = models.CharField(max_length=50, default='-')
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='Present')
    admin_action = models.CharField(max_length=100, default='System')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('organization', 'employee', 'date')
        # Also handle cases where employee might be null but emp_id is used
        # For simplicity, we'll keep the meta unique_together as is for now.

    def __str__(self):
        return f"{self.name} - {self.date} ({self.status})"

# 7. Password Reset OTP Model - Forgot Password ke liye
class PasswordResetOTP(models.Model):
    email = models.EmailField(unique=True)
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.email} - {self.otp}"

# 8. HR Checklist Model - Employee document checklist history ke liye
class HRChecklist(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='hr_checklists')
    emp_code = models.CharField(max_length=50)
    emp_name = models.CharField(max_length=255)

    # 18 Checklist items
    d1  = models.BooleanField(default=False)  # Application Form
    d2  = models.BooleanField(default=False)  # Appointment Letter
    d3  = models.BooleanField(default=False)  # Personal Record of Employment
    d4  = models.BooleanField(default=False)  # Handbook of Employees
    d5  = models.BooleanField(default=False)  # Salary Structure of Employee
    d6  = models.BooleanField(default=False)  # Form "D"
    d7  = models.BooleanField(default=False)  # ESI Declaration
    d8  = models.BooleanField(default=False)  # PF Form 2 (Revised)
    d9  = models.BooleanField(default=False)  # Declaration Form (Gratuity)
    d10 = models.BooleanField(default=False)  # Form 11 (Revised)
    d11 = models.BooleanField(default=False)  # Copy of Identity Card
    d12 = models.BooleanField(default=False)  # Copy of ESI Card
    d13 = models.BooleanField(default=False)  # Employee Training Register
    d14 = models.BooleanField(default=False)  # CT-PAT Training
    d15 = models.BooleanField(default=False)  # Background Checking Report
    d16 = models.BooleanField(default=False)  # Confirmation Letter

    # Age Proof sub-items (d17)
    d17_drCertificate    = models.BooleanField(default=False)
    d17_panCard          = models.BooleanField(default=False)
    d17_voterCard        = models.BooleanField(default=False)
    d17_schoolCertificate = models.BooleanField(default=False)
    d17_aadharCard       = models.BooleanField(default=False)
    d17_dl               = models.BooleanField(default=False)

    d18 = models.BooleanField(default=False)  # Medical check-up

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('organization', 'emp_code')  # Ek org mein ek employee ki sirf ek checklist

    def __str__(self):
        return f"{self.emp_name} ({self.emp_code}) - {self.organization.name}"


class LandingPageContent(models.Model):
    navbar_logo = models.ImageField(upload_to='landing_page/', null=True, blank=True)
    hero_badge_text = models.CharField(max_length=255, blank=True, default='Premier HR Solutions')
    hero_title = models.CharField(max_length=255, blank=True, default='Mahima HR Consultancy')
    hero_highlight_text = models.CharField(
        max_length=255,
        blank=True,
        default='Premier Recruitment & Staffing Solutions'
    )
    hero_description = models.TextField(
        blank=True,
        default='Connecting top talent with leading companies. We provide expert recruitment, payroll, and attendance solutions tailored for businesses in Uttar Pradesh and beyond.'
    )
    hero_image = models.ImageField(upload_to='landing_page/', null=True, blank=True)
    interface_preview_label = models.CharField(max_length=255, blank=True, default='Interface Preview')
    interface_preview_title = models.CharField(max_length=255, blank=True, default='Designed for Simplicity & Power')
    interface_preview_subtitle = models.TextField(
        blank=True,
        default='Experience a clean, intuitive, and powerful dashboard that gives you complete control over your workforce management.'
    )
    interface_preview_image = models.ImageField(upload_to='landing_page/', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Landing Page Content'
        verbose_name_plural = 'Landing Page Content'

    def __str__(self):
        return 'Landing Page Content'


class Permission(models.Model):
    name = models.CharField(max_length=255)
    codename = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class Role(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, default='')
    is_default = models.BooleanField(default=False)
    permissions = models.ManyToManyField(Permission, blank=True, related_name='roles')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def user_count(self):
        return CustomUser.objects.filter(role=self.name).count()


class Notification(models.Model):
    TYPE_CHOICES = [
        ('Info', 'Info'),
        ('Success', 'Success'),
        ('Warning', 'Warning'),
        ('Error', 'Error'),
    ]
    RECIPIENT_CHOICES = [
        ('All Companies', 'All Companies'),
        ('Single Company', 'Single Company'),
    ]

    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='Info')
    recipient_type = models.CharField(max_length=20, choices=RECIPIENT_CHOICES, default='All Companies')
    company = models.ForeignKey(Organization, on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    is_read = models.BooleanField(default=False)
    created_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_notifications')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.notification_type})"
