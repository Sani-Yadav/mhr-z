import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/Form1Generator.css';
import { useReactToPrint } from 'react-to-print';

const Form1Generator = () => {
    const navigate = useNavigate();
    const location = useLocation(); // ADDED
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Form_1'
    });

    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    const [formData, setFormData] = useState({
        insuranceNo: '',
        name: '',
        fatherName: '',
        dob: '',
        maritalStatus: '',
        sex: '',
        presentAddress: '',
        permanentAddress: '',
        pinCodePresent: '',
        pinCodePermanent: '',
        branchOffice: '',
        dispensary: '',

        employerCode: '',
        dateOfAppointment: '',
        employerNameAddress: '',

        previousInsNo: '',
        previousEmployerCode: '',
        previousEmployerNameAddress: '',
        previousEmail: '',

        nomineeName: '',
        nomineeRelation: '',
        nomineeAddress: '',

        familyDetails: [
            { name: '', dob: '', relation: '', residing: 'Yes', town: '', state: '' },
            { name: '', dob: '', relation: '', residing: 'Yes', town: '', state: '' },
            { name: '', dob: '', relation: '', residing: 'Yes', town: '', state: '' },
            { name: '', dob: '', relation: '', residing: 'Yes', town: '', state: '' }
        ]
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
                    name: data.name || '',
                    fatherName: data.father_name || '',
                    dob: data.dob || '',
                    maritalStatus: data.marital_status || '',
                    sex: data.gender ? (data.gender === 'Male' ? 'M' : 'F') : '',
                    presentAddress: data.present_address || '',
                    permanentAddress: data.permanent_address || '',
                    pinCodePresent: data.pincode || '',
                    pinCodePermanent: data.permanent_pincode || '',
                    branchOffice: data.esic_branch_office || '',
                    dispensary: data.esi_dispensary || '',

                    nomineeName: data.nominee_name || '',
                    nomineeRelation: data.nominee_relation || '',
                    nomineeAddress: data.nominee_address || '',
                    employerNameAddress: user?.organizationName + ", " + (user?.organizationAddress || ''),
                    dateOfAppointment: data.joining_date || '',
                    employerCode: data.employer_code || data.org_esic_code || '',
                    insuranceNo: data.esic_no || '',
                    previousInsNo: data.previous_esic_no || '', // Added auto-fill
                    previousEmployerNameAddress: data.previous_employer_name_address || '', // Added auto-fill
                    previousEmail: data.previous_employer_email || '', // Added auto-fill

                    // Auto-fill Family Details
                    familyDetails: [
                        {
                            name: data.fam_mem1_name || '',
                            dob: data.fam_mem1_dob || '',
                            relation: data.fam_mem1_relation || '',
                            residing: data.fam_mem1_residing || 'Yes',
                            town: data.fam_mem1_town || '',
                            state: data.fam_mem1_state || ''
                        },
                        {
                            name: data.fam_mem2_name || '',
                            dob: data.fam_mem2_dob || '',
                            relation: data.fam_mem2_relation || '',
                            residing: data.fam_mem2_residing || 'Yes',
                            town: data.fam_mem2_town || '',
                            state: data.fam_mem2_state || ''
                        },
                        {
                            name: data.fam_mem3_name || '',
                            dob: data.fam_mem3_dob || '',
                            relation: data.fam_mem3_relation || '',
                            residing: data.fam_mem3_residing || 'Yes',
                            town: data.fam_mem3_town || '',
                            state: data.fam_mem3_state || ''
                        },
                        {
                            name: data.fam_mem4_name || '',
                            dob: data.fam_mem4_dob || '',
                            relation: data.fam_mem4_relation || '',
                            residing: data.fam_mem4_residing || 'Yes',
                            town: data.fam_mem4_town || '',
                            state: data.fam_mem4_state || ''
                        }
                    ]
                }));
            } else {
                toast.error("Employee not found");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error fetching data");
        } finally {
            setIsFetching(false);
        }
    }, [empCode, user?.organizationAddress, user?.organizationId, user?.organizationName, getAuthToken]);

    // Auto-search effect
    useEffect(() => {
        if (location.state?.searchCode) {
            setEmpCode(location.state.searchCode);
            handleSearch(location.state.searchCode);
        }
    }, [handleSearch, location.state]);

    const handleFamilyChange = (index, field, value) => {
        const newFamily = [...formData.familyDetails];
        newFamily[index][field] = value;
        setFormData({ ...formData, familyDetails: newFamily });
    };

    return (
        <div className="gov-generator-page overflow-x-hidden">
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Form 1 (Declaration Form)</h4>
                    <p className="text-muted small mb-0">Employees' State Insurance Corporation</p>
                </div>
                <button className="btn btn-outline-primary shadow-sm" onClick={() => navigate('/admin/appointment-letter')}>
                    <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
                </button>
            </div>

            <div className="row g-4 m-0">
                {/* Control Panel */}
                <div className="col-lg-4 no-print px-3 pb-4">
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top sticky-panel">
                        <div className="mb-4 pb-3 border-bottom">
                            <label className="form-label small fw-bold text-primary">Search Employee</label>
                            <div className="input-group">
                                <input type="text" className="form-control" placeholder="Emp Code" value={empCode} onChange={(e) => setEmpCode(e.target.value)} />
                                <button className="btn btn-primary" onClick={() => handleSearch()} disabled={isFetching}>
                                    {isFetching ? '...' : <i className="bi bi-search"></i>}
                                </button>
                            </div>
                        </div>

                        {/* Employer Code Input (Optional) */}
                        <div className="mb-4 pb-3 border-bottom">
                            <label className="form-label small fw-bold text-secondary">Employer's Code No. (Optional)</label>
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Enter Code or leave blank"
                                value={formData.employerCode}
                                onChange={(e) => setFormData({ ...formData, employerCode: e.target.value })}
                            />
                        </div>

                        <h6 className="fw-bold mb-3 text-secondary">Family Details</h6>
                        {formData.familyDetails.map((member, idx) => (
                            <div key={idx} className="mb-2 p-2 border rounded bg-light">
                                <small className="fw-bold d-block">Member {idx + 1}</small>
                                <input type="text" className="form-control form-control-sm mb-1" placeholder="Name" value={member.name} onChange={(e) => handleFamilyChange(idx, 'name', e.target.value)} />
                                <div className="row g-1">
                                    <div className="col-6"><input type="text" className="form-control form-control-sm" placeholder="Relation" value={member.relation} onChange={(e) => handleFamilyChange(idx, 'relation', e.target.value)} /></div>
                                    <div className="col-6"><input type="date" lang="en-GB" className="form-control form-control-sm" value={member.dob} onChange={(e) => handleFamilyChange(idx, 'dob', e.target.value)} /></div>
                                </div>
                            </div>
                        ))}

                        <button className="btn btn-success w-100 mt-3" onClick={handlePrint}>
                            <i className="bi bi-printer-fill me-2"></i>Print Form 1
                        </button>
                    </div>
                </div>

                {/* Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div id="printArea" ref={componentRef}>

                        {/* PAGE 1 */}
                        <div className="a4-document-preview page-break">
                            <div className="govt-double-border form-1-content">
                                {/* Header */}
                                <div className="d-flex align-items-center mb-2">
                                    <div className="esic-logo">
                                        ESIC
                                    </div>
                                    <div className="flex-grow-1 text-center">
                                        <h5 className="fw-bold mb-1">घोषणा पत्र DECLARATION FORM</h5>
                                        <div className="small text-end fw-bold">फार्म-1 / Form-1</div>
                                    </div>
                                </div>
                                <div className="small mb-2 text-justify font-9pt">
                                    Declaration to be filled by employee after reading instruction overleaf. Two Postcard Size photographs to be attached with the form. This form is free of cost.
                                </div>

                                {/* Part A & B Container */}
                                <div className="d-flex border border-dark mb-0">
                                    {/* Left Side: Insured Person Particulars */}
                                    <div className="w-50 border-end border-dark p-0">
                                        <div className="p-1 fw-bold border-bottom border-dark small bg-light">(A) INSURED PERSON'S PARTICULARS</div>

                                        <div className="d-flex border-bottom border-dark">
                                            <div className="p-1 border-end border-dark small w-30">1. Insurance No.</div>
                                            <div className="p-1 fw-bold flex-grow-1">{formData.insuranceNo}</div>
                                        </div>

                                        <div className="d-flex border-bottom border-dark">
                                            <div className="p-1 border-end border-dark small w-30">2. Name</div>
                                            <div className="p-1 fw-bold flex-grow-1 text-uppercase">{formData.name}</div>
                                        </div>

                                        <div className="d-flex border-bottom border-dark">
                                            <div className="p-1 border-end border-dark small w-30">3. Father/Husband Name</div>
                                            <div className="p-1 fw-bold flex-grow-1 text-uppercase">{formData.fatherName}</div>
                                        </div>

                                        {/* Date of Birth & Marital Status Grid */}
                                        <div className="d-flex border-bottom border-dark">
                                            <div className="border-end border-dark small p-1 w-30">4. DOB<br />{formData.dob}</div>
                                            <div className="border-end border-dark small p-1 text-center w-35">5. Marital Status<br /><span className="fw-bold">{formData.maritalStatus}</span></div>
                                            <div className="small p-1 text-center flex-grow-1">6. Sex<br /><span className="fw-bold">{formData.sex}</span></div>
                                        </div>

                                        {/* Addresses */}
                                        <div className="d-flex border-bottom border-dark">
                                            <div className="w-50 border-end border-dark p-1 small">
                                                7. Present Address
                                                <div className="fw-bold mt-1 min-h-40px">{formData.presentAddress}</div>
                                                <div className="mt-1">Pin Code: {formData.pinCodePresent}</div>
                                            </div>
                                            <div className="w-50 p-1 small">
                                                8. Permanent Address
                                                <div className="fw-bold mt-1 min-h-40px">{formData.permanentAddress}</div>
                                                <div className="mt-1">Pin Code: {formData.pinCodePermanent}</div>
                                            </div>
                                        </div>

                                        <div className="d-flex">
                                            <div className="w-50 border-end border-dark p-1 small">
                                                Branch Office: <span className="fw-bold">{formData.branchOffice}</span>
                                            </div>
                                            <div className="w-50 p-1 small">
                                                Dispensary: <span className="fw-bold">{formData.dispensary}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Side: Employer Particulars */}
                                    <div className="w-50 p-0">
                                        <div className="p-1 fw-bold border-bottom border-dark small bg-light">(B) EMPLOYER'S PARTICULARS</div>

                                        <div className="p-1 border-bottom border-dark small">
                                            9. Employer's Code No. <span className="fw-bold ms-2">{formData.employerCode}</span>
                                        </div>

                                        <div className="d-flex border-bottom border-dark">
                                            <div className="p-1 border-end border-dark small w-50">10. Date of Appointment</div>
                                            <div className="p-1 fw-bold w-50">{formData.dateOfAppointment}</div>
                                        </div>

                                        <div className="p-1 border-bottom border-dark small min-h-60px">
                                            11. Name & Address of Employer
                                            <div className="fw-bold mt-1">{formData.employerNameAddress}</div>
                                        </div>

                                        <div className="p-1 small border-bottom border-dark fw-bold bg-light">
                                            12. Details of previous employment (if any)
                                        </div>

                                        <div className="p-1 border-bottom border-dark small">
                                            (a) Previous Ins. No.: {formData.previousInsNo}
                                        </div>
                                        <div className="p-1 border-bottom border-dark small">
                                            (b) Employer's Code No.: {formData.previousEmployerCode}
                                        </div>
                                        <div className="p-1 border-bottom border-dark small">
                                            (c) Name & Address: {formData.previousEmployerNameAddress}
                                        </div>
                                        <div className="p-1 small">
                                            e-mail address: {formData.previousEmail}
                                        </div>
                                    </div>
                                </div>

                                {/* Nominee Section */}
                                <div className="border border-top-0 border-dark mb-1 p-1 small">
                                    (c) Details of Nominee u/s 71 of ESI Act 1948 / Rule-56(2) of ESI (Central) Rules, 1950
                                </div>
                                <table className="table table-bordered border-dark table-sm mb-2 font-9pt">
                                    <thead className="text-center">
                                        <tr>
                                            <th>Name</th>
                                            <th>Relationship</th>
                                            <th>Address</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td className="h-25px">{formData.nomineeName}</td>
                                            <td>{formData.nomineeRelation}</td>
                                            <td>{formData.nomineeAddress}</td>
                                        </tr>
                                    </tbody>
                                </table>

                                <div className="small mb-3 text-justify">
                                    I hereby declare that the particulars given by me are correct to the best of my knowledge and belief. I undertake to intimate the corporation any changes in the membership of my family within 15 days of such change.
                                </div>

                                <div className="d-flex justify-content-between align-items-end mb-4 small">
                                    <div>
                                        Counter signature by the employer
                                    </div>
                                    <div className="text-center">
                                        Signature / T.I. of IP.
                                    </div>
                                </div>

                                {/* Family Particulars Table */}
                                <div className="small fw-bold mb-1">(D) Family Particulars of Insured person</div>
                                <table className="table table-bordered border-dark table-sm mb-1 text-center align-middle font-8pt">
                                    <thead>
                                        <tr>
                                            <th>Sl. No.</th>
                                            <th>Name</th>
                                            <th>Date of Birth / Age</th>
                                            <th>Relationship</th>
                                            <th>Whether residing with him/her?</th>
                                            <th>If 'No', state Place of Residence</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {formData.familyDetails.map((fam, idx) => (
                                            <tr key={idx} className="h-25px">
                                                <td>{idx + 1}</td>
                                                <td>{fam.name}</td>
                                                <td>{fam.dob}</td>
                                                <td>{fam.relation}</td>
                                                <td>{fam.residing}</td>
                                                <td>{fam.residing === 'No' ? `${fam.town}, ${fam.state}` : '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                {/* Bottom Cards */}
                                <div className="d-flex mt-4 gap-2">
                                    {/* TIC */}
                                    <div className="border border-dark w-50 p-1 small">
                                        <div className="text-center fw-bold mb-1">ESI Corporation Temporary Identity Card</div>
                                        <div className="mb-1">Name: {formData.name}</div>
                                        <div className="mb-1">Ins. No.: {formData.insuranceNo}</div>
                                        <div className="mb-1">Date of appt: {formData.dateOfAppointment}</div>
                                        <div className="mb-1">Branch Office: {formData.branchOffice}</div>
                                    </div>
                                    {/* Photo Space */}
                                    <div className="border border-dark w-50 d-flex align-items-center justify-content-center small">
                                        Photo to be attached<br />(Space for photograph)
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* PAGE 2 - Instructions */}
                        <div className="a4-document-preview">
                            <div className="govt-double-border form-1-content">
                                <h5 className="text-center fw-bold mb-3">INSTRUCTIONS</h5>
                                <div className="small text-justify mb-4 instructions-text">
                                    <ol>
                                        <li className="mb-2">Submission of Form-1 is governed by Regulation 11 & 12 of ESI (General) Regulations, 1950.</li>
                                        <li className="mb-2">"Family" means all or any of the following relatives of an Insured Person namely:-
                                            <ul className="list-lower-roman">
                                                <li>a spouse (ii) a minor legitimate or adopted child dependant upon the I.P.</li>
                                                <li>a child who is wholly dependant on the earnings of the I.P. and who is receiving education, till he or she attains the age of 21 years.</li>
                                                <li>a child who is infirm...</li>
                                                <li>dependant parents...</li>
                                            </ul>
                                        </li>
                                        <li className="mb-2">Identity Card is Non-Transferable.</li>
                                        <li className="mb-2">Loss of Identity Card be reported to Employer/Branch Manager immediately.</li>
                                        <li className="mb-2">Submission of false information attracts penal action Under Section 84 of ESI Act.</li>
                                    </ol>
                                </div>

                                <div className="border border-dark p-4 mt-auto">
                                    <h6 className="text-center fw-bold mb-3">For Branch Office Use only</h6>
                                    <div className="mb-2">1. Date of allotment of Ins. No. : ________________________</div>
                                    <div className="mb-2">2. Date of Issue of T.I.C. : ________________________</div>
                                    <div className="mb-2">3. Name / No. of Dispensary : ________________________</div>
                                    <div className="mb-4">4. Whether reciprocal Medical arrangements involved: ________________________</div>

                                    <div className="text-end mt-5">
                                        Signature of Branch Manager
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

export default Form1Generator;
