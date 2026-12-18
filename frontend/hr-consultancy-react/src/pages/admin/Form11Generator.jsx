import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/Form11Generator.css';
import { useReactToPrint } from 'react-to-print';

const Form11Generator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Form_11'
    });

    // State for search
    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    // State for editable fields
    const [formData, setFormData] = useState({
        employeeName: '',
        fatherHusbandName: '',
        designation: '',
        dateOfJoining: '',
        pfAccountNo: '',
        uanNo: '',

        // Previous Employment Details (Manual)
        prevCompany: '',
        prevPFAccount: '',
        prevDateOfExit: '',
        priorCompany: '',
        priorPFAccount: '',
        priorFromDate: '',
        priorToDate: '',

        // Pension Details (Manual)
        pensionFromDate: '',
        pensionToDate: '',

        // Checkboxes / Options
        withdrawnPF: 'No', // Yes/No
        drawnPensionBenefits: 'No', // Yes/No
        memberOfPF: 'No', // Yes/No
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
                setFormData(prev => ({
                    ...prev,
                    employeeName: data.name || '',
                    fatherHusbandName: data.father_name || '',
                    designation: data.role || '',
                    dateOfJoining: data.joining_date || data.date_of_joining || '',
                    pfAccountNo: data.account_no || '',
                    uanNo: data.uan_no || '',
                    // Previous Employment Details (Now Dynamic!)
                    prevCompany: data.prev_company_name || '',
                    prevPFAccount: data.prev_pf_account || '',
                    prevDateOfExit: data.prev_exit_date || '',
                    priorCompany: data.prior_company_name || '',
                    priorPFAccount: data.prior_pf_account || '',
                    priorFromDate: data.prior_from_date || '',
                    priorToDate: data.prior_to_date || '',
                    // Pension Details (Now Dynamic!)
                    pensionFromDate: data.pension_from_date || '',
                    pensionToDate: data.pension_to_date || '',
                    // Form 11 Declaration Checkboxes (Now Dynamic!)
                    withdrawnPF: data.has_withdrawn_pf ? 'Yes' : 'No',
                    drawnPensionBenefits: data.has_drawn_pension_benefits ? 'Yes' : 'No',
                    memberOfPF: data.has_been_pf_member ? 'Yes' : 'No',
                }));
            } else {
                toast.error("Is Employee Code ke liye koi data nahi mila.");
            }
        } catch (error) {
            console.error(error);
            toast.error("Data fetch karne mein galti hui.");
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
        <div className="gov-generator-page form11-page-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Creation of Form 11 (Revised)</h4>
                    <p className="text-muted small mb-0">Declaration for EPF & EPS Schemes</p>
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
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top form11-sticky-panel">
                        {/* Search Section */}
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
                        </div>

                        <h5 className="fw-bold mb-4 text-teal">
                            <i className="bi bi-pencil-square me-2"></i>Previous Employment
                        </h5>

                        <div className="mb-3">
                            <label className="form-label small text-muted">Last Company Name</label>
                            <input type="text" className="form-control" name="prevCompany" value={formData.prevCompany} onChange={handleChange} placeholder="M/s ..." />
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small text-muted">Last PF A/c No.</label>
                                <input type="text" className="form-control" name="prevPFAccount" value={formData.prevPFAccount} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small text-muted">Date of Exit</label>
                                <input type="text" className="form-control" name="prevDateOfExit" value={formData.prevDateOfExit} onChange={handleChange} placeholder="DD/MM/YYYY" />
                            </div>
                        </div>

                        <h6 className="fw-bold mt-4 mb-3 text-secondary">Pension Fund Details</h6>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small text-muted">From Date</label>
                                <input type="text" className="form-control" name="pensionFromDate" value={formData.pensionFromDate} onChange={handleChange} placeholder="DD/MM/YYYY" />
                            </div>
                            <div className="col-6">
                                <label className="form-label small text-muted">To Date</label>
                                <input type="text" className="form-control" name="pensionToDate" value={formData.pensionToDate} onChange={handleChange} placeholder="DD/MM/YYYY" />
                            </div>
                        </div>


                        <div className="d-grid gap-2 mt-4">
                            <button className="btn fw-bold py-2 btn-teal" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Form 11
                            </button>
                        </div>
                    </div>
                </div>

                {/* Document Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>

                        <div className="a4-document-preview">
                            <div className="govt-double-border form-11-content font-times-roman">

                                {/* Header */}
                                <div className="text-center mb-4">
                                    <p className="mb-2 text-uppercase">(Unexempted Establishment Only)</p>
                                    <h4 className="fw-bold mb-3">FORM NO. 11 (Revised)</h4>
                                    <h6 className="fw-bold text-uppercase mb-1">THE EMPLOYEES PROVIDENT FUND SCHEME, 1952 (Paragraph 34) and</h6>
                                    <h6 className="fw-bold text-uppercase mb-3">THE EMPLOYEES PENSION SCHEME, 1995 (Paragraph 24)</h6>
                                    <h5 className="fw-bold">Declaration by a person taking up employment in the establishment</h5>
                                </div>

                                {/* Body Content */}
                                <div className="form-body form11-body-text">

                                    <div className="mb-4">
                                        I, <span className="fw-bold text-decoration-underline ps-2 pe-4">{formData.employeeName}</span> S/O, W/O, Daughter of <span className="fw-bold text-decoration-underline ps-2 pe-4">{formData.fatherHusbandName}</span>
                                    </div>

                                    <div className="mb-3">
                                        Do hereby solemnly declare that :-
                                    </div>

                                    <div className="mb-3">
                                        (a) I was employed in M/s. <span className="fw-bold border-bottom border-dark px-3">{formData.prevCompany || '______________________________'}</span> with PF A/c No. <span className="fw-bold border-bottom border-dark px-2">{formData.prevPFAccount || '____________________'}</span> and left service on <span className="fw-bold border-bottom border-dark px-2">{formData.prevDateOfExit || '__________________'}</span> prior to that I was employed in <span className="fw-bold border-bottom border-dark px-3">{formData.priorCompany || '______________________________'}</span> with PF A/c No. <span className="fw-bold border-bottom border-dark px-2">{formData.priorPFAccount || '__________________'}</span> From <span className="fw-bold border-bottom border-dark px-2">{formData.priorFromDate || '______________'}</span> To <span className="fw-bold border-bottom border-dark px-2">{formData.priorToDate || '______________'}</span>
                                    </div>

                                    <div className="mb-3">
                                        (b) I am a member of the pension fund from <span className="fw-bold border-bottom border-dark px-2">{formData.pensionFromDate || '______________'}</span> To <span className="fw-bold border-bottom border-dark px-2">{formData.pensionToDate || '______________'}</span> and copy of the scheme certificate is enclosed.
                                    </div>

                                    <div className="mb-3">
                                        (c) I <span className="fw-bold text-decoration-underline">{formData.withdrawnPF === 'Yes' ? 'have' : 'have not'}</span> withdrawn the amount of my Provident Fund / Pension Fund.
                                    </div>

                                    <div className="mb-3">
                                        (d) I <span className="fw-bold text-decoration-underline">{formData.drawnPensionBenefits === 'Yes' ? 'have' : 'have not'}</span> drawn any benefits under the employee’s Pension Scheme, 1995 in respect of my past service in any establishment.
                                    </div>

                                    <div className="mb-5">
                                        (e) I <span className="fw-bold text-decoration-underline">{formData.memberOfPF === 'Yes' ? 'have' : 'have never'}</span> been a member of any Provident Fund and/ or Pension Fund.
                                    </div>

                                    <div className="d-flex justify-content-between align-items-end mb-5">
                                        <div>
                                            DATE: __________________
                                        </div>
                                        <div className="text-center">
                                            <div className="mb-2">__________________________</div>
                                            <div>* Signature or left hand thumb impression of the employee.</div>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        Encl: Copy of the Scheme Certificate.
                                    </div>

                                    <hr className="hr-black my-4" />

                                    <div className="mb-4">
                                        To be filled by the employer)
                                    </div>

                                    <div className="mb-3">
                                        (1) Shri / Smt. / Miss <span className="fw-bold border-bottom border-dark px-3">{formData.employeeName}</span> is appointed as <span className="fw-bold border-bottom border-dark px-3">{formData.designation}</span>
                                    </div>
                                    <div className="row mb-3">
                                        <div className="col-8 text-center small fw-bold">(Name of Employee)</div>
                                        <div className="col-4 text-center small fw-bold">(Designation)</div>
                                    </div>

                                    <div className="mb-3">
                                        in M/s. <span className="fw-bold border-bottom border-dark px-3">{user?.organizationName || '____________________________________________'}</span> with effect from <span className="fw-bold border-bottom border-dark px-3">{formData.dateOfJoining}</span>
                                    </div>
                                    <div className="row mb-3">
                                        <div className="col-8 text-center small fw-bold">(Name of Factory / Establishment)</div>
                                        <div className="col-4 text-center small fw-bold">(Date of appointment)</div>
                                    </div>

                                    <div className="mb-5">
                                        bearing PF A/c.No. <span className="fw-bold border-bottom border-dark px-3">{formData.pfAccountNo}</span>
                                    </div>

                                    <div className="mb-2">
                                        (2) Copy of Scheme Certificate is enclosed.
                                    </div>
                                    <div className="mb-5">
                                        (3) Declaration & Nomination in from 2 is enclosed.
                                    </div>

                                    <div className="d-flex justify-content-between align-items-end mt-5">
                                        <div>
                                            DATED : __________________
                                        </div>
                                        <div className="text-center">
                                            <div className="mb-2">__________________________</div>
                                            <div>Signature of the employer or manager or other<br />authorized officer.</div>
                                        </div>
                                    </div>

                                    <hr className="hr-double hr-double-thick my-4" />

                                    <div className="small">
                                        * Left hand impression in the case of illiterate male member and right hand impression by illiterate female member.
                                    </div>

                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

        </div>
    );
};

export default Form11Generator;
