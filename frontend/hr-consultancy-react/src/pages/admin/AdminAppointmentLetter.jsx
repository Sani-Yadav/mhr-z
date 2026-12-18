import React, { useMemo, useState, useEffect } from 'react';

import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useAppointmentWizard } from '../../context/useAppointmentWizard';
import axios from 'axios';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/admin-government-forms.css';

const AdminAppointmentLetter = () => {
    const { user, getAuthToken } = useAuth();
    const navigate = useNavigate();
    const { setAppointmentData } = useAppointmentWizard();
    const [search, setSearch] = useState('');
    const [universalCode, setUniversalCode] = useState(''); // ADDED
    const [letters, setLetters] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLetters = async () => {
            try {
                const orgId = user?.organizationId;
                if (!orgId) return;
                const token = await getAuthToken();

                const response = await axios.get(`/api/appointment-letters/?organization=${orgId}`, {
                    headers: { 'Authorization': token ? `Bearer ${token}` : '' }
                });
                setLetters(response.data);
            } catch (error) {
                console.error("Error fetching letters:", error);
                toast.error('Failed to fetch appointment letters.');
            } finally {
                setLoading(false);
            }
        };

        if (user) {
            fetchLetters();
        }
    }, [user, getAuthToken]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return letters;
        return letters.filter(d => (
            (d.applicant_name + ' ' + d.status).toLowerCase().includes(q)
        ));
    }, [search, letters]);

    const getInitials = (name) => {
        const parts = name.split(' ').filter(Boolean);
        const t = (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
        return t.toUpperCase();
    };

    const handleAction = (letter, action) => {
        // Map backend fields to frontend wizard format
        const photoUrl = letter.photo && letter.photo.startsWith('/media')
            ? window.location.origin + letter.photo
            : letter.photo;

        const mapped = {
            applicantName: letter.applicant_name,
            fatherHusbandName: letter.father_husband_name,
            dateOfBirth: letter.date_of_birth,
            permanentAddress: letter.permanent_address,
            temporaryAddress: letter.temporary_address,
            photo: photoUrl,
            educationalQualification: letter.educational_qualification,
            workExperience: letter.work_experience,
            esiInsurance: letter.esi_insurance,
            esiNumber: letter.esi_number,
            providentFund: letter.provident_fund,
            pfNumber: letter.pf_number,
            pfDetails: letter.pf_details,
            relatedCompanyEmployment: letter.related_company_employment,
            criminalCase: letter.criminal_case,
            misconductDischarge: letter.misconduct_discharge,
            strikeParticipation: letter.strike_participation,
            recruitedByKnownPerson: letter.recruited_by_known_person,
            knownPersonName: letter.known_person_name, // Backend uses known_person_name, Frontend uses camelCase
            previousEmployer1Address: letter.previous_employer1_address,
            previousEmployer1Contact: letter.previous_employer1_contact,
            previousEmployer1KnownPerson: letter.previous_employer1_known_person,
            previousEmployer2Address: letter.previous_employer2_address,
            previousEmployer2Contact: letter.previous_employer2_contact,
            previousEmployer2KnownPerson: letter.previous_employer2_known_person,
            date: letter.declaration_date,
            signature: letter.signature,
            emp_code: letter.emp_code
        };

        setAppointmentData(mapped);
        if (action === 'download') {
            navigate('/admin/appointment-letter/preview', { state: { autoDownload: true } });
        } else {
            navigate('/admin/appointment-letter/preview');
        }
    };

    // ADDED: Universal Search Handler
    const handleUniversalSearch = () => {
        if (!universalCode.trim()) return;
        // Modified: Removed forced navigation. Just confirms the code is ready.
        toast.info(`Employee Code '${universalCode}' is ready. Click any form below to generate.`);
    };

    return (
        <div className="animate-entry admin-appointment-page">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 className="text-brand fw-bold mb-1">HR Document Management</h4>
                    <p className="text-muted small mb-0">Manage all employee documents, appointment letters, and onboarding checklists efficiently</p>
                </div>
                {/* Universal Search - Relocated */}
                <div className="d-flex align-items-center">
                    <div className="input-group shadow-sm">
                        <input
                            type="text"
                            className="form-control border-end-0 universal-search-input"
                            placeholder="Universal Emp Code (Auto-fill)"
                            value={universalCode}
                            onChange={(e) => setUniversalCode(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleUniversalSearch()}
                        />
                        <button
                            className="btn btn-white text-primary border border-start-0"
                            type="button"
                            onClick={handleUniversalSearch}
                        >
                            <i className="bi bi-search"></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* Action Cards Grid */}
            <div className="row g-4">
                {/* Card 1: Appointment Letter */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper primary">
                            <i className="bi bi-file-earmark-text"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">नौकरी के लिए प्रार्थना पत्र</h5>
                            <p className="doc-desc">  यह दस्तावेज़ नए कर्मचारियों की नियुक्ति हेतु आधिकारिक प्रार्थना पत्र तैयार करने के लिए उपयोग किया जाता है।</p>
                            <Link to="/admin/appointment-letter/form" state={{ searchCode: universalCode }} className="btn btn-primary w-100">
                                <i className="bi bi-plus-lg me-2"></i>Create New
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 2: HR Checklist */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper warning">
                            <i className="bi bi-list-check"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">चेकलिस्ट</h5>
                            <p className="doc-desc">स्टाफ के ऑनबोर्डिंग चेकलिस्ट और अनिवार्य एचआर आवश्यकताएँ प्रबंधित करें।</p>
                            <Link to="/admin/appointment-letter/hr-checklist" state={{ searchCode: universalCode }} className="btn btn-warning text-white w-100">
                                <i className="bi bi-arrow-right me-2"></i>Open Checklist
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 3: Govt Style Letter */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper success">
                            <i className="bi bi-file-earmark-font"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">नियुक्ति पत्र (Appointment Letter)</h5>
                            <p className="doc-desc">Complete Appointment Letter generator including Salary Structure (Page 2).</p>
                            <Link to="/admin/appointment-letter/govt-generator" state={{ searchCode: universalCode }} className="btn btn-success w-100">
                                <i className="bi bi-pencil-square me-2"></i>Open Generator
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 5: Personal Record of Employment */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper secondary">
                            <i className="bi bi-person-vcard"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">कर्मचारी रिकॉर्ड (Personal Record)</h5>
                            <p className="doc-desc">Generate official Employment Record Sheet with Pay Record table.</p>
                            <Link to="/admin/appointment-letter/personal-record" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-purple">
                                <i className="bi bi-printer me-2"></i>Generate Record
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 6: Employee Handbook */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper teal">
                            <i className="bi bi-book"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">हस्त पुस्तिका (Employee Handbook)</h5>
                            <p className="doc-desc">Complete Employee Handbook and PF Rules (Points 1-15).</p>
                            <Link to="/admin/appointment-letter/handbook" className="btn text-white w-100 btn-teal">
                                <i className="bi bi-printer me-2"></i>Print Handbook
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 8: Salary Annexure */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper purple">
                            <i className="bi bi-table"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">वेतन विवरण (Salary Annexure)</h5>
                            <p className="doc-desc">Salary Structure Analysis & Annexure Document.</p>
                            <Link to="/admin/appointment-letter/salary-annexure" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-indigo">
                                <i className="bi bi-pencil-square me-2"></i>Generate Annexure
                            </Link>
                        </div>
                    </div>
                </div>


                {/* Card 9: Form D */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper orange">
                            <i className="bi bi-file-earmark-person"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">Form 'D' (Nomination)</h5>
                            <p className="doc-desc">Nomination Form under Rule 100, Factories Act 1948.</p>
                            <Link to="/admin/appointment-letter/form-d" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-orange">
                                <i className="bi bi-file-text me-2"></i>Generate Form D
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 10: Nomination Form 2 (Revised) */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper orange">
                            <i className="bi bi-file-earmark-slides"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">Nomination (Form 2 Revised)</h5>
                            <p className="doc-desc">Nomination & Declaration Form (2 Pages - Part A & B) for EPF/EPS.</p>
                            <Link to="/admin/appointment-letter/nomination-form-2" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-orange">
                                <i className="bi bi-printer me-2"></i>Generate Form 2
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 11: Declaration Form 11 (Revised) */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper orange">
                            <i className="bi bi-file-earmark-text"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">Declaration (Form 11 Revised)</h5>
                            <p className="doc-desc">Declaration for EPF & EPS Schemes (Paragraph 34 & 24).</p>
                            <Link to="/admin/appointment-letter/form-11" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-orange">
                                <i className="bi bi-printer me-2"></i>Generate Form 11
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Card 12: Form F (Gratuity) */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper teal">
                            <i className="bi bi-file-earmark-diff"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">Statement (Form 'F')</h5>
                            <p className="doc-desc">Nomination under Payment of Gratuity Act, 1972 (2 Pages).</p>
                            <Link to="/admin/appointment-letter/form-f" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-teal">
                                <i className="bi bi-printer me-2"></i>Generate Form F
                            </Link>
                        </div>
                    </div>
                </div>
                {/* Card 13: Form 1 (ESIC Declaration) */}
                <div className="col-12 col-md-6 col-lg-4">
                    <div className="doc-card">
                        <div className="doc-icon-wrapper teal">
                            <i className="bi bi-file-medical"></i>
                        </div>
                        <div className="doc-content">
                            <h5 className="doc-title">Declaration (Form 1)</h5>
                            <p className="doc-desc">ESIC Declaration Form (Rule 11 & 12) with Family Details.</p>
                            <Link to="/admin/appointment-letter/form-1" state={{ searchCode: universalCode }} className="btn text-white w-100 btn-teal">
                                <i className="bi bi-printer me-2"></i>Generate Form 1
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Letters Section */}
            <div className="card glass-panel shadow-sm mt-4">
                <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
                    <h5 className="mb-0 text-primary fw-bold">Recent Appointment Letters</h5>
                    <div className="d-flex align-items-center gap-3 ms-auto">
                        {/* Existing Table Search */}
                        <input
                            type="text"
                            className="form-control form-control-sm table-search-input"
                            placeholder="Search Letters"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <button className="btn btn-sm btn-outline-primary">View All</button>
                    </div>
                </div>
                <div className="card-body p-0">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light">
                                <tr>
                                    <th className="ps-4">Employee Name</th>
                                    <th>Position</th>
                                    <th>Date Generated</th>
                                    <th>Status</th>
                                    <th className="text-end pe-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="text-center py-5">
                                            <div className="spinner-border text-primary" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </div>
                                            <p className="mt-2 text-muted">Fetching letters...</p>
                                        </td>
                                    </tr>
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="text-center py-5 text-muted">
                                            No appointment letters found.
                                        </td>
                                    </tr>
                                ) : filtered.map((d, idx) => (
                                    <tr key={d.id || idx}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center">
                                                <div className={`avatar-circle bg-primary-soft text-primary me-3`}>{getInitials(d.applicant_name)}</div>
                                                <div>
                                                    <div className="fw-bold text-dark">{d.applicant_name}</div>
                                                    <small className="text-muted">ID: {d.emp_code || d.id}</small>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{d.educational_qualification?.substring(0, 30) || 'N/A'}...</td>
                                        <td>{new Date(d.created_at).toLocaleDateString('en-GB')}</td>
                                        <td>
                                            {d.status === 'Sent' ? (
                                                <span className="badge bg-success-subtle text-success rounded-pill px-3">{d.status}</span>
                                            ) : (
                                                <span className="badge bg-secondary-subtle text-secondary rounded-pill px-3">{d.status}</span>
                                            )}
                                        </td>
                                        <td className="text-end pe-4">
                                            <button
                                                className="btn btn-sm btn-light me-2"
                                                title="Download PDF"
                                                onClick={() => handleAction(d, 'download')}
                                            >
                                                <i className="bi bi-download"></i>
                                            </button>
                                            <button
                                                className="btn btn-sm btn-light text-primary"
                                                title="View"
                                                onClick={() => handleAction(d, 'view')}
                                            >
                                                <i className="bi bi-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))}

                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div >
    );
};

export default AdminAppointmentLetter;
