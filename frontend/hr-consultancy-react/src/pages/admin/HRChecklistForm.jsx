import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import '../../assets/css/admin-government-forms.css';
import '../../assets/css/hr-checklist-form.css';
import { useAppointmentWizard } from '../../context/useAppointmentWizard';
import { useAuth } from '../../context/useAuth';
import { useEmployees } from '../../context/useEmployees';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'react-toastify';

const HRChecklistForm = ({ wizard = false }) => {
    const navigate = useNavigate();
    const location = useLocation(); // ADDED
    const { user, getAuthToken } = useAuth();
    const { employees } = useEmployees();
    const printRef = useRef(null);
    const { hrChecklistData, setHrChecklistData } = useAppointmentWizard();

    const [formData, setFormData] = useState({
        name: '',
        code: '',
        // 18 checklist items (d1 to d18)
        d1: false,  // Application Form
        d2: false,  // Appointment Letter
        d3: false,  // Personal Record of Employment
        d4: false,  // Handbook of Employees
        d5: false,  // Salary Structure of Employee
        d6: false,  // Form "D"
        d7: false,  // ESI Declaration
        d8: false,  // PF Form 2 (Revised)
        d9: false,  // Declaration Form (Gratuity)
        d10: false, // Form 11 (Revised)
        d11: false, // Copy of Identity Card
        d12: false, // Copy of ESI Card
        d13: false, // Employee Training Register
        d14: false, // CT-PAT Training
        d15: false, // Background Checking Report
        d16: false, // Confirmation Letter
        d17_drCertificate: false,    // Age Proof - Dr. Certificate
        d17_panCard: false,          // Age Proof - PAN Card
        d17_voterCard: false,        // Age Proof - Voter Card
        d17_schoolCertificate: false, // Age Proof - School Certificate
        d17_aadharCard: false,       // Age Proof - Aadhar Card
        d17_dl: false,               // Age Proof - DL
        d18: false, // Medical check-up
    });

    const authHeaders = React.useCallback(async () => {
        const token = await getAuthToken();
        if (token) {
            try {
                const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
                console.debug('HRChecklist token payload', payload);
            } catch (e) {
                console.warn('HRChecklist token decode failed', e);
            }
            return { Authorization: `Bearer ${token}` };
        }
        console.warn('HRChecklist: no auth token available');
        return {};
    }, [getAuthToken]);

    const fetchExistingChecklist = React.useCallback(async (code) => {
        try {
            const headers = await authHeaders();
            if (!headers.Authorization) {
                toast.error('Login token missing. Please login again.');
                return;
            }
            const orgId = user?.organizationId;
            const query = new URLSearchParams({ organization: orgId, emp_code: code });
            const response = await fetch(`/api/hr-checklists/?${query.toString()}`, {
                headers
            });

            if (response.ok) {
                const data = await response.json();
                if (data && data.length > 0) {
                    const cl = data[0];
                    setFormData(prev => ({
                        ...prev,
                        d1: cl.d1, d2: cl.d2, d3: cl.d3,
                        d4: cl.d4, d5: cl.d5, d6: cl.d6,
                        d7: cl.d7, d8: cl.d8, d9: cl.d9,
                        d10: cl.d10, d11: cl.d11, d12: cl.d12,
                        d13: cl.d13, d14: cl.d14, d15: cl.d15,
                        d16: cl.d16,
                        d17_drCertificate: cl.d17_drCertificate,
                        d17_panCard: cl.d17_panCard,
                        d17_voterCard: cl.d17_voterCard,
                        d17_schoolCertificate: cl.d17_schoolCertificate,
                        d17_aadharCard: cl.d17_aadharCard,
                        d17_dl: cl.d17_dl,
                        d18: cl.d18,
                    }));
                } else {
                    // Reset checkboxes if no existing checklist found
                    setFormData(prev => ({
                        ...prev,
                        d1: false, d2: false, d3: false, d4: false, d5: false,
                        d6: false, d7: false, d8: false, d9: false, d10: false,
                        d11: false, d12: false, d13: false, d14: false, d15: false,
                        d16: false, d18: false,
                        d17_drCertificate: false, d17_panCard: false, d17_voterCard: false,
                        d17_schoolCertificate: false, d17_aadharCard: false, d17_dl: false,
                    }));
                }
            }
        } catch (error) {
            console.error("Error fetching existing checklist:", error);
        }
    }, [authHeaders, user?.organizationId]);

    const fetchEmployeeDetails = React.useCallback(async (codeOverride) => {
        const codeToSearch = typeof codeOverride === 'string' ? codeOverride : formData.code;
        if (!codeToSearch || codeToSearch.trim() === '') return;

        // Reset name and checkboxes before fetching fresh data
        setFormData(prev => ({
            ...prev,
            name: '',
            d1: false, d2: false, d3: false, d4: false, d5: false,
            d6: false, d7: false, d8: false, d9: false, d10: false,
            d11: false, d12: false, d13: false, d14: false, d15: false,
            d16: false, d17_drCertificate: false, d17_panCard: false,
            d17_voterCard: false, d17_schoolCertificate: false,
            d17_aadharCard: false, d17_dl: false, d18: false,
        }));

        // Load existing checklist if any
        fetchExistingChecklist(codeToSearch);

        try {
            const headers = await authHeaders();
            if (!headers.Authorization) return;
            const orgId = user?.organizationId;
            const query = new URLSearchParams({ emp_id: codeToSearch, organization: orgId });
            const response = await fetch(`/api/employees/get_by_code/?${query.toString()}`, {
                headers
            });

            if (response.ok) {
                const empData = await response.json();
                if (empData) {
                    setFormData(prev => ({
                        ...prev,
                        name: empData.name || '',
                    }));
                }
            }
        } catch (error) {
            console.error("Error fetching employee:", error);
            // Fallback to local context if API fails
            if (employees.length > 0) {
                const foundEmp = employees.find(emp =>
                    String(emp.emp_id).toLowerCase() === String(codeToSearch).toLowerCase()
                );
                if (foundEmp) {
                    setFormData(prev => ({ ...prev, name: foundEmp.name }));
                }
            }
        }
    }, [authHeaders, employees, fetchExistingChecklist, formData.code, user?.organizationId]);

    useEffect(() => {
        // Priority 1: existingChecklist from Edit flow
        if (location.state?.existingChecklist) {
            const cl = location.state.existingChecklist;
            setFormData({
                name: cl.emp_name || '',
                code: cl.emp_code || '',
                d1: cl.d1, d2: cl.d2, d3: cl.d3,
                d4: cl.d4, d5: cl.d5, d6: cl.d6,
                d7: cl.d7, d8: cl.d8, d9: cl.d9,
                d10: cl.d10, d11: cl.d11, d12: cl.d12,
                d13: cl.d13, d14: cl.d14, d15: cl.d15,
                d16: cl.d16,
                d17_drCertificate: cl.d17_drCertificate,
                d17_panCard: cl.d17_panCard,
                d17_voterCard: cl.d17_voterCard,
                d17_schoolCertificate: cl.d17_schoolCertificate,
                d17_aadharCard: cl.d17_aadharCard,
                d17_dl: cl.d17_dl,
                d18: cl.d18,
            });
            return;
        }

        // Priority 2: Auto-fill from Universal Search
        if (location.state?.searchCode) {
            setFormData(prev => ({ ...prev, code: location.state.searchCode }));
            fetchEmployeeDetails(location.state.searchCode);
            return;
        }

        // Priority 3: Wizard Context
        if (wizard) {
            if (hrChecklistData) setFormData(hrChecklistData);
            return;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wizard, hrChecklistData, location.state]);

    // Auto-fill name and checklist when code matches an employee
    useEffect(() => {
        if (formData.code && employees.length > 0) {
            const foundEmp = employees.find(emp =>
                String(emp.emp_id).toLowerCase() === String(formData.code).toLowerCase()
            );
            if (foundEmp && foundEmp.name !== formData.name) {
                setFormData(prev => ({
                    ...prev,
                    name: foundEmp.name
                }));
                // Also try to load their checklist automatically
                fetchExistingChecklist(formData.code);
            }
        }
    }, [fetchExistingChecklist, formData.code, formData.name, employees]);


    const handleInputChange = (e) => {
        const { name, value } = e.target;

        if (name === 'code') {
            // --- AUTO-RESET IF CODE CHANGES ---
            setFormData(prev => ({
                ...prev,
                code: value,
                name: '', // Clear name
                // Clear all checkboxes
                d1: false, d2: false, d3: false, d4: false, d5: false,
                d6: false, d7: false, d8: false, d9: false, d10: false,
                d11: false, d12: false, d13: false, d14: false, d15: false,
                d16: false, d18: false,
                d17_drCertificate: false, d17_panCard: false, d17_voterCard: false,
                d17_schoolCertificate: false, d17_aadharCard: false, d17_dl: false,
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleCheckboxChange = (e) => {
        const { name, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: checked
        }));
    };

    // Calculate total completed items
    const calculateTotal = () => {
        let total = 0;
        // Items 1-16
        for (let i = 1; i <= 16; i++) {
            if (formData[`d${i}`]) total++;
        }
        // Item 17 (Age Proof) - if any sub-item is checked, count as 1
        if (formData.d17_drCertificate || formData.d17_panCard || formData.d17_voterCard ||
            formData.d17_schoolCertificate || formData.d17_aadharCard || formData.d17_dl) {
            total++;
        }
        // Item 18
        if (formData.d18) total++;
        return total;
    };

    const totalCompleted = calculateTotal();
    const status = totalCompleted === 18 ? 'FILE COMPLETE' : 'FILE PENDING';

    const handleSave = async () => {
        if (!formData.name || !String(formData.name).trim() || !formData.code || !String(formData.code).trim()) {
            toast.warning('Please fill Employee Name and Code before saving.');
            return;
        }

        const orgId = user?.organizationId;
        if (!orgId) {
            toast.error('Organization ID nahi mili. Please logout karke dobara login karein.');
            return;
        }

        try {
            const payload = {
                organization: orgId,
                emp_code: formData.code,
                emp_name: formData.name,
                d1: formData.d1, d2: formData.d2, d3: formData.d3,
                d4: formData.d4, d5: formData.d5, d6: formData.d6,
                d7: formData.d7, d8: formData.d8, d9: formData.d9,
                d10: formData.d10, d11: formData.d11, d12: formData.d12,
                d13: formData.d13, d14: formData.d14, d15: formData.d15,
                d16: formData.d16,
                d17_drCertificate: formData.d17_drCertificate,
                d17_panCard: formData.d17_panCard,
                d17_voterCard: formData.d17_voterCard,
                d17_schoolCertificate: formData.d17_schoolCertificate,
                d17_aadharCard: formData.d17_aadharCard,
                d17_dl: formData.d17_dl,
                d18: formData.d18,
            };

            const response = await fetch('/api/hr-checklists/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(await authHeaders())
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                console.error('HRChecklist save error', response.status, err);
                throw new Error(err.detail || err.message || JSON.stringify(err));
            }

            // If in wizard mode, also update the context
            if (wizard) {
                setHrChecklistData(formData);
            }

            toast.success('Checklist database mein save ho gayi!');
        } catch (error) {
            console.error('Save error:', error);
            const errMsg = error?.response?.data ? JSON.stringify(error.response.data) : error.message;
            toast.error(`Not Save Data: ${errMsg}`);
        }
    };

    const handleNext = () => {
        if (!formData.name || !String(formData.name).trim() || !formData.code || !String(formData.code).trim()) {
            toast.warning('Please fill Name and Code.');
            return;
        }
        setHrChecklistData(formData);
        navigate('/admin/appointment-letter/final-preview');
    };

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: 'HR_Checklist'
    });

    const handleDownloadPDF = async () => {
        if (!printRef.current) return;

        try {
            const canvas = await html2canvas(printRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const imgWidth = 210;
            const pageHeight = 297;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;

            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`HR_Checklist_${formData.code || 'Document'}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            toast.error('Error generating PDF. Please try again.');
        }
    };

    const checklistItems = [
        { id: 'd1', label: 'Application Form', pages: '1 of 1' },
        { id: 'd2', label: 'Appointment Letter', pages: '1 of 2' },
        { id: 'd3', label: 'Personal Record of Employment', pages: '1 of 1' },
        { id: 'd4', label: 'Handbook of Employees', pages: '1 of 2' },
        { id: 'd5', label: 'Salary Structure of Employee', pages: '1 of 1' },
        { id: 'd6', label: 'Form "D"', pages: '1 of 1' },
        { id: 'd7', label: 'ESI Declaration', pages: '1 of 2' },
        { id: 'd8', label: 'PF Form 2 (Revised)', pages: '1 of 2' },
        { id: 'd9', label: 'Declaration Form (Gratuity)', pages: '1 of 2' },
        { id: 'd10', label: 'Form 11 (Revised)', pages: '1 of 1' },
        { id: 'd11', label: 'Copy of Identity Card', pages: '1 of 1' },
        { id: 'd12', label: 'Copy of ESI Card', pages: '1 of 1' },
        { id: 'd13', label: 'Employee Training Register', pages: '1 of 1' },
        { id: 'd14', label: 'CT-PAT Training', pages: '1 of 1' },
        { id: 'd15', label: 'Background Checking Report', pages: '1 of 1' },
        { id: 'd16', label: 'Confirmation Letter', pages: '1 of 1' },
        { id: 'd17', label: 'Copy of Age Proof', pages: '', isAgeProof: true },
        { id: 'd18', label: 'Medical check-up', pages: '1 of 1' },
    ];

    return (
        <div className="animate-entry gov-form">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 className="text-brand fw-bold mb-1">HR Checklist Form</h4>
                    <p className="text-muted small mb-0">Fill in employee details and mark checklist items.</p>
                </div>
                <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => navigate(wizard ? '/admin/appointment-letter/form' : '/admin/hr-checklist')}
                >
                    <i className="bi bi-arrow-left me-1"></i> Back
                </button>
            </div>

            <div className="card glass-panel shadow-sm mb-4">
                <div className="card-header bg-white">
                    <h6 className="mb-0 text-primary fw-bold">Employee Information</h6>
                </div>
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label fw-bold">Code *</label>
                            <div className="input-group">
                                <input
                                    type="text"
                                    className="form-control"
                                    name="code"
                                    placeholder="Enter Employee Code (e.g. EMP001)"
                                    value={formData.code}
                                    onChange={handleInputChange}
                                    required
                                />
                                <button
                                    className="btn btn-outline-primary"
                                    type="button"
                                    onClick={() => fetchEmployeeDetails()}
                                >
                                    <i className="bi bi-search"></i>
                                </button>
                            </div>
                            <small className="text-muted">Type code and search to auto-fill name</small>
                        </div>
                        <div className="col-md-6">
                            <label className="form-label fw-bold">Name *</label>
                            <input
                                type="text"
                                className="form-control"
                                name="name"
                                placeholder="Employee Name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Status and Total Display */}
            <div className="card glass-panel shadow-sm mb-4">
                <div className="card-body">
                    <div className="row text-center">
                        <div className="col-md-4">
                            <h6 className="text-muted mb-1">Total Completed</h6>
                            <h3 className="text-primary mb-0">{totalCompleted} / 18</h3>
                        </div>
                        <div className="col-md-4">
                            <h6 className="text-muted mb-1">Status</h6>
                            <h3 className={status === 'FILE COMPLETE' ? 'text-success mb-0' : 'text-warning mb-0'}>
                                {status}
                            </h3>
                        </div>
                        <div className="col-md-4">
                            <h6 className="text-muted mb-1">Progress</h6>
                            <div className="progress checklist-form-progress">
                                <div
                                    className={`progress-bar ${status === 'FILE COMPLETE' ? 'bg-success' : 'bg-warning'}`}
                                    role="progressbar"
                                    style={{ width: `${(totalCompleted / 18) * 100}%` }}
                                >
                                    {Math.round((totalCompleted / 18) * 100)}%
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Checklist Table */}
            <div className="card glass-panel shadow-sm mb-4">
                <div className="card-header bg-white">
                    <h6 className="mb-0 text-primary fw-bold">Document Checklist</h6>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered">
                            <thead>
                                <tr>
                                    <th className="checklist-table-sr-no">Sr. No.</th>
                                    <th>Form</th>
                                    <th className="checklist-table-page-no"># of page</th>
                                    <th className="checklist-table-remarks">Remarks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {checklistItems.map((item, index) => (
                                    <tr key={item.id}>
                                        <td className="text-center">{index + 1}</td>
                                        <td>{item.label}</td>
                                        <td className="text-center">{item.pages}</td>
                                        <td>
                                            {item.isAgeProof ? (
                                                <div className="d-flex flex-column gap-1">
                                                    <label className="small mb-0">
                                                        <input
                                                            type="checkbox"
                                                            name="d17_drCertificate"
                                                            checked={formData.d17_drCertificate}
                                                            onChange={handleCheckboxChange}
                                                            className="me-1"
                                                        />
                                                        Dr. Certificate
                                                    </label>
                                                    <label className="small mb-0">
                                                        <input
                                                            type="checkbox"
                                                            name="d17_panCard"
                                                            checked={formData.d17_panCard}
                                                            onChange={handleCheckboxChange}
                                                            className="me-1"
                                                        />
                                                        PAN Card
                                                    </label>
                                                    <label className="small mb-0">
                                                        <input
                                                            type="checkbox"
                                                            name="d17_voterCard"
                                                            checked={formData.d17_voterCard}
                                                            onChange={handleCheckboxChange}
                                                            className="me-1"
                                                        />
                                                        Voter Card
                                                    </label>
                                                    <label className="small mb-0">
                                                        <input
                                                            type="checkbox"
                                                            name="d17_schoolCertificate"
                                                            checked={formData.d17_schoolCertificate}
                                                            onChange={handleCheckboxChange}
                                                            className="me-1"
                                                        />
                                                        School Certificate
                                                    </label>
                                                    <label className="small mb-0">
                                                        <input
                                                            type="checkbox"
                                                            name="d17_aadharCard"
                                                            checked={formData.d17_aadharCard}
                                                            onChange={handleCheckboxChange}
                                                            className="me-1"
                                                        />
                                                        Aadhar Card
                                                    </label>
                                                    <label className="small mb-0">
                                                        <input
                                                            type="checkbox"
                                                            name="d17_dl"
                                                            checked={formData.d17_dl}
                                                            onChange={handleCheckboxChange}
                                                            className="me-1"
                                                        />
                                                        DL
                                                    </label>
                                                </div>
                                            ) : (
                                                <div className="form-check">
                                                    <input
                                                        type="checkbox"
                                                        name={item.id}
                                                        checked={formData[item.id]}
                                                        onChange={handleCheckboxChange}
                                                        className="form-check-input"
                                                        id={`checkbox-${item.id}`}
                                                    />
                                                    <label className="form-check-label" htmlFor={`checkbox-${item.id}`}>
                                                        {formData[item.id] ? '✔ Received' : '✖ Not Received'}
                                                    </label>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="d-flex justify-content-end gap-2 mb-4">
                <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() => navigate(wizard ? '/admin/appointment-letter' : '/admin/hr-checklist')}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSave}
                >
                    <i className="bi bi-save me-2"></i>Save
                </button>
                {!wizard && (
                    <>
                        <button
                            type="button"
                            className="btn btn-outline-primary"
                            onClick={handlePrint}
                        >
                            <i className="bi bi-printer me-2"></i>Print
                        </button>
                        <button
                            type="button"
                            className="btn btn-premium"
                            onClick={handleDownloadPDF}
                        >
                            <i className="bi bi-download me-2"></i>Download PDF
                        </button>
                    </>
                )}
                {wizard && (
                    <button
                        type="button"
                        className="btn btn-premium"
                        onClick={handleNext}
                    >
                        Next
                    </button>
                )}
            </div>

            {/* Printable Area - Hidden on screen, visible for PDF generation */}
            <div
                ref={printRef}
                id="hr-checklist-print"
            >
                {/* Header */}
                <div className="checklist-print-header">
                    <h2 className="checklist-print-title">
                        {user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)'}
                    </h2>
                    <p className="checklist-print-subtitle">
                        {user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001'}
                    </p>
                    <div className="checklist-print-box">
                        <h3 className="checklist-print-box-title">CHECK LIST</h3>
                    </div>
                </div>

                {/* Employee Info */}
                <div className="checklist-employee-info">
                    <div><strong>Code:</strong> {formData.code || '_________________'}</div>
                    <div><strong>Name:</strong> {formData.name || '_________________'}</div>
                </div>

                {/* Checklist Table */}
                <table className="checklist-print-table">
                    <thead>
                        <tr>
                            <th className="checklist-print-table-center">Sr. No.</th>
                            <th>Form</th>
                            <th className="checklist-print-table-center"># of page</th>
                            <th>Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        {checklistItems.map((item, index) => (
                            <tr key={item.id}>
                                <td className="checklist-print-table-center">
                                    {index + 1}
                                </td>
                                <td>
                                    {item.label}
                                </td>
                                <td className="checklist-print-table-center">
                                    {item.pages}
                                </td>
                                <td>
                                    {item.isAgeProof ? (
                                        <div className="checklist-print-remarks-text">
                                            {formData.d17_drCertificate && '☑ Dr. Certificate '}
                                            {formData.d17_panCard && '☑ PAN Card '}
                                            {formData.d17_voterCard && '☑ Voter Card '}
                                            {formData.d17_schoolCertificate && '☑ School Certificate '}
                                            {formData.d17_aadharCard && '☑ Aadhar Card '}
                                            {formData.d17_dl && '☑ DL '}
                                            {!formData.d17_drCertificate && !formData.d17_panCard &&
                                                !formData.d17_voterCard && !formData.d17_schoolCertificate &&
                                                !formData.d17_aadharCard && !formData.d17_dl && '☐'}
                                        </div>
                                    ) : (
                                        <div>
                                            {formData[item.id] ? '☑' : '☐'}
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Status Footer */}
                <div className="checklist-print-footer">
                    <div><strong>Total Completed:</strong> {totalCompleted} / 18</div>
                    <div><strong>Status:</strong> {status}</div>
                </div>
            </div>
        </div>
    );
};

export default HRChecklistForm;

