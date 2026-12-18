import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
    return (
        <footer>
            <div className="container">
                <div className="row g-4 mb-4">
                    <div className="col-lg-4">
                        <h5 className="fw-bold text-dark mb-3">MAHIMA HR CONSULTANCY</h5>
                        <p className="text-muted small">
                            Your trusted partner in career growth and workforce solutions. We
                            are dedicated to bridging the gap between talent and opportunity.
                        </p>
                        <div className="d-flex gap-3">
                            <a href="#" className="text-secondary"><i className="bi bi-facebook fs-5"></i></a>
                            <a href="#" className="text-secondary"><i className="bi bi-linkedin fs-5"></i></a>
                            <a href="https://x.com/iamsaniydv" target="_blank" rel="noopener noreferrer" className="text-secondary"><i className="bi bi-twitter fs-5"></i></a>
                            <a href="#" className="text-secondary"><i className="bi bi-instagram fs-5"></i></a>
                        </div>
                    </div>

                    <div className="col-lg-2 col-6">
                        <h6 className="fw-bold text-dark mb-3">Quick Links</h6>
                        <ul className="list-unstyled small">
                            <li className="mb-2">
                                <Link to="/" className="text-decoration-none text-muted hover-link">Home</Link>
                            </li>
                            <li className="mb-2">
                                <a href="#" className="text-decoration-none text-muted hover-link">Login</a>
                            </li>
                            <li className="mb-2">
                                <a href="#services" className="text-decoration-none text-muted hover-link">Services</a>
                            </li>
                            <li className="mb-2">
                                <a href="#faq" className="text-decoration-none text-muted hover-link">FAQs</a>
                            </li>
                            <li className="mb-2">
                                <a href="#" className="text-decoration-none text-muted hover-link">About Us</a>
                            </li>
                        </ul>
                    </div>

                    <div className="col-lg-2 col-6">
                        <h6 className="fw-bold text-dark mb-3">For Candidates</h6>
                        <ul className="list-unstyled small">
                            <li className="mb-2">
                                <a href="#" className="text-decoration-none text-muted hover-link">Browse Jobs</a>
                            </li>
                            <li className="mb-2">
                                <a href="#" className="text-decoration-none text-muted hover-link">Submit Resume</a>
                            </li>
                            <li className="mb-2">
                                <a href="#" className="text-decoration-none text-muted hover-link">Career Advice</a>
                            </li>
                        </ul>
                    </div>

                    <div className="col-lg-4">
                        <h6 className="fw-bold text-dark mb-3">Newsletter</h6>
                        <p className="text-muted small">Subscribe to get the latest job updates and industry news.</p>
                        <div className="input-group mb-3">
                            <input type="text" className="form-control border-end-0" placeholder="Enter your email" />
                            <button className="btn btn-primary" type="button"><i className="bi bi-send-fill"></i></button>
                        </div>
                    </div>
                </div>

                <hr className="opacity-10" />
                <div className="text-center text-muted small">
                    &copy; 2026 Mahima HR Consultancy. All Rights Reserved.
                    <div className="mt-2" style={{ opacity: 0.8 }}>
                        Developed by <a href="https://sani-yadav-portfolio.onrender.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none text-muted">Er. Sani Yadav</a>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
