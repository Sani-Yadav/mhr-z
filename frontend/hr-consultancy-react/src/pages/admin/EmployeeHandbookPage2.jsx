import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/EmployeeHandbookPage2.css';
import { useReactToPrint } from 'react-to-print';

const EmployeeHandbookPage2 = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Employee_Handbook_Page_2'
    });

    return (
        <div className="gov-generator-page handbook-page2-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Handbook & PF Rules (Page 2)</h4>
                    <p className="text-muted small mb-0">Official Employee Handbook - Points 6 to 15</p>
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
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top handbook-page2-control-panel">
                        <h5 className="fw-bold mb-4 text-teal">
                            <i className="bi bi-book me-2"></i>Document Controls
                        </h5>
                        <p className="text-muted small mb-4">
                            This is the second page of the Employee Handbook containing points 6 through 15. Ensure this is printed on the back of Page 1 or as a continuation sheet.
                        </p>

                        <div className="d-grid gap-2">
                            <button className="btn fw-bold py-2 text-white btn-teal" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Page 2
                            </button>
                        </div>
                    </div>
                </div>

                {/* Letter Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>
                        <div className="a4-document-preview handbook-doc">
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

                                <div className="letter-content-hindi mt-4">
                                    {/* Point 6 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">6.</span>
                                        <span className="condition-text ms-2">
                                            जो कर्मचारी अनुसूचित रोजगार की श्रेणी मे आते है, उनको हरियाणा सरकार द्वारा अधिसूचना के आधार पर घोषित वेतन वितरित (दिया) जायेगा ।
                                        </span>
                                    </div>

                                    {/* Point 7 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">7.</span>
                                        <span className="condition-text ms-2">
                                            कर्मचारी को प्रतिमाह मासिक वेतन पर्ची दी जाएगी । जिसमे उनके मासिक वेतन सम्बन्धी पूर्ण विवरण होगा ।
                                        </span>
                                    </div>

                                    {/* Point 8 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">8.</span>
                                        <span className="condition-text ms-2">
                                            महिला व पुरूष कर्मचारी मे किसी भी प्रकार का कोई भेदभाव में संस्था विश्वास नही रखती व दोनों को सम्पूर्ण अवसर देते हुए सभी प्रकार की निर्धारित सुविधाए देने के लिए वचनबद्ध है ।
                                        </span>
                                    </div>

                                    {/* Point 9 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">9.</span>
                                        <span className="condition-text ms-2">
                                            हमारी संस्था मे कोई भी बंधुआ मजदूर कार्य नही करते और न ही किसी भी बाल श्रमिक से कार्य लिया जाता है । हम सभी श्रम कानूनो की परिपालना करते है ।
                                        </span>
                                    </div>

                                    {/* Point 10 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">10.</span>
                                        <span className="condition-text ms-2">
                                            महिला कर्मचारी को जो कि गर्भ से होगी प्रसुति से पहले व प्रसुति के बाद कुल तीन माह की सवेतनिक अवकाश संस्था की तरफ से ग्रहण करेगी । यदि वह महिला कर्मचारी निगम की सदस्य नही है ।
                                        </span>
                                    </div>

                                    {/* Point 11 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">11.</span>
                                        <span className="condition-text ms-2">
                                            जो कर्मचारी 5 वर्ष लगातार संस्था मे कार्य करेगे और उनके इस कार्यकाल में किसी प्रकार का रूकावट (ब्रेक) नही आता उन्हे प्रतिवर्ष 15 दिन की दर से आवेदन पत्र देने के पश्चात ग्रेच्युटी दी जाएगी । इस की गणना एक माह में 26 दिन के आधार पर की जायेगी ।
                                        </span>
                                    </div>

                                    {/* Point 12 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">12.</span>
                                        <span className="condition-text ms-2">
                                            जो कर्मचारी सप्ताह में 48 घण्टे से अधिक कार्य करेगा तो उसे उस अधिक अवधि के कार्य की एवज में सामान्य वेतन से दुगने की दर से भुगतान किया जाएगा ।
                                        </span>
                                    </div>

                                    {/* Point 13 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">13.</span>
                                        <span className="condition-text ms-2">
                                            6 दिन के कार्य दिवस के पश्चात प्रत्येक कर्मचारी को 1 दिन का साप्ताहिक अवकाश दिया जाएगा । जो कर्मचारी 20 दिन कार्य करेगा उसकी एवज में उसे एक अर्जित छुट्टी देय होगी । जो कि उसकी अर्जित छुट्टियों के रजिस्टर में दर्ज कर दी जाएगी । 240 दिन कार्य के पश्चात कर्मचारी अर्जित छुट्टी ग्रहण करने के लिए आवेदन पत्र दे सकता है । जो कैलेण्डर वर्ष के हिसाब से चलेगी । जो छुट्टिया बच जाएगी वह कानुन के हिसाब से कर्मचारी के अगले वर्ष में जमा कर दी जाएगी। यह छुट्टिया अधिकतम 30 तक अर्जित हो सकती है । जब कर्मचारी नौकरी छोड़ेगा तो इन छुट्टियों का उसे भुगतान किया जाएगा । इसके लिए कर्मचारी को फॉर्म 'डी' भरना होगा ।
                                        </span>
                                    </div>

                                    {/* Point 14 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">14.</span>
                                        <span className="condition-text ms-2">
                                            यदि किसी कर्मचारी को साप्ताहिक अवकाश के दिन कार्य करना पड़ता है तो उसे प्रतिकरात्मक विश्राम अवकाश दिया जाएगा जो कि उसे अगले तीन दिन के भीतर देय होगा ।
                                        </span>
                                    </div>

                                    {/* Point 15 */}
                                    <div className="condition-item d-flex mb-4 align-items-start">
                                        <span className="condition-num fw-bold">15.</span>
                                        <span className="condition-text ms-2">
                                            हमारी संस्था मे 18 वर्ष से कम आयु के श्रमिक से कार्य नही लिया जाता है । किसी भी नये श्रमिक अथवा कर्मचारी को कार्य पर आने से पहले अपना आयु सम्बंधित प्रमाण पत्र जमा कराने के बाद कार्य शुरू करने की अनुमति दी जाती है ।
                                        </span>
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

export default EmployeeHandbookPage2;
