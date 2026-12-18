import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import '../../assets/css/admin-appointment-letter.css';
import '../../assets/css/GovtAppointmentLetterPage2.css';
import { useReactToPrint } from 'react-to-print';

const GovtAppointmentLetterPage2 = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: 'Appointment_Letter_Page_2'
    });
    const [salaryData, setSalaryData] = useState({
        basic: '12000.00',
        hra: '0.00',
        others: '0.00',
        date: new Date().toISOString().split('T')[0]
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setSalaryData(prev => ({ ...prev, [name]: value }));
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
    };

    const calculateTotal = () => {
        const basic = parseFloat(salaryData.basic) || 0;
        const hra = parseFloat(salaryData.hra) || 0;
        const others = parseFloat(salaryData.others) || 0;
        return (basic + hra + others).toFixed(2);
    };

    return (
        <div className="gov-generator-page appt-letter-page2-container">
            {/* Header / Back Button (Hidden in Print) */}
            <div className="d-flex justify-content-between align-items-center mb-4 no-print px-3 pt-3">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Appointment Letter (Page 2)</h4>
                    <p className="text-muted small mb-0">Salary Structure & Signatures</p>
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
                    <div className="card border-0 shadow-sm glass-panel p-4 sticky-top appt-letter-control-panel">
                        <h5 className="fw-bold mb-4 text-danger">
                            <i className="bi bi-cash-coin me-2"></i>Salary Details
                        </h5>

                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">मूल वेतन (Basic Salary)</label>
                            <input
                                type="number"
                                name="basic"
                                className="form-control"
                                value={salaryData.basic}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">गृह भत्ता (HRA)</label>
                            <input
                                type="number"
                                name="hra"
                                className="form-control"
                                value={salaryData.hra}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">अन्य भत्ते (Other Allowances)</label>
                            <input
                                type="number"
                                name="others"
                                className="form-control"
                                value={salaryData.others}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="alert alert-info py-2 mb-3">
                            <div className="d-flex justify-content-between fw-bold">
                                <span>Total (योग):</span>
                                <span>Rs. {calculateTotal()}</span>
                            </div>
                        </div>

                        <div className="mb-3">
                            <label className="form-label small fw-bold text-muted">Reporting Date</label>
                            <input
                                type="date"
                                lang="en-GB"
                                name="date"
                                className="form-control"
                                value={salaryData.date}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="d-grid gap-2 mt-4">
                            <button className="btn btn-danger fw-bold py-2" onClick={handlePrint}>
                                <i className="bi bi-printer-fill me-2"></i>Print Page 2
                            </button>
                        </div>
                    </div>
                </div>

                {/* Letter Preview Area */}
                <div className="col-lg-8 preview-area-bg">
                    <div className="print-centered-container" id="printArea" ref={componentRef}>
                        <div className="a4-document-preview page-2">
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
                                                        <tr>
                                                            <th className="salary-table-col-width">मूल वेतन</th>
                                                            <th className="salary-table-col-width">गृह भत्ता</th>
                                                            <th className="salary-table-col-width">अन्य भत्ते</th>
                                                            <th className="salary-table-col-width">योग</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        <tr>
                                                            <td>Rs.{parseFloat(salaryData.basic).toFixed(2)}</td>
                                                            <td>Rs.{parseFloat(salaryData.hra).toFixed(2)}</td>
                                                            <td>{parseFloat(salaryData.others).toFixed(2)}</td>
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
                                            यदि आपको उपरोक्त शर्तें स्वीकार है तो आप इस पत्र की पावती पर हस्ताक्षर करके दिनांक <span className="fw-bold text-decoration-underline px-1">{formatDate(salaryData.date)}</span> से कार्य पर रिपोट कर सकतें है । यदि आप निर्धारित तिथि के भीतर रिपोट नही करेगे तो यह नियुक्ति पत्र स्वमेव ही खडिंत माना जायेगा ।
                                        </span>
                                    </div>

                                    {/* Signatures */}
                                    <div className="d-flex justify-content-between mt-5 pt-5 signature-block">
                                        <div className="text-center">
                                            <p className="mb-5">उपरोक्त पत्र की प्रति प्राप्त की</p>
                                            <p className="fw-bold pt-4">कर्मचारी</p>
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

export default GovtAppointmentLetterPage2;
