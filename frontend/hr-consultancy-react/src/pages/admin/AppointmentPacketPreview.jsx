import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toast } from 'react-toastify';

import { useAppointmentWizard } from '../../context/useAppointmentWizard';
import { useAuth } from '../../context/useAuth';
import '../../assets/css/AppointmentPacketPreview.css';

const AppointmentPacketPreview = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { appointmentData, hrChecklistData } = useAppointmentWizard();

    const packetRef = useRef(null);

    const [isGenerating, setIsGenerating] = useState(false);
    const [includeApplicationLetter, setIncludeApplicationLetter] = useState(false); // Default to false as per user request

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const checklistItems = useMemo(() => (
        [
            { id: 'd1', label: 'Application Form', pages: '1 of 1' },
            { id: 'd2', label: 'Appointment Letter', pages: '1 of 2' },
            { id: 'd3', label: 'Personal Record of Employment', pages: '1 of 1' },
            { id: 'd4', label: 'Handbook of Employees', pages: '1 of 2' },
            { id: 'd5', label: 'Salary Structure of Employee', pages: '1 of 1' },
            { id: 'd6', label: 'Form "D"', pages: '1 of 1' },
            { id: 'd7', label: 'ESI Declaration', pages: '1 of 2' },
            { id: 'd8', label: 'PF Form 2 (Revised)', pages: '1 of 2' },
            { id: 'd9', label: 'Declaration Form (Gratuity)', pages: '1 of 2' },
            { id: 'd10', label: 'Form 11 (Revised)', pages: '1 of 1' },
            { id: 'd11', label: 'Copy of Identity Card', pages: '1 of 1' },
            { id: 'd12', label: 'Copy of ESI Card', pages: '1 of 1' },
            { id: 'd13', label: 'Employee Training Register', pages: '1 of 1' },
            { id: 'd14', label: 'CT-PAT Training', pages: '1 of 1' },
            { id: 'd15', label: 'Background Checking Report', pages: '1 of 1' },
            { id: 'd16', label: 'Confirmation Letter', pages: '1 of 1' },
            { id: 'd17', label: 'Copy of Age Proof', pages: '', isAgeProof: true },
            { id: 'd18', label: 'Medical check-up', pages: '1 of 1' }
        ]
    ), []);

    const calculateTotal = (data) => {
        if (!data) return 0;
        let total = 0;
        for (let i = 1; i <= 16; i++) {
            if (data[`d${i}`]) total++;
        }
        if (data.d17_drCertificate || data.d17_panCard || data.d17_voterCard || data.d17_schoolCertificate || data.d17_aadharCard || data.d17_dl) {
            total++;
        }
        if (data.d18) total++;
        return total;
    };

    const totalCompleted = calculateTotal(hrChecklistData);
    const status = totalCompleted === 18 ? 'FILE COMPLETE' : 'FILE PENDING';

    const canRenderAppointment = Boolean(appointmentData);
    const canRenderChecklist = Boolean(hrChecklistData);


    const handleDownloadPDF = async () => {
        if (!packetRef.current) return;

        setIsGenerating(true);
        try {
            const canvas = await html2canvas(packetRef.current, {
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

            const applicantName = appointmentData?.applicantName || hrChecklistData?.name || 'Document';
            pdf.save(`Appointment_Packet_${applicantName}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            toast.error('Error generating PDF. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="animate-entry packet-preview-container">
            <div className="preview-controls-header">
                <div>
                    <h4 className="text-brand fw-bold mb-1">Final Preview (Appointment Packet)</h4>
                    <p className="text-muted small mb-0">Appointment Letter + HR Checklist combined.</p>

                </div>
                <div className="d-flex gap-3 align-items-center">
                    <div className="form-check form-switch mb-0">
                        <input
                            className="form-check-input"
                            type="checkbox"
                            id="includeAppLetter"
                            checked={includeApplicationLetter}
                            onChange={(e) => setIncludeApplicationLetter(e.target.checked)}
                        />
                        <label className="form-check-label small" htmlFor="includeAppLetter">
                            Include Job App. Letter
                        </label>
                    </div>
                </div>
                <div className="d-flex gap-2">
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate('/admin/appointment-letter/hr-checklist')}
                    >
                        <i className="bi bi-arrow-left me-1"></i> Back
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

            <div className="packet-document-container">
                <div
                    ref={packetRef}
                    id="appointment-packet-preview"
                    className="packet-document"
                >
                    {/* Page 1: Appointment Letter Preview */}
                    {includeApplicationLetter && (
                        <>
                            <div className="packet-page">
                                <div className="app-letter-header">
                                    <h2 className="app-letter-title">
                                        नौकरी के लिए प्रार्थना पत्र
                                    </h2>
                                </div>

                                {!canRenderAppointment ? (
                                    <div className="missing-data-placeholder">
                                        Appointment form data missing. Please go back and fill Appointment Letter Form.
                                    </div>
                                ) : (
                                    <>
                                        <div className="app-row-flex">
                                            <div className="app-info-col">
                                                <div className="single-line-row">
                                                    <strong>प्रार्थी का नाम:</strong> {appointmentData.applicantName || '_________________'}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>पिता/पति का नाम:</strong> {appointmentData.fatherHusbandName || '_________________'}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>जन्म तिथि:</strong> {formatDate(appointmentData.dateOfBirth) || '_________________'}
                                                </div>
                                            </div>
                                            <div className="photo-box">
                                                Photo
                                            </div>
                                        </div>

                                        <div className="app-section">
                                            <div className="single-line-row">
                                                <strong>घर का स्थाई पता:</strong> {appointmentData.permanentAddress || '_________________________________________________________________'}
                                            </div>
                                            <div className="single-line-row">
                                                <strong>अस्थाई पता:</strong> {appointmentData.temporaryAddress || appointmentData.permanentAddress || '_________________________________________________________________'}
                                            </div>
                                        </div>

                                        <div className="app-section">
                                            <div className="single-line-row">
                                                <strong>शैक्षणिक योगयता:</strong> {appointmentData.educationalQualification || '_________________________________________________________________'}
                                            </div>
                                        </div>

                                        <div className="app-section">
                                            <div className="single-line-row">
                                                <strong>कार्य का अनुभव:</strong> {appointmentData.workExperience || '_________________________________________________________________'}
                                            </div>
                                        </div>

                                        <div className="app-section">
                                            <strong>आप बताए -</strong>
                                            <div className="app-nested-section">
                                                <div className="single-line-row">
                                                    <strong>क्या आपका ई० एस० आई० के तहद बीमा हुआ है,</strong>
                                                    {appointmentData.esiInsurance === 'Yes' ? (
                                                        <span> यदि हाँ तो बीमा न0 {appointmentData.esiNumber || '_________________'}</span>
                                                    ) : (
                                                        <span> {appointmentData.esiInsurance || '_________________'}</span>
                                                    )}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>क्या आपका प्रोविडेंट फंड चालू है,</strong>
                                                    {appointmentData.providentFund === 'Yes' ? (
                                                        <span> यदि हाँ तो फड़ का न0 {appointmentData.pfNumber || '_________________'}</span>
                                                    ) : (
                                                        <span> {appointmentData.providentFund || '_________________'}</span>
                                                    )}
                                                </div>
                                                {appointmentData.providentFund === 'Yes' && appointmentData.pfDetails && (
                                                    <div className="single-line-row ms-2">
                                                        <strong>यदि हाँ तो उसका विवरण -</strong> {appointmentData.pfDetails}
                                                    </div>
                                                )}
                                                <div className="single-line-row">
                                                    <strong>क्या आपका कोई सम्बन्धित कम्पनी में कार्यरत है।</strong> {appointmentData.relatedCompanyEmployment || '_________________________________________________________________'}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>क्या किसी फौजदारी मुकदमें में पकड़े गये थे</strong> {appointmentData.criminalCase || '_________________________________________________________________'}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>क्या आप किसी प्रबन्धक द्वारा र्दुव्यवहार के केश में डिसचार्ज किए गये है.</strong> {appointmentData.misconductDischarge || '_________________________________________________________________'}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>क्या आपने किसी हड़ताल में भाग लिया है</strong> {appointmentData.strikeParticipation || '_________________________________________________________________'}
                                                </div>
                                                <div className="single-line-row">
                                                    <strong>भर्ती परिचित व्यक्ति के द्वारा,</strong>
                                                    {appointmentData.recruitedByKnownPerson === 'Yes' ? (
                                                        <span> यदि हाँ तो परिचित का नाम {appointmentData.knownPersonName || '_________________'}</span>
                                                    ) : (
                                                        <span> {appointmentData.recruitedByKnownPerson || '_________________'}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="app-section">
                                            <div className="single-line-row">
                                                <strong>पिछले नियोक्ता-1 का पता</strong> {appointmentData.previousEmployer1Address || '_________________________________________________________________'}
                                            </div>
                                            <div className="single-line-row">
                                                <strong>संपर्क करें...</strong> {appointmentData.previousEmployer1Contact || '_________________'}
                                            </div>
                                            <div className="single-line-row">
                                                <strong>परिचित व्यक्ति का नाम......</strong> {appointmentData.previousEmployer1KnownPerson || '_________________'}
                                            </div>
                                            <div className="single-line-row">
                                                <strong>पिछले नियोक्ता-2 का पता</strong> {appointmentData.previousEmployer2Address || '_________________________________________________________________'}
                                            </div>
                                            <div className="single-line-row">
                                                <strong>संपर्क करें......</strong> {appointmentData.previousEmployer2Contact || '_________________'}
                                            </div>
                                            <div className="single-line-row">
                                                <strong>परिचित व्यक्ति का नाम..</strong> {appointmentData.previousEmployer2KnownPerson || '_________________'}
                                            </div>
                                        </div>

                                        <div className="app-declaration">
                                            <p>
                                                मै यह शपथपूर्वक घोषित करता हूँ कि जो उपरोक्त विवरण दिया है वह सही है। मैं यह प्रमाणित करता हूँ कि यदि कोई उपरोक्त सूचना असत्य हुई तो कम्पनी मुझे किसी भी समय बिना नोटिस तथा मुआवजा के मुझे कम्पनी नौकरी से अलग कर सकती है।
                                            </p>
                                        </div>

                                        <div className="app-footer">
                                            <div className="single-line-row">
                                                <strong>तिथि :</strong> {formatDate(appointmentData.date) || '_________________'}
                                            </div>
                                            <div className="text-end single-line-row">
                                                <strong>प्रार्थी के हस्ताक्षर:</strong>{' '}
                                                <span className="signature-line">
                                                    {appointmentData.signature || '_________________'}
                                                </span>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </>
                    )}

                    {/* Page 2: HR Checklist Preview */}
                    <div className="packet-page packet-page-checklist">
                        <div className="checklist-header">
                            <h2
                                className="company-name"
                                contentEditable="true"
                                suppressContentEditableWarning={true}
                            >
                                {user?.organizationName || 'RAI ENTERPRISES (YAMUNA NAGAR)'}
                            </h2>
                            <p
                                className="company-address"
                                contentEditable="true"
                                suppressContentEditableWarning={true}
                            >
                                {user?.organizationAddress || 'WARD NO 16 SHASTRI COLONY, RADAUR, YAMUNA NAGAR, HARYANA 135001'}
                            </p>
                            <div className="checklist-title-box">
                                <h3 className="checklist-title">CHECK LIST</h3>
                            </div>
                        </div>

                        {!canRenderChecklist ? (
                            <div className="missing-data-placeholder">
                                HR checklist data missing. Please go back and fill HR Checklist Form.
                            </div>
                        ) : (
                            <>
                                <div className="checklist-info-row">
                                    <div><strong>Code:</strong> {hrChecklistData.code || '_________________'}</div>
                                    <div><strong>Name:</strong> {hrChecklistData.name || '_________________'}</div>
                                </div>

                                <table className="checklist-table">
                                    <thead>
                                        <tr>
                                            <th className="text-center">Sr. No.</th>
                                            <th>Form</th>
                                            <th className="text-center"># of page</th>
                                            <th>Remarks</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {checklistItems.map((item, index) => (
                                            <tr key={item.id}>
                                                <td className="text-center">
                                                    {index + 1}
                                                </td>
                                                <td>
                                                    {item.label}
                                                </td>
                                                <td className="text-center">
                                                    {item.pages}
                                                </td>
                                                <td>
                                                    {item.isAgeProof ? (
                                                        <div style={{ fontSize: '10px' }}>
                                                            {hrChecklistData.d17_drCertificate && '☑ Dr. Certificate '}
                                                            {hrChecklistData.d17_panCard && '☑ PAN Card '}
                                                            {hrChecklistData.d17_voterCard && '☑ Voter Card '}
                                                            {hrChecklistData.d17_schoolCertificate && '☑ School Certificate '}
                                                            {hrChecklistData.d17_aadharCard && '☑ Aadhar Card '}
                                                            {hrChecklistData.d17_dl && '☑ DL '}
                                                            {!hrChecklistData.d17_drCertificate && !hrChecklistData.d17_panCard && !hrChecklistData.d17_voterCard && !hrChecklistData.d17_schoolCertificate && !hrChecklistData.d17_aadharCard && !hrChecklistData.d17_dl && '☐'}
                                                        </div>
                                                    ) : (
                                                        <div>
                                                            {hrChecklistData[item.id] ? '☑' : '☐'}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div className="checklist-summary">
                                    <div><strong>Total Completed:</strong> {totalCompleted} / 18</div>
                                    <div><strong>Status:</strong> {status}</div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AppointmentPacketPreview;
