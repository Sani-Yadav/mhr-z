import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
    { to: '/admin/dashboard', icon: 'bi-speedometer2', label: 'Dashboard', end: true },
    { to: '/admin/attendance', icon: 'bi-calendar-check', label: 'Mark Attendance' },
    { to: '/admin/reports', icon: 'bi-bar-chart', label: 'Reports' },
    { to: '/admin/helpdesk', icon: 'bi-headset', label: 'Help Desk' },
    { to: '/admin/employees', icon: 'bi-person-badge', label: 'Employee Details' },
    { to: '/admin/appointment-letter', icon: 'bi-file-earmark-text', label: 'Employee Personal Form' },
    { to: '/admin/payroll', icon: 'bi-calendar3', label: 'Master Roll' },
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

/**
 * Desktop sidebar — in normal Bootstrap grid flow (col-md-2), hidden on mobile.
 * This is the ORIGINAL working sidebar, unchanged.
 */
const Desktop = () => (
    <div
        className="col-md-2 d-none d-md-block sidebar sidebar-dark shadow-sm pt-3 animate-entry"
        style={{
            position: 'sticky',
            top: '80px',
            height: 'calc(100vh - 80px)',
            overflowY: 'visible',
            zIndex: 1020
        }}
    >
        <NavLinks />
    </div>
);

/**
 * Mobile sidebar — position:fixed slide-in overlay, hidden on desktop.
 * Does NOT participate in the grid layout.
 */
const Mobile = ({ isOpen, onClose }) => (
    <div
        className="mobile-sidebar sidebar sidebar-dark d-md-none"
        style={{
            transform: isOpen ? 'translateX(0)' : 'translateX(-110%)',
            display: isOpen ? 'block' : 'none'
        }}
        aria-hidden={!isOpen}
    >
        {/* Header row */}
        <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom border-secondary">
            <span className="text-white fw-bold">
                <i className="bi bi-grid me-2"></i>Navigation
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

        {/* Nav links */}
        <div className="px-1 pt-2">
            <NavLinks onClose={onClose} />
        </div>
    </div>
);

const Sidebar = { Desktop, Mobile };
export default Sidebar;
