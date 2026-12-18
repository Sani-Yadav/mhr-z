import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import axios from 'axios';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/PersonalRecordGenerator.css';
import { useReactToPrint } from 'react-to-print';

const PersonalRecordGenerator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Personal_Record_of_Employment'
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [empData, setEmpData] = useState({
        empCode: '',
        name: '',
        fatherName: '',
        permAddress: '',
        presAddress: '',
        dob: '',
        doj: '',
        esi: '',
        epf: '',
        department: '',
        salary: '',
        payRecordDate: new Date().toISOString().split('T')[0]
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setEmpData(prev => ({ ...prev, [name]: value }));
    };

    const fetchEmployeeDetails = useCallback(async (codeOverride) => {
        const codeToSearch = typeof codeOverride === 'string' ? codeOverride : empData.empCode;
        if (!codeToSearch || codeToSearch.trim() === '') {
            return;
        }

        setIsSubmitting(true);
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
            const response = await axios.get(`/api/employees/get_by_code/`, {
                params: {
                    emp_id: codeToSearch,
                    organization: orgId
                },
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const employee = response.data;
            if (employee) {
                setEmpData(prev => ({
                    ...prev,
                    name: employee.name || '',
                    fatherName: employee.father_name || '',
                    permAddress: employee.permanent_address || '',
                    presAddress: employee.present_address || '',
                    dob: employee.dob || '',
                    doj: employee.joining_date || '',
                    esi: employee.esic_no || '',
                    epf: employee.uan_no || '',
                    department: employee.department || '',
                    salary: employee.basic_salary ? employee.basic_salary.toString() : ''
                }));
            }
        } catch (error) {
            console.error("Error fetching employee:", error);
            if (error.response && error.response.status === 404) {
                toast.error("Is Employee Code ke liye koi data nahi mila.");
            } else {
                toast.error("Data fetch karne mein galti hui.");
            }
        } finally {
            setIsSubmitting(false);
        }
    }, [empData.empCode, user?.organizationId, getAuthToken]);

    useEffect(() => {
        if (location.state?.searchCode) {
            setEmpData(prev => ({ ...prev, empCode: location.state.searchCode }));
            fetchEmployeeDetails(location.state.searchCode);
        }
    }, [fetchEmployeeDetails, location.state]);

    return (
        <div className="gov-generator-page personal-record-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Personal Record of Employment</h4>
                    <p className="text-muted small mb-0">Official Employment Record Sheet</p>
                </div>
                <button
                    className="btn btn-outline-primary shadow-sm"
                    onClick={() => navigate('/admin/appointment-letter')}
                >
                    <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
                </button>
            </div>

            <div className="row g-4 m-0">
                {/* Form Section (Hidden in Print) */}
                <div className="col-lg-4 no-print px-3 pb-4">
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top personal-record-control-panel">
                        <h5 className="fw-bold mb-4 text-purple">
                            <i className="bi bi-person-badge me-2"></i>Employment Details
                        </h5>

                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">Employee Code/ID</label>
                            <div className="input-group">
                                <input
                                    type="text"
                                    name="empCode"
                                    className="form-control"
                                    value={empData.empCode}
                                    onChange={handleChange}
                                    placeholder="e.g. E0001"
                                />
                                <button
                                    type="button"
                                    className="btn btn-outline-primary"
                                    onClick={() => fetchEmployeeDetails()}
                                    disabled={isSubmitting || !empData.empCode}
                                >
                                    {isSubmitting ? (
                                        <span className="spinner-border spinner-border-sm"></span>
                                    ) : (
                                        <>
                                            <i className="bi bi-search me-1"></i>Get Details
                                        </>
                                    )}
                                </button>
                            </div>
                            <small className="text-muted">Enter Employee Code and click "Get Details" to auto-fill the form.</small>
                        </div>
                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">Name</label>
                            <input type="text" name="name" className="form-control" value={empData.name} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">Father's Name</label>
                            <input type="text" name="fatherName" className="form-control" value={empData.fatherName} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">Address</label>
                            <textarea name="permAddress" className="form-control" rows="3" value={empData.permAddress} onChange={handleChange}></textarea>
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">DOB</label>
                                <input type="text" name="dob" className="form-control" value={empData.dob} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">DOJ</label>
                                <input type="text" name="doj" className="form-control" value={empData.doj} onChange={handleChange} />
                            </div>
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">ESI No</label>
                                <input type="text" name="esi" className="form-control" value={empData.esi} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">EPF No</label>
                                <input type="text" name="epf" className="form-control" value={empData.epf} onChange={handleChange} />
                            </div>
                        </div>

                        <div className="d-grid gap-2 mt-4">
                            <button className="btn fw-bold py-2 text-white btn-purple" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Record
                            </button>
                        </div>
                    </div>
                </div>

                {/* Letter Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>
                        <div className="a4-document-preview personal-record">
                            <div className="govt-double-border">
                                <div className="letter-header text-center">
                                    <h2
                                        className="letter-company-name editable-text-border"
                                        contentEditable={true}
                                        suppressContentEditableWarning={true}
                                        dangerouslySetInnerHTML={{ __html: user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)' }}
                                    ></h2>
                                    <p
                                        className="letter-company-address mb-4 editable-text-border"
                                        contentEditable={true}
                                        suppressContentEditableWarning={true}
                                        dangerouslySetInnerHTML={{ __html: user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001' }}
                                    ></p>
                                    <hr className="hr-black" />
                                </div>

                                <h5 className="text-center text-decoration-underline fw-bold my-4">Personal Record of Employment</h5>

                                <div className="personal-details-section mb-4">
                                    <div className="d-flex mb-1">
                                        <span className="personal-details-label">Name</span>
                                        <span>: <span className="fw-bold">{empData.name}</span></span>
                                    </div>
                                    <div className="d-flex mb-1">
                                        <span className="personal-details-label">Father's Name</span>
                                        <span>: <span className="fw-bold">{empData.fatherName}</span></span>
                                    </div>
                                    <div className="d-flex mb-1">
                                        <span className="personal-details-label">Permanent Address</span>
                                        <span>: <span className="fw-bold">{empData.permAddress}</span></span>
                                    </div>
                                    <div className="d-flex mb-1">
                                        <span className="personal-details-label">Present Address</span>
                                        <span>: <span className="fw-bold">{empData.presAddress}</span></span>
                                    </div>
                                </div>

                                {/* Table 1: Employment Details */}
                                <table className="table table-bordered border-dark text-center mb-4 record-table">
                                    <thead>
                                        <tr>
                                            <th>Date/Year Of Birth</th>
                                            <th>Date of Joining</th>
                                            <th>ESI No.</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td className="fw-bold">{empData.dob}</td>
                                            <td className="fw-bold">{empData.doj}</td>
                                            <td className="fw-bold">{empData.esi}</td>
                                        </tr>
                                        <tr className="bg-light-header">
                                            <td>EPF No.</td>
                                            <td>Department</td>
                                            <td>Salary</td>
                                        </tr>
                                        <tr>
                                            <td className="fw-bold">{empData.epf}</td>
                                            <td className="fw-bold">{empData.department}</td>
                                            <td className="fw-bold">Rs.{empData.salary}</td>
                                        </tr>
                                    </tbody>
                                </table>

                                <h6 className="text-center fw-bold mb-0">Pay Record</h6>
                                {/* Table 2: Pay Record */}
                                <table className="table table-bordered border-dark mb-4 record-table">
                                    <thead className="text-center">
                                        <tr>
                                            <th className="record-col-width-25">Salary</th>
                                            <th className="record-col-width-25">Dates</th>
                                            <th className="record-col-width-25">Increments</th>
                                            <th className="record-col-width-25">Remark</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-center">
                                        <tr>
                                            <td>Rs.{empData.salary}</td>
                                            <td>{empData.payRecordDate}</td>
                                            <td></td>
                                            <td></td>
                                        </tr>
                                        {/* Empty Rows */}
                                        {[...Array(8)].map((_, i) => (
                                            <tr key={i}>
                                                <td className="record-row-height-30"></td>
                                                <td></td>
                                                <td></td>
                                                <td></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                {/* Footer Box */}
                                <table className="table table-bordered border-dark text-center mt-auto mb-0 record-table footer-table">
                                    <thead>
                                        <tr>
                                            <th className="record-col-width-50">Date & Reason For Leaving Service</th>
                                            <th className="record-col-width-50">Signature of Employer / Manager</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td className="record-row-height-80"></td>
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
    );
};

export default PersonalRecordGenerator;
