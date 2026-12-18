import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/NominationForm2Generator.css';
import { useReactToPrint } from 'react-to-print';

const NominationForm2Generator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Nomination_Form_2'
    });

    // State for search
    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    // State for editable fields
    const [formData, setFormData] = useState({
        employeeName: '',
        fatherName: '',
        surname: '',
        dob: '',
        accountNo: '',
        gender: '',
        maritalStatus: '',
        permanentAddress: '',
        temporaryAddress: '',
        dateOfJoining: '',
        // Nominee details (Part A)
        nomineeName: '',
        nomineeAddress: '',
        nomineeRelation: '',
        nomineeDob: '',
        nomineeShare: '100%',
        // Family details (Part B)
        familyMemberName: '',
        familyMemberAddress: '',
        familyMemberDob: '',
        familyMemberRelation: ''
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
                    surname: data.surname || '',
                    fatherName: data.father_name || '',
                    dob: data.dob || '',
                    permanentAddress: data.permanent_address || '',
                    temporaryAddress: data.communicational_address || '', // Assuming this maps to temporary
                    dateOfJoining: data.date_of_joining || '',
                    gender: data.gender || '',
                    maritalStatus: data.marital_status || '',
                    // Nominee Details
                    accountNo: data.account_no || '',
                    nomineeName: data.nominee_name || '',
                    nomineeRelation: data.nominee_relation || '',
                    nomineeDob: data.nominee_dob || '',
                    nomineeAddress: data.nominee_address || '',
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
        <div className="gov-generator-page nomination-form-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Creation of Form 2 (Revised)</h4>
                    <p className="text-muted small mb-0">Nomination and Declaration Form (EPF & EPS)</p>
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
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top nomination-sticky-sidebar">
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
                            <label className="form-label small text-muted">Employee Name</label>
                            <input type="text" className="form-control" name="employeeName" value={formData.employeeName} onChange={handleChange} />
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small text-muted">Father's Name</label>
                                <input type="text" className="form-control" name="fatherName" value={formData.fatherName} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small text-muted">Surname</label>
                                <input type="text" className="form-control" name="surname" value={formData.surname} onChange={handleChange} />
                            </div>
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small text-muted">Date of Birth</label>
                                <input type="text" className="form-control" name="dob" value={formData.dob} onChange={handleChange} placeholder="DD/MM/YYYY" />
                            </div>
                            <div className="col-6">
                                <label className="form-label small text-muted">Account No.</label>
                                <input type="text" className="form-control" name="accountNo" value={formData.accountNo} onChange={handleChange} />
                            </div>
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small text-muted">Gender</label>
                                <select className="form-select" name="gender" value={formData.gender} onChange={handleChange}>
                                    <option value="">Select</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>
                            <div className="col-6">
                                <label className="form-label small text-muted">Marital Status</label>
                                <select className="form-select" name="maritalStatus" value={formData.maritalStatus} onChange={handleChange}>
                                    <option value="">Select</option>
                                    <option value="Single">Single</option>
                                    <option value="Married">Married</option>
                                    <option value="Widowed">Widowed</option>
                                    <option value="Divorced">Divorced</option>
                                </select>
                            </div>
                        </div>

                        <h6 className="fw-bold mt-4 mb-3 text-secondary">Nominee Details</h6>
                        <div className="mb-3">
                            <label className="form-label small text-muted">Nominee Name</label>
                            <input type="text" className="form-control" name="nomineeName" value={formData.nomineeName} onChange={handleChange} />
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small text-muted">Relationship</label>
                                <input type="text" className="form-control" name="nomineeRelation" value={formData.nomineeRelation} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small text-muted">DOB (Nominee)</label>
                                <input type="text" className="form-control" name="nomineeDob" value={formData.nomineeDob} onChange={handleChange} />
                            </div>
                        </div>


                        <div className="d-grid gap-2 mt-4">
                            <button className="btn fw-bold py-2 text-white btn-orange" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Form 2
                            </button>
                        </div>
                    </div>
                </div>

                {/* Document Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>

                        {/* PAGE 1 */}
                        <div className="a4-document-preview">
                            <div className="govt-double-border form-2-content">
                                {/* Header */}
                                <div className="text-center mb-4">
                                    <h5 className="fw-bold mb-2">(FORM 2 REVISED)</h5>
                                    <h4 className="fw-bold text-uppercase mb-2">NOMINATION AND DECLARATION FORM FOR UNEXEMPTED/EXEMPTED ESTABLISHMENTS</h4>
                                    <p className="mb-0 small">Declaration and Nomination Form under the Employees Provident Funds and Employees Pension Schemes</p>
                                    <p className="mb-2 small">(Paragraph 33 and 61 (1) of the Employees Provident Fund Scheme 1952 and Paragraph 18 of the Employees Pension Scheme 1995)</p>
                                </div>

                                {/* Section 1: Member Details */}
                                <div className="member-details-section mb-4 member-details-text">
                                    <div className="row mb-2 align-items-end">
                                        <div className="col-3">1. Name (IN BLOCK LETTERS):</div>
                                        <div className="col-3 border-bottom border-dark text-center fw-bold">{formData.employeeName}</div>
                                        <div className="col-3 border-bottom border-dark text-center fw-bold">{formData.fatherName}</div>
                                        <div className="col-3 border-bottom border-dark text-center fw-bold">{formData.surname}</div>
                                    </div>
                                    <div className="row mb-2">
                                        <div className="col-3 offset-3 text-center small text-muted">(Name)</div>
                                        <div className="col-3 text-center small text-muted">(Father's / Husband's Name)</div>
                                        <div className="col-3 text-center small text-muted">(Surname)</div>
                                    </div>

                                    <div className="row mb-2 align-items-end">
                                        <div className="col-2">2. Date of Birth:</div>
                                        <div className="col-3 border-bottom border-dark text-center fw-bold">{formData.dob}</div>
                                        <div className="col-2 text-end">3. Account No.</div>
                                        <div className="col-5 border-bottom border-dark text-center fw-bold">{formData.accountNo}</div>
                                    </div>

                                    <div className="row mb-2 align-items-end">
                                        <div className="col-2">4. *Sex: MALE/FEMALE:</div>
                                        <div className="col-2 border-bottom border-dark text-center fw-bold">{formData.gender?.toUpperCase()}</div>
                                        <div className="col-2 text-end">5. Marital Status:</div>
                                        <div className="col-6 border-bottom border-dark text-center fw-bold">{formData.maritalStatus?.toUpperCase()}</div>
                                    </div>

                                    <div className="row mb-2 align-items-start">
                                        <div className="col-3">6. Address Permanent / Temporary :</div>
                                        <div className="col-9">
                                            <div className="border-bottom border-dark mb-1 fw-bold">{formData.permanentAddress}</div>
                                            <div className="border-bottom border-dark fw-bold">{formData.temporaryAddress}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* PART A (EPF) */}
                                <div className="text-center fw-bold mb-2">PART – A (EPF)</div>
                                <p className="small mb-2 text-justify">
                                    I hereby nominate the person(s)/cancel the nomination made by me previously and nominate the person(s) mentioned below to receive the amount standing to my credit in the Employees Provident Fund, in the event of my death.
                                </p>

                                <table className="table table-bordered border-dark text-center align-middle mb-4 nomination-table-text">
                                    <thead>
                                        <tr>
                                            <th>Name of the Nominee (s)</th>
                                            <th>Address</th>
                                            <th>Nominee’s relationship with the member</th>
                                            <th>Date of Birth</th>
                                            <th>Total amount or share of accumulations in Provident Funds to be paid to each nominee</th>
                                            <th>If the nominee is minor name and address of the guardian who may receive the amount during the minority of the nominee</th>
                                        </tr>
                                        <tr className="bg-light">
                                            <td>1</td>
                                            <td>2</td>
                                            <td>3</td>
                                            <td>4</td>
                                            <td>5</td>
                                            <td>6</td>
                                        </tr>
                                    </thead>
                                    <tbody className="fw-bold">
                                        <tr className="nomination-table-row">
                                            <td>{formData.nomineeName}</td>
                                            <td>{formData.nomineeAddress || formData.permanentAddress}</td>
                                            <td>{formData.nomineeRelation}</td>
                                            <td>{formData.nomineeDob}</td>
                                            <td>{formData.nomineeName ? formData.nomineeShare : ''}</td>
                                            <td></td>
                                        </tr>
                                        <tr className="nomination-table-row"><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                                        <tr className="nomination-table-row"><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                                    </tbody>
                                </table>

                                <div className="mb-3 small-clause-text">
                                    <div className="d-flex mb-1">
                                        <span className="me-2">1.</span>
                                        <span className="text-justify">*Certified that I have no family as defined in para 2 (g) of the Employees Provident Fund Scheme 1952 and should I acquire a family hereafter the above nomination should be deemed as cancelled.</span>
                                    </div>
                                    <div className="d-flex mb-3">
                                        <span className="me-2">2.</span>
                                        <span>* Certified that my father/mother is/are dependent upon me.</span>
                                    </div>
                                </div>

                                <div className="d-flex justify-content-between align-items-end mb-3">
                                    <div className="strike-out-text">Strike out whichever is not applicable</div>
                                    <div className="text-center">
                                        <div className="mb-2">__________________________</div>
                                        <div className="signature-text">Signature/or thumb impression<br />of the subscriber</div>
                                    </div>
                                </div>

                                <div className="text-center fw-bold mb-1">PART – (EPS)<br />Para 18</div>
                                <p className="small mb-2 text-justify eps-part-text">
                                    I hereby furnish below particulars of the members of my family who would be eligible to receive Widow/Children Pension in the event of my premature death in service.
                                </p>
                                <table className="table table-bordered border-dark text-center align-middle mb-0 family-table-text">
                                    <thead>
                                        <tr>
                                            <th width="10%" className="py-1">Sr. No</th>
                                            <th width="40%" className="py-1">Name & Address of the Family Member</th>
                                            <th width="15%" className="py-1">Age</th>
                                            <th width="35%" className="py-1">Relationship with the member</th>
                                        </tr>
                                        <tr className="bg-light">
                                            <td className="py-0">(1)</td>
                                            <td className="py-0">(2)</td>
                                            <td className="py-0">(3)</td>
                                            <td className="py-0">(4)</td>
                                        </tr>
                                    </thead>
                                    <tbody className="fw-bold">
                                        <tr className="family-table-row">
                                            <td>1</td>
                                            <td>{formData.familyMemberName} {formData.familyMemberAddress}</td>
                                            <td>{formData.familyMemberDob}</td>
                                            <td>{formData.familyMemberRelation}</td>
                                        </tr>
                                        <tr className="family-table-row"><td>2</td><td></td><td></td><td></td></tr>
                                        <tr className="family-table-row"><td>3</td><td></td><td></td><td></td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="page-spacer no-print page-spacer-30"></div>

                        {/* PAGE 2 */}
                        <div className="a4-document-preview page-break-before">
                            <div className="govt-double-border form-2-content">

                                <p className="small mb-4 text-justify mt-4">
                                    Certified that I have no family as defined in para 2 (vii) of the Employees’s Family Pension Scheme 1995 and should I acquire a family hereafter I shall furnish Particulars there on in the above form.
                                </p>

                                <p className="small mb-4 text-justify">
                                    I hereby nominate the following person for receiving the monthly widow pension (admissible under para 16 2 (a) (i) & (ii) in the event of my death without leaving any eligible family member for receiving pension.
                                </p>

                                <table className="table table-bordered border-dark text-center align-middle mb-5 nominee-details-table">
                                    <thead>
                                        <tr>
                                            <th width="40%">Name and Address of the nominee</th>
                                            <th width="20%">Date of Birth</th>
                                            <th width="40%">Relationship with member</th>
                                        </tr>
                                    </thead>
                                    <tbody className="fw-bold nominee-table-body-min-height">
                                        <tr>
                                            <td className="valign-top">
                                                {formData.nomineeName} <br />
                                                {formData.nomineeAddress || formData.permanentAddress}
                                            </td>
                                            <td className="valign-top">{formData.nomineeDob}</td>
                                            <td className="valign-top">{formData.nomineeRelation}</td>
                                        </tr>
                                    </tbody>
                                </table>

                                <div className="mb-5">
                                    <div className="row">
                                        <div className="col-6">
                                            Date ____________________
                                        </div>
                                    </div>
                                </div>

                                <div className="d-flex justify-content-end mb-5">
                                    <div className="text-center">
                                        <div className="mb-2">__________________________</div>
                                        <div>Signature or thumb impression<br />of the subscriber</div>
                                    </div>
                                </div>

                                <hr className="hr-black my-5" />

                                <div className="text-center fw-bold mb-4">CERTIFICATE BY EMPLOYER</div>

                                <p className="mb-4 certificate-line-height">
                                    Certified that the above declaration and nomination has been signed / thumb impressed before me by Shri / Smt./ Miss <span className="fw-bold border-bottom border-dark px-3">{formData.employeeName}</span> employed in my establishment after he/she has read the entries / the entries have been read over to him/her by me and got confirmed by him/her.
                                </p>

                                <div className="row mt-auto mb-5">
                                    <div className="col-6">
                                        <div className="mb-5">Date : ____________________</div>
                                        <div>
                                            Name & address of the Factory /Establishment
                                            <div className="fw-bold mt-2">
                                                {user?.organizationName} <br />
                                                {user?.organizationAddress}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-6 text-end">
                                        <div className="mb-5">
                                            __________________________<br />
                                            Signature of the employer or other authorised officer of the establishment
                                        </div>
                                        <div className="text-start ps-5">
                                            Place : ____________________<br /><br />
                                            Date : ____________________
                                        </div>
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

export default NominationForm2Generator;
