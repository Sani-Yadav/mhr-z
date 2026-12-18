import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import SuperAdminNavbar from '../components/layout/SuperAdminNavbar';
import SuperAdminSidebar from '../components/layout/SuperAdminSidebar';

const SuperAdminLayout = () => {
    const { user, loading } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const toggleSidebar = () => setSidebarOpen(prev => !prev);
    const closeSidebar = () => setSidebarOpen(false);

    if (loading) {
        return null;
    }

    if (!user?.token) {
        return <Navigate to="/?login=true" replace />;
    }

    if (user.role !== 'super_admin') {
        return <Navigate to="/admin/dashboard" replace />;
    }

    return (
        <div className="admin-layout bg-light" style={{ minHeight: '100vh', height: '100vh', overflow: 'hidden' }}>
            <SuperAdminNavbar onToggleSidebar={toggleSidebar} />

            {sidebarOpen && (
                <div
                    className="sidebar-backdrop d-md-none"
                    onClick={closeSidebar}
                    role="button"
                    aria-label="Close sidebar"
                />
            )}

            <SuperAdminSidebar.Mobile isOpen={sidebarOpen} onClose={closeSidebar} />

            <div className="container-fluid" style={{ paddingTop: '80px', height: '100%' }}>
                <div className="row">
                    <SuperAdminSidebar.Desktop />

                    <main className="col-md-10 p-2 p-md-4 d-flex flex-column" style={{ height: 'calc(100vh - 80px)', maxWidth: '100%', overflowX: 'hidden', overflowY: 'auto' }}>
                        <div className="flex-grow-1">
                            <Outlet />
                        </div>
                        <footer className="mt-5 pt-4 text-center border-top">
                            <p className="text-muted small">
                                &copy; 2026 Mahima HR Consultancy |
                                <span className="ms-1">
                                    Developed by <a href="https://sani-yadav-portfolio.onrender.com/" target="_blank" rel="noopener noreferrer" className="text-decoration-none text-muted">Er. Sani Yadav</a>
                                </span>
                            </p>
                        </footer>
                    </main>
                </div>
            </div>
        </div>
    );
};

export default SuperAdminLayout;
