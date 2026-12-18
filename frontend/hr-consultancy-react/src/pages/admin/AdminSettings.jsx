import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';
import { Form, Button, Alert, Container, Row, Col } from 'react-bootstrap';
import '../../assets/css/admin-dashboard.css';
import '../../assets/css/company-profile.css';
import { apiUrl } from '../../config/api';
import { toast } from 'react-toastify';

const AdminSettings = () => {
    const { user } = useAuth();
    const [credentialData, setCredentialData] = useState({
        loginEmail: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [credSaving, setCredSaving] = useState(false);
    const [credError, setCredError] = useState(null);

    useEffect(() => {
        if (user && user.email) {
            setCredentialData(prev => ({ ...prev, loginEmail: user.email }));
        }
    }, [user]);

    const handleCredChange = (e) => {
        setCredentialData({ ...credentialData, [e.target.name]: e.target.value });
    };

    const handleCredSubmit = async (e) => {
        e.preventDefault();
        setCredSaving(true);
        setCredError(null);

        if (credentialData.newPassword && credentialData.newPassword !== credentialData.confirmPassword) {
            const msg = "Passwords do not match.";
            setCredError(msg);
            toast.error(msg);
            setCredSaving(false);
            return;
        }

        try {
            const response = await fetch(apiUrl('/api/auth/update-profile/'), {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({
                    email: credentialData.loginEmail,
                    new_password: credentialData.newPassword
                })
            });

            const data = await response.json();

            if (response.ok) {
                toast.success(data.message || 'Credentials updated.');
                setCredentialData(prev => ({ ...prev, newPassword: '', confirmPassword: '' }));
            } else {
                const msg = data.error || 'Failed to update credentials.';
                setCredError(msg);
                toast.error(msg);
            }
        } catch (err) {
            console.error(err);
            const msg = 'An error occurred. Please try again.';
            setCredError(msg);
            toast.error(msg);
        } finally {
            setCredSaving(false);
        }
    };

    return (
        <div className="company-profile-page animate-fade-in" style={{ overflowX: 'hidden' }}>
            <Container fluid className="cp-container px-4 pt-2 pb-3">
                <Row className="justify-content-center">
                    <Col xl={6} lg={8} md={10} className="fade-in-up delay-100">
                        <div className="cp-card security-settings-compact shadow-lg border-0 overflow-hidden">
                            <div className="p-3 bg-white">
                                <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
                                    <div className="cp-card-icon icon-purple me-3">🔐</div>
                                    <h5 className="cp-card-title mb-0 fw-bold">Security Settings</h5>
                                </div>

                                {credError && <Alert variant="danger" className="border-0 shadow-sm mb-3 py-2">{credError}</Alert>}

                                <Form onSubmit={handleCredSubmit}>
                                    <Form.Group className="mb-3">
                                        <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Login Email</Form.Label>
                                        <Form.Control
                                            type="email"
                                            name="loginEmail"
                                            value={credentialData.loginEmail}
                                            onChange={handleCredChange}
                                            required
                                            className="cp-input border-secondary border-opacity-25"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label className="cp-label small text-muted text-uppercase fw-bold">New Password</Form.Label>
                                        <Form.Control
                                            type="password"
                                            name="newPassword"
                                            value={credentialData.newPassword}
                                            onChange={handleCredChange}
                                            placeholder="Min 8 characters"
                                            className="cp-input border-secondary border-opacity-25"
                                        />
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label className="cp-label small text-muted text-uppercase fw-bold">Confirm Password</Form.Label>
                                        <Form.Control
                                            type="password"
                                            name="confirmPassword"
                                            value={credentialData.confirmPassword}
                                            onChange={handleCredChange}
                                            placeholder="Retype password"
                                            className="cp-input border-secondary border-opacity-25"
                                        />
                                    </Form.Group>

                                    <Button type="submit" disabled={credSaving} className="cp-btn cp-btn-warning w-100 py-2 compact-submit-btn">
                                        {credSaving ? 'Updating...' : 'Update Credentials'}
                                    </Button>
                                </Form>

                                <div className="mt-3 p-2 rounded bg-light border border-warning border-opacity-25 compact-note-box">
                                    <div className="d-flex">
                                        <i className="bi bi-exclamation-triangle-fill text-warning me-2 fs-5"></i>
                                        <div>
                                            <h6 className="fw-bold mb-1 text-dark small">Important Note</h6>
                                            <p className="text-muted small mb-0 lh-sm">
                                                Changing your credentials will secure your account.
                                                Ensure you remember your new password for future logins.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default AdminSettings;
