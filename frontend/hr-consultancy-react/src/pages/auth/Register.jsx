import React, { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Form, Button, Row, Col, Card, InputGroup } from 'react-bootstrap';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { toast } from 'react-toastify';
import '../../assets/css/register.css';
import { apiUrl } from '../../config/api';
import { usePlatformLogo } from '../../utils/platformBranding';

const Register = () => {
    const navigate = useNavigate();
    const { handleLoginClick } = useOutletContext();
    const platformLogo = usePlatformLogo();
    const [formData, setFormData] = useState({
        companyName: '',
        adminName: '',
        email: '',
        mobileNumber: '',
        password: '',
        businessType: '',
        companyAddress: ''
    });


    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePhoneChange = (value) => {
        setFormData(prev => ({ ...prev, mobileNumber: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const response = await fetch(apiUrl('/api/register/'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (response.ok) {
                toast.success('Registration successful.');
                navigate('/');
            } else {
                // Show errors from backend
                const errorMsg = Object.values(data).flat().join(' ');
                const msg = errorMsg || 'Registration failed. Please try again.';
                setError(msg);
                toast.error(msg);
            }
        } catch (err) {
            const msg = 'Server connection failed. Please check if the backend is running.';
            setError(msg);
            toast.error(msg);
            console.error('Registration Error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page py-5 min-vh-100 d-flex align-items-center register-page-bg">
            <div className="container">
                <Row className="justify-content-center">
                    <Col md={8} lg={6}>
                        <Card className="border-0 shadow-lg rounded-4 overflow-hidden">
                            <Card.Body className="p-4 p-md-5">
                                <div className="text-center mb-4">
                                    <Link to="/">
                                        <img src={platformLogo} alt="Logo" height="60" className="mb-3 rounded shadow-sm" />
                                    </Link>
                                    <h2 className="fw-bold text-primary">Create Account</h2>
                                    <p className="register-subtitle">Join Mahima HR Consultancy today</p>
                                </div>

                                {error && (
                                    <div className="alert alert-danger small py-2 text-center" role="alert">
                                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                        {error}
                                    </div>
                                )}

                                <Form onSubmit={handleSubmit}>
                                    <Row>
                                        <Col md={12} className="mb-3">
                                            <Form.Label className="small fw-bold text-secondary">Company Name <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-light border-end-0">
                                                    <i className="bi bi-building text-primary"></i>
                                                </InputGroup.Text>
                                                <Form.Control
                                                    name="companyName"
                                                    placeholder="e.g. Acme Corp"
                                                    className="border-start-0 bg-light"
                                                    value={formData.companyName}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </InputGroup>
                                        </Col>

                                        <Col md={12} className="mb-3">
                                            <Form.Label className="small fw-bold text-secondary">Owner / Admin Name <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-light border-end-0">
                                                    <i className="bi bi-person text-primary"></i>
                                                </InputGroup.Text>
                                                <Form.Control
                                                    name="adminName"
                                                    placeholder="John Doe"
                                                    className="border-start-0 bg-light"
                                                    value={formData.adminName}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </InputGroup>
                                        </Col>

                                        <Col md={12} className="mb-3">
                                            <Form.Label className="small fw-bold text-secondary">Company Email <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-light border-end-0">
                                                    <i className="bi bi-envelope text-primary"></i>
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="email"
                                                    name="email"
                                                    placeholder="contact@company.com"
                                                    className="border-start-0 bg-light"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </InputGroup>
                                        </Col>

                                        <Col md={6} className="mb-3">
                                            <Form.Label className="small fw-bold text-secondary">Mobile Number <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <div className="w-100">
                                                    <PhoneInput
                                                        international
                                                        defaultCountry="IN"
                                                        value={formData.mobileNumber}
                                                        onChange={handlePhoneChange}
                                                        className="border-start-0 bg-light w-100"
                                                        placeholder="Enter mobile number"
                                                        required
                                                    />
                                                </div>
                                            </InputGroup>
                                        </Col>

                                        <Col md={6} className="mb-3">
                                            <Form.Label className="small fw-bold text-secondary">Business Type <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-light border-end-0">
                                                    <i className="bi bi-briefcase text-primary"></i>
                                                </InputGroup.Text>
                                                <Form.Select
                                                    name="businessType"
                                                    className="border-start-0 bg-light"
                                                    value={formData.businessType}
                                                    onChange={handleInputChange}
                                                    required
                                                >
                                                    <option value="">Select</option>
                                                    <option value="IT Services">IT Services</option>
                                                    <option value="Manufacturing">Manufacturing</option>
                                                    <option value="Healthcare">Healthcare</option>
                                                    <option value="Education">Education</option>
                                                    <option value="Retail">Retail</option>
                                                    <option value="Other">Other</option>
                                                </Form.Select>
                                            </InputGroup>
                                        </Col>

                                        <Col md={12} className="mb-3">
                                            <Form.Label className="small fw-bold text-secondary">Company Address</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-light border-end-0">
                                                    <i className="bi bi-geo-alt text-primary"></i>
                                                </InputGroup.Text>
                                                <Form.Control
                                                    as="textarea"
                                                    rows={2}
                                                    name="companyAddress"
                                                    placeholder="e.g. Ward No 16, Shastri Colony, Radaur, Yamuna Nagar, Haryana 135001"
                                                    className="border-start-0 bg-light"
                                                    value={formData.companyAddress}
                                                    onChange={handleInputChange}                                                    
                                                />
                                            </InputGroup>
                                        </Col>

                                        <Col md={12} className="mb-4">
                                            <Form.Label className="small fw-bold text-secondary">Create Password <span className="text-danger">*</span></Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-light border-end-0">
                                                    <i className="bi bi-lock text-primary"></i>
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="password"
                                                    name="password"
                                                    placeholder="••••••••"
                                                    className="border-start-0 bg-light"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </InputGroup>
                                            <Form.Text className="text-muted small">One special character required</Form.Text>
                                        </Col>
                                    </Row>

                                    <div className="d-grid mb-4">
                                        <Button
                                            variant="primary"
                                            size="lg"
                                            type="submit"
                                            className="fw-bold py-2 shadow-sm"
                                            disabled={loading}
                                        >
                                            {loading ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                    Creating Account...
                                                </>
                                            ) : (
                                                'Create Account'
                                            )}
                                        </Button>
                                    </div>

                                    <div className="text-center">
                                        <p className="small register-footer-text">
                                            Already have an account?{' '}
                                            <a
                                                href="#"
                                                className="fw-bold text-decoration-none register-footer-link"
                                                onClick={(e) => { e.preventDefault(); handleLoginClick(); }}
                                            >
                                                Login here
                                            </a>
                                        </p>
                                    </div>
                                </Form>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </div>
        </div>
    );
};

export default Register;
