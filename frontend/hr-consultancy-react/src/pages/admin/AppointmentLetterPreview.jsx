import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useAppointmentWizard } from '../../context/useAppointmentWizard';
import '../../assets/css/AppointmentLetterPreview.css';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'react-toastify';

const AppointmentLetterPreview = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { appointmentData, setAppointmentData } = useAppointmentWizard();
    const previewRef = useRef(null);
    const [formData, setFormData] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    useEffect(() => {
        if (appointmentData) {
            setFormData(appointmentData);
        } else if (location.state) {
            setAppointmentData(location.state);
            setFormData(location.state);
        } else {
            navigate('/admin/appointment-letter/form');
        }
    }, [appointmentData, location.state, navigate, setAppointmentData]);

    const handleDownloadPDF = useCallback(async () => {
        if (!previewRef.current) return;

        setIsGenerating(true);
        try {
            const canvas = await html2canvas(previewRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const imgWidth = 210;
            const pageHeight = 297;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;

            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`Appointment_Letter_${formData?.applicantName || 'Document'}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            toast.error('Error generating PDF. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    }, [formData?.applicantName]);

    // Auto-trigger download if flag is passed
    useEffect(() => {
        if (location.state?.autoDownload && formData && !isGenerating) {
            const timer = setTimeout(() => {
                handleDownloadPDF();
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [formData, handleDownloadPDF, isGenerating, location.state]);

    const handlePrint = useReactToPrint({
        contentRef: previewRef,
        documentTitle: `Appointment_Letter_${formData?.applicantName || 'Document'}`
    });

    if (!formData) {
        return <div>Loading...</div>;
    }

    return (
        <div className="animate-entry">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Preview Appointment Letter</h4>
                    <p className="text-muted small mb-0">Review before downloading or printing.</p>
                </div>
                <div className="d-flex gap-2">
                    <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => navigate('/admin/appointment-letter/form')}
                    >
                        <i className="bi bi-arrow-left me-1"></i> Edit
                    </button>
                    <button
                        className="btn btn-outline-primary btn-sm"
                        onClick={handlePrint}
                    >
                        <i className="bi bi-printer me-1"></i> Print
                    </button>
                    <button
                        className="btn btn-premium btn-sm"
                        onClick={handleDownloadPDF}
                        disabled={isGenerating}
                    >
                        {isGenerating ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-1"></span>
                                Generating...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-download me-1"></i> Download PDF
                            </>
                        )}
                    </button>
                </div>
            </div>

            <div className="d-flex justify-content-center mb-4">
                <div
                    ref={previewRef}
                    id="appointment-letter-preview"
                    className="appointment-a4-page"
                >
                    {/* Title */}
                    <div className="appointment-title-container">
                        <h2 className="appointment-main-heading">
                            नौकरी के लिए प्रार्थना पत्र
                        </h2>
                    </div>

                    {/* Photo Box and Personal Info */}
                    <div className="personal-info-row">
                        <div className="personal-details-col">
                            <div className="single-line-row">
                                <strong>प्रार्थी का नाम:</strong> {formData.applicantName || '_________________'}
                            </div>
                            <div className="single-line-row">
                                <strong>पिता/पति का नाम:</strong> {formData.fatherHusbandName || '_________________'}
                            </div>
                            <div className="single-line-row">
                                <strong>जन्म तिथि:</strong> {formatDate(formData.dateOfBirth) || '_________________'}
                            </div>
                        </div>
                        <div className="applicant-photo-box">
                            {formData.photo ? (
                                <img
                                    src={formData.photo}
                                    alt="Applicant"
                                    crossOrigin="anonymous"
                                    className="applicant-photo-img"
                                />
                            ) : (
                                "Photo"
                            )}
                        </div>
                    </div>

                    {/* Addresses */}
                    <div className="info-section-group">
                        <div className="single-line-row">
                            <strong>घर का स्थाई पता:</strong> {formData.permanentAddress || '_________________________________________________________________'}
                        </div>
                        <div className="single-line-row">
                            <strong>अस्थाई पता:</strong> {formData.temporaryAddress || formData.permanentAddress || '_________________________________________________________________'}
                        </div>
                    </div>

                    {/* Educational Qualification */}
                    <div className="info-section-group">
                        <div className="single-line-row">
                            <strong>शैक्षणिक योगयता:</strong> {formData.educationalQualification || '_________________________________________________________________'}
                        </div>
                    </div>

                    {/* Work Experience */}
                    <div className="info-section-group">
                        <div className="single-line-row">
                            <strong>कार्य का अनुभव:</strong> {formData.workExperience || '_________________________________________________________________'}
                        </div>
                    </div>

                    {/* Questionnaire Section */}
                    <div className="info-section-group">
                        <strong>आप बताए -</strong>
                        <div className="questionnaire-container">
                            <div className="questionnaire-item">
                                <strong>क्या आपका ई० एस० आई० के तहद बीमा हुआ है,</strong>
                                {formData.esiInsurance === 'Yes' ? (
                                    <span> यदि हाँ तो बीमा न0 {formData.esiNumber || '_________________'}</span>
                                ) : (
                                    <span> {formData.esiInsurance || '_________________'}</span>
                                )}
                            </div>
                            <div className="questionnaire-item">
                                <strong>क्या आपका प्रोविडेंट फंड चालू है,</strong>
                                {formData.providentFund === 'Yes' ? (
                                    <span> यदि हाँ तो फड़ का न0 {formData.pfNumber || '_________________'}</span>
                                ) : (
                                    <span> {formData.providentFund || '_________________'}</span>
                                )}
                            </div>
                            {formData.providentFund === 'Yes' && formData.pfDetails && (
                                <div className="questionnaire-sub-item">
                                    <strong>यदि हाँ तो उसका विवरण -</strong> {formData.pfDetails}
                                </div>
                            )}
                            <div className="questionnaire-item">
                                <strong>क्या आपका कोई सम्बन्धित कम्पनी में कार्यरत है।</strong> {formData.relatedCompanyEmployment || '_________________________________________________________________'}
                            </div>
                            <div className="questionnaire-item">
                                <strong>क्या किसी फौजदारी मुकदमें में पकड़े गये थे</strong> {formData.criminalCase || '_________________________________________________________________'}
                            </div>
                            <div className="questionnaire-item">
                                <strong>क्या आप किसी प्रबन्धक द्वारा र्दुव्यवहार के केश में डिसचार्ज किए गये है.</strong> {formData.misconductDischarge || '_________________________________________________________________'}
                            </div>
                            <div className="questionnaire-item">
                                <strong>क्या आपने किसी हड़ताल में भाग लिया है</strong> {formData.strikeParticipation || '_________________________________________________________________'}
                            </div>
                            <div className="questionnaire-item">
                                <strong>भर्ती परिचित व्यक्ति के द्वारा,</strong>
                                {formData.recruitedByKnownPerson === 'Yes' ? (
                                    <span> यदि हाँ तो परिचित का नाम {formData.knownPersonName || '_________________'}</span>
                                ) : (
                                    <span> {formData.recruitedByKnownPerson || '_________________'}</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* References */}
                    <div className="info-section-group">
                        <div className="single-line-row">
                            <strong>पिछले नियोक्ता-1 का पता</strong> {formData.previousEmployer1Address || '_________________________________________________________________'}
                        </div>
                        <div className="single-line-row">
                            <strong>संपर्क करें...</strong> {formData.previousEmployer1Contact || '_________________'}
                        </div>
                        <div className="single-line-row">
                            <strong>परिचित व्यक्ति का नाम......</strong> {formData.previousEmployer1KnownPerson || '_________________'}
                        </div>
                        <div className="single-line-row">
                            <strong>पिछले नियोक्ता-2 का पता</strong> {formData.previousEmployer2Address || '_________________________________________________________________'}
                        </div>
                        <div className="single-line-row">
                            <strong>संपर्क करें......</strong> {formData.previousEmployer2Contact || '_________________'}
                        </div>
                        <div className="single-line-row">
                            <strong>परिचित व्यक्ति का नाम..</strong> {formData.previousEmployer2KnownPerson || '_________________'}
                        </div>
                    </div>

                    {/* Declaration */}
                    <div className="declaration-section">
                        <p className="declaration-paragraph">
                            मै यह शपथपूर्वक घोषित करता हूँ कि जो उपरोक्त विवरण दिया है वह सही है। मैं यह प्रमाणित करता हूँ कि यदि कोई उपरोक्त सूचना असत्य हुई तो कम्पनी मुझे किसी भी समय बिना नोटिस तथा मुआवजा के मुझे कम्पनी नौकरी से अलग कर सकती है।
                        </p>
                    </div>

                    {/* Date and Signature */}
                    <div className="signature-row">
                        <div className="single-line-row">
                            <strong>तिथि :</strong> {formatDate(formData.date) || '_________________'}
                        </div>
                        <div className="signature-block-right">
                            <strong>प्रार्थी के हस्ताक्षर:</strong>{' '}
                            <span className="signature-placeholder">
                                {formData.signature || '_________________'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AppointmentLetterPreview;
