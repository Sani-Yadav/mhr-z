import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/theme-context';
import { apiUrl } from '../../config/api';
import { usePlatformLogo } from '../../utils/platformBranding';

const Navbar = ({ onLoginClick }) => {
    const { theme, toggleTheme } = useTheme();
    const platformLogo = usePlatformLogo();
    const [branding, setBranding] = useState({
        name: '',
    });

    useEffect(() => {
        let cancelled = false;

        const loadBranding = async () => {
            try {
                const response = await fetch(apiUrl('/api/organizations/branding/'));
                if (!response.ok) return;

                const data = await response.json();
                if (cancelled) return;

                setBranding((current) => ({
                    name: (data?.name || current.name || '').trim(),
                }));
            } catch {
                // Keep static fallback name if branding API is unavailable.
            }
        };

        loadBranding();
        return () => { cancelled = true; };
    }, []);

    return (
        <nav className="navbar navbar-expand-lg fixed-top navbar-premium">
            <div className="container">
                <Link className="navbar-brand d-flex align-items-center" to="/">
                    <img src={platformLogo} alt={branding.name || 'Logo'} height="40" className="me-2 rounded" />
                    {/* Text hidden on small screens as per original */}
                    <div>
                        <span className="ms-2 d-none d-sm-inline opacity-75 small"></span>
                    </div>
                </Link>

                <button
                    className="navbar-toggler border-0"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#navbarNav"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="navbarNav">
                    <ul className="navbar-nav ms-auto align-items-center">
                        <li className="nav-item">
                            <a className="nav-link px-3" href="#home">Home</a>
                        </li>
                        <li className="nav-item">
                            <a className="nav-link px-3" href="#services">Services</a>
                        </li>
                        <li className="nav-item">
                            <a className="nav-link px-3" href="#dashboard-preview">Dashboard</a>
                        </li>
                        <li className="nav-item">
                            <a className="nav-link px-3" href="#why-us">Why Us</a>
                        </li>
                        <li className="nav-item ms-lg-3 d-flex align-items-center gap-3">
                            <button
                                className="btn theme-toggle p-2 border-0"
                                title="Toggle Theme"
                                onClick={toggleTheme}
                            >
                                {theme === 'dark' ? (
                                    <i className="bi bi-moon-fill theme-icon-moon"></i>
                                ) : (
                                    /* Note: In original HTML, sun icon has d-none class based on toggle logic. 
                                       Here we conditionally render. */
                                    <i className="bi bi-sun-fill theme-icon-sun text-warning"></i>
                                )}
                            </button>

                            <button
                                className="btn btn-primary px-4 py-2"
                                onClick={onLoginClick}
                                style={{
                                    borderRadius: '10px',
                                    fontWeight: 600,
                                    background: '#4f46e5',
                                    border: 'none',
                                    boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)'
                                }}
                            >
                                <i className="bi bi-box-arrow-in-right me-2"></i>Login
                            </button>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
