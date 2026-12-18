import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/FormDGenerator.css';
import { useReactToPrint } from 'react-to-print';

const FormDGenerator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Form_D'
    });

    // State for search
    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    // State for editable fields (Dynamic)
    const [formData, setFormData] = useState({
        employeeName: '',
        fatherName: '',
        nomineeName: '',
        relationship: 'Father',
        permanentAddress: '',
        presentAddress: '',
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
                    fatherName: data.father_name || '',
                    // Nominee logic: Manual for now
                    permanentAddress: data.permanent_address || '',
                    presentAddress: data.present_address || ''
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
        <div className="gov-generator-page form-d-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Form 'D' Generator</h4>
                    <p className="text-muted small mb-0">Nomination Form (Rule 100, Factories Act 1948)</p>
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
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top form-d-control-panel">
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

                        <h5 className="fw-bold mb-4 text-orange">
                            <i className="bi bi-pencil-square me-2"></i>Edit Details
                        </h5>

                        <div className="mb-3">
                            <label className="form-label small text-muted">Employee Name (Declaring Worker)</label>
                            <input type="text" className="form-control" name="employeeName" value={formData.employeeName} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Father/Husband Name</label>
                            <input type="text" className="form-control" name="fatherName" value={formData.fatherName} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Nominee Name (Optional)</label>
                            <input type="text" className="form-control" name="nomineeName" value={formData.nomineeName} onChange={handleChange} placeholder="Leave blank if unrelated" />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Permanent Address</label>
                            <textarea className="form-control" rows="3" name="permanentAddress" value={formData.permanentAddress} onChange={handleChange} />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Present Address</label>
                            <textarea className="form-control" rows="3" name="presentAddress" value={formData.presentAddress} onChange={handleChange} />
                        </div>

                        <div className="d-grid gap-2 mt-4">
                            <button className="btn fw-bold py-2 text-white btn-orange" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Form D
                            </button>
                        </div>
                    </div>
                </div>

                {/* Document Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>
                        <div className="a4-document-preview">
                            <div className="govt-double-border form-d-content">
                                {/* Header */}
                                <div className="letter-header text-center mb-5">
                                    <h2
                                        className="letter-company-name editable-text-border"
                                        contentEditable={true}
                                        suppressContentEditableWarning={true}
                                        dangerouslySetInnerHTML={{ __html: user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)' }}
                                    ></h2>
                                    <p
                                        className="letter-company-address mb-0 editable-text-border"
                                        contentEditable={true}
                                        suppressContentEditableWarning={true}
                                        dangerouslySetInnerHTML={{ __html: user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001' }}
                                    ></p>
                                    <hr className="hr-black mb-1 mt-2" />
                                    <hr className="hr-black mt-0" />
                                </div>

                                {/* Form Title */}
                                <div className="text-center mb-5">
                                    <h5 className="text-decoration-underline fw-bold mb-3 form-title-text">FORM 'D'</h5>
                                    <div className="form-subtitle-text">Under Rule 100, Factories Act 1948</div>
                                </div>

                                {/* Main Declaration Text */}
                                <div className="declaration-text mb-5">
                                    <p>
                                        I hereby declare that in the event of my death before resuming work the balance of my pay due for the period of Leave with wages not availed of shall be paid to
                                        <br />
                                        <br />
                                        Sh/Smt <strong>{formData.fatherName}</strong> who is my Father
                                    </p>
                                </div>

                                {/* Signatures */}
                                <div className="d-flex justify-content-between align-items-end mb-5 mt-5 pt-5">
                                    <div className="fw-bold signature-name-text"></div>
                                    <div className="text-end">
                                        <div className="fw-bold text-uppercase mb-2 signature-label-text">{formData.employeeName}</div>
                                        <div className="signature-caption-text">Signature of declaring worker</div>
                                    </div>
                                </div>

                                {/* Witness Section */}
                                <div className="text-center mb-2 form-subtitle-text">Witness</div>
                                <table className="table table-bordered border-dark witness-table mb-5">
                                    <tbody>
                                        <tr className="witness-row-height">
                                            <td width="5%" className="text-center">1</td>
                                            <td></td>
                                        </tr>
                                        <tr className="witness-row-height">
                                            <td className="text-center">2</td>
                                            <td></td>
                                        </tr>
                                    </tbody>
                                </table>

                                {/* Address Table */}
                                <div className="mt-auto">
                                    <table className="table table-bordered border-dark address-table text-center">
                                        <thead>
                                            <tr>
                                                <th width="50%" className="py-2">Permanent Address of the Legal Heir</th>
                                                <th width="50%" className="py-2">Present Address of the Legal Heir</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr className="address-row-height">
                                                <td className="text-uppercase px-4">{formData.permanentAddress}</td>
                                                <td className="text-uppercase px-4">{formData.presentAddress}</td>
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

export default FormDGenerator;
