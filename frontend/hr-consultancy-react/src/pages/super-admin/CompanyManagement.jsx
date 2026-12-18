import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, Modal, Form, Spinner } from 'react-bootstrap';
import { FaEdit } from 'react-icons/fa';
import { useAuth } from '../../context/useAuth';
import axios from 'axios';
import { toast } from 'react-toastify';

const CompanyManagement = () => {
    const [searchParams] = useSearchParams();
    const urlStatus = searchParams.get('status');
    const [showAddModal, setShowAddModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState(urlStatus || 'all');
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;
    const { getAuthToken } = useAuth();

    const [newCompany, setNewCompany] = useState({
        name: '',
        email: '',
        phone: '',
        plan: 'Basic',
        adminName: '',
        adminEmail: '',
        adminPassword: ''
    });
    const [submitting, setSubmitting] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editCompanyId, setEditCompanyId] = useState(null);

    const [showEditModal, setShowEditModal] = useState(false);
    const [editCompany, setEditCompany] = useState(null);
    const [editFormData, setEditFormData] = useState({
        name: '',
        email: '',
        phone: '',
        address: '',
        plan: 'Basic',
        status: 'Pending'
    });
    const [editSubmitting, setEditSubmitting] = useState(false);

    const [showViewModal, setShowViewModal] = useState(false);
    const [viewCompany, setViewCompany] = useState(null);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, filterStatus]);

    // Sync the status filter with the `status` query parameter (e.g. from dashboard cards)
    useEffect(() => {
        if (urlStatus) {
            setFilterStatus(urlStatus);
        }
    }, [urlStatus]);

    const fetchCompanies = useCallback(async () => {
        setLoading(true);
        try {
            const token = await getAuthToken();
            const response = await axios.get('/api/organizations/', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            // Handle paginated API responses where data is in `results` property, or default to an empty array
            const data = Array.isArray(response.data) ? response.data : response.data.results || [];
            const transformed = Array.isArray(data) ? data.map(org => ({
                id: org.id,
                name: org.name,
                email: org.email,
                phone: org.mobile || 'N/A',
                employees: org.employee_count || 0,
                admin: org.admin_name || 'N/A',
                status: org.status || 'Pending',
                plan: org.plan || 'Basic',
                joinDate: org.created_at || new Date().toISOString()
            })) : [];
            setCompanies(transformed);
        } catch (error) {
            console.error('Error fetching companies:', error);
            // Show more specific error message from backend if available
            const errorMessage = error.response?.data?.detail || 'Failed to load companies. Please try again.';
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    }, [getAuthToken]);

    useEffect(() => {
        fetchCompanies();
    }, [fetchCompanies]);

    const handleNewCompanyChange = (e) => {
        const { name, value } = e.target;
        setNewCompany(prev => ({ ...prev, [name]: value }));
    };

    const handleCloseAddModal = () => {
        setShowAddModal(false);
        setIsEditMode(false);
        setEditCompanyId(null);
        setNewCompany({
            name: '',
            email: '',
            phone: '',
            plan: 'Basic',
            adminName: '',
            adminEmail: '',
            adminPassword: ''
        });
    };

    const handleEditOpen = (company) => {
        setEditCompany(company);
        setEditFormData({
            name: company.name || '',
            email: company.email || '',
            phone: company.phone === 'N/A' ? '' : company.phone,
            address: company.address || '',
            plan: company.plan || 'Basic',
            status: company.status || 'Pending'
        });
        setShowEditModal(true);
    };

    const handleEditClose = () => {
        setShowEditModal(false);
        setEditCompany(null);
        setEditFormData({ name: '', email: '', phone: '', address: '', plan: 'Basic', status: 'Pending' });
    };

    const handleViewOpen = (company) => {
        setViewCompany(company);
        setShowViewModal(true);
    };

    const handleViewClose = () => {
        setShowViewModal(false);
        setViewCompany(null);
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEditSubmit = useCallback(async (e) => {
        e.preventDefault();
        if (!editCompany) return;
        setEditSubmitting(true);
        try {
            const token = await getAuthToken();
            const payload = {
                name: editFormData.name,
                email: editFormData.email,
                mobile: editFormData.phone,
                address: editFormData.address,
                plan: editFormData.plan,
                status: editFormData.status
            };
            await axios.patch(`/api/organizations/${editCompany.id}/`, payload, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            toast.success('Company updated successfully.');
            handleEditClose();
            fetchCompanies();
        } catch (error) {
            console.error('Error updating company:', error);
            const errorData = error.response?.data;
            let errorMessage = 'Failed to update company. Please try again.';
            if (typeof errorData === 'object' && errorData !== null) {
                errorMessage = Object.values(errorData).flat().join(' ');
            } else if (errorData) {
                errorMessage = errorData;
            }
            toast.error(errorMessage);
        } finally {
            setEditSubmitting(false);
        }
    }, [getAuthToken, fetchCompanies, editCompany, editFormData]);

    const handleSubmitCompany = useCallback(async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const token = await getAuthToken();

            if (isEditMode && editCompanyId) {
                const payload = {
                    name: newCompany.name,
                    email: newCompany.email,
                    mobile: newCompany.phone,
                };
                await axios.patch(`/api/organizations/${editCompanyId}/`, payload, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                toast.success('Company updated successfully.');
            } else {
                const payload = {
                    companyName: newCompany.name,
                    businessType: 'Consultancy',
                    email: newCompany.email,
                    mobileNumber: newCompany.phone,
                    companyAddress: '',
                    adminName: newCompany.adminName,
                    password: newCompany.adminPassword
                };
                await axios.post('/api/register/', payload, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                toast.success('Company added successfully and is pending approval.');
            }

            handleCloseAddModal();
            fetchCompanies();
        } catch (error) {
            console.error('Error saving company:', error);
            const errorData = error.response?.data;
            let errorMessage = 'Failed to save company. Please check the details and try again.';
            if (typeof errorData === 'object' && errorData !== null) { errorMessage = Object.values(errorData).flat().join(' '); } else if (errorData) { errorMessage = errorData; }
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    }, [getAuthToken, fetchCompanies, newCompany, isEditMode, editCompanyId]);

    const filteredCompanies = companies.filter(company => {
        const matchesSearch = 
            company.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            company.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            company.admin.toLowerCase().includes(searchQuery.toLowerCase());
        
        const matchesStatus = filterStatus === 'all' || company.status === filterStatus;
        
        return matchesSearch && matchesStatus;
    });

    // Pagination logic
    const indexOfLastCompany = currentPage * itemsPerPage;
    const indexOfFirstCompany = indexOfLastCompany - itemsPerPage;
    const currentCompanies = filteredCompanies.slice(indexOfFirstCompany, indexOfLastCompany);
    const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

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

    const getPlanBadge = (plan) => {
        switch(plan) {
            case 'Basic':
                return <Badge bg="info">Basic</Badge>;
            case 'Pro':
                return <Badge bg="primary">Pro</Badge>;
            case 'Premium':
                return <Badge bg="warning">Premium</Badge>;
            case 'Enterprise':
                return <Badge bg="success">Enterprise</Badge>;
            default:
                return <Badge bg="info">{plan}</Badge>;
        }
    };

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Company Management</h4>
                    <p className="text-muted small mb-0">Manage all registered companies on the platform</p>
                </div>
                <Button variant="primary" onClick={() => setShowAddModal(true)}>
                    <i className="bi bi-plus-lg me-1"></i> Add Company
                </Button>
            </div>

            <div className="card shadow-sm border-0 mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-6">
                            <Form.Control
                                type="text"
                                placeholder="Search company name, email, or admin..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="col-md-4">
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
                    <div className="table-responsive">
                        <table className="table table-hover mb-0">
                            <thead className="bg-light">
                                <tr>
                                    <th className="ps-4">Company</th>
                                    <th>Contact</th>
                                    <th>Employees</th>
                                    <th>Admin</th>
                                    <th>Plan</th>
                                    <th>Status</th>
                                    <th>Join Date</th>
                                    <th className="pe-4 text-end" style={{ width: '120px' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="8" className="text-center py-4">
                                            <Spinner animation="border" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </Spinner>
                                            <div className="mt-2 text-muted">Loading companies...</div>
                                        </td>
                                    </tr>) 
                                : currentCompanies.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="text-center py-4 text-muted">
                                            {companies.length === 0 ? "No companies found." : "No companies match your search."}
                                        </td>
                                    </tr>) 
                                : (currentCompanies.map(company => (
                                    <tr key={company.id}>
                                        <td className="ps-4">
                                            <div className="fw-bold">{company.name}</div>
                                            <div className="text-muted small">{company.email}</div>
                                        </td>
                                        <td>{company.phone}</td>
                                        <td><Badge bg="info">{company.employees}</Badge></td>
                                        <td>{company.admin}</td>
                                        <td>{getPlanBadge(company.plan)}</td>
                                        <td>{getStatusBadge(company.status)}</td>
                                        <td>{new Date(company.joinDate).toLocaleDateString()}</td>
                                        <td className="pe-4 text-end">
                                            <Button variant="outline-primary" size="sm" className="me-1" onClick={() => handleViewOpen(company)}>
                                                <i className="bi bi-eye"></i>
                                            </Button>
                                            <Button
                                                variant="warning"
                                                size="sm"
                                                className="me-1"
                                                onClick={() => handleEditOpen(company)}
                                            >
                                                <FaEdit />
                                            </Button>

                                        </td>
                                    </tr>
                                )))}
                            </tbody>
                        </table>
                    </div>
                    {totalPages > 1 && (
                        <div className="card-footer bg-white border-0 d-flex justify-content-between align-items-center">
                            <div className="small text-muted">
                                Showing {indexOfFirstCompany + 1} to {Math.min(indexOfLastCompany, filteredCompanies.length)} of {filteredCompanies.length} companies
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <Button variant="outline-secondary" size="sm" onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="text-dark">
                                    <i className="bi bi-arrow-left"></i> Previous
                                </Button>
                                <span className="text-muted small">Page {currentPage} of {totalPages}</span>
                                <Button variant="outline-secondary" size="sm" onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="text-dark">
                                    Next <i className="bi bi-arrow-right"></i>
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Modal
                show={showAddModal}
                onHide={handleCloseAddModal}
                size="lg"
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>{isEditMode ? 'Edit Company' : 'Add New Company'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmitCompany}>
                    <Modal.Body>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Company Name</Form.Label>
                                    <Form.Control type="text" name="name" value={newCompany.name} onChange={handleNewCompanyChange} placeholder="Enter company name" required />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Company Email</Form.Label>
                                    <Form.Control type="email" name="email" value={newCompany.email} onChange={handleNewCompanyChange} placeholder="Enter company email" required />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Phone</Form.Label>
                                    <Form.Control type="text" name="phone" value={newCompany.phone} onChange={handleNewCompanyChange} placeholder="Enter phone number" />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Plan</Form.Label>
                                    <Form.Select name="plan" value={newCompany.plan} onChange={handleNewCompanyChange}>
                                        <option value="Basic">Basic</option>
                                        <option value="Pro">Pro</option>
                                        <option value="Premium">Premium</option>
                                        <option value="Enterprise">Enterprise</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Admin Name</Form.Label>
                                    <Form.Control type="text" name="adminName" value={newCompany.adminName} onChange={handleNewCompanyChange} placeholder="Enter admin name" required />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Admin Email</Form.Label>
                                    <Form.Control type="email" name="adminEmail" value={newCompany.adminEmail} onChange={handleNewCompanyChange} placeholder="Enter admin email" required />
                                </Form.Group>
                            </div>
                            <div className="col-md-12">
                                <Form.Group>
                                    <Form.Label>Admin Password</Form.Label>
                                    <Form.Control type="password" name="adminPassword" value={newCompany.adminPassword} onChange={handleNewCompanyChange} placeholder="Create a temporary password for the admin" required />
                                </Form.Group>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseAddModal} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit" disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
                                    <span className="ms-2">Saving...</span>
                                </>
                            ) : (
                                'Save Company'
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <Modal
                show={showEditModal}
                onHide={handleEditClose}
                size="lg"
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Edit Company</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleEditSubmit}>
                    <Modal.Body>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Company Name</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="name"
                                        value={editFormData.name}
                                        onChange={handleEditChange}
                                        placeholder="Enter company name"
                                        required
                                    />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control
                                        type="email"
                                        name="email"
                                        value={editFormData.email}
                                        onChange={handleEditChange}
                                        placeholder="Enter company email"
                                        required
                                    />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Phone Number</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="phone"
                                        value={editFormData.phone}
                                        onChange={handleEditChange}
                                        placeholder="Enter phone number"
                                    />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Plan</Form.Label>
                                    <Form.Select
                                        name="plan"
                                        value={editFormData.plan}
                                        onChange={handleEditChange}
                                    >
                                        <option value="Basic">Basic</option>
                                        <option value="Pro">Pro</option>
                                        <option value="Premium">Premium</option>
                                        <option value="Enterprise">Enterprise</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-12">
                                <Form.Group>
                                    <Form.Label>Company Address</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="address"
                                        value={editFormData.address}
                                        onChange={handleEditChange}
                                        placeholder="Enter company address"
                                    />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        name="status"
                                        value={editFormData.status}
                                        onChange={handleEditChange}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                        <option value="Pending">Pending</option>
                                    </Form.Select>
                                </Form.Group>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleEditClose} disabled={editSubmitting}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit" disabled={editSubmitting}>
                            {editSubmitting ? (
                                <>
                                    <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
                                    <span className="ms-2">Saving...</span>
                                </>
                            ) : (
                                'Save Changes'
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <Modal
                show={showViewModal}
                onHide={handleViewClose}
                size="lg"
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Company Details</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {viewCompany && (
                        <div className="row g-3">
                            <div className="col-md-6">
                                <div className="text-muted small">Company Name</div>
                                <div className="fw-bold">{viewCompany.name}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Email</div>
                                <div className="fw-bold">{viewCompany.email}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Phone</div>
                                <div className="fw-bold">{viewCompany.phone}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Employees</div>
                                <div><Badge bg="info">{viewCompany.employees}</Badge></div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Admin</div>
                                <div className="fw-bold">{viewCompany.admin}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Plan</div>
                                <div>{getPlanBadge(viewCompany.plan)}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Status</div>
                                <div>{getStatusBadge(viewCompany.status)}</div>
                            </div>
                            <div className="col-md-6">
                                <div className="text-muted small">Join Date</div>
                                <div className="fw-bold">{new Date(viewCompany.joinDate).toLocaleDateString()}</div>
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleViewClose}>
                        Close
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default CompanyManagement;
