import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import '../../assets/css/admin-government-forms.css';
import '../../assets/css/appointment-letter-form.css';
import { useAppointmentWizard } from '../../context/useAppointmentWizard';
import { useAuth } from '../../context/useAuth';
import axios from 'axios';
import { toast } from 'react-toastify';


const AppointmentLetterForm = () => {
    const navigate = useNavigate();
    const location = useLocation(); // ADDED
    const { user, getAuthToken } = useAuth();
    const { appointmentData, setAppointmentData } = useAppointmentWizard();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        // Personal Information
        empCode: '',
        applicantName: '',

        fatherHusbandName: '',
        dateOfBirth: '',
        permanentAddress: '',
        temporaryAddress: '',

        // Educational & Work
        educationalQualification: '',
        workExperience: '',

        // Questionnaire
        esiInsurance: '',
        esiNumber: '',
        providentFund: '',
        pfNumber: '',
        pfDetails: '',
        relatedCompanyEmployment: '',
        criminalCase: '',
        misconductDischarge: '',
        strikeParticipation: '',
        recruitedByKnownPerson: '',
        knownPersonName: '',

        // References
        previousEmployer1Address: '',
        previousEmployer1Contact: '',
        previousEmployer1KnownPerson: '',
        previousEmployer2Address: '',
        previousEmployer2Contact: '',
        previousEmployer2KnownPerson: '',

        // Declaration
        date: new Date().toISOString().split('T')[0],
        signature: '',
        photo: null,
        photoFile: null
    });

    useEffect(() => {
        if (appointmentData) {
            setFormData(appointmentData);
        }
    }, [appointmentData]);

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Save file object for upload
            setFormData(prev => ({ ...prev, photoFile: file }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    photo: reader.result
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const fetchEmployeeDetails = useCallback(async (codeOverride) => {
        const codeToSearch = typeof codeOverride === 'string' ? codeOverride : formData.empCode;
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

            const empData = response.data;
            if (empData) {
                setFormData(prev => ({
                    ...prev,
                    applicantName: empData.name || '',
                    fatherHusbandName: empData.father_name || '',
                    dateOfBirth: empData.dob || '',
                    permanentAddress: empData.permanent_address || '',
                    temporaryAddress: empData.present_address || '',
                    esiNumber: empData.esic_no || '',
                    esiInsurance: empData.esic_no ? 'Yes' : 'No',
                    pfNumber: empData.uan_no || '',
                    providentFund: empData.uan_no ? 'Yes' : 'No',
                    pfDetails: empData.pf_details || '',
                    educationalQualification: empData.educational_qualification || '',
                    workExperience: empData.work_experience || '',
                    relatedCompanyEmployment: empData.related_company_employment || '',
                    criminalCase: empData.criminal_case || '',
                    misconductDischarge: empData.misconduct_discharge || '',
                    strikeParticipation: empData.strike_participation || '',
                    previousEmployer1Address: empData.prev_emp1_address || '',
                    previousEmployer1Contact: empData.prev_emp1_contact || '',
                    previousEmployer1KnownPerson: empData.prev_emp1_known_person || '',
                    previousEmployer2Address: empData.prev_emp2_address || '',
                    previousEmployer2Contact: empData.prev_emp2_contact || '',
                    previousEmployer2KnownPerson: empData.prev_emp2_known_person || '',
                    photo: empData.photo || prev.photo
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
    }, [formData.empCode, user, getAuthToken]);

    const handleAutoSearch = useCallback(async (code) => {
        setFormData(prev => ({ ...prev, empCode: code }));
        await fetchEmployeeDetails(code);
    }, [fetchEmployeeDetails]);

    useEffect(() => {
        if (location.state?.searchCode && user) {
            handleAutoSearch(location.state.searchCode);
        }
    }, [handleAutoSearch, location.state, user]);

    const handleSubmit = async (e) => {
        e.preventDefault();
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

            // Create FormData for multipart upload
            const submitData = new FormData();
            submitData.append('organization', orgId);
            submitData.append('emp_code', formData.empCode);
            submitData.append('applicant_name', formData.applicantName);
            submitData.append('father_husband_name', formData.fatherHusbandName);
            submitData.append('date_of_birth', formData.dateOfBirth || '');
            submitData.append('permanent_address', formData.permanentAddress);
            submitData.append('temporary_address', formData.temporaryAddress || '');
            submitData.append('educational_qualification', formData.educationalQualification || '');
            submitData.append('work_experience', formData.workExperience || '');
            submitData.append('esi_insurance', formData.esiInsurance || '');
            submitData.append('esi_number', formData.esiNumber || '');
            submitData.append('provident_fund', formData.providentFund || '');
            submitData.append('pf_number', formData.pfNumber || '');
            submitData.append('pf_details', formData.pfDetails || '');
            submitData.append('related_company_employment', formData.relatedCompanyEmployment || '');
            submitData.append('criminal_case', formData.criminalCase || '');
            submitData.append('misconduct_discharge', formData.misconductDischarge || '');
            submitData.append('strike_participation', formData.strikeParticipation || '');
            submitData.append('recruited_by_known_person', formData.recruitedByKnownPerson || '');
            submitData.append('known_person_name', formData.knownPersonName || '');
            submitData.append('previous_employer1_address', formData.previousEmployer1Address || '');
            submitData.append('previous_employer1_contact', formData.previousEmployer1Contact || '');
            submitData.append('previous_employer1_known_person', formData.previousEmployer1KnownPerson || '');
            submitData.append('previous_employer2_address', formData.previousEmployer2Address || '');
            submitData.append('previous_employer2_contact', formData.previousEmployer2Contact || '');
            submitData.append('previous_employer2_known_person', formData.previousEmployer2KnownPerson || '');
            submitData.append('declaration_date', formData.date);
            submitData.append('signature', formData.signature || '');
            submitData.append('status', 'Sent');

            // Add photo if exists (file object)
            if (formData.photoFile) {
                submitData.append('photo', formData.photoFile);
            }

            const token = await getAuthToken();
            const response = await axios.post('/api/appointment-letters/', submitData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${token}`
                }
            });
            setAppointmentData(formData);
            toast.success('Appointment letter saved.');
            navigate('/admin/appointment-letter/preview');
        } catch (error) {
            console.error("Error saving letter:", error);
            toast.error("Maaf kijiye, data save karne mein galti hui. Kripya check karein ki Backend chal raha hai ya nahi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const requiredFields = useMemo(() => [
        'applicantName',
        'fatherHusbandName',
        'dateOfBirth',
        'permanentAddress'
    ], []);

    const progress = useMemo(() => {
        const filled = requiredFields.reduce((acc, key) => {
            const v = formData[key];
            if (v && String(v).trim() !== '') return acc + 1;
            return acc;
        }, 0);
        return Math.round((filled / requiredFields.length) * 100);
    }, [formData, requiredFields]);

    return (
        <div className="animate-entry gov-form">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Appointment Letter Form</h4>
                    <p className="text-muted small mb-0">Fill in all the required details.</p>
                </div>
                <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => navigate('/admin/appointment-letter')}
                >
                    <i className="bi bi-arrow-left me-1"></i> Back
                </button>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="mb-3">
                    <label className="form-label small text-muted">Form Completion</label>
                    <div className="progress appointment-form-progress">
                        <div
                            className={`progress-bar ${progress === 100 ? 'bg-success' : 'bg-primary'}`}
                            role="progressbar"
                            style={{ width: `${progress}%` }}
                            aria-valuenow={progress}
                            aria-valuemin="0"
                            aria-valuemax="100"
                        >
                            {progress}%
                        </div>
                    </div>
                </div>
                <div className="card glass-panel shadow-sm mb-3">
                    <div className="card-header bg-white">
                        <h6 className="mb-0 text-primary fw-bold">Personal Information</h6>
                    </div>
                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-12">
                                <label className="form-label fw-bold">कर्मचारी कोड (Employee Code/ID)</label>
                                <div className="input-group">
                                    <input
                                        type="text"
                                        className="form-control"
                                        name="empCode"
                                        value={formData.empCode}
                                        onChange={handleChange}
                                        placeholder="e.g. E0001"
                                    />
                                    <button
                                        type="button"
                                        className="btn btn-outline-primary"
                                        onClick={fetchEmployeeDetails}
                                        disabled={isSubmitting || !formData.empCode}
                                    >
                                        {isSubmitting ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-search me-1"></i> Get Details</>}
                                    </button>
                                </div>
                                <small className="text-muted">Enter Employee Code and click "Get Details" to auto-fill the form.</small>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">प्रार्थी का नाम (Applicant's Name) *</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="applicantName"
                                    value={formData.applicantName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">पिता/पति का नाम (Father's/Husband's Name) *</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="fatherHusbandName"
                                    value={formData.fatherHusbandName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">जन्म तिथि (Date of Birth) *</label>
                                <input
                                    type="date"
                                    lang="en-GB"
                                    className="form-control"
                                    name="dateOfBirth"
                                    value={formData.dateOfBirth}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">Photo</label>
                                <input
                                    type="file"
                                    className="form-control"
                                    accept="image/*"
                                    onChange={handlePhotoChange}
                                />
                                {formData.photo && (
                                    <div className="mt-2">
                                        <img src={formData.photo} alt="Preview" className="appointment-form-photo-preview" />
                                    </div>
                                )}
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">घर का स्थाई पता (Permanent Address) *</label>
                                <textarea
                                    className="form-control"
                                    name="permanentAddress"
                                    value={formData.permanentAddress}
                                    onChange={handleChange}
                                    rows="2"
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">अस्थाई पता (Temporary Address)</label>
                                <textarea
                                    className="form-control"
                                    name="temporaryAddress"
                                    value={formData.temporaryAddress}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card glass-panel shadow-sm mb-3">
                    <div className="card-header bg-white">
                        <h6 className="mb-0 text-primary fw-bold">Educational & Work Experience</h6>
                    </div>
                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-12">
                                <label className="form-label fw-bold">शैक्षणिक योगयता (Educational Qualification)</label>
                                <textarea
                                    className="form-control"
                                    name="educationalQualification"
                                    value={formData.educationalQualification}
                                    onChange={handleChange}
                                    rows="3"
                                />
                            </div>
                            <div className="col-12">
                                <label className="form-label fw-bold">कार्य का अनुभव (Work Experience)</label>
                                <textarea
                                    className="form-control"
                                    name="workExperience"
                                    value={formData.workExperience}
                                    onChange={handleChange}
                                    rows="3"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card glass-panel shadow-sm mb-3">
                    <div className="card-header bg-white">
                        <h6 className="mb-0 text-primary fw-bold">आप बताए - (Please tell -)</h6>
                    </div>
                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label fw-bold">क्या आपका ई० एस० आई० के तहद बीमा हुआ है? (ESI Insurance)</label>
                                <select
                                    className="form-select"
                                    name="esiInsurance"
                                    value={formData.esiInsurance}
                                    onChange={handleChange}
                                >
                                    <option value="">Select</option>
                                    <option value="Yes">Yes (हाँ)</option>
                                    <option value="No">No (नहीं)</option>
                                </select>
                            </div>
                            {formData.esiInsurance === 'Yes' && (
                                <div className="col-md-6">
                                    <label className="form-label fw-bold">बीमा न0 (Insurance Number)</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        name="esiNumber"
                                        value={formData.esiNumber}
                                        onChange={handleChange}
                                    />
                                </div>
                            )}
                            <div className="col-md-6">
                                <label className="form-label fw-bold">क्या आपका प्रोविडेंट फंड चालू है? (Provident Fund)</label>
                                <select
                                    className="form-select"
                                    name="providentFund"
                                    value={formData.providentFund}
                                    onChange={handleChange}
                                >
                                    <option value="">Select</option>
                                    <option value="Yes">Yes (हाँ)</option>
                                    <option value="No">No (नहीं)</option>
                                </select>
                            </div>
                            {formData.providentFund === 'Yes' && (
                                <>
                                    <div className="col-md-6">
                                        <label className="form-label fw-bold">फड़ का न0 (Fund Number)</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="pfNumber"
                                            value={formData.pfNumber}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="col-12">
                                        <label className="form-label fw-bold">यदि हाँ तो उसका विवरण (If yes, then its details)</label>
                                        <textarea
                                            className="form-control"
                                            name="pfDetails"
                                            value={formData.pfDetails}
                                            onChange={handleChange}
                                            rows="2"
                                        />
                                    </div>
                                </>
                            )}
                            <div className="col-12">
                                <label className="form-label fw-bold">क्या आपका कोई सम्बन्धित कम्पनी में कार्यरत है। (Are you currently employed in any related company?)</label>
                                <textarea
                                    className="form-control"
                                    name="relatedCompanyEmployment"
                                    value={formData.relatedCompanyEmployment}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                            <div className="col-12">
                                <label className="form-label fw-bold">क्या किसी फौजदारी मुकदमें में पकड़े गये थे (Were you caught in any criminal case?)</label>
                                <textarea
                                    className="form-control"
                                    name="criminalCase"
                                    value={formData.criminalCase}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                            <div className="col-12">
                                <label className="form-label fw-bold">क्या आप किसी प्रबन्धक द्वारा र्दुव्यवहार के केश में डिसचार्ज किए गये है. (Were you discharged in a case of misconduct?)</label>
                                <textarea
                                    className="form-control"
                                    name="misconductDischarge"
                                    value={formData.misconductDischarge}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                            <div className="col-12">
                                <label className="form-label fw-bold">क्या आपने किसी हड़ताल में भाग लिया है (Did you participate in any strike?)</label>
                                <textarea
                                    className="form-control"
                                    name="strikeParticipation"
                                    value={formData.strikeParticipation}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">भर्ती परिचित व्यक्ति के द्वारा (Recruited by a known person?)</label>
                                <select
                                    className="form-select"
                                    name="recruitedByKnownPerson"
                                    value={formData.recruitedByKnownPerson}
                                    onChange={handleChange}
                                >
                                    <option value="">Select</option>
                                    <option value="Yes">Yes (हाँ)</option>
                                    <option value="No">No (नहीं)</option>
                                </select>
                            </div>
                            {formData.recruitedByKnownPerson === 'Yes' && (
                                <div className="col-md-6">
                                    <label className="form-label fw-bold">परिचित का नाम (Name of known person)</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        name="knownPersonName"
                                        value={formData.knownPersonName}
                                        onChange={handleChange}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="card glass-panel shadow-sm mb-3">
                    <div className="card-header bg-white">
                        <h6 className="mb-0 text-primary fw-bold">References / Previous Employers</h6>
                    </div>
                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-12">
                                <h6 className="fw-bold">पिछले नियोक्ता-1 (Previous Employer-1)</h6>
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold">पता (Address)</label>
                                <textarea
                                    className="form-control"
                                    name="previousEmployer1Address"
                                    value={formData.previousEmployer1Address}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold">संपर्क करें (Contact)</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="previousEmployer1Contact"
                                    value={formData.previousEmployer1Contact}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold">परिचित व्यक्ति का नाम (Name of known person)</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="previousEmployer1KnownPerson"
                                    value={formData.previousEmployer1KnownPerson}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="col-12 mt-3">
                                <h6 className="fw-bold">पिछले नियोक्ता-2 (Previous Employer-2)</h6>
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold">पता (Address)</label>
                                <textarea
                                    className="form-control"
                                    name="previousEmployer2Address"
                                    value={formData.previousEmployer2Address}
                                    onChange={handleChange}
                                    rows="2"
                                />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold">संपर्क करें (Contact)</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="previousEmployer2Contact"
                                    value={formData.previousEmployer2Contact}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label fw-bold">परिचित व्यक्ति का नाम (Name of known person)</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="previousEmployer2KnownPerson"
                                    value={formData.previousEmployer2KnownPerson}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card glass-panel shadow-sm mb-3">
                    <div className="card-header bg-white">
                        <h6 className="mb-0 text-primary fw-bold">Declaration & Signature</h6>
                    </div>
                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label fw-bold">तिथि (Date) *</label>
                                <input
                                    type="date"
                                    lang="en-GB"
                                    className="form-control"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label fw-bold">प्रार्थी के हस्ताक्षर (Applicant's Signature)</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="signature"
                                    value={formData.signature}
                                    onChange={handleChange}
                                    placeholder="Enter signature text"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="d-flex justify-content-end gap-2 mb-4">
                    <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => navigate('/admin/appointment-letter')}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-premium" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Saving...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-eye me-2"></i>Preview
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AppointmentLetterForm;
