import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'react-toastify';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/GovtAppointmentGenerator.css';

const GovtAppointmentGenerator = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, getAuthToken } = useAuth();
    const [empCode, setEmpCode] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    const getSession = () => {
        // AuthContext can be null briefly on refresh; fall back to localStorage.
        if (user?.organizationId) return user;
        try {
            const raw = localStorage.getItem('mhc_user_session');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    };

    const session = getSession();
    const orgId = session?.organizationId;

    // Setup pure printing logic
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Appointment_Letter',
        pageStyle: `
        @media print {
            @page { size: A4; margin: 10mm; }
            body { margin: 0; background: white; -webkit-print-color-adjust: exact; }
            #printArea { box-shadow: none !important; margin: 0 !important; width: 100% !important; }
            .a4-document-preview {
               width: 210mm !important;
               height: 277mm !important; 
               padding: 8mm !important;
               margin: 0 auto !important;
               box-shadow: none !important;
               border: none !important;
               box-sizing: border-box !important;
               page-break-after: always;
            }
            .a4-document-preview:last-child { page-break-after: avoid; }
            .govt-double-border {
                border: 2.5px double black !important;
                padding: 10mm !important;
                height: 100% !important;
                box-sizing: border-box !important;
                display: flex !important;
                flex-direction: column !important;
            }
            .salary-table th { background-color: #f2f2f2 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }`
    });


    const [formData, setFormData] = useState({
        // Page 1 Data
        name: '',
        fatherName: '',
        address: '',
        post: '',
        date: new Date().toISOString().split('T')[0],

        // Page 2 Data (Salary)
        basic: '0.00',
        hra: '0.00',
        others: '0.00',
        reportingDate: new Date().toISOString().split('T')[0]
    });

    const handleSearch = useCallback(async (codeOverride) => {
        const rawCode = typeof codeOverride === 'string' ? codeOverride : empCode;
        const codeToSearch = (rawCode || '').trim().toUpperCase();
        if (!codeToSearch) return;

        setIsFetching(true);
        try {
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

                // Calculate others (other + conv + medical)
                const otherVal = (parseFloat(data.other_allow) || 0) +
                    (parseFloat(data.conv_allow) || 0) +
                    (parseFloat(data.medical_allow) || 0);

                setFormData({
                    name: data.name || '',
                    fatherName: data.father_name || '',
                    address: data.permanent_address || data.present_address || '',
                    post: data.role || '',
                    date: new Date().toISOString().split('T')[0],

                    // Salary Data from Employee Model
                    basic: data.basic_salary || '0.00',
                    hra: data.hra || '0.00',
                    others: otherVal.toFixed(2),
                    reportingDate: new Date().toISOString().split('T')[0]
                });
            } else {
                let serverError = '';
                try {
                    const payload = await response.json();
                    serverError = payload?.error || '';
                } catch {
                    // ignore
                }

                if (response.status === 404) {
                    toast.error(`Is Employee Code (${codeToSearch}) ke liye koi data nahi mila.`);
                } else if (response.status === 400) {
                    toast.error(serverError || 'Invalid request. Organization/Employee Code missing.');
                } else {
                    toast.error(serverError || `Server error (${response.status}).`);
                }
            }
        } catch (error) {
            console.error(error);
            toast.error("Data fetch karne mein galti hui.");
        } finally {
            setIsFetching(false);
        }
    }, [empCode, orgId, getAuthToken]);

    useEffect(() => {
        if (location.state?.searchCode && orgId) {
            setEmpCode(location.state.searchCode);
            handleSearch(location.state.searchCode);
        }
    }, [handleSearch, location.state, orgId]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
    };

    const calculateTotal = () => {
        const basic = parseFloat(formData.basic) || 0;
        const hra = parseFloat(formData.hra) || 0;
        const others = parseFloat(formData.others) || 0;
        return (basic + hra + others).toFixed(2);
    };

    return (
        <div className="gov-generator-page appointment-generator-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Appointment Letter Generator</h4>
                    <p className="text-muted small mb-0">Create official appointment letters</p>
                </div>
                <button
                    className="btn btn-outline-primary shadow-sm"
                    onClick={() => navigate('/admin/appointment-letter')}
                >
                    <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
                </button>
            </div>

            <div className="row g-4 m-0">
                {/* Sidebar Section (Hidden in Print) */}
                <div className="col-lg-4 no-print px-3 pb-4">
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top sidebar-control-panel">

                        {/* Search Section */}
                        <div className="mb-4">
                            <label className="form-label small fw-bold text-muted">Search Employee</label>
                            <div className="d-flex gap-2">
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Enter Employee Code..."
                                    value={empCode}
                                    onChange={(e) => setEmpCode(e.target.value)}
                                />
                                <button
                                    className="btn btn-primary fw-bold"
                                    onClick={() => handleSearch()}
                                    disabled={isFetching || !empCode}
                                >
                                    {isFetching ? '...' : 'Pull'}
                                </button>
                            </div>
                        </div>

                        <hr className="my-3" />

                        {/* Personal Details */}
                        <h6 className="fw-bold mb-3 text-primary"><i className="bi bi-person me-2"></i>Personal Details</h6>
                        <div className="row g-2 mb-3">
                            <div className="col-12">
                                <label className="form-label small fw-bold text-muted">Name</label>
                                <input type="text" name="name" className="form-control form-control-sm" value={formData.name} onChange={handleChange} />
                            </div>
                            <div className="col-12">
                                <label className="form-label small fw-bold text-muted">Father's Name</label>
                                <input type="text" name="fatherName" className="form-control form-control-sm" value={formData.fatherName} onChange={handleChange} />
                            </div>
                            <div className="col-12">
                                <label className="form-label small fw-bold text-muted">Post / Designation</label>
                                <input type="text" name="post" className="form-control form-control-sm" value={formData.post} onChange={handleChange} />
                            </div>
                            <div className="col-12">
                                <label className="form-label small fw-bold text-muted">Address</label>
                                <textarea name="address" className="form-control form-control-sm" rows="2" value={formData.address} onChange={handleChange} />
                            </div>
                            <div className="col-12">
                                <label className="form-label small fw-bold text-muted">Date</label>
                                <input type="date" lang="en-GB" name="date" className="form-control form-control-sm" value={formData.date} onChange={handleChange} />
                            </div>
                        </div>

                        <hr className="my-3" />

                        {/* Salary Details */}
                        <h6 className="fw-bold mb-3 text-danger"><i className="bi bi-cash me-2"></i>Salary Structure</h6>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">Basic</label>
                                <input type="number" name="basic" className="form-control form-control-sm" value={formData.basic} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">HRA</label>
                                <input type="number" name="hra" className="form-control form-control-sm" value={formData.hra} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">Others</label>
                                <input type="number" name="others" className="form-control form-control-sm" value={formData.others} onChange={handleChange} />
                            </div>
                            <div className="col-6">
                                <label className="form-label small fw-bold text-muted">Reporting Date</label>
                                <input type="date" lang="en-GB" name="reportingDate" className="form-control form-control-sm" value={formData.reportingDate} onChange={handleChange} />
                            </div>
                        </div>

                        <div className="alert alert-light border py-2 mb-3 text-center">
                            <small className="fw-bold text-muted">Total Salary:</small>
                            <div className="fw-bold text-success fs-5">Rs. {calculateTotal()}</div>
                        </div>

                        {/* Print Button */}
                        <div className="d-grid gap-2 mt-2">
                            <button className="btn btn-success fw-bold py-2 shadow-sm" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i> Print Letter
                            </button>
                        </div>
                    </div>
                </div>

                {/* Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>
                        {/* PAGE 1 */}
                        <div className="a4-document-preview mx-auto shadow-lg mb-5">
                            <div className="govt-double-border">
                                <div className="letter-header text-center">
                                    <h2 className="letter-company-name">
                                        {user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)'}
                                    </h2>
                                    <p className="letter-company-address mb-4">
                                        {user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001'}
                                    </p>
                                    <hr className="hr-black" />
                                </div>

                                <div className="letter-meta-data d-flex justify-content-between mt-4">
                                    <div className="meta-left">
                                        <div className="d-flex mb-2">
                                            <span className="label-hindi">नाम</span>
                                            <span className="separator text-center">:</span>
                                            <span className="value-hindi fw-bold">{formData.name}</span>
                                        </div>
                                        <div className="d-flex mb-2">
                                            <span className="label-hindi">पिता का नाम</span>
                                            <span className="separator text-center">:</span>
                                            <span className="value-hindi fw-bold">{formData.fatherName}</span>
                                        </div>
                                        <div className="d-flex mb-2">
                                            <span className="label-hindi">पता</span>
                                            <span className="separator text-center">:</span>
                                            <span className="value-hindi fw-bold address-box">{formData.address}</span>
                                        </div>
                                    </div>
                                    <div className="meta-right">
                                        <div className="d-flex">
                                            <span className="label-hindi">दिनांक</span>
                                            <span className="value-hindi ms-2 fw-bold">{formatDate(formData.date)}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="letter-subject text-center my-4">
                                    <h4 className="fw-bold text-decoration-underline subject-text">विषय नियुक्ति पत्र</h4>
                                </div>

                                <div className="letter-content-hindi">
                                    <p className="mb-4">आपको निम्नलिखित शर्तों पर <span className="fw-bold">{formData.post}</span> कार्य पर रखा जाता है :</p>

                                    <div className="conditions-list">
                                        {[
                                            "यह कि फिलहाल आपकी नियुक्ति बतौर प्रोबेशन कि जा रही है । जोकि फिलहाल एक वर्ष के लिए है इस एक वर्ष के दौरान आपके कार्य के गुणों को देखा जाएगा और यदि यह पाया गया कि आपका कार्य सन्तोष जनक नहीं है तो ऐसी स्थिति में आपका परिवीक्षण काल एक वर्ष के लिए और बढ़ाया जा सकता है । हालाँकि आप तब तक परिवीक्षण काल पर रहेंग जब तक आप को लिखित आदेश देकर स्थाई नहीं किया जाता । इस अवधि के दौरान कार्य के अनुरूप नहीं है तो आपकी सेवा बिना नोटिस व मुआवजे के समाप्त की जा सकेगी ।",
                                            "यह कि सेवा के दौरान आपको इस संस्था से सहायक संस्थान में या सम्बंधित संस्थान में या किसी भी अन्य संस्थान में किसी भी शहर में कार्य की आवश्यकता के मंदे नजर विदेश में भी भेजा जा सकता है जबकि आपकी सेवाएं स्थानांतरित स्थान पर लगातार मानी जायेगी यानि स्थानांतरण से सेवा में कोई भी ब्रेक नहीं होगा ।",
                                            "यह कि आपको एक पद से दूसरे पद पर , एक विभाग से दूसरे विभाग में कार्य की आवश्यकता के आधार पर भी स्थानांतरित किया जा सकेगा । आदेशों की अवहेलना करने कि सूरत में स्थाई आदेशों के अनुसार कार्य वाही कि जाएगी",
                                            "यह कि आपका हमारे पास कार्यरत रहते हुए अपने आप को किसी भी अन्य संस्थान में निजि तौर पर या किसी अन्य व्यवसाय में अपने आपको नहीं लगायेंगे और ना ही किसी सामाजिक अथवा गैर सामाजिक संस्था में अपने वितीय / अवितीय सम्बन्ध बनायेंगे ।",
                                            "यह कि आप कार्य के दौरान धीमी गति से कार्य नहीं करेंगे और न ही धीमी गति के कार्य कि प्रक्रिया को सामूहिक तौर पर अपनाएंगे । यदि आप ऐसा करेंगे तो इसे घोर दुराचरण माना जायेगा ।",
                                            "यह कि बिजली की उपलब्धि ना होने के कारण , आर्डर की कमी होने के कारण , इक्ट्ठा माल होकर बिक्री ना होने के कारण अथवा मशीन में खराबी आ जाने के कारण अथवा किसी भी प्राकृतिक आपदा या त्रासदी के कारण आपको ले ऑफ किया जा सकेगा । जबकि ऐसी स्थिति में आपको कानून ले ऑफ का मुआवजा दिया जायेगा ।"
                                        ].map((text, index) => (
                                            <div key={index} className="condition-item d-flex mb-2 align-items-start">
                                                <span className="condition-num fw-bold">{index + 1} |</span>
                                                <span className="condition-text ms-2">{text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="page-spacer arrow-print document-page-separator no-print"></div>

                        {/* PAGE 2 */}
                        <div className="a4-document-preview mx-auto shadow-lg page-break-before">
                            <div className="govt-double-border">
                                <div className="letter-header text-center">
                                    <h2 className="letter-company-name">
                                        {user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)'}
                                    </h2>
                                    <p className="letter-company-address mb-4">
                                        {user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001'}
                                    </p>
                                    <hr className="hr-black" />
                                </div>

                                <div className="letter-content-hindi mt-4">
                                    {/* Point 7 */}
                                    <div className="condition-item d-flex mb-3 align-items-start">
                                        <span className="condition-num fw-bold">7 |</span>
                                        <span className="condition-text ms-2">
                                            यह कि आपका प्रबन्धको से किसी भी प्रकार का विवाद होने पर स्थाई आदेशों के अनुसार गठित Grievance settlement authority को देगे और Grievance settlement authority के फैसले के पश्चात आप कोई अन्य कार्यवाही करेंगें ।
                                        </span>
                                    </div>

                                    {/* Point 8 */}
                                    <div className="condition-item d-flex mb-3 align-items-start">
                                        <span className="condition-num fw-bold">8 |</span>
                                        <span className="condition-text ms-2">
                                            यह कि आप अपना स्थाई व अस्थाई पता कम्पनी को देगे और मांगे जाने पर पुनः भी देगे एवम् अपने पते मे परिवर्तन होने पर तीन दिन के अन्दर-2 स्वमेव प्रबन्धको सूचित करेगें । अन्यथा जो पता रिकार्ड में दर्ज होगा उसे पत्राचार हेतु सही माना जायेगा ।
                                        </span>
                                    </div>

                                    {/* Point 9 */}
                                    <div className="condition-item d-flex mb-3 align-items-start">
                                        <span className="condition-num fw-bold">9 |</span>
                                        <span className="condition-text ms-2">
                                            यह कि कार्य से अनुपस्थित होना दूराचरण बनता हैं । यदि आप कार्य से अनुपस्थित रहते है तो आपको प्रबन्धक आपके उपलब्ध पते पर अवसर प्रदान करते हुए दो बार पत्र रजिस्टर्ड डाक द्वारा भेजेगे । यदि इन पत्रों के उपरान्त भी आप कार्य पर उपस्थित नही होते तो प्रबन्धक ऐसा मान लेगे कि आपने अनुपस्थित रह कर आपने अपनी मर्जी से नौकरी छोड़ दी है और ऐसी स्थिति में जबकि आप कार्य पर उपस्थित नही होते एवं पत्रों का उत्तर नही देते एवं कार्यग्रहण नही करते तो प्रबन्धक ऐसा मान लेगे कि आपने प्राकृतिक न्याय के अनुसार जो अवसर आपको प्रदान किया वह आपने ग्रहण नही किया । ऐसी स्थिति से जांच करना अनिवार्य नही होगा ।
                                        </span>
                                    </div>

                                    {/* Point 10 + Table */}
                                    <div className="condition-item d-flex mb-3 align-items-start">
                                        <span className="condition-num fw-bold">10 |</span>
                                        <div className="w-100 ms-2">
                                            <p className="condition-text mb-2">
                                                फिलहाल आप निम्न मासिक वेतन प्राप्त करेगे । इसके अलावा आप अन्य किसी भत्ते अथवा राशि के हकदार नही होगे ।
                                            </p>

                                            <div className="table-responsive my-3">
                                                <table className="table table-bordered border-dark text-center mb-0 salary-table">
                                                    <thead>
                                                        <tr className="salary-structure-header-row">
                                                            <th className="salary-structure-col">मूल वेतन</th>
                                                            <th className="salary-structure-col">गृह भत्ता</th>
                                                            <th className="salary-structure-col">अन्य भत्ते</th>
                                                            <th className="salary-structure-col">योग</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        <tr>
                                                            <td>Rs.{parseFloat(formData.basic).toFixed(2)}</td>
                                                            <td>Rs.{parseFloat(formData.hra).toFixed(2)}</td>
                                                            <td>Rs.{parseFloat(formData.others).toFixed(2)}</td>
                                                            <td className="fw-bold">Rs.{calculateTotal()}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Point 11 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">11 |</span>
                                        <span className="condition-text ms-2">
                                            यह कि आपको 58 साल की आयु पर सेवा से निर्वित किया जा सकेगा । परन्तु आपकी सेहत, कार्य क्षमता एवं कार्यनिष्ठा को देखते हुए । इस अवधि को एक-एक वर्ष के लिए बढाया जा सकेगा । परन्तु सेवा निर्वित की आयु पूर्ण करने के पश्चात आपको नौकरी पर कार्य करने का कोई कानूनी हक नही होगा ।
                                            <br className="mb-2" />
                                            यदि आपको उपरोक्त शर्तें स्वीकार है तो आप इस पत्र की पावती पर हस्ताक्षर करके दिनांक <span className="fw-bold text-decoration-underline px-1">{formatDate(formData.reportingDate)}</span> से कार्य पर रिपोट कर सकतें है । यदि आप निर्धारित तिथि के भीतर रिपोट नही करेगे तो यह नियुक्ति पत्र स्वमेव ही खडिंत माना जायेगा ।
                                        </span>
                                    </div>

                                    {/* Signatures */}
                                    <div className="d-flex justify-content-between mt-5 pt-4 signature-block">
                                        <div className="text-center">
                                            <p className="mb-5">उपरोक्त पत्र की प्रति प्राप्त की</p>
                                            <p className="fw-bold pt-4">कर्मचारी के हस्ताक्षर</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="fw-bold pt-5 mt-5">अधिकृत अधिकारी</p>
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

export default GovtAppointmentGenerator;
