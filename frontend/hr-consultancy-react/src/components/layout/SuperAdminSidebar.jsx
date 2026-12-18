import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
    { to: '/super-admin/dashboard', icon: 'bi-house', label: 'Dashboard', end: true },
    { to: '/super-admin/company-management', icon: 'bi-building', label: 'Company Management' },
    { to: '/super-admin/company-admin-management', icon: 'bi-person-gear', label: 'Company Admin Management' },
    { to: '/super-admin/reports', icon: 'bi-bar-chart', label: 'Reports' },
    { to: '/super-admin/support-desk', icon: 'bi-ticket', label: 'Support Desk' },
    { to: '/super-admin/notifications', icon: 'bi-megaphone', label: 'Notifications' },
    { to: '/super-admin/roles-permissions', icon: 'bi-shield', label: 'Roles & Permissions' },
    { to: '/super-admin/system-settings', icon: 'bi-gear', label: 'System Settings' },
];

const NavLinks = ({ onClose }) => (
    <ul className="nav flex-column w-100" onClick={onClose ? undefined : undefined}>
        {navItems.map(item => (
            <li className="nav-item" key={item.to}>
                <NavLink className="nav-link" to={item.to} end={item.end} onClick={onClose}>
                    <i className={`bi ${item.icon} me-2`}></i>
                    {item.label}
                </NavLink>
            </li>
        ))}
    </ul>
);

const Desktop = () => (
    <div
        className="col-md-2 d-none d-md-block sidebar sidebar-dark shadow-sm pt-3 animate-entry"
        style={{
            position: 'sticky',
            top: '80px',
            height: 'calc(100vh - 80px)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 1020
        }}
    >
        <div style={{ flex: '1 1 auto', overflowY: 'auto', padding: '0 0.5rem' }}>
            <NavLinks />
        </div>
    </div>
);

const Mobile = ({ isOpen, onClose }) => (
    <div
        className="mobile-sidebar sidebar sidebar-dark d-md-none"
        style={{
            transform: isOpen ? 'translateX(0)' : 'translateX(-110%)',
            display: isOpen ? 'block' : 'none'
        }}
        aria-hidden={!isOpen}
    >
        <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom border-secondary">
            <span className="text-white fw-bold">
                <i className="bi bi-grid me-2"></i>Super Admin Navigation
            </span>
            <button
                type="button"
                className="btn btn-sm btn-outline-light border-0"
                onClick={onClose}
                aria-label="Close sidebar"
            >
                <i className="bi bi-x-lg fs-5"></i>
            </button>
        </div>

        <div className="px-1 pt-2">
            <NavLinks onClose={onClose} />
        </div>
    </div>
);

const SuperAdminSidebar = { Desktop, Mobile };
export default SuperAdminSidebar;
