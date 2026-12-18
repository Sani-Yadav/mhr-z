import React from 'react';
import { Link } from 'react-router-dom';
import { usePlatformLogo } from '../../utils/platformBranding';

const SuperAdminNavbar = ({ onToggleSidebar }) => {
    const platformLogo = usePlatformLogo();

    return (
        <nav className="navbar navbar-expand-lg navbar-dark navbar-dark-premium fixed-top">
            <div className="container-fluid">
                <button
                    className="btn btn-sm btn-outline-light d-md-none me-2"
                    onClick={onToggleSidebar}
                    aria-label="Toggle sidebar"
                >
                    <i className="bi bi-list fs-5"></i>
                </button>

                <Link className="navbar-brand d-flex align-items-center" to="/super-admin/dashboard">
                    <img src={platformLogo} alt="Platform Logo" height="36" className="me-2 rounded" />
                    <div className="d-none d-sm-block">
                        Super Admin Panel
                    </div>
                    <div className="d-sm-none" style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                        Super Admin
                    </div>
                </Link>

                <div className="d-flex gap-2 ms-auto">
                    <div className="dropdown">
                        <button
                            className="btn btn-primary btn-sm dropdown-toggle"
                            type="button"
                            id="superAdminDropdownMenuButton"
                            data-bs-toggle="dropdown"
                            aria-expanded="false"
                        >
                            <i className="bi bi-person-circle me-1"></i>
                            <span className="d-none d-sm-inline">Super Admin</span>
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="superAdminDropdownMenuButton">
                            <li>
                                <Link className="dropdown-item" to="/super-admin/my-profile">
                                    <i className="bi bi-person me-2"></i>My Profile
                                </Link>
                            </li>
                            <li><hr className="dropdown-divider" /></li>
                            <li>
                                <Link className="dropdown-item text-danger" to="/">
                                    <i className="bi bi-box-arrow-right me-2"></i>Logout
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default SuperAdminNavbar;
