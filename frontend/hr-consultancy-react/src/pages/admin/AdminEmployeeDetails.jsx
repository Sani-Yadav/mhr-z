import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useEmployees } from '../../context/useEmployees';
import { Modal, Button, Form, Row, Col, Badge, ProgressBar } from 'react-bootstrap';
import * as XLSX from 'xlsx';
import '../../assets/css/AdminEmployeeDetails.css';
import { formatDateShort } from '../../utils/dateUtils';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'react-toastify';

const AdminEmployeeDetails = () => {
    const { employees, addEmployee, deleteEmployee, refreshEmployees } = useEmployees();
    const [showAddModal, setShowAddModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // --- Pagination State ---
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const initialFormState = {
        employeeCode: '', name: '', surname: '', fatherName: '', gender: '', maritalStatus: '', religion: '', dob: '', phone: '', email: '',
        role: '', department: '', joiningDate: '', branch: '', location: '', shift: '', shiftFrom: '', shiftTo: '',
        lunchStart: '', lunchEnd: '',
        employerCodeNo: '',
        previousEsicNo: '',
        previousEmployerNameAddress: '',
        previousEmployerEmail: '',
        aadhar: '', pan: '', uan: '', esicNo: '', esicBranchOffice: '', esiDispensary: '', pfDetails: '', bankName: '', accountNo: '', ifsc: '',
        presentAddress: '', permanentAddress: '', village: '', postOffice: '', thana: '', subDivision: '', state: '', district: '', pincode: '', permanentPincode: '',
        educationalQualification: '', workExperience: '',
        // Previous Employment Details (For Form 11)
        prevCompanyName: '', prevPFAccount: '', prevExitDate: '',
        priorCompanyName: '', priorPFAccount: '', priorFromDate: '', priorToDate: '',
        pensionFromDate: '', pensionToDate: '',
        // Form 11 Declaration Checkboxes
        hasWithdrawnPF: false, hasDrawnPensionBenefits: false, hasBeenPFMember: false,
        relatedCompanyEmployment: '', criminalCase: '', misconductDischarge: '', strikeParticipation: '',
        prevEmp1Address: '', prevEmp1Contact: '', prevEmp1KnownPerson: '',
        prevEmp2Address: '', prevEmp2Contact: '', prevEmp2KnownPerson: '',
        // Nomination Details (Form 2)
        nomineeName: '', nomineeRelation: '', nomineeDob: '', nomineeAddress: '',
        // Gratuity Nominees (Form F)
        gratuityNominee1Name: '', gratuityNominee1Relation: '', gratuityNominee1Age: '', gratuityNominee1Share: '',
        gratuityNominee2Name: '', gratuityNominee2Relation: '', gratuityNominee2Age: '', gratuityNominee2Share: '',
        // Witnesses
        witness1Name: '', witness1Address: '',
        witness2Name: '', witness2Address: '',
        // Family Details (Form 1)
        famMem1Name: '', famMem1Relation: '', famMem1Dob: '', famMem1Residing: 'Yes', famMem1Town: '', famMem1State: '',
        famMem2Name: '', famMem2Relation: '', famMem2Dob: '', famMem2Residing: 'Yes', famMem2Town: '', famMem2State: '',
        famMem3Name: '', famMem3Relation: '', famMem3Dob: '', famMem3Residing: 'Yes', famMem3Town: '', famMem3State: '',
        famMem4Name: '', famMem4Relation: '', famMem4Dob: '', famMem4Residing: 'Yes', famMem4Town: '', famMem4State: '',
        basicSalary: '', hra: '', convAllow: '', otherAllow: '', medicalAllow: '', medicalAllowLabel: 'Medical', grossSalary: '',
        exitReason: '',
    };

    const [formData, setFormData] = useState(initialFormState);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentEditId, setCurrentEditId] = useState(null);

    // Import Excel State
    const [showImportModal, setShowImportModal] = useState(false);
    const [importProgress, setImportProgress] = useState(0);
    const [isImporting, setIsImporting] = useState(false);

    const filteredEmployees = employees.filter(emp =>
        (emp.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.role || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.emp_id || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const departmentOptions = React.useMemo(() => {
        const defaultDepartments = [
            'Admin',
            'Accounts',
            'HR',
            'IT',
            'Operations',
            'Production',
            'Sales',
            'Security',
            'Housekeeping',
            'Maintenance'
        ];
        return [...new Set(
            [
                ...defaultDepartments,
                ...employees
                    .map(emp => (emp.department || '').trim())
                    .filter(Boolean)
            ]
        )].sort((a, b) => a.localeCompare(b));
    }, [employees]);

    // Reset pagination when searching
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    // --- Pagination Calculation ---
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedEmployees = filteredEmployees.slice(startIndex, startIndex + itemsPerPage);

    // Helper to format date for display (To DD/MM/YY)
    const formatDate = (dateStr) => {
        if (!dateStr || dateStr === 'undefined') return 'N/A';
        try {
            // Handle if it's already in DD/MM/YY or DD-MM-YY format
            if (/^\d{2}[-/]\d{2}[-/]\d{2,4}$/.test(dateStr)) {
                return dateStr.replace(/-/g, '/').replace(/\/\d{4}$/, (match) => '/' + match.slice(-2));
            }

            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return dateStr;
            const dd = String(date.getDate()).padStart(2, '0');
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const yy = String(date.getFullYear()).slice(-2);
            return `${dd}/${mm}/${yy}`;
        } catch {
            return dateStr;
        }
    };

    const parseFlexibleDate = (value) => {
        const raw = (value || '').toString().trim();
        if (!raw) return null;

        // Try DD/MM/YYYY or DD-MM-YYYY
        const dayFirst4 = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        if (dayFirst4) {
            const day = Number(dayFirst4[1]);
            const month = Number(dayFirst4[2]) - 1;
            const year = Number(dayFirst4[3]);
            return new Date(year, month, day);
        }

        // Try DD/MM/YY or DD-MM-YY
        const dayFirst2 = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2})$/);
        if (dayFirst2) {
            const day = Number(dayFirst2[1]);
            const month = Number(dayFirst2[2]) - 1;
            let year = Number(dayFirst2[3]);
            year += (year > 50 ? 1900 : 2000); // Simple pivot for 20xx
            return new Date(year, month, day);
        }

        const yearFirst = raw.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
        if (yearFirst) {
            const year = Number(yearFirst[1]);
            const month = Number(yearFirst[2]) - 1;
            const day = Number(yearFirst[3]);
            return new Date(year, month, day);
        }

        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) return null;
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    };

    // Normalize date input/output in DD/MM/YY while still sending ISO for DateField.
    const toDDMMYYYY = (value) => {
        const parsed = parseFlexibleDate(value);
        if (!parsed) return typeof value === 'string' ? value : '';
        const dd = String(parsed.getDate()).padStart(2, '0');
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        const yy = String(parsed.getFullYear()).slice(-2);
        return `${dd}/${mm}/${yy}`;
    };

    const toDDMMYYYYDashFromAny = (value) => {
        const parsed = parseFlexibleDate(value);
        if (!parsed) return typeof value === 'string' ? value : '';
        const dd = String(parsed.getDate()).padStart(2, '0');
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        const yy = String(parsed.getFullYear()).slice(-2);
        return `${dd}-${mm}-${yy}`;
    };

    const toISODateStringFromAny = (value) => {
        const parsed = parseFlexibleDate(value);
        if (!parsed) return '';
        const yyyy = parsed.getFullYear();
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        const dd = String(parsed.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    };

    const toDDMMYYYYDashStrict = (value) => {
        const parsed = parseFlexibleDate(value);
        if (!parsed) return '';
        const day = String(parsed.getDate()).padStart(2, '0');
        const month = String(parsed.getMonth() + 1).padStart(2, '0');
        const year = String(parsed.getFullYear()); // Keep 4 digits for storage/backend if needed, or YY if strictly following UI
        // For Form 11, it might expect 4 digits. Let's send 4 digits for "Strict" cases but allow 2-digit input.
        return `${day}-${month}-${year}`;
    };

    const toISODateString = (value) => {
        const parsed = parseFlexibleDate(value);
        if (!parsed) return '';
        const dd = String(parsed.getDate()).padStart(2, '0');
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        const yyyy = parsed.getFullYear();
        return `${yyyy}-${mm}-${dd}`;
    };

    // Helper to get timings for a selected shift
    const getShiftTimings = (shiftName) => {
        switch (shiftName) {
            case 'General':
                return { shiftFrom: '09:00', shiftTo: '17:30', lunchStart: '13:00', lunchEnd: '13:30' };
            case 'Shift A':
                return { shiftFrom: '06:00', shiftTo: '14:30', lunchStart: '10:00', lunchEnd: '10:15' };
            case 'Shift B':
                return { shiftFrom: '14:00', shiftTo: '22:00', lunchStart: '18:00', lunchEnd: '18:15' };
            case 'Shift C':
                return { shiftFrom: '22:00', shiftTo: '06:00', lunchStart: '02:00', lunchEnd: '02:15' };
            default:
                return { shiftFrom: '', shiftTo: '', lunchStart: '', lunchEnd: '' };
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => {
            let newData = { ...prev, [name]: value };

            // Auto-format dates for common fields
            if (['dob', 'nomineeDob', 'famMem1Dob', 'famMem2Dob', 'famMem3Dob', 'famMem4Dob'].includes(name)) {
                if (value.length >= 8 && !value.includes('-')) {
                    const formatted = formatDateShort(value);
                    if (formatted) newData[name] = formatted;
                }
            }

            // Auto-populate times if Shift changes
            if (name === 'shift') {
                const timings = getShiftTimings(value);
                newData = { ...newData, ...timings };
            }

            // Auto-calculate Gross Salary if salary fields change
            if (['basicSalary', 'hra', 'convAllow', 'otherAllow', 'medicalAllow'].includes(name)) {
                const basic = Number(newData.basicSalary || 0);
                const hra = Number(newData.hra || 0);
                const conv = Number(newData.convAllow || 0);
                const other = Number(newData.otherAllow || 0);
                const medical = Number(newData.medicalAllow || 0);
                newData.grossSalary = basic + hra + conv + other + medical;
            }
            return newData;
        });
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validation: 50-100 KB
        const fileSizeKB = file.size / 1024;
        if (fileSizeKB < 10 || fileSizeKB > 200) { // Giving a bit more flexible range for better UX
            toast.error(`Photo size must be between 10KB and 200KB. Your file is ${fileSizeKB.toFixed(1)}KB.`);
            e.target.value = ""; // Reset input
            return;
        }

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const generateNextId = useCallback(() => {
        if (!employees || employees.length === 0) return 'E0001';

        const numericIds = employees
            .map(emp => {
                const idString = String(emp.emp_id || '');
                // Try to find the numeric part
                const match = idString.match(/\d+/);
                return match ? parseInt(match[0], 10) : null;
            })
            .filter(id => id !== null);

        const maxId = numericIds.length > 0 ? Math.max(...numericIds) : 0;
        const nextId = maxId + 1;

        // Format with leading zeros, e.g., E0005
        return `E${nextId.toString().padStart(4, '0')}`;
    }, [employees]);

    // Auto-generate ID when modal opens (only for new employees, not when editing)
    React.useEffect(() => {
        if (showAddModal && !isEditing) {
            const nextId = generateNextId();
            setFormData(prev => ({ ...prev, employeeCode: nextId }));
        }
    }, [generateNextId, isEditing, showAddModal]);

    const resetForm = () => {
        const nextId = generateNextId();
        setFormData({
            ...initialFormState,
            employeeCode: nextId
        });
        setSelectedFile(null);
        setPreviewUrl(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        const joiningDateIso = toISODateString(formData.joiningDate);
        if (!joiningDateIso) {
            toast.error('Joining date must be in valid DD/MM/YY format.');
            setIsSubmitting(false);
            return;
        }

        const normalizedExitDate = formData.prevExitDate
            ? toDDMMYYYYDashStrict(formData.prevExitDate)
            : '';

        if (formData.prevExitDate && !normalizedExitDate) {
            toast.error('Exit date must be in valid DD-MM-YY format.');
            setIsSubmitting(false);
            return;
        }

        const submissionData = {
            ...formData,
            joiningDate: joiningDateIso,
            prevExitDate: normalizedExitDate,
            exit_reason: formData.exitReason,
            photo: selectedFile
        };

        let result;
        if (isEditing) {
            result = await addEmployee({ ...submissionData, id: currentEditId, isUpdate: true });
        } else {
            result = await addEmployee(submissionData);
        }

        if (result.success) {
            if (refreshEmployees) await refreshEmployees();
            setShowAddModal(false);
            setIsEditing(false); // Explicitly reset edit mode
            setCurrentEditId(null);
            resetForm();
            toast.success(isEditing ? 'Employee updated successfully!' : 'Employee saved successfully to database!');
        } else {
            console.error('Save failed:', result.message);
            const errorMessage = (typeof result.message === 'string' && result.message)
                ? result.message
                : 'Failed to save employee. Please check the form data.';
            toast.error(errorMessage);
        }
        setIsSubmitting(false);
    };

    const handleDelete = async (id, name) => {
        if (window.confirm(`Are you sure you want to delete ${name}?`)) {
            const result = await deleteEmployee(id);
            if (result && result.success) {
                toast.success('Employee deleted successfully.');
            } else {
                toast.error('Failed to delete employee.');
            }
        }
    };

    const handleView = (employee) => {
        setSelectedEmployee(employee);
        setShowViewModal(true);
    };

    const handleEdit = (emp) => {
        setIsEditing(true);
        setCurrentEditId(emp.id);

        const newFormData = {
            employeeCode: (emp.emp_id && emp.emp_id !== 'undefined') ? emp.emp_id : (emp.id || generateNextId()),
            name: emp.name,
            surname: emp.surname || '',
            fatherName: emp.father_name || emp.fatherName,
            gender: emp.gender,
            maritalStatus: emp.marital_status || emp.maritalStatus,
            religion: emp.religion || '',
            dob: emp.dob,
            phone: emp.phone,
            email: emp.email,
            role: emp.role,
            department: emp.department,
            joiningDate: toDDMMYYYY(emp.joining_date || emp.joiningDate),
            branch: emp.branch,
            location: emp.location,
            shift: emp.shift,
            shiftFrom: emp.shift_from,
            shiftTo: emp.shift_to,
            lunchStart: emp.lunch_start || '', // Added
            lunchEnd: emp.lunch_end || '',     // Added
            employerCodeNo: emp.employer_code || '', // Added
            aadhar: emp.aadhar_no || emp.aadhar,
            pan: emp.pan_no || emp.pan,
            uan: emp.uan_no || emp.uan,
            esicNo: emp.esic_no || emp.esicNo,
            previousEsicNo: emp.previous_esic_no || '', // Added
            previousEmployerNameAddress: emp.previous_employer_name_address || '', // Added
            pfDetails: emp.pf_details || emp.pfDetails || '',
            bankName: emp.bank_name || emp.bankName,
            accountNo: emp.account_no || emp.accountNo,
            ifsc: emp.ifsc_code || emp.ifsc,
            presentAddress: emp.present_address || emp.presentAddress,
            permanentAddress: emp.permanent_address || emp.permanentAddress,
            village: emp.village || '',
            postOffice: emp.post_office || emp.postOffice || '',
            thana: emp.thana || '',
            subDivision: emp.sub_division || emp.subDivision || '',
            state: emp.state,
            district: emp.district,
            pincode: emp.pincode,
            educationalQualification: emp.educational_qualification || emp.educationalQualification || '',
            workExperience: emp.work_experience || emp.workExperience || '',
            // Previous Employment (For Form 11)
            prevCompanyName: emp.prev_company_name || '',
            prevPFAccount: emp.prev_pf_account || '',
            prevExitDate: toDDMMYYYYDashFromAny(emp.prev_exit_date || emp.prevExitDate),
            priorCompanyName: emp.prior_company_name || '',
            priorPFAccount: emp.prior_pf_account || '',
            priorFromDate: emp.prior_from_date || '',
            priorToDate: emp.prior_to_date || '',
            pensionFromDate: emp.pension_from_date || '',
            pensionToDate: emp.pension_to_date || '',
            // Form 11 Declaration Fields
            hasWithdrawnPF: emp.has_withdrawn_pf || false,
            hasDrawnPensionBenefits: emp.has_drawn_pension_benefits || false,
            hasBeenPFMember: emp.has_been_pf_member || false,
            relatedCompanyEmployment: emp.related_company_employment || emp.relatedCompanyEmployment || '',
            criminalCase: emp.criminal_case || emp.criminalCase || '',
            misconductDischarge: emp.misconduct_discharge || emp.misconductDischarge || '',
            strikeParticipation: emp.strike_participation || emp.strikeParticipation || '',
            prevEmp1Address: emp.prev_emp1_address || emp.prevEmp1Address || '',
            prevEmp1Contact: emp.prev_emp1_contact || emp.prevEmp1Contact || '',
            prevEmp1KnownPerson: emp.prev_emp1_known_person || emp.prevEmp1KnownPerson || '',
            prevEmp2Address: emp.prev_emp2_address || emp.prevEmp2Address || '',
            prevEmp2Contact: emp.prev_emp2_contact || emp.prevEmp2Contact || '',
            prevEmp2KnownPerson: emp.prev_emp2_known_person || emp.prevEmp2KnownPerson || '',
            // Nomination Details (Form 2)
            nomineeName: emp.nominee_name || emp.nomineeName || '',
            nomineeRelation: emp.nominee_relation || emp.nomineeRelation || '',
            nomineeDob: emp.nominee_dob || emp.nomineeDob || '',
            nomineeAddress: emp.nominee_address || emp.nomineeAddress || '',
            // Gratuity Nominees
            gratuityNominee1Name: emp.gratuity_nominee1_name || '',
            gratuityNominee1Relation: emp.gratuity_nominee1_relation || '',
            gratuityNominee1Age: emp.gratuity_nominee1_age || '',
            gratuityNominee1Share: emp.gratuity_nominee1_share || '',
            gratuityNominee2Name: emp.gratuity_nominee2_name || '',
            gratuityNominee2Relation: emp.gratuity_nominee2_relation || '',
            gratuityNominee2Age: emp.gratuity_nominee2_age || '',
            gratuityNominee2Share: emp.gratuity_nominee2_share || '',
            // Witnesses
            witness1Name: emp.witness1_name || '',
            witness1Address: emp.witness1_address || '',
            witness2Name: emp.witness2_name || '',
            witness2Address: emp.witness2_address || '',
            // Family Members (Form 1)
            famMem1Name: emp.fam_mem1_name || '', famMem1Relation: emp.fam_mem1_relation || '', famMem1Dob: emp.fam_mem1_dob || '', famMem1Residing: emp.fam_mem1_residing || 'Yes', famMem1Town: emp.fam_mem1_town || '', famMem1State: emp.fam_mem1_state || '',
            famMem2Name: emp.fam_mem2_name || '', famMem2Relation: emp.fam_mem2_relation || '', famMem2Dob: emp.fam_mem2_dob || '', famMem2Residing: emp.fam_mem2_residing || 'Yes', famMem2Town: emp.fam_mem2_town || '', famMem2State: emp.fam_mem2_state || '',
            famMem3Name: emp.fam_mem3_name || '', famMem3Relation: emp.fam_mem3_relation || '', famMem3Dob: emp.fam_mem3_dob || '', famMem3Residing: emp.fam_mem3_residing || 'Yes', famMem3Town: emp.fam_mem3_town || '', famMem3State: emp.fam_mem3_state || '',
            famMem4Name: emp.fam_mem4_name || '', famMem4Relation: emp.fam_mem4_relation || '', famMem4Dob: emp.fam_mem4_dob || '', famMem4Residing: emp.fam_mem4_residing || 'Yes', famMem4Town: emp.fam_mem4_town || '', famMem4State: emp.fam_mem4_state || '',
            basicSalary: emp.basic_salary || emp.basicSalary,
            hra: emp.hra,
            convAllow: emp.conv_allow || emp.convAllow,
            otherAllow: emp.other_allow || emp.otherAllow,
            medicalAllow: emp.medical_allow || emp.medicalAllow,
            medicalAllowLabel: emp.medical_allow_label || emp.medicalAllowLabel || 'Medical',
            grossSalary: emp.gross_salary || emp.grossSalary,
            exitReason: emp.exit_reason || ''
        };

        setFormData(newFormData);
        setPreviewUrl(emp.photo);
        setShowAddModal(true);
    };

    const [isEditingLabel, setIsEditingLabel] = useState(false);

    const handleLabelClick = () => {
        setIsEditingLabel(true);
    };

    const handleLabelBlur = () => {
        setIsEditingLabel(false);
    };

    const componentRef = useRef(null);
    const printPageStyle = `
        @page { size: A4; margin: 10mm; }
        @media print {
            html, body { margin: 0; padding: 0; }
            body { position: relative; }

            /* Page border (Chrome repeats fixed elements per page in print) */
            body::before {
                content: '';
                position: fixed;
                inset: 0;
                border: 2px solid #111;
                box-sizing: border-box;
                pointer-events: none;
                border-radius: 2mm;
                z-index: 0;
            }

            /* Override any global print styles that hide everything */
            body * { visibility: hidden !important; }
            #printable-employee-profile, #printable-employee-profile * { visibility: visible !important; }

            /* Bootstrap .row uses negative margins for gutters which can push content outside the page */
            #printable-employee-profile .row {
                margin-left: 0 !important;
                margin-right: 0 !important;
                --bs-gutter-x: 0.75rem;
            }
            #printable-employee-profile .row > * {
                padding-left: calc(var(--bs-gutter-x) * .5) !important;
                padding-right: calc(var(--bs-gutter-x) * .5) !important;
            }

            /* Let content naturally flow across pages without forcing large blank areas */
            #printable-employee-profile * {
                break-inside: auto !important;
                page-break-inside: auto !important;
            }

            /* Make the printable area fit the A4 printable box */
            #printable-employee-profile {
                display: block !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 6mm !important; /* keep content away from the border */
                border: none !important;
                background: white !important;
                box-sizing: border-box !important;
                position: relative !important;
                z-index: 1 !important;
            }
        }
    `;

    const handlePrint = useReactToPrint({
        // Apply class to the print iframe's <body> so our scoped print CSS works there too.
        bodyClass: 'employee-profile-print',
        contentRef: componentRef,
        documentTitle: 'Employee_Profile',
        pageStyle: printPageStyle,
        onBeforePrint: async () => {
            document.body.classList.add('employee-profile-print');
        },
        onAfterPrint: () => {
            document.body.classList.remove('employee-profile-print');
        },
        onPrintError: (_location, error) => {
            console.error('Employee profile print failed:', error);
        },
    });

    // --- Excel Import Logic ---
    const handleDownloadTemplate = () => {
        const headers = [
            // Essential
            'Employee Code', 'Name', 'Father Name', 'Gender', 'Marital Status', 'DOB (DD/MM/YY)',
            'Phone', 'Email', 'Role', 'Department', 'Date of Joining (DD/MM/YY)',
            'Shift (General/Shift A/Shift B/Shift C)', 'Location',

            // Salary
            'Basic Salary', 'HRA', 'Conveyance Allow', 'Other Allow', 'Medical Allow',

            // Bank & ID
            'Aadhar No', 'PAN No', 'UAN', 'ESIC No', 'Bank Name', 'Account No', 'IFSC',

            // Address
            'Present Address', 'Permanent Address'
        ];

        const dummyData = [
            ['E0001', 'Sani Yadav', 'Father Name', 'Male', 'Single', '01-01-1995', '9876543210', 'saniyadav7755@gmail.com', 'Developer', 'IT', '01-01-2023', 'General', 'Noida', 25000, 10000, 2000, 1000, 1000, '123412341234', 'ABCDE1234F', '100100100100', '200200200200', 'SBI', '1234567890', 'SBIN0001234', 'House No 123, Street 4', 'Village XYZ, UP']
        ];

        const ws = XLSX.utils.aoa_to_sheet([headers, ...dummyData]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Template");
        XLSX.writeFile(wb, "Employee_Import_Template.xlsx");
    };

    const handleImportFile = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsImporting(true);
        setImportProgress(0);

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                if (data.length === 0) {
                    toast.error('Excel file is empty!');
                    setIsImporting(false);
                    return;
                }

                let successCount = 0;
                let failCount = 0;
                let logs = [];

                // Helper: Robust Date Parser
                const parseDate = (input) => {
                    if (!input) return null;
                    let date;
                    if (input instanceof Date) date = input;
                    else if (typeof input === 'number') {
                        // Excel serial date
                        date = new Date(Math.round((input - 25569) * 86400 * 1000));
                    } else if (typeof input === 'string') {
                        // Handle DD-MM-YYYY or DD/MM/YYYY
                        const ddmmyyyy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(input);
                        if (ddmmyyyy) {
                            const day = parseInt(ddmmyyyy[1], 10);
                            const month = parseInt(ddmmyyyy[2], 10) - 1;
                            const year = parseInt(ddmmyyyy[3], 10);
                            date = new Date(year, month, day);
                        } else {
                            date = new Date(input);
                        }
                    } else {
                        date = new Date(input);
                    }

                    if (isNaN(date.getTime())) return input; // Return original if invalid

                    // Format to YYYY-MM-DD for backend consistency
                    const yyyy = date.getFullYear();
                    const mm = String(date.getMonth() + 1).padStart(2, '0');
                    const dd = String(date.getDate()).padStart(2, '0');
                    return `${yyyy}-${mm}-${dd}`;
                };

                const parseNumber = (input) => {
                    if (input === null || input === undefined) return null;
                    if (typeof input === 'string' && input.trim() === '') return null;
                    if (typeof input === 'number') return Number.isFinite(input) ? input : null;

                    const normalized = String(input)
                        .replace(/\u20B9/g, '')
                        .replace(/rs\.?/gi, '')
                        .replace(/,/g, '')
                        .trim();

                    if (!normalized) return null;

                    const n = parseFloat(normalized);
                    return Number.isFinite(n) ? n : null;
                };

                const normalizeEmpCode = (value) => {
                    const raw = String(value ?? '').trim();
                    if (!raw) return '';
                    const upper = raw.toUpperCase();

                    if (/^E\d+$/.test(upper)) {
                        const digits = upper.slice(1);
                        return `E${digits.padStart(4, '0')}`;
                    }

                    if (/^\d+$/.test(upper)) {
                        return `E${upper.padStart(4, '0')}`;
                    }

                    return upper;
                };

                // Helper: Fuzzy Key Matcher - handles spaces, case, and variations
                const getRowValue = (rowObj, possibleKeys) => {
                    const keys = Object.keys(rowObj);
                    for (let pk of possibleKeys) {
                        // Normalize: lowercase, remove spaces and special chars
                        const normalizedPk = pk.toLowerCase().replace(/[\s_-]/g, '');
                        const foundKey = keys.find(k => {
                            const normalizedKey = k.toLowerCase().replace(/[\s_-]/g, '');
                            return normalizedKey === normalizedPk;
                        });
                        if (foundKey && rowObj[foundKey]) {
                            return rowObj[foundKey];
                        }
                    }
                    return null;
                };

                // Stable auto-code generator for rows missing Employee Code
                // (Do not rely on React state updates inside import loop)
                const getNextAutoEmpCode = (() => {
                    const match = String(generateNextId()).match(/\d+/);
                    let next = match ? parseInt(match[0], 10) : 1;
                    return () => `E${String(next++).padStart(4, '0')}`;
                })();

                const seenEmpCodes = new Set();
                const existingByCode = new Map(
                    (employees || []).map((emp) => [
                        String(emp.emp_id || emp.empId || emp.employeeCode || '').trim().toUpperCase(),
                        emp
                    ])
                );

                let updateCount = 0;

                for (let i = 0; i < data.length; i++) {
                    const row = data[i];
                    setImportProgress(Math.round(((i + 1) / data.length) * 100));

                    // Map Excel columns to our Context API format
                    const rawEmpCode = getRowValue(row, [
                        'Employee Code Name', 'Employee Code', 'EmployeeCode', 'Employee', 'Emp Code', 'EmpCode', 'Staff ID', 'StaffID', 'Emp ID', 'EmpID'
                    ]);
                    const employeeCode = normalizeEmpCode(rawEmpCode) || getNextAutoEmpCode();

                    const empData = {
                        employeeCode,
                        name: getRowValue(row, ['Name', 'Employee Name', 'EmployeeName']) || row['Name'],
                        fatherName: getRowValue(row, ['Father Name', 'FatherName', 'Father']) || row['Father Name'],
                        gender: getRowValue(row, ['Gender', 'Sex']) || row['Gender'],
                        maritalStatus: getRowValue(row, ['Marital Status', 'MaritalStatus']) || row['Marital Status'],
                        dob: parseDate(getRowValue(row, ['DOB (DD/MM/YYYY)', 'DOB (DD-MM-YYYY)', 'DOB'])),
                        phone: String(row['Phone'] || ''),
                        email: row['Email'] || '',  // Send empty string instead of null/undefined
                        role: getRowValue(row, ['Role', 'Designation', 'Post']) || row['Role'],
                        department: getRowValue(row, ['Department', 'Dept']) || row['Department'],
                        joiningDate: parseDate(getRowValue(row, ['Date of Joining (DD/MM/YYYY)', 'Date of Joining (DD-MM-YYYY)', 'Date of Joining'])),
                        shift: getRowValue(row, ['Shift (General/Shift A/Shift B/Shift C)', 'Shift']) || row['Shift (General/Shift A/Shift B/Shift C)'],
                        location: getRowValue(row, ['Location', 'Work Location']) || row['Location'],

                        basicSalary: parseNumber(getRowValue(row, ['Basic Salary', 'BasicSalary', 'Basic']) ?? row['Basic Salary']),
                        hra: parseNumber(getRowValue(row, ['HRA']) ?? row['HRA']),
                        convAllow: parseNumber(getRowValue(row, ['Conveyance Allow', 'Conveyance', 'Conv Allow', 'ConvAllow']) ?? row['Conveyance Allow']),
                        otherAllow: parseNumber(getRowValue(row, ['Other Allow', 'Other']) ?? row['Other Allow']),
                        medicalAllow: parseNumber(getRowValue(row, ['Medical Allow', 'Medical']) ?? row['Medical Allow']),
                        grossSalary: null, // computed below (when enough salary fields are present)

                        aadhar: String(row['Aadhar No'] || ''),
                        pan: String(row['PAN No'] || ''),
                        uan: String(row['UAN'] || ''),
                        esicNo: String(row['ESIC No'] || ''),
                        bankName: row['Bank Name'],
                        accountNo: String(row['Account No'] || ''),
                        ifsc: row['IFSC'],

                        presentAddress: row['Present Address'],
                        permanentAddress: row['Permanent Address'],
                    };

                    const salaryFields = [empData.basicSalary, empData.hra, empData.convAllow, empData.otherAllow, empData.medicalAllow];
                    const hasAnySalary = salaryFields.some((v) => v !== null && v !== undefined);
                    const hasAllSalary = salaryFields.every((v) => v !== null && v !== undefined);
                    if (hasAnySalary) {
                        const sum =
                            (empData.basicSalary ?? 0) +
                            (empData.hra ?? 0) +
                            (empData.convAllow ?? 0) +
                            (empData.otherAllow ?? 0) +
                            (empData.medicalAllow ?? 0);
                        empData.grossSalary = hasAllSalary ? sum : null;
                    }

                    if (seenEmpCodes.has(empData.employeeCode)) {
                        logs.push(`Row ${i + 2}: Skipped (Duplicate Employee Code ${empData.employeeCode} in file)`);
                        failCount++;
                        continue;
                    }
                    seenEmpCodes.add(empData.employeeCode);

                    // Basic Validation
                    if (!empData.name) {
                        logs.push(`Row ${i + 2}: Skipped (Name missing)`);
                        failCount++;
                        continue;
                    }

                    const normalizedCode = String(empData.employeeCode || '').trim().toUpperCase();
                    const existing = existingByCode.get(normalizedCode);
                    const payload = existing
                        ? { ...empData, id: existing.id, isUpdate: true, skipEmptyFields: true }
                        : empData;

                    // Call Context API (create or update)
                    const result = await addEmployee(payload);
                    
                    if (result?.success) {
                        if (existing) {
                            logs.push(`Row ${i + 2}: ✓ Updated - ${empData.name} (${empData.employeeCode})`);
                            updateCount++;
                        } else {
                            logs.push(`Row ${i + 2}: ✓ Added - ${empData.name} (${empData.employeeCode})`);
                        }
                        successCount++;
                    } else {
                        logs.push(`Row ${i + 2}: ✗ Failed - ${empData.name} (${result?.message || 'Unknown error'})`);
                        failCount++;
                    }
                }

                if (refreshEmployees) await refreshEmployees();
                const addedCount = successCount - updateCount;
                if (failCount > 0) {
                    toast.warning(`Import done. Added: ${addedCount}, Updated: ${updateCount}, Failed: ${failCount}`);
                } else {
                    toast.success(`Import complete! Added: ${addedCount}, Updated: ${updateCount}`);
                }

            } catch (error) {
                console.error("Import Error:", error);
                toast.error("Failed to parse Excel file. Please check the format.");
            } finally {
                setIsImporting(false);
                e.target.value = null; // Reset input
            }
        };
        reader.readAsBinaryString(file);
    };

    // --- Export Logic ---
    const handleExportEmployees = (type) => {
        let dataToExport = employees;

        if (type === 'Active') {
            dataToExport = employees.filter(emp => !emp.status || emp.status === 'Active');
        }

        if (dataToExport.length === 0) {
            toast.error("No data to export.");
            return;
        }

        const exportData = dataToExport.map(emp => ({
            "Employee Code": (emp.emp_id && emp.emp_id !== 'undefined') ? emp.emp_id : emp.id,
            "Name": emp.name,
            "Father Name": emp.father_name || emp.fatherName || '',
            "Role": emp.role,
            "Department": emp.department,
            "Phone": emp.phone,
            "Email": emp.email,
            "Joining Date": emp.joining_date || emp.joiningDate,
            "Status": emp.status || 'Active',
            "Shift": emp.shift,
            "Location": emp.location,
            "Basic Salary": emp.basic_salary || emp.basicSalary,
            "Gross Salary": emp.gross_salary || emp.grossSalary,
            "Bank Name": emp.bank_name || emp.bankName,
            "Account No": emp.account_no || emp.accountNo,
            "Aadhar": emp.aadhar_no || emp.aadhar,
            "PAN": emp.pan_no || emp.pan,
            "UAN": emp.uan_no || emp.uan,
            "ESIC No": emp.esic_no || emp.esicNo
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Employees");
        XLSX.writeFile(wb, `Employees_${type}_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <h4 className="mb-1 fw-bold text-primary">Employee Directory</h4>
                    <p className="text-muted small mb-0">Manage all employee records and information.</p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <div className="dropdown">
                        <button className="btn btn-dark dropdown-toggle shadow-sm" type="button" id="exportDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                            <i className="bi bi-download me-2"></i>Export Excel
                        </button>
                        <ul className="dropdown-menu" aria-labelledby="exportDropdown">
                            <li><button className="dropdown-item" onClick={() => handleExportEmployees('All')}>All Employees</button></li>
                            <li><button className="dropdown-item" onClick={() => handleExportEmployees('Active')}>Active Employees Only</button></li>
                        </ul>
                    </div>
                    <Button variant="primary" className="shadow-sm" onClick={() => { setIsEditing(false); resetForm(); setShowAddModal(true); }}>
                        <i className="bi bi-plus-lg me-2"></i>Add Employee
                    </Button>
                    <Button variant="success" className="shadow-sm" onClick={() => setShowImportModal(true)}>
                        <i className="bi bi-file-earmark-spreadsheet me-2"></i>Import Excel
                    </Button>
                </div>
            </div>

            <div className="card border-0 shadow-sm glass-panel mb-4">
                <div className="card-body p-3">
                    <div className="input-group">
                        <span className="input-group-text bg-white border-end-0"><i className="bi bi-search text-muted"></i></span>
                        <input
                            type="text"
                            className="form-control border-start-0"
                            placeholder="Search employees by name, email or role..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="card glass-panel shadow-sm border-0">
                <div className="card-body p-0">
                    <div className="table-responsive emp-table-container">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light sticky-top">
                                <tr>
                                    <th className="ps-4">ID / Name</th>
                                    <th>Role / Dept</th>
                                    <th>Contact / Location</th>
                                    <th>Joined</th>
                                    <th>Status</th>
                                    <th className="text-end pe-4">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedEmployees.map(emp => (
                                    <tr key={emp.id}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center">
                                                <div className="me-3">
                                                    {emp.photo ? (
                                                        <img src={emp.photo} alt={emp.name} className="rounded-circle emp-list-photo" />
                                                    ) : (
                                                        <div className="bg-light rounded-circle d-flex align-items-center justify-content-center emp-list-photo-placeholder">
                                                            <i className="bi bi-person text-muted"></i>
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="small text-muted mb-0">
                                                        {(emp.emp_id && emp.emp_id !== 'undefined') ? emp.emp_id : emp.id}
                                                    </div>
                                                    <div className="fw-bold">{emp.name}</div>
                                                    <div className="small text-muted">{emp.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div>{emp.role}</div>
                                            <div className="small text-muted">{emp.department || 'General'}</div>
                                        </td>
                                        <td>
                                            <div className="small"><i className="bi bi-telephone me-1"></i>{emp.phone || 'N/A'}</div>
                                            <div className="small text-muted"><i className="bi bi-geo-alt me-1"></i>{emp.location || 'Remote'}</div>
                                        </td>
                                        <td>{formatDate(emp.joining_date || emp.joiningDate)}</td>
                                        <td>
                                            <Badge bg={emp.status === 'Inactive' ? 'secondary' : 'success'} pill className="px-3">
                                                {emp.status || 'Active'}
                                            </Badge>
                                        </td>
                                        <td className="text-end pe-4">
                                            <div className="d-flex justify-content-end gap-2">
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => handleView(emp)}
                                                    title="View Profile"
                                                >
                                                    <i className="bi bi-eye"></i>
                                                </Button>
                                                <Button
                                                    variant="outline-info"
                                                    size="sm"
                                                    onClick={() => handleEdit(emp)}
                                                    title="Edit Employee"
                                                >
                                                    <i className="bi bi-pencil"></i>
                                                </Button>
                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    onClick={() => handleDelete(emp.id, emp.name)}
                                                    title="Delete"
                                                >
                                                    <i className="bi bi-trash"></i>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {filteredEmployees.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="text-center py-5 text-muted">
                                            <i className="bi bi-search fs-1 d-block mb-3 opacity-50"></i>
                                            No employees found matching your search.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* --- Pagination UI --- */}
                {filteredEmployees.length > itemsPerPage && (
                    <div className="card-footer bg-white border-0 py-3 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
                        <div className="text-muted small">
                            Showing <span className="fw-bold text-dark">{startIndex + 1}</span> to <span className="fw-bold text-dark">{Math.min(startIndex + itemsPerPage, filteredEmployees.length)}</span> of <span className="fw-bold text-dark">{filteredEmployees.length}</span> employees
                        </div>
                        <nav>
                            <ul className="pagination pagination-sm mb-0 gap-1">
                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                    <button className="page-link rounded-3 border-0 shadow-sm px-3 py-2" onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}>
                                        <i className="bi bi-chevron-left me-1"></i> Prev
                                    </button>
                                </li>
                                {[...Array(totalPages)].map((_, i) => {
                                    if (totalPages > 7) {
                                        if (i + 1 !== 1 && i + 1 !== totalPages && Math.abs(currentPage - (i + 1)) > 1) {
                                            if (Math.abs(currentPage - (i + 1)) === 2) return <li key={i+1} className="px-2 py-1 text-muted small align-self-center">...</li>;
                                            return null;
                                        }
                                    }
                                    return (
                                        <li key={i + 1} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                                            <button className={`page-link rounded-3 border-0 shadow-sm px-3 py-2 ${currentPage === i + 1 ? 'bg-primary text-white border-primary' : 'bg-light text-dark'}`} onClick={() => setCurrentPage(i + 1)}>
                                                {i + 1}
                                            </button>
                                        </li>
                                    );
                                })}
                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                    <button className="page-link rounded-3 border-0 shadow-sm px-3 py-2" onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}>
                                        Next <i className="bi bi-chevron-right ms-1"></i>
                                    </button>
                                </li>
                            </ul>
                        </nav>
                    </div>
                )}
            </div>

            {/* Import Excel Modal */}
            <Modal show={showImportModal} onHide={() => { if (!isImporting) setShowImportModal(false) }} centered>
                <Modal.Header closeButton={!isImporting} className="bg-success-subtle text-success border-bottom border-success">
                    <Modal.Title className="fw-bold"><i className="bi bi-file-earmark-spreadsheet-fill me-2"></i>Bulk Import Employees</Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4">
                    <div className="text-center mb-4">
                        <i className="bi bi-cloud-arrow-up display-1 text-success opacity-50"></i>
                        <p className="mt-3 text-muted">Upload an Excel file (.xlsx) to add multiple employees at once.</p>
                    </div>

                    <div className="d-grid gap-2 mb-3">
                        <Button variant="outline-primary" size="sm" onClick={handleDownloadTemplate}>
                            <i className="bi bi-download me-2"></i>Download Excel Template
                        </Button>
                    </div>

                    <Form.Group controlId="formFile" className="mb-3">
                        <Form.Label className="fw-bold small text-muted">Select Excel File</Form.Label>
                        <Form.Control type="file" accept=".xlsx, .xls" onChange={handleImportFile} disabled={isImporting} />
                    </Form.Group>

                    {isImporting && (
                        <div className="mt-3">
                            <p className="small text-muted mb-1">Importing data... Please wait.</p>
                            <ProgressBar animated now={importProgress} variant="success" label={`${importProgress}%`} />
                        </div>
                    )}

                </Modal.Body>
            </Modal>

            {/* Add Employee Modal - Comprehensive Master Data Form */}
            <Modal show={showAddModal} onHide={() => setShowAddModal(false)} centered size="xl" backdrop="static">
                <Modal.Header closeButton className="bg-light">
                    <Modal.Title className="fw-bold text-primary">
                        <i className={`bi ${isEditing ? 'bi-pencil-square' : 'bi-person-plus-fill'} me-2`}></i>
                        {isEditing ? 'Edit Employee Data' : 'Employee Master Data'}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-0">
                    <Form onSubmit={handleSubmit} className="p-4">

                        {/* Section 1: Personal Details & Photo */}
                        <div className="card shadow-sm border-0 mb-4 overflow-hidden">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-primary mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-primary-subtle text-primary rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-person-badge-fill"></i>
                                    </div>
                                    PERSONAL DETAILS
                                </h6>
                            </div>
                            <div className="card-body p-4">
                                <Row>
                                    <Col md={9}>
                                        <Row className="g-3">
                                            <Col md={4}>
                                                <Form.Label className="small fw-bold text-secondary d-flex justify-content-between">
                                                    <span>Employee Code</span>
                                                    <span
                                                        className="text-decoration-underline reset-code-btn text-primary"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            setFormData(prev => ({ ...prev, employeeCode: generateNextId() }));
                                                        }}
                                                    >
                                                        <i className="bi bi-arrow-clockwise me-1"></i>Reset
                                                    </span>
                                                </Form.Label>
                                                <Form.Control
                                                    size="sm"
                                                    name="employeeCode"
                                                    placeholder="E0001"
                                                    value={formData.employeeCode || ''}
                                                    onChange={handleInputChange}
                                                    className="bg-primary-subtle fw-bold border-primary emp-code-input form-control-modern"
                                                />
                                                <Form.Text className="text-muted emp-code-help">
                                                    Auto-generated unique ID
                                                </Form.Text>
                                            </Col>
                                            <Col md={8}>
                                                <Form.Label className="small fw-bold text-secondary">Name of Employee <span className="text-danger fw-bold">*</span></Form.Label>
                                                <Form.Control size="sm" name="name" required value={formData.name || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>

                                            <Col md={4}>
                                                <Form.Label className="small fw-bold text-secondary">Father's Name <span className="text-danger fw-bold">*</span></Form.Label>
                                                <Form.Control size="sm" name="fatherName" required value={formData.fatherName || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">Gender</Form.Label>
                                                <Form.Select size="sm" name="gender" value={formData.gender || ''} onChange={handleInputChange} className="form-control-modern">
                                                    <option value="">Select</option>
                                                    <option value="Male">Male</option>
                                                    <option value="Female">Female</option>
                                                    <option value="Other">Other</option>
                                                </Form.Select>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">Marital Status</Form.Label>
                                                <Form.Select size="sm" name="maritalStatus" value={formData.maritalStatus || ''} onChange={handleInputChange} className="form-control-modern">
                                                    <option value="">Select</option>
                                                    <option value="Single">Single</option>
                                                    <option value="Married">Married</option>
                                                </Form.Select>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">Religion</Form.Label>
                                                <Form.Control size="sm" name="religion" value={formData.religion || ''} onChange={handleInputChange} placeholder="e.g. Hindu" className="form-control-modern" />
                                            </Col>
                                            <Col md={4}>
                                                <Form.Label className="small fw-bold text-secondary">Date of Birth <span className="text-danger fw-bold">*</span></Form.Label>
                                                <Form.Control type="date" lang="en-GB" size="sm" name="dob" required value={formData.dob || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                            <Col md={4}>
                                                <Form.Label className="small fw-bold text-secondary">Contact No. <span className="text-danger fw-bold">*</span></Form.Label>
                                                <Form.Control size="sm" name="phone" required value={formData.phone || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                            <Col md={4}>
                                                <Form.Label className="small fw-bold text-secondary">Email ID</Form.Label>
                                                <Form.Control type="email" size="sm" name="email" value={formData.email || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col md={3} className="text-center">
                                        <div className="border rounded-3 bg-white p-3 d-flex flex-column align-items-center justify-content-center h-100 photo-upload-container shadow-sm">
                                            <div className="bg-light border rounded mb-3 d-flex align-items-center justify-content-center overflow-hidden photo-preview-box shadow-inset">
                                                {previewUrl ? (
                                                    <img src={previewUrl} alt="Preview" className="photo-preview-img" />
                                                ) : (
                                                    <i className="bi bi-person-circle text-secondary-subtle display-1"></i>
                                                )}
                                            </div>
                                            <Form.Label className="btn btn-sm btn-light w-100 fw-bold text-primary border-0 shadow-sm mb-1 hover-lift">
                                                <i className="bi bi-camera-fill me-2"></i>Upload Photo
                                                <input type="file" hidden accept="image/*" onChange={handleFileChange} />
                                            </Form.Label>
                                            <small className="text-muted mt-2 photo-upload-help d-block">Max 50-100 KB</small>
                                        </div>
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        {/* Section 2: Job & Deployment Details */}
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-success mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-success-subtle text-success rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-briefcase-fill"></i>
                                    </div>
                                    JOB & DEPLOYMENT DETAILS
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Designation <span className="text-danger fw-bold">*</span></Form.Label>
                                        <Form.Control size="sm" name="role" required value={formData.role || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Department <span className="text-danger fw-bold">*</span></Form.Label>
                                        <Form.Control
                                            size="sm"
                                            name="department"
                                            required
                                            value={formData.department || ''}
                                            onChange={handleInputChange}
                                            className="form-control-modern"
                                            list="employee-department-options"
                                        />
                                        <datalist id="employee-department-options">
                                            {departmentOptions.map(department => (
                                                <option key={department} value={department} />
                                            ))}
                                        </datalist>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Date of Joining / Appointment <span className="text-danger fw-bold">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            lang="en-GB"
                                            size="sm"
                                            name="joiningDate"
                                            required
                                            value={toISODateStringFromAny(formData.joiningDate)}
                                            onChange={(e) => setFormData(prev => ({ ...prev, joiningDate: toDDMMYYYY(e.target.value) }))}
                                            className="form-control-modern"
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Date of Exit</Form.Label>
                                        <Form.Control
                                            type="date"
                                            lang="en-GB"
                                            size="sm"
                                            name="prevExitDate"
                                            value={toISODateStringFromAny(formData.prevExitDate)}
                                            onChange={(e) => setFormData(prev => ({ ...prev, prevExitDate: toDDMMYYYYDashFromAny(e.target.value) }))}
                                            className="form-control-modern"
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Reason for Exit</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={1}
                                            size="sm"
                                            name="exitReason"
                                            value={formData.exitReason || ''}
                                            onChange={handleInputChange}
                                            placeholder="Reason if any..."
                                            className="form-control-modern"
                                        />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Company Branch</Form.Label>
                                        <Form.Control size="sm" name="branch" value={formData.branch || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="small fw-bold text-secondary">Site Location</Form.Label>
                                        <Form.Control size="sm" name="location" value={formData.location || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>

                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Shift</Form.Label>
                                        <div className="d-flex gap-2 shift-radio-group">
                                            {['General', 'Shift A', 'Shift B', 'Shift C'].map((shift) => (
                                                <Form.Check
                                                    inline
                                                    type="radio"
                                                    label={shift}
                                                    name="shift"
                                                    key={shift}
                                                    value={shift}
                                                    checked={formData.shift === shift}
                                                    onChange={handleInputChange}
                                                    id={`shift-${shift}`}
                                                />
                                            ))}
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <Row className="g-2">
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">In Time</Form.Label>
                                                <Form.Control type="time" size="sm" name="shiftFrom" value={formData.shiftFrom || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">Out Time</Form.Label>
                                                <Form.Control type="time" size="sm" name="shiftTo" value={formData.shiftTo || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">Lunch Start</Form.Label>
                                                <Form.Control type="time" size="sm" name="lunchStart" value={formData.lunchStart || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                            <Col md={3}>
                                                <Form.Label className="small fw-bold text-secondary">Lunch End</Form.Label>
                                                <Form.Control type="time" size="sm" name="lunchEnd" value={formData.lunchEnd || ''} onChange={handleInputChange} className="form-control-modern" />
                                            </Col>
                                        </Row>
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        {/* Section 2.5: Nomination Details (Form 2) */}
                        <div className="bg-light p-3 rounded-3 mb-4 border">
                            <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">NOMINATION DETAILS (Form 2)</h6>
                            <Row className="g-3">
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Nominee Name</Form.Label>
                                    <Form.Control size="sm" name="nomineeName" value={formData.nomineeName || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Relationship</Form.Label>
                                    <Form.Control size="sm" name="nomineeRelation" value={formData.nomineeRelation || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Nominee DOB</Form.Label>
                                    <Form.Control size="sm" name="nomineeDob" value={formData.nomineeDob || ''} onChange={handleInputChange} placeholder="DD/MM/YY" />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Address</Form.Label>
                                    <Form.Control size="sm" name="nomineeAddress" value={formData.nomineeAddress || ''} onChange={handleInputChange} />
                                </Col>
                            </Row>
                        </div>

                        {/* Section 2.6: Gratuity Nominees (Form F) & Witnesses */}
                        <div className="bg-light p-3 rounded-3 mb-4 border">
                            <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">GRATUITY NOMINEES (Form F) & WITNESSES</h6>
                            <Row className="g-3">
                                <Col md={12}>
                                    <h6 className="small fw-bold text-primary mb-2">Gratuity Nominee 1</h6>
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Name</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee1Name" value={formData.gratuityNominee1Name || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Relationship</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee1Relation" value={formData.gratuityNominee1Relation || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Age</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee1Age" value={formData.gratuityNominee1Age || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Share %</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee1Share" value={formData.gratuityNominee1Share || ''} onChange={handleInputChange} />
                                </Col>

                                <Col md={12} className="mt-3">
                                    <h6 className="small fw-bold text-primary mb-2">Gratuity Nominee 2 (Optional)</h6>
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Name</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee2Name" value={formData.gratuityNominee2Name || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Relationship</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee2Relation" value={formData.gratuityNominee2Relation || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Age</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee2Age" value={formData.gratuityNominee2Age || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Share %</Form.Label>
                                    <Form.Control size="sm" name="gratuityNominee2Share" value={formData.gratuityNominee2Share || ''} onChange={handleInputChange} />
                                </Col>

                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Previous Ins. No.</Form.Label>
                                    <Form.Control size="sm" name="previousEsicNo" value={formData.previousEsicNo || ''} onChange={handleInputChange} placeholder="Previous ESIC No" />
                                </Col>
                                <Col md={12}>
                                    <Form.Label className="small fw-bold text-muted">(c) Name & Address of Employer</Form.Label>
                                    <Form.Control size="sm" name="previousEmployerNameAddress" value={formData.previousEmployerNameAddress || ''} onChange={handleInputChange} placeholder="Name and Address of Previous Employer" />
                                </Col>
                                <Col md={12}>
                                    <Form.Label className="small fw-bold text-muted">Previous Employer Email</Form.Label>
                                    <Form.Control size="sm" type="email" name="previousEmployerEmail" value={formData.previousEmployerEmail || ''} onChange={handleInputChange} placeholder="e-mail address" />
                                </Col>

                                <Col md={12} className="mt-3">
                                    <h6 className="small fw-bold text-primary mb-2">Witnesses for Declarations</h6>
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Witness 1 Name</Form.Label>
                                    <Form.Control size="sm" name="witness1Name" value={formData.witness1Name || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Witness 1 Address</Form.Label>
                                    <Form.Control size="sm" name="witness1Address" value={formData.witness1Address || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Witness 2 Name</Form.Label>
                                    <Form.Control size="sm" name="witness2Name" value={formData.witness2Name || ''} onChange={handleInputChange} />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Witness 2 Address</Form.Label>
                                    <Form.Control size="sm" name="witness2Address" value={formData.witness2Address || ''} onChange={handleInputChange} />
                                </Col>

                                <Col md={12} className="mt-4">
                                    <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">FAMILY DETAILS (For Form 1 - ESI Use)</h6>
                                    {/* Member 1 */}
                                    <Row className="mb-2 g-2 align-items-center">
                                        <Col md={1}><span className="small fw-bold">Mem 1:</span></Col>
                                        <Col md={3}><Form.Control size="sm" placeholder="Name" name="famMem1Name" value={formData.famMem1Name || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control size="sm" placeholder="Relation" name="famMem1Relation" value={formData.famMem1Relation || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control type="date" lang="en-GB" size="sm" name="famMem1Dob" value={formData.famMem1Dob || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}>
                                            <Form.Select size="sm" name="famMem1Residing" value={formData.famMem1Residing || 'Yes'} onChange={handleInputChange}>
                                                <option value="Yes">Residing: Yes</option>
                                                <option value="No">Residing: No</option>
                                            </Form.Select>
                                        </Col>
                                        <Col md={2}>
                                            {formData.famMem1Residing === 'No' && (
                                                <Form.Control size="sm" placeholder="Town, State" name="famMem1Town" value={formData.famMem1Town || ''} onChange={handleInputChange} />
                                            )}
                                        </Col>
                                    </Row>
                                    {/* Member 2 */}
                                    <Row className="mb-2 g-2 align-items-center">
                                        <Col md={1}><span className="small fw-bold">Mem 2:</span></Col>
                                        <Col md={3}><Form.Control size="sm" placeholder="Name" name="famMem2Name" value={formData.famMem2Name || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control size="sm" placeholder="Relation" name="famMem2Relation" value={formData.famMem2Relation || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control type="date" lang="en-GB" size="sm" name="famMem2Dob" value={formData.famMem2Dob || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}>
                                            <Form.Select size="sm" name="famMem2Residing" value={formData.famMem2Residing || 'Yes'} onChange={handleInputChange}>
                                                <option value="Yes">Residing: Yes</option>
                                                <option value="No">Residing: No</option>
                                            </Form.Select>
                                        </Col>
                                        <Col md={2}>
                                            {formData.famMem2Residing === 'No' && (
                                                <Form.Control size="sm" placeholder="Town, State" name="famMem2Town" value={formData.famMem2Town || ''} onChange={handleInputChange} />
                                            )}
                                        </Col>
                                    </Row>
                                    {/* Member 3 */}
                                    <Row className="mb-2 g-2 align-items-center">
                                        <Col md={1}><span className="small fw-bold">Mem 3:</span></Col>
                                        <Col md={3}><Form.Control size="sm" placeholder="Name" name="famMem3Name" value={formData.famMem3Name || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control size="sm" placeholder="Relation" name="famMem3Relation" value={formData.famMem3Relation || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control type="date" lang="en-GB" size="sm" name="famMem3Dob" value={formData.famMem3Dob || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}>
                                            <Form.Select size="sm" name="famMem3Residing" value={formData.famMem3Residing || 'Yes'} onChange={handleInputChange}>
                                                <option value="Yes">Residing: Yes</option>
                                                <option value="No">Residing: No</option>
                                            </Form.Select>
                                        </Col>
                                        <Col md={2}>
                                            {formData.famMem3Residing === 'No' && (
                                                <Form.Control size="sm" placeholder="Town, State" name="famMem3Town" value={formData.famMem3Town || ''} onChange={handleInputChange} />
                                            )}
                                        </Col>
                                    </Row>
                                    {/* Member 4 */}
                                    <Row className="mb-2 g-2 align-items-center">
                                        <Col md={1}><span className="small fw-bold">Mem 4:</span></Col>
                                        <Col md={3}><Form.Control size="sm" placeholder="Name" name="famMem4Name" value={formData.famMem4Name || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control size="sm" placeholder="Relation" name="famMem4Relation" value={formData.famMem4Relation || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}><Form.Control type="date" lang="en-GB" size="sm" name="famMem4Dob" value={formData.famMem4Dob || ''} onChange={handleInputChange} /></Col>
                                        <Col md={2}>
                                            <Form.Select size="sm" name="famMem4Residing" value={formData.famMem4Residing || 'Yes'} onChange={handleInputChange}>
                                                <option value="Yes">Residing: Yes</option>
                                                <option value="No">Residing: No</option>
                                            </Form.Select>
                                        </Col>
                                        <Col md={2}>
                                            {formData.famMem4Residing === 'No' && (
                                                <Form.Control size="sm" placeholder="Town, State" name="famMem4Town" value={formData.famMem4Town || ''} onChange={handleInputChange} />
                                            )}
                                        </Col>
                                    </Row>
                                </Col>
                            </Row>
                        </div>

                        {/* Section 3: Identity & Bank Details */}
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-warning mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-warning-subtle text-warning rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-bank2"></i>
                                    </div>
                                    IDENTITY & BANK DETAILS
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Aadhar No. <span className="text-danger fw-bold">*</span></Form.Label>
                                        <div className="input-group input-group-sm">
                                            <Form.Control name="aadhar" required placeholder="xxxx-xxxx-xxxx" value={formData.aadhar || ''} onChange={handleInputChange} className="form-control-modern" />
                                            <Button variant="outline-secondary"><i className="bi bi-paperclip"></i></Button>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">PAN No.</Form.Label>
                                        <div className="input-group input-group-sm">
                                            <Form.Control name="pan" placeholder="ABCDE1234F" value={formData.pan || ''} onChange={handleInputChange} className="form-control-modern" />
                                            <Button variant="outline-secondary"><i className="bi bi-paperclip"></i></Button>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">UAN No.</Form.Label>
                                        <Form.Control size="sm" name="uan" value={formData.uan || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">ESIC No.</Form.Label>
                                        <Form.Control size="sm" name="esicNo" value={formData.esicNo || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>

                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">ESIC Branch Office</Form.Label>
                                        <Form.Control size="sm" name="esicBranchOffice" value={formData.esicBranchOffice || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">ESI Dispensary</Form.Label>
                                        <Form.Control size="sm" name="esiDispensary" value={formData.esiDispensary || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Provident Fund Details (विवरण)</Form.Label>
                                        <Form.Control as="textarea" rows={1} size="sm" name="pfDetails" value={formData.pfDetails || ''} onChange={handleInputChange} placeholder="यदि कोई विवरण हो तो यहाँ लिखें" className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Bank Name</Form.Label>
                                        <Form.Control size="sm" name="bankName" value={formData.bankName || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Account No.</Form.Label>
                                        <div className="input-group input-group-sm">
                                            <Form.Control name="accountNo" value={formData.accountNo || ''} onChange={handleInputChange} className="form-control-modern" />
                                            <Button variant="outline-secondary"><i className="bi bi-paperclip"></i></Button>
                                        </div>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">IFSC Code</Form.Label>
                                        <Form.Control size="sm" name="ifsc" value={formData.ifsc || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        {/* Section 4: Address Details */}
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-info mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-info-subtle text-info rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-geo-alt-fill"></i>
                                    </div>
                                    ADDRESS DETAILS
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Present Address</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="presentAddress" value={formData.presentAddress || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Permanent Address</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="permanentAddress" value={formData.permanentAddress || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Village/Town</Form.Label>
                                        <Form.Control size="sm" name="village" value={formData.village || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Post Office</Form.Label>
                                        <Form.Control size="sm" name="postOffice" value={formData.postOffice || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Thana</Form.Label>
                                        <Form.Control size="sm" name="thana" value={formData.thana || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Label className="small fw-bold text-secondary">Sub-division</Form.Label>
                                        <Form.Control size="sm" name="subDivision" value={formData.subDivision || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">State</Form.Label>
                                        <Form.Control size="sm" name="state" value={formData.state || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">District</Form.Label>
                                        <Form.Control size="sm" name="district" value={formData.district || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Present Pin Code</Form.Label>
                                        <Form.Control size="sm" name="pincode" value={formData.pincode || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Permanent Pin Code</Form.Label>
                                        <Form.Control size="sm" name="permanentPincode" value={formData.permanentPincode || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        {/* Section 4.5: Education & Experience Details */}
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-secondary mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-secondary-subtle text-secondary rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-mortarboard-fill"></i>
                                    </div>
                                    EDUCATION & EXPERIENCE
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Educational Qualification</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="educationalQualification" value={formData.educationalQualification || ''} onChange={handleInputChange} placeholder="e.g. B.Tech Graduate, MBA" className="form-control-modern" />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Work Experience</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="workExperience" value={formData.workExperience || ''} onChange={handleInputChange} placeholder="e.g. 5 Years in Sales, 2 Years in HR" className="form-control-modern" />
                                    </Col>
                                </Row>
                            </div>
                        </div>


                        {/* Section 4.55: Previous Employment History (For Form 11 - EPF/EPS) */}
                        <div className="bg-light p-3 rounded-3 mb-4 border">
                            <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">
                                PREVIOUS EMPLOYMENT HISTORY (For EPF/EPS Forms)
                                <small className="text-muted ms-2" style={{ fontSize: '0.7rem', fontWeight: 'normal' }}>
                                    <i className="bi bi-info-circle me-1"></i>Required for Form 11 and other EPF/EPS documents
                                </small>
                            </h6>
                            <Row className="g-3">
                                <Col md={12}>
                                    <h6 className="small fw-bold text-primary mb-2">Last Employment Details</h6>
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-bold text-muted">Last Company Name (M/s.)</Form.Label>
                                    <Form.Control size="sm" name="prevCompanyName" value={formData.prevCompanyName || ''} onChange={handleInputChange} placeholder="e.g. M/s. ABC Pvt Ltd" />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="small fw-bold text-muted">Last PF A/c No.</Form.Label>
                                    <Form.Control size="sm" name="prevPFAccount" value={formData.prevPFAccount || ''} onChange={handleInputChange} placeholder="PF Account Number" />
                                </Col>


                                <Col md={12} className="mt-3">
                                    <h6 className="small fw-bold text-primary mb-2">Prior Employment Details (Before Last)</h6>
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Prior Company Name</Form.Label>
                                    <Form.Control size="sm" name="priorCompanyName" value={formData.priorCompanyName || ''} onChange={handleInputChange} placeholder="M/s. Company" />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">Prior PF A/c No.</Form.Label>
                                    <Form.Control size="sm" name="priorPFAccount" value={formData.priorPFAccount || ''} onChange={handleInputChange} placeholder="PF Account" />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">From Date</Form.Label>
                                    <Form.Control size="sm" name="priorFromDate" value={formData.priorFromDate || ''} onChange={handleInputChange} placeholder="DD/MM/YYYY" />
                                </Col>
                                <Col md={3}>
                                    <Form.Label className="small fw-bold text-muted">To Date</Form.Label>
                                    <Form.Control size="sm" name="priorToDate" value={formData.priorToDate || ''} onChange={handleInputChange} placeholder="DD/MM/YYYY" />
                                </Col>

                                <Col md={12} className="mt-3">
                                    <h6 className="small fw-bold text-primary mb-2">Pension Fund Details</h6>
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Pension From Date</Form.Label>
                                    <Form.Control size="sm" name="pensionFromDate" value={formData.pensionFromDate || ''} onChange={handleInputChange} placeholder="DD/MM/YYYY" />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="small fw-bold text-muted">Pension To Date</Form.Label>
                                    <Form.Control size="sm" name="pensionToDate" value={formData.pensionToDate || ''} onChange={handleInputChange} placeholder="DD/MM/YYYY" />
                                </Col>

                                <Col md={12} className="mt-4">
                                    <h6 className="small fw-bold text-primary mb-3">Form 11 Declaration Checkboxes</h6>
                                    <div className="bg-white p-3 rounded border text-dark">
                                        <Form.Check
                                            type="checkbox"
                                            label="(c) Has withdrawn PF/Pension Fund amount"
                                            name="hasWithdrawnPF"
                                            checked={formData.hasWithdrawnPF}
                                            onChange={(e) => setFormData(prev => ({ ...prev, hasWithdrawnPF: e.target.checked }))}
                                            className="mb-2"
                                        />
                                        <Form.Check
                                            type="checkbox"
                                            label="(d) Has drawn pension benefits under Employee's Pension Scheme, 1995"
                                            name="hasDrawnPensionBenefits"
                                            checked={formData.hasDrawnPensionBenefits}
                                            onChange={(e) => setFormData(prev => ({ ...prev, hasDrawnPensionBenefits: e.target.checked }))}
                                            className="mb-2"
                                        />
                                        <Form.Check
                                            type="checkbox"
                                            label="(e) Has been a member of PF/Pension Fund before"
                                            name="hasBeenPFMember"
                                            checked={formData.hasBeenPFMember}
                                            onChange={(e) => setFormData(prev => ({ ...prev, hasBeenPFMember: e.target.checked }))}
                                        />
                                    </div>
                                </Col>
                            </Row>
                        </div>

                        {/* Section 4.6: Background / Questionnaire Details */}
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-danger mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-danger-subtle text-danger rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-shield-exclamation"></i>
                                    </div>
                                    BACKGROUND / QUESTIONNAIRE
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Related Company Employment?</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="relatedCompanyEmployment" value={formData.relatedCompanyEmployment || ''} onChange={handleInputChange} placeholder="Are you currently employed in any related company?" className="form-control-modern" />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Criminal Case History?</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="criminalCase" value={formData.criminalCase || ''} onChange={handleInputChange} placeholder="Were you caught in any criminal case?" className="form-control-modern" />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Misconduct Discharge?</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="misconductDischarge" value={formData.misconductDischarge || ''} onChange={handleInputChange} placeholder="Were you discharged in a case of misconduct?" className="form-control-modern" />
                                    </Col>
                                    <Col md={6}>
                                        <Form.Label className="small fw-bold text-secondary">Strike Participation?</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="strikeParticipation" value={formData.strikeParticipation || ''} onChange={handleInputChange} placeholder="Did you participate in any strike?" className="form-control-modern" />
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        {/* Section 4.7: References / Previous Employers Details */}
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-white border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-secondary mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-secondary-subtle text-secondary rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-people-fill"></i>
                                    </div>
                                    REFERENCES / PREVIOUS EMPLOYERS
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={12}>
                                        <h6 className="small fw-bold text-primary mb-2">Previous Employer 1</h6>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Address</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="prevEmp1Address" value={formData.prevEmp1Address || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Contact</Form.Label>
                                        <Form.Control size="sm" name="prevEmp1Contact" value={formData.prevEmp1Contact || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Known Person Name</Form.Label>
                                        <Form.Control size="sm" name="prevEmp1KnownPerson" value={formData.prevEmp1KnownPerson || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>

                                    <Col md={12} className="mt-3">
                                        <h6 className="small fw-bold text-primary mb-2">Previous Employer 2</h6>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Address</Form.Label>
                                        <Form.Control as="textarea" rows={2} size="sm" name="prevEmp2Address" value={formData.prevEmp2Address || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Contact</Form.Label>
                                        <Form.Control size="sm" name="prevEmp2Contact" value={formData.prevEmp2Contact || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                    <Col md={4}>
                                        <Form.Label className="small fw-bold text-secondary">Known Person Name</Form.Label>
                                        <Form.Control size="sm" name="prevEmp2KnownPerson" value={formData.prevEmp2KnownPerson || ''} onChange={handleInputChange} className="form-control-modern" />
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        {/* Section 5: Salary Structure */}
                        <div className="card shadow-sm border-0 mb-4 bg-success-subtle bg-opacity-10">
                            <div className="card-header bg-transparent border-bottom-0 pt-3 px-4">
                                <h6 className="fw-bold text-success mb-0 d-flex align-items-center">
                                    <div className="icon-box bg-success text-white rounded-circle me-2 p-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <i className="bi bi-cash-stack"></i>
                                    </div>
                                    SALARY STRUCTURE
                                </h6>
                            </div>
                            <div className="card-body p-4 pt-2">
                                <Row className="g-3">
                                    <Col md={2}>
                                        <Form.Label className="small fw-bold text-secondary">Basic <span className="text-danger fw-bold">*</span></Form.Label>
                                        <Form.Control size="sm" name="basicSalary" type="number" required value={formData.basicSalary || ''} onChange={handleInputChange} className="form-control-modern border-success-subtle" />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="small fw-bold text-secondary">HRA</Form.Label>
                                        <Form.Control size="sm" name="hra" type="number" value={formData.hra || ''} onChange={handleInputChange} className="form-control-modern border-success-subtle" />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="small fw-bold text-secondary">Conv. Allow</Form.Label>
                                        <Form.Control size="sm" name="convAllow" type="number" value={formData.convAllow || ''} onChange={handleInputChange} className="form-control-modern border-success-subtle" />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="small fw-bold text-secondary">Other Allow</Form.Label>
                                        <Form.Control size="sm" name="otherAllow" type="number" value={formData.otherAllow || ''} onChange={handleInputChange} className="form-control-modern border-success-subtle" />
                                    </Col>
                                    <Col md={2}>
                                        <div className="d-flex align-items-center justify-content-between mb-1">
                                            {isEditingLabel ? (
                                                <Form.Control
                                                    size="sm"
                                                    name="medicalAllowLabel"
                                                    value={formData.medicalAllowLabel}
                                                    onChange={handleInputChange}
                                                    onBlur={handleLabelBlur}
                                                    autoFocus
                                                    style={{ fontSize: '0.7rem', height: '20px', padding: '2px 5px' }}
                                                />
                                            ) : (
                                                <Form.Label
                                                    className="small fw-bold text-primary mb-0"
                                                    onClick={handleLabelClick}
                                                    style={{ cursor: 'pointer', borderBottom: '1px dashed #0d6efd' }}
                                                    title="Click to edit label"
                                                >
                                                    {formData.medicalAllowLabel || 'Medical'} <i className="bi bi-pencil small opacity-50"></i>
                                                </Form.Label>
                                            )}
                                        </div>
                                        <Form.Control size="sm" name="medicalAllow" type="number" value={formData.medicalAllow || ''} onChange={handleInputChange} className="form-control-modern border-success-subtle" />
                                    </Col>
                                    <Col md={2}>
                                        <Form.Label className="small fw-bold text-success">Gross Salary</Form.Label>
                                        <Form.Control size="sm" name="grossSalary" type="number" value={formData.grossSalary || ''} className="fw-bold text-success border-success bg-white form-control-modern" readOnly />
                                    </Col>
                                </Row>
                            </div>
                        </div>

                        <div className="d-flex justify-content-end gap-3 mt-4 pt-3 border-top">
                            <Button variant="outline-danger" size="lg" onClick={() => setShowAddModal(false)} disabled={isSubmitting} style={{ color: '#dc3545', borderColor: '#dc3545' }}>Cancel</Button>
                            <Button variant="primary" size="lg" type="submit" className="px-5 shadow-sm fw-bold" disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-check-lg me-2"></i>Save Employee
                                    </>
                                )}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>
            {/* View Employee Detail Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} centered size="lg" className="detail-view-modal">
                <Modal.Header closeButton className="bg-light border-0 custom-close-red">
                    <Modal.Title className="fw-bold text-primary">Employee Profile Details</Modal.Title>
                </Modal.Header>
                <Modal.Body id="printable-employee-profile" className="p-4" ref={componentRef}>
                    {selectedEmployee && (
                        <div className="employee-detail-card">
                            <div className="d-flex align-items-center mb-4 pb-3 border-bottom">
                                <div className="me-4">
                                    {selectedEmployee.photo ? (
                                        <img src={selectedEmployee.photo} alt={selectedEmployee.name} className="img-thumbnail" style={{ width: '120px', height: '140px', objectFit: 'cover' }} />
                                    ) : (
                                        <div className="bg-light border rounded d-flex align-items-center justify-content-center" style={{ width: '120px', height: '140px' }}>
                                            <i className="bi bi-person-fill text-muted display-1"></i>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h3 className="mb-1 fw-bold text-dark">{selectedEmployee.name}</h3>
                                    <p className="text-primary fw-bold mb-1">{selectedEmployee.role} | {selectedEmployee.department || 'N/A'}</p>
                                    <div className="d-flex gap-3 text-muted small">
                                        <span><i className="bi bi-hash me-1"></i>{selectedEmployee.emp_id}</span>
                                        <span><i className="bi bi-calendar-check me-1"></i>Joined: {formatDate(selectedEmployee.joining_date || selectedEmployee.joiningDate)}</span>
                                        <Badge bg="success" pill>{selectedEmployee.status}</Badge>
                                    </div>
                                </div>
                            </div>

                            <Row className="g-4">
                                <Col md={6}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Personal Information</h6>
                                    <div className="mb-2"><strong>Father's Name:</strong> {selectedEmployee.father_name || 'N/A'}</div>

                                    <div className="mb-2"><strong>Date of Birth:</strong> {formatDate(selectedEmployee.dob)}</div>
                                    <div className="mb-2"><strong>Gender:</strong> {selectedEmployee.gender || 'N/A'}</div>
                                    <div className="mb-2"><strong>Marital Status:</strong> {selectedEmployee.marital_status || 'N/A'}</div>
                                    <div className="mb-2"><strong>Email:</strong> {selectedEmployee.email}</div>
                                    <div className="mb-2"><strong>Phone:</strong> {selectedEmployee.phone || 'N/A'}</div>
                                </Col>
                                <Col md={6}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Job & Deployment</h6>
                                    <div className="mb-2"><strong>Branch:</strong> {selectedEmployee.branch || 'N/A'}</div>
                                    <div className="mb-2"><strong>Location:</strong> {selectedEmployee.location || 'N/A'}</div>
                                    <div className="mb-2"><strong>Shift:</strong> {selectedEmployee.shift || 'N/A'} ({selectedEmployee.shift_from} - {selectedEmployee.shift_to})</div>
                                    <div className="mb-2"><strong>Designation:</strong> {selectedEmployee.role}</div>
                                </Col>
                                <Col md={6}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Identity & Bank</h6>
                                    <div className="mb-2"><strong>Aadhar No:</strong> {selectedEmployee.aadhar_no || 'N/A'}</div>
                                    <div className="mb-2"><strong>PAN No:</strong> {selectedEmployee.pan_no || 'N/A'}</div>
                                    <div className="mb-2"><strong>UAN No:</strong> {selectedEmployee.uan_no || 'N/A'}</div>
                                    <div className="mb-2"><strong>ESIC No:</strong> {selectedEmployee.esic_no || 'N/A'}</div>
                                    <div className="mb-2"><strong>Prev. ESIC No:</strong> {selectedEmployee.previous_esic_no || 'N/A'}</div>
                                    <div className="mb-2 text-wrap"><strong>PF Details:</strong> {selectedEmployee.pf_details || 'N/A'}</div>
                                    <div className="mb-2"><strong>Bank Name:</strong> {selectedEmployee.bank_name || 'N/A'}</div>
                                    <div className="mb-2"><strong>Account No:</strong> {selectedEmployee.account_no || 'N/A'}</div>
                                    <div className="mb-2"><strong>IFSC Code:</strong> {selectedEmployee.ifsc_code || 'N/A'}</div>
                                </Col>
                                <Col md={6}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Salary Structure</h6>
                                    <div className="mb-1 d-flex justify-content-between"><span>Basic Salary:</span> <span>₹{selectedEmployee.basic_salary}</span></div>
                                    <div className="mb-1 d-flex justify-content-between"><span>HRA:</span> <span>₹{selectedEmployee.hra}</span></div>
                                    <div className="mb-1 d-flex justify-content-between"><span>Conveyance:</span> <span>₹{selectedEmployee.conv_allow}</span></div>
                                    <div className="mb-1 d-flex justify-content-between"><span>{selectedEmployee.medical_allow_label || 'Medical'}:</span> <span>₹{selectedEmployee.medical_allow}</span></div>
                                    <div className="mb-1 d-flex justify-content-between border-top pt-1 mt-1 fw-bold text-success">
                                        <span>Gross Monthly:</span> <span>₹{selectedEmployee.gross_salary}</span>
                                    </div>
                                </Col>
                                <Col md={12}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Address</h6>
                                    <div className="mb-2"><strong>Present:</strong> {selectedEmployee.present_address || 'N/A'}</div>
                                    <div className="mb-2"><strong>Permanent:</strong> {selectedEmployee.permanent_address || 'N/A'}</div>
                                    <div><strong>City/Dist:</strong> {selectedEmployee.district}, {selectedEmployee.state} - {selectedEmployee.pincode}</div>
                                </Col>
                                <Col md={12}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Education & Experience</h6>
                                    <div className="mb-2"><strong>Educational Qualification:</strong> {selectedEmployee.educational_qualification || selectedEmployee.educationalQualification || 'N/A'}</div>
                                    <div className="mb-2"><strong>Work Experience:</strong> {selectedEmployee.work_experience || selectedEmployee.workExperience || 'N/A'}</div>
                                </Col>
                                <Col md={12}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Background Info</h6>
                                    <div className="mb-1"><strong>Related Co. Employment:</strong> {selectedEmployee.related_company_employment || selectedEmployee.relatedCompanyEmployment || 'N/A'}</div>
                                    <div className="mb-1"><strong>Criminal Case:</strong> {selectedEmployee.criminal_case || selectedEmployee.criminalCase || 'None'}</div>
                                    <div className="mb-1"><strong>Misconduct Discharge:</strong> {selectedEmployee.misconduct_discharge || selectedEmployee.misconductDischarge || 'None'}</div>
                                    <div className="mb-1"><strong>Strike Participation:</strong> {selectedEmployee.strike_participation || selectedEmployee.strikeParticipation || 'None'}</div>
                                </Col>
                                <Col md={6}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Reference 1</h6>
                                    <p className="small mb-1"><strong>Addr:</strong> {selectedEmployee.prev_emp1_address || 'N/A'}</p>
                                    <p className="small mb-1"><strong>Contact:</strong> {selectedEmployee.prev_emp1_contact || 'N/A'}</p>
                                    <p className="small mb-0"><strong>Person:</strong> {selectedEmployee.prev_emp1_known_person || 'N/A'}</p>
                                </Col>
                                <Col md={6}>
                                    <h6 className="fw-bold text-muted text-uppercase small border-bottom pb-1 mb-2">Reference 2</h6>
                                    <p className="small mb-1"><strong>Addr:</strong> {selectedEmployee.prev_emp2_address || 'N/A'}</p>
                                    <p className="small mb-1"><strong>Contact:</strong> {selectedEmployee.prev_emp2_contact || 'N/A'}</p>
                                    <p className="small mb-0"><strong>Person:</strong> {selectedEmployee.prev_emp2_known_person || 'N/A'}</p>
                                </Col>
                            </Row>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer className="bg-light border-0">
                    <Button variant="danger" className="px-4" onClick={() => setShowViewModal(false)}>Close</Button>
                    <Button variant="primary" onClick={handlePrint}>
                        <i className="bi bi-download me-2"></i>Download / Print
                    </Button>
                </Modal.Footer>
            </Modal>

        </div>
    );
};

export default AdminEmployeeDetails;
