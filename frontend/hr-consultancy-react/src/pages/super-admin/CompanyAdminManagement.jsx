import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Badge, Button, Modal, Form } from 'react-bootstrap';
import { FaTrash } from 'react-icons/fa';
import { useAuth } from '../../context/useAuth';
import axios from 'axios';
import { toast } from 'react-toastify';

const CompanyAdminManagement = () => {
    const [showAddModal, setShowAddModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCompany, setFilterCompany] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const { getAuthToken } = useAuth();

    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 5;

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchPendingApprovals = useCallback(async () => {
        try {
            const token = await getAuthToken();
            const response = await axios.get('/api/super-admin/pending-approvals/', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = response.data;
            // Transform data to match our existing structure
            const transformed = data.map(user => ({
                id: user.id,
                name: user.full_name,
                email: user.email,
                phone: user.organization?.mobile || '',
                company: user.organization?.name || '',
                role: 'Admin',
                status: 'Pending',
                joinDate: user.date_joined.split('T')[0],
                lastLogin: 'Never'
            }));
            setAdmins(transformed);
        } catch (error) {
            console.error('Error fetching pending approvals:', error);
            toast.error('Failed to load pending approvals');
        } finally {
            setLoading(false);
        }
    }, [getAuthToken]);

    useEffect(() => {
        fetchPendingApprovals();
    }, [fetchPendingApprovals]);

    const handleApprove = useCallback(async (id) => {
        try {
            const token = await getAuthToken();
            await axios.post(`/api/super-admin/approve-user/${id}/`, {}, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            toast.success('User approved successfully');
            fetchPendingApprovals(); // Refresh the list
        } catch (error) {
            console.error('Error approving user:', error);
            toast.error('Failed to approve user');
        }
    }, [getAuthToken, fetchPendingApprovals]);

    const handleReject = useCallback(async (id) => {
        try {
            const token = await getAuthToken();
            await axios.post(`/api/super-admin/reject-user/${id}/`, {}, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            toast.success('User rejected successfully');
            fetchPendingApprovals(); // Refresh the list
        } catch (error) {
            console.error('Error rejecting user:', error);
            toast.error('Failed to reject user');
        }
    }, [getAuthToken, fetchPendingApprovals]);

    const handleDeleteClick = useCallback((admin) => {
        setDeleteTarget(admin);
        setShowDeleteModal(true);
    }, []);

    const handleDeleteCancel = useCallback(() => {
        setShowDeleteModal(false);
        setDeleteTarget(null);
    }, []);

    const handleDeleteConfirm = useCallback(async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            const token = await getAuthToken();
            await axios.delete(`/api/super-admin/delete-user/${deleteTarget.id}/`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            toast.success('Company Admin deleted successfully');
            setShowDeleteModal(false);
            setDeleteTarget(null);
            fetchPendingApprovals();
        } catch (error) {
            console.error('Error deleting user:', error);
            toast.error(error.response?.data?.error || 'Failed to delete user');
        } finally {
            setDeleting(false);
        }
    }, [getAuthToken, fetchPendingApprovals, deleteTarget]);

    const companies = ['all', ...new Set(admins.map(admin => admin.company).filter(Boolean))];

    const filteredAdmins = admins.filter(admin => {
        const matchesSearch = 
            admin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            admin.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            admin.company.toLowerCase().includes(searchQuery.toLowerCase());
        
        const matchesCompany = filterCompany === 'all' || admin.company === filterCompany;
        const matchesStatus = filterStatus === 'all' || admin.status === filterStatus;
        
        return matchesSearch && matchesCompany && matchesStatus;
    });

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, filterCompany, filterStatus]);

    const totalPages = Math.ceil(filteredAdmins.length / ITEMS_PER_PAGE);

    const paginatedAdmins = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAdmins.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredAdmins, currentPage]);

    const paginationStart = filteredAdmins.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const paginationEnd = Math.min(currentPage * ITEMS_PER_PAGE, filteredAdmins.length);

    const getStatusBadge = (status) => {
        switch(status) {
            case 'Active':
                return <Badge bg="success">Active</Badge>;
            case 'Inactive':
                return <Badge bg="secondary">Inactive</Badge>;
            case 'Pending':
                return <Badge bg="warning">Pending</Badge>;
            default:
                return <Badge bg="info">{status}</Badge>;
        }
    };

    const getRoleBadge = (role) => {
        return role === 'Super Admin' ? 
            <Badge bg="primary">Super Admin</Badge> : 
            <Badge bg="info">Admin</Badge>;
    };

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Company Admin Management</h4>
                    <p className="text-muted small mb-0">Manage all company admin accounts</p>
                </div>
                <Button variant="primary" onClick={() => setShowAddModal(true)}>
                    <i className="bi bi-plus-lg me-1"></i> Add Admin
                </Button>
            </div>

            <div className="card shadow-sm border-0 mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-4">
                            <Form.Control
                                type="text"
                                placeholder="Search admin name, email, or company..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="col-md-3">
                            <Form.Select
                                value={filterCompany}
                                onChange={(e) => setFilterCompany(e.target.value)}
                            >
                                {companies.map(company => (
                                    <option key={company} value={company}>
                                        {company === 'all' ? 'All Companies' : company}
                                    </option>
                                ))}
                            </Form.Select>
                        </div>
                        <div className="col-md-3">
                            <Form.Select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                                <option value="Pending">Pending</option>
                            </Form.Select>
                        </div>
                        <div className="col-md-2 d-flex justify-content-md-end">
                            <Button variant="outline-secondary" className="text-dark">
                                <i className="bi bi-funnel me-1"></i> More Filters
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card shadow-sm border-0">
                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center py-4">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <div className="mt-2 text-muted">Loading pending approvals...</div>
                        </div>
                    ) : filteredAdmins.length === 0 ? (
                        <div className="text-center py-4 text-muted">
                            No pending approvals found
                        </div>
                    ) : (
                        <>
                        <div className="table-responsive">
                            <table className="table table-hover mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th className="ps-4">Admin</th>
                                        <th>Company</th>
                                        <th>Contact</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Join Date</th>
                                        <th>Last Login</th>
                                        <th className="pe-4 text-end">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedAdmins.map(admin => (
                                        <tr key={admin.id}>
                                            <td className="ps-4">
                                                <div className="fw-bold">{admin.name}</div>
                                                <div className="text-muted small">{admin.email}</div>
                                            </td>
                                            <td>{admin.company}</td>
                                            <td>{admin.phone}</td>
                                            <td>{getRoleBadge(admin.role)}</td>
                                            <td>{getStatusBadge(admin.status)}</td>
                                            <td>{new Date(admin.joinDate).toLocaleDateString()}</td>
                                            <td><span className="text-muted small">{admin.lastLogin}</span></td>
                                            <td className="pe-4">
                                                <div className="d-flex align-items-center justify-content-center" style={{ gap: '4px' }}>
                                                    <Button 
                                                        variant="success" 
                                                        size="sm" 
                                                        onClick={() => handleApprove(admin.id)}
                                                        style={{ fontSize: '12px', padding: '2px 8px', lineHeight: '1.4' }}
                                                    >
                                                        <i className="bi bi-check-lg" style={{ fontSize: '11px' }}></i> Approve
                                                    </Button>
                                                    <Button 
                                                        variant="danger" 
                                                        size="sm"
                                                        onClick={() => handleReject(admin.id)}
                                                        style={{ fontSize: '12px', padding: '2px 8px', lineHeight: '1.4' }}
                                                    >
                                                        <i className="bi bi-x-lg" style={{ fontSize: '11px' }}></i> Reject
                                                    </Button>
                                                    <Button 
                                                        variant="outline-danger" 
                                                        size="sm"
                                                        onClick={() => handleDeleteClick(admin)}
                                                        style={{ fontSize: '12px', padding: '2px 8px', lineHeight: '1.4' }}
                                                    >
                                                        <FaTrash style={{ fontSize: '10px' }} className="me-1" /> Delete
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {filteredAdmins.length > 0 && (
                            <div className="d-flex justify-content-between align-items-center px-4 py-3 border-top">
                                <span className="text-muted small">
                                    Showing {paginationStart}–{paginationEnd} of {filteredAdmins.length} admins
                                </span>
                                <div className="d-flex align-items-center gap-1">
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(prev => prev - 1)}
                                        style={{
                                            borderColor: '#D1D5DB',
                                            color: currentPage === 1 ? '#9CA3AF' : '#374151',
                                            backgroundColor: currentPage === 1 ? '#F9FAFB' : 'transparent'
                                        }}
                                        onMouseEnter={(e) => { if (currentPage !== 1) e.currentTarget.style.backgroundColor = '#F3F4F6'; }}
                                        onMouseLeave={(e) => { if (currentPage !== 1) e.currentTarget.style.backgroundColor = 'transparent'; }}
                                    >
                                        Previous
                                    </Button>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                                        const isActive = page === currentPage;
                                        return (
                                            <Button
                                                key={page}
                                                variant={isActive ? 'primary' : 'outline-secondary'}
                                                size="sm"
                                                onClick={() => setCurrentPage(page)}
                                                style={!isActive ? {
                                                    borderColor: '#D1D5DB',
                                                    color: '#374151',
                                                    backgroundColor: 'transparent'
                                                } : {}}
                                                onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = '#F3F4F6'; }}
                                                onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'; }}
                                            >
                                                {page}
                                            </Button>
                                        );
                                    })}
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(prev => prev + 1)}
                                        style={{
                                            borderColor: '#D1D5DB',
                                            color: currentPage === totalPages ? '#9CA3AF' : '#374151',
                                            backgroundColor: currentPage === totalPages ? '#F9FAFB' : 'transparent'
                                        }}
                                        onMouseEnter={(e) => { if (currentPage !== totalPages) e.currentTarget.style.backgroundColor = '#F3F4F6'; }}
                                        onMouseLeave={(e) => { if (currentPage !== totalPages) e.currentTarget.style.backgroundColor = 'transparent'; }}
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                        </>
                    )}
                </div>
            </div>

            <Modal
                show={showAddModal}
                onHide={() => setShowAddModal(false)}
                size="lg"
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Add New Company Admin</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Admin Name</Form.Label>
                                    <Form.Control type="text" placeholder="Enter admin name" />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control type="email" placeholder="Enter email" />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Phone</Form.Label>
                                    <Form.Control type="text" placeholder="Enter phone number" />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Company</Form.Label>
                                    <Form.Select>
                                        <option>Tech Corp</option>
                                        <option>Innovate Inc</option>
                                        <option>Global Solutions</option>
                                        <option>Creative Minds</option>
                                        <option>Future Tech</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Role</Form.Label>
                                    <Form.Select>
                                        <option>Admin</option>
                                        <option>Super Admin</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Temporary Password</Form.Label>
                                    <Form.Control type="password" placeholder="Enter temporary password" />
                                </Form.Group>
                            </div>
                        </div>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                        Cancel
                    </Button>
                    <Button variant="primary">
                        Save Admin
                    </Button>
                </Modal.Footer>
            </Modal>

            <Modal
                show={showDeleteModal}
                onHide={handleDeleteCancel}
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Delete Company Admin</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Are you sure you want to delete this Company Admin?
                    {deleteTarget && (
                        <div className="mt-2 fw-bold">
                            {deleteTarget.name} ({deleteTarget.email})
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleDeleteCancel} disabled={deleting}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={handleDeleteConfirm} disabled={deleting}>
                        {deleting ? 'Deleting...' : 'Delete'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default CompanyAdminManagement;
