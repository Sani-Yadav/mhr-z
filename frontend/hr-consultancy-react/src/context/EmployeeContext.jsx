import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { apiUrl } from '../config/api';
import { EmployeeContext } from './EmployeeContextObject';

export const EmployeeProvider = ({ children }) => {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user, getAuthToken } = useAuth();

    const fetchEmployees = useCallback(async () => {
        try {
            setLoading(true);
            const token = await getAuthToken();
            // In a real app with Auth, we'd pass org_id or token
            // For now, let's just fetch all or filter if user has org info
            const url = user?.organizationId
                ? apiUrl(`/api/employees/?organization=${user.organizationId}`)
                : apiUrl('/api/employees/');

            const response = await fetch(url, {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(data);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
        } finally {
            setLoading(false);
        }
    }, [getAuthToken, user?.organizationId]);

    useEffect(() => {
        fetchEmployees();
    }, [fetchEmployees]);

    const addEmployee = async (data) => {
        try {
            const token = await getAuthToken();
            // Organization ID must come from the logged-in admin session.
            // Do not guess/fallback to random org, otherwise bulk-import saves in the wrong org.
            let orgId = user?.organizationId;
            if (!orgId) {
                try {
                    orgId = JSON.parse(localStorage.getItem('mhc_user_session') || 'null')?.organizationId;
                } catch {
                    orgId = null;
                }
            }

            if (!orgId) {
                console.error('[addEmployee] Missing organizationId in session.');
                return { success: false, message: 'Organization ID missing. Please logout/login again.' };
            }

            const skipEmptyFields = Boolean(data?.skipEmptyFields);
            const isUpdate = data.isUpdate && data.id;
            const appendField = (key, value) => {
                if (value === undefined || value === null) return;
                const str = typeof value === 'string' ? value : String(value);
                if (skipEmptyFields && isUpdate && str.trim() === '') return;
                formData.append(key, value);
            };

            // Map frontend fields (camelCase) to backend fields (snake_case)
            const formData = new FormData();
            appendField('organization', orgId);
            appendField('emp_id', String(data.employeeCode || '').trim().toUpperCase());
            appendField('name', String(data.name || '').trim());
            appendField('surname', data.surname || '');
            appendField('email', data.email || '');
            appendField('role', isUpdate ? (data.role ?? '') : (data.role || 'Employee'));
            appendField('status', isUpdate ? (data.status ?? '') : (data.status || 'Active'));
            appendField('father_name', data.fatherName || '');
            appendField('gender', data.gender || '');
            appendField('marital_status', data.maritalStatus || '');
            appendField('religion', data.religion || '');
            if (data.dob) appendField('dob', data.dob);
            appendField('phone', data.phone || '');
            appendField('department', data.department || '');
            if (data.joiningDate) appendField('joining_date', data.joiningDate);
            appendField('branch', data.branch || '');
            appendField('location', data.location || '');
            appendField('shift', data.shift || '');
            if (data.shiftFrom) appendField('shift_from', data.shiftFrom);
            if (data.shiftTo) appendField('shift_to', data.shiftTo);
            appendField('aadhar_no', data.aadhar || '');
            appendField('pan_no', data.pan || '');
            appendField('uan_no', data.uan || '');
            appendField('esic_no', data.esicNo || '');
            appendField('esic_no', data.esicNo || '');
            appendField('esic_branch_office', data.esicBranchOffice || ''); // Added
            appendField('esi_dispensary', data.esiDispensary || ''); // Added
            appendField('previous_esic_no', data.previousEsicNo || ''); // Added
            appendField('previous_employer_name_address', data.previousEmployerNameAddress || ''); // Added (c) Name & Address
            appendField('previous_employer_email', data.previousEmployerEmail || ''); // Added email address
            appendField('employer_code', data.employerCodeNo || ''); // Added employer_code mapping
            appendField('pf_details', data.pfDetails || '');
            appendField('bank_name', data.bankName || '');
            appendField('account_no', data.accountNo || '');
            appendField('ifsc_code', data.ifsc || '');
            appendField('present_address', data.presentAddress || '');
            appendField('permanent_address', data.permanentAddress || '');
            appendField('village', data.village || '');
            appendField('post_office', data.postOffice || '');
            appendField('thana', data.thana || '');
            appendField('sub_division', data.subDivision || '');
            appendField('state', data.state || '');
            appendField('district', data.district || '');
            appendField('pincode', data.pincode || '');
            appendField('permanent_pincode', data.permanentPincode || '');

            // New Education & Experience Fields
            appendField('educational_qualification', data.educationalQualification || '');
            appendField('work_experience', data.workExperience || '');

            // New Background / Questionnaire Fields
            appendField('related_company_employment', data.relatedCompanyEmployment || '');
            appendField('criminal_case', data.criminalCase || '');
            appendField('misconduct_discharge', data.misconductDischarge || '');
            appendField('strike_participation', data.strikeParticipation || '');

            // New References / Previous Employers Fields
            appendField('prev_emp1_address', data.prevEmp1Address || '');
            appendField('prev_emp1_contact', data.prevEmp1Contact || '');
            appendField('prev_emp1_known_person', data.prevEmp1KnownPerson || '');
            appendField('prev_emp2_address', data.prevEmp2Address || '');
            appendField('prev_emp2_contact', data.prevEmp2Contact || '');
            appendField('prev_emp2_known_person', data.prevEmp2KnownPerson || '');

            // Nomination Details (Form 2)
            appendField('nominee_name', data.nomineeName || '');
            appendField('nominee_relation', data.nomineeRelation || '');
            appendField('nominee_dob', data.nomineeDob || '');
            appendField('nominee_address', data.nomineeAddress || '');

            // Gratuity Nominees (Form F)
            appendField('gratuity_nominee1_name', data.gratuityNominee1Name || '');
            appendField('gratuity_nominee1_relation', data.gratuityNominee1Relation || '');
            appendField('gratuity_nominee1_age', data.gratuityNominee1Age || '');
            appendField('gratuity_nominee1_share', data.gratuityNominee1Share || '');
            appendField('gratuity_nominee2_name', data.gratuityNominee2Name || '');
            appendField('gratuity_nominee2_relation', data.gratuityNominee2Relation || '');
            appendField('gratuity_nominee2_age', data.gratuityNominee2Age || '');
            appendField('gratuity_nominee2_share', data.gratuityNominee2Share || '');

            // Witnesses
            appendField('witness1_name', data.witness1Name || '');
            appendField('witness1_address', data.witness1Address || '');
            appendField('witness2_name', data.witness2Name || '');
            appendField('witness2_address', data.witness2Address || '');

            // Family Members (Form 1)
            appendField('fam_mem1_name', data.famMem1Name || '');
            appendField('fam_mem1_relation', data.famMem1Relation || '');
            appendField('fam_mem1_dob', data.famMem1Dob || '');
            appendField('fam_mem1_residing', isUpdate ? (data.famMem1Residing ?? '') : (data.famMem1Residing || 'Yes'));
            appendField('fam_mem1_town', data.famMem1Town || '');
            appendField('fam_mem1_state', data.famMem1State || '');

            appendField('fam_mem2_name', data.famMem2Name || '');
            appendField('fam_mem2_relation', data.famMem2Relation || '');
            appendField('fam_mem2_dob', data.famMem2Dob || '');
            appendField('fam_mem2_residing', isUpdate ? (data.famMem2Residing ?? '') : (data.famMem2Residing || 'Yes'));
            appendField('fam_mem2_town', data.famMem2Town || '');
            appendField('fam_mem2_state', data.famMem2State || '');

            appendField('fam_mem3_name', data.famMem3Name || '');
            appendField('fam_mem3_relation', data.famMem3Relation || '');
            appendField('fam_mem3_dob', data.famMem3Dob || '');
            appendField('fam_mem3_residing', isUpdate ? (data.famMem3Residing ?? '') : (data.famMem3Residing || 'Yes'));
            appendField('fam_mem3_town', data.famMem3Town || '');
            appendField('fam_mem3_state', data.famMem3State || '');

            appendField('fam_mem4_name', data.famMem4Name || '');
            appendField('fam_mem4_relation', data.famMem4Relation || '');
            appendField('fam_mem4_dob', data.famMem4Dob || '');
            appendField('fam_mem4_residing', isUpdate ? (data.famMem4Residing ?? '') : (data.famMem4Residing || 'Yes'));
            appendField('fam_mem4_town', data.famMem4Town || '');
            appendField('fam_mem4_state', data.famMem4State || '');

            appendField('basic_salary', data.basicSalary);
            appendField('hra', data.hra);
            appendField('conv_allow', data.convAllow);
            appendField('other_allow', data.otherAllow);
            appendField('medical_allow', data.medicalAllow);
            appendField('medical_allow_label', isUpdate ? (data.medicalAllowLabel ?? '') : (data.medicalAllowLabel || 'Medical'));
            appendField('gross_salary', data.grossSalary);

            // Lunch Timings
            if (data.lunchStart) appendField('lunch_start', data.lunchStart);
            if (data.lunchEnd) appendField('lunch_end', data.lunchEnd);

            // Previous Employment (Form 11)
            appendField('prev_company_name', data.prevCompanyName || '');
            appendField('prev_pf_account', data.prevPFAccount || '');
            appendField('prev_exit_date', data.prevExitDate || '');
            appendField('prior_company_name', data.priorCompanyName || '');
            appendField('prior_pf_account', data.priorPFAccount || '');
            appendField('prior_from_date', data.priorFromDate || '');
            appendField('prior_to_date', data.priorToDate || '');

            // Pension Details
            appendField('pension_from_date', data.pensionFromDate || '');
            appendField('pension_to_date', data.pensionToDate || '');

            // Form 11 Declarations (Booleans)
            // sending 'True'/'False' string for Django boolean field compatibility with FormData
            if (!skipEmptyFields || !isUpdate) {
                formData.append('has_withdrawn_pf', data.hasWithdrawnPF ? 'True' : 'False');
                formData.append('has_drawn_pension_benefits', data.hasDrawnPensionBenefits ? 'True' : 'False');
                formData.append('has_been_pf_member', data.hasBeenPFMember ? 'True' : 'False');
            }

            // Add photo if exists
            if (data.photo) {
                formData.append('photo', data.photo);
            }

            const url = isUpdate ? apiUrl(`/api/employees/${data.id}/`) : apiUrl('/api/employees/');
            const method = isUpdate ? 'PATCH' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                // Note: Don't set Content-Type header when using FormData
                body: formData
            });

            if (response.ok) {
                const resultData = await response.json();
                if (isUpdate) {
                    setEmployees(prev => prev.map(emp => emp.id === data.id ? resultData : emp));
                } else {
                    setEmployees(prev => [...prev, resultData]);
                }
                return { success: true, message: isUpdate ? 'Employee updated successfully.' : 'Employee added successfully.' };
            } else {
                const errorData = await response.json();
                console.error('[addEmployee] FAILED - Server Response:', response.status, errorData);

                // Enhanced error parsing logic
                let errorMessage = 'Check form data.';

                if (typeof errorData === 'string') {
                    errorMessage = errorData;
                } else if (Array.isArray(errorData)) {
                    errorMessage = errorData[0];
                } else if (typeof errorData === 'object') {
                    // Start looking for the first available error message
                    const keys = Object.keys(errorData);
                    if (keys.length > 0) {
                        const firstError = errorData[keys[0]];
                        if (Array.isArray(firstError)) {
                            // Backend often returns { field: ["Error message"] }
                            errorMessage = `${keys[0]}: ${firstError[0]}`;
                        } else if (typeof firstError === 'string') {
                            errorMessage = firstError;
                        } else {
                            // Fallback if structure is complex
                            errorMessage = JSON.stringify(firstError);
                        }
                    } else if (errorData.detail) {
                        // Django DRF often returns { detail: "message" }
                        errorMessage = errorData.detail;
                    }
                }

                return { success: false, message: errorMessage };
            }
        } catch (error) {
            console.error('[addEmployee] Network/Client error:', error);
            console.error('[addEmployee] Error stack:', error.stack);
            return { success: false, message: `Network error: ${error.message}` };
        }
    };

    const updateEmployee = async (id, updates) => {
        // Find internal DB ID vs emp_id if needed, but assuming param 'id' is DB ID
        try {
            const token = await getAuthToken();
            const response = await fetch(apiUrl(`/api/employees/${id}/`), {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: JSON.stringify(updates)
            });
            if (response.ok) {
                const updated = await response.json();
                setEmployees(prev => prev.map(emp => emp.id === id ? updated : emp));
                return { success: true };
            } else {
                const errorData = await response.json();
                console.error('Update failed:', errorData);

                // Enhanced error parsing logic (Same as addEmployee)
                let errorMessage = 'Update failed.';

                if (typeof errorData === 'string') {
                    errorMessage = errorData;
                } else if (Array.isArray(errorData)) {
                    errorMessage = errorData[0];
                } else if (typeof errorData === 'object') {
                    const keys = Object.keys(errorData);
                    if (keys.length > 0) {
                        const firstError = errorData[keys[0]];
                        if (Array.isArray(firstError)) {
                            errorMessage = `${keys[0]}: ${firstError[0]}`;
                        } else if (typeof firstError === 'string') {
                            errorMessage = firstError;
                        }
                    } else if (errorData.detail) {
                        errorMessage = errorData.detail;
                    }
                }
                // Return failure with message so component can display it
                return { success: false, message: errorMessage };
            }
        } catch (error) {
            console.error('Update failed:', error);
            return { success: false, message: 'Network error occurred.' };
        }
    };

    const deleteEmployee = async (id) => {
        try {
            const token = await getAuthToken();
            const response = await fetch(apiUrl(`/api/employees/${id}/`), {
                method: 'DELETE',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            });

            if (response.ok) {
                setEmployees(prev => prev.filter(emp => emp.id !== id));
                return { success: true };
            } else {
                // Try to get error message from server
                let errorMessage = "Failed to delete employee.";
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.detail || errorData.message || JSON.stringify(errorData);
                } catch {
                    errorMessage = `Server returned ${response.status} ${response.statusText}`;
                }
                console.error('Delete failed:', errorMessage);
                return { success: false, message: errorMessage };
            }
        } catch (error) {
            console.error('Delete failed:', error);
            return { success: false, message: error.message || "Network error" };
        }
    };

    return (
        <EmployeeContext.Provider value={{ employees, addEmployee, updateEmployee, deleteEmployee, loading, refreshEmployees: fetchEmployees }}>
            {children}
        </EmployeeContext.Provider>
    );
};
