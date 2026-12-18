import React, { useState } from 'react';
import { Modal, Button, Form, InputGroup } from 'react-bootstrap';
import { useAuth } from '../../context/useAuth';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/login-modal.css';
import { usePlatformLogo } from '../../utils/platformBranding';

const LoginModal = ({ show, onHide }) => {
    const platformLogo = usePlatformLogo();
    const [view, setView] = useState('LOGIN'); // LOGIN, FORGOT_EMAIL, FORGOT_OTP

    // Login State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Forgot Password State
    const [resetEmail, setResetEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const { login, requestPasswordReset, resetPassword } = useAuth();
    const navigate = useNavigate();

    const resetModalState = () => {
        setView('LOGIN');
        setError('');
        setSuccessMessage('');
        setEmail('');
        setPassword('');
        setResetEmail('');
        setOtp('');
        setNewPassword('');
        setShowPassword(false);
        setShowNewPassword(false);
        setLoading(false);
    };

    const handleModalHide = () => {
        resetModalState();
        onHide();
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await login(email, password);
        setLoading(false);

        if (result.success) {
            onHide();
            navigate(result.redirectUrl);
        } else {
            setError(result.message);
        }
    };

    const handleSignUpClick = () => {
        resetModalState();
        onHide();
        navigate('/register');
    };

    const handleRequestOtp = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await requestPasswordReset(resetEmail);
        setLoading(false);

        if (result.success) {
            setSuccessMessage(result.message);
            setView('FORGOT_OTP');
        } else {
            setError(result.message);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await resetPassword(resetEmail, otp, newPassword);
        setLoading(false);

        if (result.success) {
            setSuccessMessage(result.message);
            setTimeout(() => {
                setView('LOGIN');
                setSuccessMessage('');
                setEmail(resetEmail); // Auto-fill email for login
            }, 2000);
        } else {
            setError(result.message);
        }
    };

    const renderLoginForm = () => (
        <Form onSubmit={handleLoginSubmit}>
            <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold text-white-50 ms-1">Email Address</Form.Label>
                <InputGroup className="input-group-lg shadow-none rounded-4 overflow-hidden border login-modal-input-group">
                    <InputGroup.Text className="bg-white border-0 ps-3 pe-2">
                        <i className="bi bi-envelope text-primary opacity-75 small"></i>
                    </InputGroup.Text>
                    <Form.Control
                        type="email"
                        placeholder="name@example.com"
                        className="border-0 bg-white fs-6 py-2 login-modal-input-no-shadow"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </InputGroup>
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold text-white-50 mb-1 ms-1">Password</Form.Label>
                <InputGroup className="input-group-lg shadow-none rounded-4 overflow-hidden border login-modal-input-group">
                    <InputGroup.Text className="bg-white border-0 ps-3 pe-2">
                        <i className="bi bi-lock text-primary opacity-75 small"></i>
                    </InputGroup.Text>
                    <Form.Control
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        className="border-0 bg-white fs-6 py-2 login-modal-input-no-shadow"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <InputGroup.Text className="bg-white border-0 px-3">
                        <button
                            type="button"
                            className="login-modal-password-toggle"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            title={showPassword ? 'Hide password' : 'Show password'}
                        >
                            <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                    </InputGroup.Text>
                </InputGroup>
                <div className="d-flex justify-content-end mt-2">
                    <a href="#" className="small text-primary fw-bold text-decoration-none" onClick={(e) => { e.preventDefault(); setView('FORGOT_EMAIL'); setError(''); }}>
                        Forgot Password?
                    </a>
                </div>
            </Form.Group>

            <div className="d-grid gap-2 mt-4 pt-2">
                <Button variant="primary" size="lg" type="submit" disabled={loading} className="btn-magical-auth">
                    {loading ? (
                        <><span className="spinner-border spinner-border-sm me-2"></span>Wait...</>
                    ) : (
                        <>Sign In <i className="bi bi-arrow-right-short ms-1 fs-5 align-middle"></i></>
                    )}
                </Button>
                <Button
                    variant="outline-light"
                    size="lg"
                    type="button"
                    className="btn-auth-secondary"
                    onClick={handleSignUpClick}
                    disabled={loading}
                >
                    Sign Up <i className="bi bi-person-plus ms-1 fs-5 align-middle"></i>
                </Button>
            </div>


        </Form>
    );

    const renderForgotEmailForm = () => (
        <Form onSubmit={handleRequestOtp}>
            <p className="small text-white mb-4">Enter your email to get a reset OTP.</p>
            <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold text-white-50 ms-1">Email Address</Form.Label>
                <InputGroup className="input-group-lg shadow-none rounded-4 overflow-hidden border login-modal-input-group">
                    <InputGroup.Text className="bg-white border-0 ps-3 pe-2">
                        <i className="bi bi-envelope text-primary opacity-75 small"></i>
                    </InputGroup.Text>
                    <Form.Control
                        type="email"
                        placeholder="name@example.com"
                        className="border-0 bg-white fs-6 py-2 login-modal-input-no-shadow"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        required
                    />
                </InputGroup>
            </Form.Group>

            <div className="d-grid mt-4 pt-2">
                <Button variant="primary" size="lg" type="submit" disabled={loading} className="btn-magical-auth">
                    {loading ? (
                        <><span className="spinner-border spinner-border-sm me-2"></span>Sending...</>
                    ) : (
                        <>Send OTP <i className="bi bi-arrow-right-short ms-1 fs-5 align-middle"></i></>
                    )}
                </Button>
            </div>
            <p className="text-center mt-4 mb-0 small">
                <a href="#" className="text-white-50 text-decoration-none" onClick={(e) => { e.preventDefault(); setView('LOGIN'); setError(''); }}>
                    <i className="bi bi-arrow-left me-1"></i> Back to Login
                </a>
            </p>
        </Form>
    );

    const renderForgotOtpForm = () => (
        <Form onSubmit={handleResetPassword}>


            <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold text-white-50 ms-1">Enter OTP</Form.Label>
                <Form.Control
                    type="text"
                    name="otp"
                    id="otp"
                    placeholder="6-digit OTP"
                    className="form-control-lg rounded-4 fs-6 py-2" // Simplified style for OTP
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    maxLength={6}
                    autoComplete="one-time-code"
                />
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold text-white-50 mb-1 ms-1">New Password</Form.Label>
                <InputGroup className="input-group-lg shadow-none rounded-4 overflow-hidden border login-modal-input-group">
                    <InputGroup.Text className="bg-white border-0 ps-3 pe-2">
                        <i className="bi bi-lock text-primary opacity-75 small"></i>
                    </InputGroup.Text>
                    <Form.Control
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="New Password"
                        className="border-0 bg-white fs-6 py-2 login-modal-input-no-shadow"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={6}
                        autoComplete="new-password"
                    />
                    <InputGroup.Text className="bg-white border-0 px-3">
                        <button
                            type="button"
                            className="login-modal-password-toggle"
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                            title={showNewPassword ? 'Hide new password' : 'Show new password'}
                        >
                            <i className={`bi ${showNewPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                    </InputGroup.Text>
                </InputGroup>
            </Form.Group>

            <div className="d-grid mt-4 pt-2">
                <Button variant="success" size="lg" type="submit" disabled={loading} className="btn-magical-auth">
                    {loading ? (
                        <><span className="spinner-border spinner-border-sm me-2"></span>Resetting...</>
                    ) : (
                        <>Reset Password <i className="bi bi-check-lg ms-1 fs-5 align-middle"></i></>
                    )}
                </Button>
            </div>
            <p className="text-center mt-4 mb-0 small">
                <a href="#" className="text-white-50 text-decoration-none" onClick={(e) => { e.preventDefault(); setView('FORGOT_EMAIL'); setError(''); }}>
                    <i className="bi bi-arrow-clockwise me-1"></i> Resend OTP?
                </a>
            </p>
        </Form>
    );

    return (
        <Modal
            show={show}
            onHide={handleModalHide}
            onEnter={resetModalState}
            centered
            contentClassName="bg-transparent border-0"
            backdropClassName="blur-backdrop"
            size="md"
        >
            <div className="position-relative">
                {/* Decorative magical elements */}
                <div className="login-modal-glow-top"></div>
                <div className="login-modal-glow-bottom"></div>

                <div className="card border-0 shadow-lg position-relative overflow-hidden login-modal-card">
                    <div className="card-body p-4">
                        <div className="text-center mb-4">
                            <div className="d-inline-block mb-3 login-modal-logo-wrapper">
                                <div className="login-modal-logo-container">
                                    <img src={platformLogo} alt="Logo" height="45" className="rounded-3" />
                                </div>
                            </div>
                            <h3 className="fw-bold mb-1 login-modal-title">
                                {view === 'LOGIN' ? 'Welcome Back' : view === 'FORGOT_EMAIL' ? 'Reset Password' : 'Set New Password'}
                            </h3>
                            <p className="text-white small">
                                {view === 'LOGIN' ? 'Sign in to your dashboard' : view === 'FORGOT_EMAIL' ? ' recover your account access' : 'Secure your account'}
                            </p>

                            {error && (
                                <div className="alert alert-danger py-2 small mb-0 mt-3" role="alert">
                                    <i className="bi bi-exclamation-circle me-2"></i> {error}
                                </div>
                            )}
                            {successMessage && (
                                <div className="alert alert-success py-2 small mb-0 mt-3" role="alert">
                                    <i className="bi bi-check-circle me-2"></i> {successMessage}
                                </div>
                            )}
                        </div>

                        {view === 'LOGIN' && renderLoginForm()}
                        {view === 'FORGOT_EMAIL' && renderForgotEmailForm()}
                        {view === 'FORGOT_OTP' && renderForgotOtpForm()}
                    </div>
                </div>
            </div>

        </Modal>
    );
};

export default LoginModal;

