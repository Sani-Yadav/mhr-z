import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/SalaryAnnexureGenerator.css';

const SalaryAnnexureGenerator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();

    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Salary_Annexure',
        pageStyle: `
            @page { size: A4; margin: 10mm; }
            body { margin: 0; background: white; -webkit-print-color-adjust: exact; }
            #printArea { box-shadow: none !important; margin: 0 !important; width: 100% !important; }
            .a4-document-preview {
                width: 210mm !important;
                min-height: 297mm !important;
                padding: 10mm !important;
                margin: 0 auto !important;
                box-shadow: none !important;
                border: none !important;
                box-sizing: border-box !important;
                page-break-after: always;
            }
            .a4-document-preview:last-child { page-break-after: avoid; }
            .govt-double-border {
                border: 2.5px double black !important;
                padding: 12mm !important;
                min-height: calc(297mm - 24mm) !important;
                box-sizing: border-box !important;
            }
        `
    });

    // Search State
    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    // State for editable fields
    const [formData, setFormData] = useState({
        employeeName: '',
        designation: '',
        department: '',
        totalSalary: '',
        overtime: 'Double the Ordinary Rate of Normal Wages',
        pfRate: '',
        esiRate: '',
        netSalary: '',
        joiningDate: '',
        workingHours: '9:00AM TO 6:00PM'
    });

    const handleSearch = useCallback(async (codeOverride) => {
        const codeToSearch = typeof codeOverride === 'string' ? codeOverride : empCode;
        if (!codeToSearch) return;

        setIsFetching(true);
        try {
            const orgId = user?.organizationId || (() => {
                try {
                    return JSON.parse(localStorage.getItem('mhc_user_session') || 'null')?.organizationId;
                } catch {
                    return null;
                }
            })();

            if (!orgId) {
                toast.error('Organization ID missing. Please logout/login again.');
                return;
            }

            const token = await getAuthToken();
            const response = await fetch(`/api/employees/get_by_code/?emp_id=${codeToSearch}&organization=${orgId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();

                // Calculations
                const basic = parseFloat(data.basic_salary) || 0;
                const gross = parseFloat(data.gross_salary) || 0;

                // PF: 12% of Basic
                const pfVal = Math.round(basic * 0.12);

                // ESI: 0.75% of Gross (if applicable, logic simplified here as per request)
                // Note: accurate ESI rule is usually on gross < 21000, but we will apply flat rate as requested placeholders imply
                const esiVal = Math.ceil(gross * 0.0075);

                const netVal = gross - pfVal - esiVal;

                setFormData(prev => ({
                    ...prev,
                    employeeName: data.name || '',
                    designation: data.role || '',
                    department: data.department || '',
                    totalSalary: `Rs. ${gross.toFixed(2)}`,
                    joiningDate: data.joining_date || '',
                    pfRate: `Rs. ${pfVal.toFixed(2)}`,
                    esiRate: `Rs. ${esiVal.toFixed(2)}`,
                    netSalary: `Rs. ${netVal.toFixed(2)}`
                }));
            } else {
                toast.error("Employee not found!");
            }
        } catch (error) {
            console.error("Error fetching employee:", error);
            toast.error("Failed to fetch data.");
        } finally {
            setIsFetching(false);
        }
    }, [empCode, user?.organizationId, getAuthToken]);

    useEffect(() => {
        if (location.state?.searchCode) {
            setEmpCode(location.state.searchCode);
            handleSearch(location.state.searchCode);
        }
    }, [handleSearch, location.state]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    return (
        <div className="gov-generator-page salary-annexure-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Salary Annexure Generator</h4>
                    <p className="text-muted small mb-0">Salary Structure & Details Annexure</p>
                </div>
                <button
                    className="btn btn-outline-primary shadow-sm"
                    onClick={() => navigate('/admin/appointment-letter')}
                >
                    <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
                </button>
            </div>

            <div className="row g-4 m-0">
                {/* Control Panel (Hidden in Print) */}
                <div className="col-lg-4 no-print px-3 pb-4">
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top salary-annexure-control-panel">
                        {/* Search Box */}
                        <div className="mb-4 pb-3 border-bottom">
                            <label className="form-label small fw-bold text-primary">Employee Code (Search)</label>
                            <div className="input-group">
                                <input
                                    type="text"
                                    className="form-control border-primary"
                                    placeholder="e.g. E0001"
                                    value={empCode}
                                    onChange={(e) => setEmpCode(e.target.value)}
                                />
                                <button
                                    className="btn btn-primary"
                                    type="button"
                                    onClick={() => handleSearch()}
                                    disabled={isFetching || !empCode}
                                >
                                    {isFetching ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-search"></i>}
                                </button>
                            </div>
                            <small className="text-muted font-size-xs">Auto-fills Salary & Details</small>
                        </div>

                        <h5 className="fw-bold mb-4 text-indigo">
                            <i className="bi bi-pencil-square me-2"></i>Edit Details
                        </h5>

                        <div className="mb-3">
                            <label className="form-label small text-muted">Employee Name</label>
                            <input type="text" className="form-control" name="employeeName" value={formData.employeeName} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Designation</label>
                            <input type="text" className="form-control" name="designation" value={formData.designation} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Total Salary</label>
                            <input type="text" className="form-control" name="totalSalary" value={formData.totalSalary} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Joining Date</label>
                            <input type="date" lang="en-GB" className="form-control" name="joiningDate" value={formData.joiningDate} onChange={handleChange} />
                        </div>

                        <div className="d-grid gap-2 mt-4">
                            <button className="btn fw-bold py-2 text-white bg-indigo" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Annexure
                            </button>
                        </div>
                    </div>
                </div>

                {/* Document Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>
                        <div className="a4-document-preview">
                            <div className="govt-double-border">
                                {/* Header */}
                                <div className="letter-header text-center">
                                    <h2
                                        className="letter-company-name"
                                        contentEditable={true}
                                        suppressContentEditableWarning={true}
                                        dangerouslySetInnerHTML={{ __html: user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)' }}
                                    ></h2>
                                    <p
                                        className="letter-company-address mb-0"
                                        contentEditable={true}
                                        suppressContentEditableWarning={true}
                                        dangerouslySetInnerHTML={{ __html: user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001' }}
                                    ></p>
                                    <hr className="hr-black mb-1 mt-2" />
                                    <hr className="hr-black mt-0" />
                                </div>

                                {/* Working Hours & Title */}
                                <div className="d-flex justify-content-end mb-2 mt-4">
                                    <div className="text-end">
                                        <div className="text-decoration-underline mb-1">Working Hours</div>
                                        <div className="fw-bold font-size-14pt">{formData.workingHours}</div>
                                    </div>
                                </div>

                                <div className="text-center mb-4">
                                    <h5 className="text-decoration-underline fw-normal font-size-13pt">Salary Structure of Employee</h5>
                                </div>

                                {/* Main Table */}
                                <table className="table table-bordered border-dark salary-table mb-4">
                                    <tbody>
                                        <tr>
                                            <td width="30%">Name of Employee</td>
                                            <td className="fw-bold text-uppercase">{formData.employeeName}</td>
                                        </tr>
                                        <tr>
                                            <td>Designation</td>
                                            <td className="text-uppercase">{formData.designation}</td>
                                        </tr>
                                        <tr>
                                            <td>Department</td>
                                            <td className="text-uppercase">{formData.department}</td>
                                        </tr>
                                        <tr>
                                            <td>Total Salary</td>
                                            <td>{formData.totalSalary}</td>
                                        </tr>
                                        <tr>
                                            <td>Over Time if any</td>
                                            <td>{formData.overtime}</td>
                                        </tr>

                                        {/* Break - Statutory Deductions */}
                                        <tr>
                                            <td colSpan="2" className="text-center py-2">
                                                <span className="text-decoration-underline">Statutory Deductions</span>
                                            </td>
                                        </tr>

                                        <tr>
                                            <td>Provident Fund</td>
                                            <td>{formData.pfRate}</td>
                                        </tr>
                                        <tr>
                                            <td>Employees State Insurance</td>
                                            <td>{formData.esiRate}</td>
                                        </tr>
                                        <tr>
                                            <td>Net Salary Payable</td>
                                            <td>{formData.netSalary}</td>
                                        </tr>
                                        <tr>
                                            <td>Date of Joining</td>
                                            <td>{formData.joiningDate}</td>
                                        </tr>
                                    </tbody>
                                </table>

                                {/* Footer Signatures */}
                                <div className="mt-auto mb-5">
                                    <table className="table table-bordered border-dark text-center signature-table signature-row-height">
                                        <thead>
                                            <tr>
                                                <th width="50%" className="py-2">Signature of the Employee</th>
                                                <th width="50%" className="py-2">Signature of the Employer</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr className="signature-cell-height">
                                                <td></td>
                                                <td></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SalaryAnnexureGenerator;
