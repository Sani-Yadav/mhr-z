import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/useAuth';
import { Form, Button, Alert, Spinner, Container, Row, Col } from 'react-bootstrap';
import '../../assets/css/admin-dashboard.css';
import '../../assets/css/company-profile.css';
import { apiUrl } from '../../config/api';
import { toast } from 'react-toastify';

const CompanyProfile = () => {
    const { user, updateUser } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        business_type: '',
        email: '',
        mobile: '',
        address: '',
        esic_code: '',
        attendance_email_notifications: false
    });

    // Logo state
    const [logoPreview, setLogoPreview] = useState(null);
    const [logoFile, setLogoFile] = useState(null);
    const fileInputRef = useRef(null);

    const resolveLogoSrc = (value) => {
        if (!value || typeof value !== 'string') return '';

        const cleaned = value.trim().replace(/\\/g, '/');
        if (cleaned.startsWith('data:') || cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;

        const apiBaseRaw = import.meta.env?.VITE_API_BASE || '';
        const apiBase = apiBaseRaw ? apiBaseRaw.replace(/\/+$/, '') : window.location.origin;

        // Common backend cases:
        // - "/media/company_logos/x.png" (Django default)  -> ok
        // - "company_logos/x.png" (relative)              -> assume under MEDIA_URL
        // - "/company_logos/x.png" (missing /media)       -> assume under MEDIA_URL
        if (cleaned.startsWith('/media/')) return `${apiBase}${cleaned}`;
        if (cleaned.startsWith('media/')) return `${apiBase}/${cleaned}`;

        if (cleaned.startsWith('/company_logos/')) return `${apiBase}/media${cleaned}`;
        if (cleaned.startsWith('company_logos/')) return `${apiBase}/media/${cleaned}`;

        if (cleaned.startsWith('/')) return `${apiBase}${cleaned}`;
        return `${apiBase}/media/${cleaned}`;
    };

    const fetchOrganizationData = useCallback(async () => {
        try {
            const response = await fetch(apiUrl(`/api/organizations/${user.organizationId}/`), {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                setFormData({
                    name: data.name || '',
                    business_type: data.business_type || '',
                    email: data.email || '',
                    mobile: data.mobile || '',
                    address: data.address || '',
                    esic_code: data.esic_code || '',
                    attendance_email_notifications: Boolean(data.attendance_email_notifications)
                });

                if (data.logo) {
                    // Use a more flexible way to set the preview
                    setLogoPreview(data.logo);
                }

            } else {
                console.error("Fetch Error:", response.status, response.statusText);
                const msg = `Failed to fetch company details. Status: ${response.status} ${response.statusText}`;
                setError(msg);
                toast.error(msg);
            }
        } catch (err) {
            console.error(err);
            const msg = 'An error occurred while fetching details.';
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    }, [user]);

    // Fetch initial login email
    useEffect(() => {
        if (!user) return;

        if (user.organizationId) {
            fetchOrganizationData();
        } else {
            setLoading(false);
        }
    }, [fetchOrganizationData, user]);

    const handleChange = (e) => {
        const { name, type, value, checked } = e.target;
        setFormData({
            ...formData,
            [name]: type === 'checkbox' ? checked : value
        });
    };

    const handleLogoClick = () => {
        fileInputRef.current.click();
    };

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setLogoFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);

        if (!user.organizationId) {
            const msg = 'Error: Your account is not linked to any Organization. Please logout and login again.';
            setError(msg);
            toast.error(msg);
            setSaving(false);
            return;
        }

        const dataToSend = new FormData();
        dataToSend.append('name', formData.name);
        dataToSend.append('business_type', formData.business_type);
        dataToSend.append('email', formData.email);
        dataToSend.append('mobile', formData.mobile);
        dataToSend.append('address', formData.address);
        dataToSend.append('esic_code', formData.esic_code);
        dataToSend.append('attendance_email_notifications', String(formData.attendance_email_notifications));

        if (logoFile) {
            dataToSend.append('logo', logoFile);
        }

        try {
            const response = await fetch(apiUrl(`/api/organizations/${user.organizationId}/`), {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${user.token}`
                },
                body: dataToSend
            });

            const data = await response.json();

            if (response.ok) {
                // Sync AuthContext with new organization details
                updateUser({
                    organizationName: data?.name || formData.name,
                    organizationAddress: data?.address || formData.address,
                    organizationLogo: data?.logo || logoPreview || ''
                });

                if (data?.logo) {
                    setLogoPreview(data.logo);
                }
                setLogoFile(null);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                toast.success('Company details updated successfully!');
            } else {
                let errorMessage = 'Failed to update company details.';
                if (data) {
                    if (data.detail) {
                        errorMessage = data.detail;
                    } else if (typeof data === 'object') {
                        const firstKey = Object.keys(data)[0];
                        const val = data[firstKey];
                        if (Array.isArray(val)) {
                            errorMessage = `${firstKey}: ${val[0]}`;
                        } else if (typeof val === 'string') {
                            errorMessage = val;
                        } else {
                            errorMessage = data.error || JSON.stringify(data);
                        }
                    }
                }
                setError(errorMessage);
                toast.error(errorMessage);
            }
        } catch (err) {
            console.error(err);
            const msg = 'An error occurred while updating. Please check your connection.';
            setError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };


    if (loading) return (
        <div className="d-flex justify-content-center align-items-center vh-100 company-profile-page">
            <Spinner animation="grow" variant="primary" className="loading-spinner-lg" />
        </div>
    );

    return (
        <div className="company-profile-page animate-fade-in" style={{ overflowX: 'hidden' }}>
            <Container fluid className="cp-container px-4 pt-2 pb-5">

                <Row className="justify-content-center">
                    <Col lg={8} md={10}>
                        <div className="cp-card shadow-lg border-0 overflow-hidden">
                            <div className="p-4 bg-white">
                                <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom">
                                    <div className="d-flex align-items-center">
                                        <div className="cp-card-icon icon-blue me-3">🏢</div>
                                        <h5 className="cp-card-title mb-0 fw-bold">Organization Details</h5>
                                    </div>
                                </div>

                                {/* Logo Placeholder */}
                                <div className="cp-logo-container mb-4 mt-2">
                                    <div
                                        className="cp-logo-placeholder position-relative cp-logo-interaction shadow-sm"
                                        onClick={handleLogoClick}
                                        style={{ width: '100px', height: '100px', fontSize: '2rem' }}
                                    >
                                        {logoPreview ? (
                                            <img
                                                src={resolveLogoSrc(logoPreview)}
                                                alt="Company Logo"
                                                className="cp-logo-img"
                                            />
                                        ) : (
                                            <i className="bi bi-building"></i>
                                        )}

                                        {/* Overlay for hover effect hint */}
                                        <div className="position-absolute w-100 h-100 d-flex align-items-center justify-content-center cp-logo-overlay">
                                            <i className="bi bi-camera-fill text-white fs-3"></i>
                                        </div>
                                    </div>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleLogoChange}
                                        className="d-none"
                                        accept="image/*"
                                    />
                                </div>

                                {error && <Alert variant="danger" className="border-0 shadow-sm mb-4">{error}</Alert>}

                                <Form onSubmit={handleSubmit}>
                                    <Row className="mb-3">
                                        <Col md={6} className="mb-3 mb-md-0">
                                            <Form.Group>
                                                <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Company Name</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleChange}
                                                    required
                                                    className="cp-input border-secondary border-opacity-25"
                                                    placeholder="e.g. Acme Corp"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Business Type</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="business_type"
                                                    value={formData.business_type}
                                                    onChange={handleChange}
                                                    className="cp-input border-secondary border-opacity-25"
                                                    placeholder="e.g. IT Services"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row className="mb-3">
                                        <Col md={6} className="mb-3 mb-md-0">
                                            <Form.Group>
                                                <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Contact Email</Form.Label>
                                                <Form.Control
                                                    type="email"
                                                    name="email"
                                                    value={formData.email}
                                                    onChange={handleChange}
                                                    className="cp-input border-secondary border-opacity-25"
                                                    placeholder="contact@company.com"
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Mobile Number</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="mobile"
                                                    value={formData.mobile}
                                                    onChange={handleChange}
                                                    className="cp-input border-secondary border-opacity-25"
                                                    placeholder="+91 99999 99999"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Employer Code No. (ESIC)</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="esic_code"
                                                    value={formData.esic_code}
                                                    onChange={handleChange}
                                                    className="cp-input border-secondary border-opacity-25"
                                                    placeholder="Enter Company ESIC Code"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>

                                    <div className="mb-4">
                                        <Form.Group>
                                            <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Full Address</Form.Label>
                                            <Form.Control
                                                as="textarea"
                                                rows={3}
                                                name="address"
                                                value={formData.address}
                                                onChange={handleChange}
                                                className="cp-input border-secondary border-opacity-25"
                                                placeholder="Registered office address"
                                            />
                                        </Form.Group>
                                    </div>

                                    <div className="mb-4 rounded-4 border border-secondary border-opacity-25 bg-light p-3">
                                        <Form.Group className="d-flex align-items-start justify-content-between gap-3 mb-0">
                                            <div>
                                                <Form.Label className="cp-label small text-muted text-uppercase fw-bold mb-1">
                                                    Attendance Email Notifications
                                                </Form.Label>
                                                <div className="text-muted small">
                                                    When this is turned ON, all employees will receive an email notification as soon as attendance is saved.
                                                </div>
                                            </div>
                                            <Form.Check
                                                type="switch"
                                                id="attendance-email-notifications"
                                                name="attendance_email_notifications"
                                                checked={formData.attendance_email_notifications}
                                                onChange={handleChange}
                                                label={formData.attendance_email_notifications ? 'ON' : 'OFF'}
                                            />
                                        </Form.Group>
                                    </div>

                                    <div className="text-end mt-4">
                                        <Button type="submit" disabled={saving} className="cp-btn cp-btn-success px-5 py-2">
                                            {saving ? (
                                                <>
                                                    <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <span>Save Changes</span>
                                                    <span className="ms-2">→</span>
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </Form>
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default CompanyProfile;
