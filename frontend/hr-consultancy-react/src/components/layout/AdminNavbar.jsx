import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { apiUrl } from '../../config/api';
import { resolveMediaUrl, usePlatformLogo } from '../../utils/platformBranding';

const AdminNavbar = ({ onToggleSidebar }) => {
    const { user, logout } = useAuth();
    const platformLogo = usePlatformLogo();
    const [liveOrgName, setLiveOrgName] = useState('');
    const sessionOrgName = (user?.organizationName || '').trim();
    const orgName = sessionOrgName || liveOrgName || 'MAHIMA HR CONSULTANCY';

    const resolveLogoSrc = (value) => {
        return resolveMediaUrl(value, platformLogo);
    };

    useEffect(() => {
        let cancelled = false;

        const loadOrganizationName = async () => {
            if (!user?.organizationId || !user?.token) return;
            try {
                const response = await fetch(apiUrl(`/api/organizations/${user.organizationId}/`), {
                    headers: {
                        'Authorization': `Bearer ${user.token}`
                    }
                });
                if (!response.ok) return;
                const data = await response.json();
                if (!cancelled) {
                    setLiveOrgName((data?.name || '').trim());
                }
            } catch {
                // Silently ignore; navbar already has session fallback.
            }
        };

        loadOrganizationName();
        return () => { cancelled = true; };
    }, [user?.organizationId, user?.token]);

    return (
        <nav className="navbar navbar-expand-lg navbar-dark navbar-dark-premium fixed-top">
            <div className="container-fluid">
                {/* Hamburger toggle — visible only on mobile */}
                <button
                    className="btn btn-sm btn-outline-light d-md-none me-2"
                    onClick={onToggleSidebar}
                    aria-label="Toggle sidebar"
                >
                    <i className="bi bi-list fs-5"></i>
                </button>

                <Link className="navbar-brand d-flex align-items-center" to="/admin/company-profile">
                    <img src={resolveLogoSrc(user?.organizationLogo)} alt="Logo" height="36" className="me-2 rounded" />
                    <div className="d-none d-sm-block">
                        {orgName} <span className="ms-2" style={{ fontSize: '0.8rem' }}>Admin Portal</span>
                    </div>
                    <div className="d-sm-none" style={{ fontSize: '0.85rem', fontWeight: 700 }}>
                        {orgName}
                    </div>
                </Link>

                <div className="d-flex gap-2 ms-auto">
                    <div className="dropdown">
                        <button
                            className="btn btn-primary btn-sm dropdown-toggle"
                            type="button"
                            id="dropdownMenuButton1"
                            data-bs-toggle="dropdown"
                            aria-expanded="false"
                        >
                            <i className="bi bi-person-circle me-1"></i>
                            <span className="d-none d-sm-inline">{user?.name || 'Admin User'}</span>
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="dropdownMenuButton1">
                            <li>
                                <Link className="dropdown-item" to="/admin/company-profile">
                                    <i className="bi bi-building me-2"></i>Company Profile
                                </Link>
                            </li>
                            <li>
                                <Link className="dropdown-item" to="/admin/settings">
                                    <i className="bi bi-gear me-2"></i>Settings
                                </Link>
                            </li>
                            <li><hr className="dropdown-divider" /></li>
                            <li>
                                <button className="dropdown-item" onClick={logout}>
                                    <i className="bi bi-box-arrow-right me-2"></i>Logout
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default AdminNavbar;
