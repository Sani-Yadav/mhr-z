// React and hooks
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/FormFGenerator.css';
import { useReactToPrint } from 'react-to-print';

const FormFGenerator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Form_F'
    });

    // State for search
    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    // State for editable fields
    const [formData, setFormData] = useState({
        employeeName: '',
        fatherHusbandName: '',
        sex: '',
        religion: '',
        maritalStatus: '',
        department: '',
        ticketNo: '',
        dateOfAppointment: '',
        permanentAddress: '',
        village: '',
        thana: '',
        subDivision: '',
        postOffice: '',
        district: '',
        state: '',

        // Nominee Rows (Initialize with 1 empty row)
        nominees: [
            { name: '', relationship: '', age: '', proportion: '' },
            { name: '', relationship: '', age: '', proportion: '' }
        ],

        // Witnesses
        witness1Name: '',
        witness1Address: '',
        witness2Name: '',
        witness2Address: '',

        place: '',
        date: ''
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
                // Parse address to try and extract village/thana etc if possible, otherwise just put full address
                // Use safe defaults
                setFormData(prev => ({
                    ...prev,
                    employeeName: data.name || '',
                    fatherHusbandName: data.father_name || '',
                    sex: data.gender || '',
                    maritalStatus: data.marital_status || '',
                    department: data.department || '',
                    dateOfAppointment: data.joining_date || '',
                    permanentAddress: data.permanent_address || '',
                    religion: data.religion || '',
                    ticketNo: data.role ? `${data.role} (${data.emp_code})` : data.emp_code || '',
                    village: data.village || '',
                    thana: data.thana || '',
                    subDivision: data.sub_division || '',
                    postOffice: data.post_office || '',
                    district: data.district || '',
                    state: data.state || '',
                    // Nominees logic:
                    nominees: [
                        {
                            name: data.gratuity_nominee1_name || '',
                            relationship: data.gratuity_nominee1_relation || '',
                            age: data.gratuity_nominee1_age || '',
                            proportion: data.gratuity_nominee1_share || ''
                        },
                        {
                            name: data.gratuity_nominee2_name || '',
                            relationship: data.gratuity_nominee2_relation || '',
                            age: data.gratuity_nominee2_age || '',
                            proportion: data.gratuity_nominee2_share || ''
                        }
                    ],
                    // Witnesses logic:
                    witness1Name: data.witness1_name ? `${data.witness1_name}, ${data.witness1_address || ''}` : '',
                    witness2Name: data.witness2_name ? `${data.witness2_name}, ${data.witness2_address || ''}` : '',

                    // Keep existing manual fields if they were typed, otherwise empty
                    place: prev.place || 'Gurugram',
                    date: prev.date || new Date().toISOString().split('T')[0]
                }));
            } else {
                toast.error("Employee not found!");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error fetching data");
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
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleNomineeChange = (index, field, value) => {
        const newNominees = [...formData.nominees];
        newNominees[index][field] = value;
        setFormData(prev => ({ ...prev, nominees: newNominees }));
    };

    return (
        <div className="gov-generator-page form-f-container">
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Form 'F' (Gratuity Nomination)</h4>
                    <p className="text-muted small mb-0">Nomination under Payment of Gratuity Act, 1972</p>
                </div>
                <button className="btn btn-outline-primary shadow-sm" onClick={() => navigate('/admin/appointment-letter')}>
                    <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
                </button>
            </div>

            <div className="row g-4 m-0">
                {/* Control Panel */}
                <div className="col-lg-4 no-print px-3 pb-4">
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top form-f-control-panel">
                        <div className="mb-4 pb-3 border-bottom">
                            <label className="form-label small fw-bold text-primary">Search Employee</label>
                            <div className="input-group">
                                <input
                                    type="text"
                                    className="form-control border-primary"
                                    placeholder="Enter Employee Code"
                                    value={empCode}
                                    onChange={(e) => setEmpCode(e.target.value)}
                                />
                                <button className="btn btn-primary" onClick={() => handleSearch()} disabled={isFetching || !empCode}>
                                    {isFetching ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-search"></i>}
                                </button>
                            </div>
                        </div>

                        <h6 className="fw-bold mb-3 text-secondary">Nominee Details</h6>
                        {formData.nominees.map((nominee, idx) => (
                            <div key={idx} className="mb-3 p-2 border rounded bg-light">
                                <small className="fw-bold d-block mb-2">Nominee {idx + 1}</small>
                                <input type="text" className="form-control form-control-sm mb-1" placeholder="Name & Address" value={nominee.name} onChange={(e) => handleNomineeChange(idx, 'name', e.target.value)} />
                                <div className="row g-1">
                                    <div className="col-4"><input type="text" className="form-control form-control-sm" placeholder="Relation" value={nominee.relationship} onChange={(e) => handleNomineeChange(idx, 'relationship', e.target.value)} /></div>
                                    <div className="col-4"><input type="text" className="form-control form-control-sm" placeholder="Age" value={nominee.age} onChange={(e) => handleNomineeChange(idx, 'age', e.target.value)} /></div>
                                    <div className="col-4"><input type="text" className="form-control form-control-sm" placeholder="%" value={nominee.proportion} onChange={(e) => handleNomineeChange(idx, 'proportion', e.target.value)} /></div>
                                </div>
                            </div>
                        ))}

                        <h6 className="fw-bold mt-4 mb-3 text-secondary">Address Details</h6>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="small fw-bold text-muted">Village</label>
                                <input type="text" className="form-control form-control-sm" name="village" value={formData.village} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="small fw-bold text-muted">Post Office</label>
                                <input type="text" className="form-control form-control-sm" name="postOffice" value={formData.postOffice} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="small fw-bold text-muted">Thana</label>
                                <input type="text" className="form-control form-control-sm" name="thana" value={formData.thana} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="small fw-bold text-muted">Sub-division</label>
                                <input type="text" className="form-control form-control-sm" name="subDivision" value={formData.subDivision} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="small fw-bold text-muted">District</label>
                                <input type="text" className="form-control form-control-sm" name="district" value={formData.district} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="small fw-bold text-muted">State</label>
                                <input type="text" className="form-control form-control-sm" name="state" value={formData.state} onChange={handleChange} />
                            </div>
                        </div>

                        <h6 className="fw-bold mt-4 mb-3 text-secondary">Witness Details</h6>
                        <div className="mb-2">
                            <input type="text" className="form-control form-control-sm mb-1" name="witness1Name" placeholder="Witness 1 Name & Address" value={formData.witness1Name} onChange={handleChange} />
                        </div>
                        <div className="mb-2">
                            <input type="text" className="form-control form-control-sm mb-1" name="witness2Name" placeholder="Witness 2 Name & Address" value={formData.witness2Name} onChange={handleChange} />
                        </div>

                        <div className="d-grid gap-2 mt-4">
                            <button className="btn fw-bold py-2 text-white btn-teal" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Form F
                            </button>
                        </div>
                    </div>
                </div>

                {/* Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>

                        {/* PAGE 1 */}
                        <div className="a4-document-preview page-break">
                            <div className="govt-double-border">
                                <div className="text-center mb-4">
                                    <h5 className="fw-bold text-uppercase">Form 'F'</h5>
                                    <p className="mb-2">[See sub-rule (1) of rule 6]</p>
                                    <h6 className="fw-bold">Nomination</h6>
                                </div>

                                <div className="mb-3">
                                    To ...........................................................................................................................................
                                    <div className="text-center small mt-1">[Give here name or description of the establishment with full address]</div>
                                    <div className="fw-bold text-center mt-2">{user?.organizationName}</div>
                                    <div className="text-center small">{user?.organizationAddress}</div>
                                </div>

                                <div className="mb-3 text-justify">
                                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;I, Shri/Shrimati/Kumari <span className="fw-bold text-decoration-underline mx-2">{formData.employeeName || '____________________'}</span> whose particulars are given in the statement below, hereby nominate the person(s) mentioned below to receive the gratuity payable after my death as also the gratuity standing to my credit in the event of my death before that amount has become payable, or having become payable has not been paid and direct that the said amount of gratuity shall be paid in proportion indicated against the name(s) of the nominee(s).
                                </div>

                                <div className="mb-2">
                                    2. I hereby certify that the person(s) mentioned is a/are member(s) of my family within the meaning of clause (h) of section (2) of the Payment of Gratuity Act, 1972.
                                </div>
                                <div className="mb-2">
                                    3. I hereby declare that I have no family within the meaning of clause (h) of section (2) of the said Act.
                                </div>
                                <div className="mb-2">
                                    4. (a) My father/mother/parents is/are not dependent on me.
                                    <br />
                                    (b) My husband's father/mother/parents is/are not dependent on my husband.
                                </div>
                                <div className="mb-2">
                                    5. I have excluded my husband from my family by a notice dated the to the Controlling Authority in terms of the proviso to clause (h) of section 2 of the said Act.
                                </div>
                                <div className="mb-3">
                                    6. Nomination made herein invalidates my previous nomination.
                                </div>

                                <h6 className="text-center fw-bold mb-2">Nominee(s)</h6>
                                <table className="table table-bordered border-dark mb-4 text-center align-middle nominee-table-text">
                                    <thead>
                                        <tr>
                                            <th>Name in full with full<br />address of nominee(s)</th>
                                            <th>Relationship with the<br />employee</th>
                                            <th>Age of nominee</th>
                                            <th>Proportion by which<br />the gratuity will be<br />shared</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {formData.nominees.map((nom, i) => (
                                            <tr key={i} className="nominee-row-height">
                                                <td>{nom.name}</td>
                                                <td>{nom.relationship}</td>
                                                <td>{nom.age}</td>
                                                <td>{nom.proportion}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <h6 className="text-center fw-bold mb-3">Statement</h6>
                                <div className="statement-list ps-3">
                                    <div className="row mb-1"><div className="col-1">1.</div><div className="col-5">Name of employee in full.</div><div className="col-6 fw-bold">: {formData.employeeName}</div></div>
                                    <div className="row mb-1"><div className="col-1">2.</div><div className="col-5">Sex.</div><div className="col-6 fw-bold">: {formData.sex}</div></div>
                                    <div className="row mb-1"><div className="col-1">3.</div><div className="col-5">Religion.</div><div className="col-6 fw-bold">: {formData.religion}</div></div>
                                    <div className="row mb-1"><div className="col-1">4.</div><div className="col-5">Whether unmarried/married/widow/widower.</div><div className="col-6 fw-bold">: {formData.maritalStatus}</div></div>
                                    <div className="row mb-1"><div className="col-1">5.</div><div className="col-5">Department/Branch/Section where employed.</div><div className="col-6 fw-bold">: {formData.department}</div></div>
                                    <div className="row mb-1"><div className="col-1">6.</div><div className="col-5">Post held with Ticket or Serial No., if any.</div><div className="col-6 fw-bold">: {formData.ticketNo}</div></div>
                                    <div className="row mb-1"><div className="col-1">7.</div><div className="col-5">Date of Joining.</div><div className="col-6 fw-bold">: {formData.dateOfAppointment}</div></div>
                                    <div className="row mb-1"><div className="col-1">8.</div><div className="col-5">Permanent address.</div><div className="col-6 fw-bold text-break">: {formData.permanentAddress}</div></div>
                                </div>
                            </div>
                        </div>

                        {/* PAGE 2 */}
                        <div className="a4-document-preview page-2">
                            <div className="govt-double-border">
                                <div className="mb-4">
                                    <div className="row mb-2">
                                        <div className="col-6">Village <span className="border-bottom border-dark px-2">{formData.village || '...........................'}</span></div>
                                        <div className="col-6">Thana <span className="border-bottom border-dark px-2">{formData.thana || '...........................'}</span></div>
                                    </div>
                                    <div className="row mb-2">
                                        <div className="col-6">Sub-division <span className="border-bottom border-dark px-2">{formData.subDivision || '...........................'}</span></div>
                                        <div className="col-6">Post Office <span className="border-bottom border-dark px-2">{formData.postOffice || '...........................'}</span></div>
                                    </div>
                                    <div className="row mb-4">
                                        <div className="col-6">District <span className="border-bottom border-dark px-2">{formData.district || '...........................'}</span></div>
                                        <div className="col-6">State <span className="border-bottom border-dark px-2">{formData.state || '...........................'}</span></div>
                                    </div>

                                    <div className="d-flex justify-content-between align-items-end mb-4">
                                        <div>
                                            Place: <span className="fw-bold">{formData.place}</span><br />
                                            Date: <span className="fw-bold">{formData.date}</span>
                                        </div>
                                        <div className="text-center">
                                            <div className="mb-2">__________________________</div>
                                            <div>Signature/Thumb impression<br />of the employee</div>
                                        </div>
                                    </div>

                                    <h6 className="text-center fst-italic mb-3">Declaration by witnesses</h6>
                                    <div className="mb-3">Nomination signed/thumb impressed before me.</div>

                                    <div className="row mb-4">
                                        <div className="col-6">
                                            <div className="mb-2 fw-bold">Name in full and full<br />address of witnesses.</div>
                                            <div className="mb-3">1. {formData.witness1Name}</div>
                                            <div className="mb-3">2. {formData.witness2Name}</div>
                                        </div>
                                        <div className="col-6 text-end">
                                            <div className="mb-2 fw-bold text-center">Signature of witnesses.</div>
                                            <div className="mb-4 text-center">1. __________________</div>
                                            <div className="mb-3 text-center">2. __________________</div>
                                        </div>
                                    </div>

                                    <div className="d-flex justify-content-between mb-4">
                                        <div>Place: {formData.place}</div>
                                        <div>Date: {formData.date}</div>
                                    </div>

                                    <h6 className="text-center fst-italic mb-3">Certificate by the employer</h6>
                                    <div className="mb-3 text-justify">
                                        Certified that the particulars of the above nomination have been verified and recorded in this establishment.
                                    </div>
                                    <div className="mb-5">
                                        Employer's Reference No., if any.
                                    </div>

                                    <div className="d-flex justify-content-end mb-4">
                                        <div className="text-start signature-block-width">
                                            <div className="mb-4">__________________________<br />Signature of the employer/<br />officer authorised</div>
                                            <div className="mb-4">Designation: ________________</div>
                                            <div>Name and address of the<br />establishment or rubber stamp<br />thereof.</div>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        Date: __________________
                                    </div>

                                    <h6 className="text-center fst-italic mb-3">Acknowledgement by the employee</h6>
                                    <div className="mb-4">
                                        Received the duplicate copy of nomination in Form 'F' filed by me and duly certified by the employer.
                                    </div>

                                    <div className="d-flex justify-content-between align-items-end mb-5">
                                        <div>Date: __________________</div>
                                        <div className="text-center">
                                            <div className="mb-2">__________________________</div>
                                            <div>Signature of the employee</div>
                                        </div>
                                    </div>

                                    <div className="mt-5 fst-italic small">
                                        Note: Strike out the words and paragraphs not applicable.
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

export default FormFGenerator;
