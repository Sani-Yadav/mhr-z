import React, { useState, useEffect, useCallback } from 'react';
import { Badge, Button, Modal, Form, Spinner, Alert } from 'react-bootstrap';
import { useAuth } from '../../context/useAuth';
import { apiUrl } from '../../config/api';

const Notifications = () => {
    const { getAuthToken } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [actionLoading, setActionLoading] = useState(false);

    const [showComposeModal, setShowComposeModal] = useState(false);
    const [sending, setSending] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', variant: 'success' });
    const [companies, setCompanies] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        message: '',
        notification_type: 'Info',
        recipient_type: 'All Companies',
        company: '',
    });
    const [formErrors, setFormErrors] = useState({});

    const buildHeaders = useCallback(async () => {
        const token = await getAuthToken();
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        };
    }, [getAuthToken]);

    const fetchNotifications = useCallback(async (page = 1, typeFilter = 'all', search = '', unread = '') => {
        setLoading(true);
        setError('');
        try {
            const headers = await buildHeaders();
            const params = new URLSearchParams();
            params.append('page', page);
            if (typeFilter !== 'all') params.append('type', typeFilter);
            if (search) params.append('search', search);
            if (unread === 'true') params.append('unread', 'true');

            const url = apiUrl(`/api/super-admin/notifications/?${params.toString()}`);
            const response = await fetch(url, { headers });

            if (!response.ok) throw new Error('Failed to fetch notifications');

            const data = await response.json();
            setNotifications(data.results || []);
            setTotalPages(Math.ceil((data.count || 0) / 10));
            setTotalCount(data.count || 0);
        } catch (err) {
            setError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    }, [buildHeaders]);

    const fetchCompanies = useCallback(async () => {
        try {
            const headers = await buildHeaders();
            const response = await fetch(apiUrl('/api/organizations/'), { headers });
            if (response.ok) {
                const data = await response.json();
                const orgs = data.results || data || [];
                setCompanies(Array.isArray(orgs) ? orgs : []);
            }
        } catch (err) {
            console.error('Failed to fetch companies:', err);
        }
    }, [buildHeaders]);

    useEffect(() => {
        fetchNotifications(currentPage, filterType, searchTerm);
    }, [currentPage, filterType, searchTerm, fetchNotifications]);

    useEffect(() => {
        if (showComposeModal) {
            fetchCompanies();
        }
    }, [showComposeModal, fetchCompanies]);

    const showToast = (message, variant = 'success') => {
        setToast({ show: true, message, variant });
        setTimeout(() => setToast({ show: false, message: '', variant: 'success' }), 3000);
    };

    const handleMarkRead = async (id) => {
        try {
            const headers = await buildHeaders();
            await fetch(apiUrl(`/api/super-admin/notifications/${id}/read/`), {
                method: 'PATCH',
                headers,
            });
            setNotifications(prev =>
                prev.map(n => n.id === id ? { ...n, is_read: true } : n)
            );
        } catch {
            showToast('Failed to mark as read', 'danger');
        }
    };

    const handleMarkAllRead = async () => {
        setActionLoading(true);
        try {
            const headers = await buildHeaders();
            await fetch(apiUrl('/api/super-admin/notifications/mark-all-read/'), {
                method: 'POST',
                headers,
            });
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            showToast('All notifications marked as read');
        } catch {
            showToast('Failed to mark all as read', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteAll = async () => {
        if (!window.confirm('Are you sure you want to delete all notifications?')) return;
        setActionLoading(true);
        try {
            const headers = await buildHeaders();
            await fetch(apiUrl('/api/super-admin/notifications/delete-all/'), {
                method: 'DELETE',
                headers,
            });
            setNotifications([]);
            setTotalCount(0);
            setTotalPages(1);
            showToast('All notifications deleted');
        } catch {
            showToast('Failed to delete all notifications', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setCurrentPage(1);
        fetchNotifications(1, filterType, searchTerm);
    };

    const handleFilterChange = (value) => {
        setFilterType(value);
        setCurrentPage(1);
        const unread = value === 'unread' ? 'true' : '';
        const type = value === 'unread' ? 'all' : value;
        fetchNotifications(1, type, searchTerm, unread);
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.title.trim()) errors.title = 'Title is required';
        if (!formData.message.trim()) errors.message = 'Message is required';
        if (!formData.recipient_type) errors.recipient_type = 'Recipient is required';
        if (!formData.notification_type) errors.notification_type = 'Type is required';
        if (formData.recipient_type === 'Single Company' && !formData.company) {
            errors.company = 'Please select a company';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSendNotification = async () => {
        if (!validateForm()) return;
        setSending(true);
        try {
            const headers = await buildHeaders();
            const payload = {
                title: formData.title.trim(),
                message: formData.message.trim(),
                notification_type: formData.notification_type,
                recipient_type: formData.recipient_type,
                company: formData.recipient_type === 'Single Company' ? formData.company : null,
            };

            const response = await fetch(apiUrl('/api/super-admin/notifications/'), {
                method: 'POST',
                headers,
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || 'Failed to send notification');
            }

            setShowComposeModal(false);
            setFormData({ title: '', message: '', notification_type: 'Info', recipient_type: 'All Companies', company: '' });
            setFormErrors({});
            showToast('Notification sent successfully!');
            fetchNotifications(currentPage, filterType, searchTerm);
        } catch (err) {
            showToast(err.message || 'Failed to send notification', 'danger');
        } finally {
            setSending(false);
        }
    };

    const getTypeBadge = (type) => {
        switch (type) {
            case 'Info':
                return <Badge bg="info">Info</Badge>;
            case 'Warning':
                return <Badge bg="warning" text="dark">Warning</Badge>;
            case 'Success':
                return <Badge bg="success">Success</Badge>;
            case 'Error':
                return <Badge bg="danger">Error</Badge>;
            default:
                return <Badge bg="secondary">{type}</Badge>;
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'Info': return 'bi-info-circle';
            case 'Warning': return 'bi-exclamation-triangle';
            case 'Success': return 'bi-check-circle';
            case 'Error': return 'bi-x-circle';
            default: return 'bi-bell';
        }
    };

    const getIconColor = (type) => {
        switch (type) {
            case 'Info': return 'text-primary';
            case 'Warning': return 'text-warning';
            case 'Success': return 'text-success';
            case 'Error': return 'text-danger';
            default: return 'text-secondary';
        }
    };

    const formatDate = (isoStr) => {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' +
               d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="animate-entry">
            {toast.show && (
                <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
                    <Alert variant={toast.variant} onClose={() => setToast({ ...toast, show: false })} dismissible>
                        {toast.message}
                    </Alert>
                </div>
            )}

            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Notifications</h4>
                    <p className="text-muted small mb-0">Manage and send platform notifications</p>
                </div>
                <Button variant="primary" onClick={() => setShowComposeModal(true)}>
                    <i className="bi bi-send me-1"></i> Send Notification
                </Button>
            </div>

            <div className="card shadow-sm border-0 mb-4">
                <div className="card-body">
                    <div className="row g-3 align-items-center">
                        <div className="col-md-3">
                            <Form.Select
                                value={filterType}
                                onChange={(e) => handleFilterChange(e.target.value)}
                            >
                                <option value="all">All Notifications</option>
                                <option value="unread">Unread</option>
                                <option value="Info">Info</option>
                                <option value="Warning">Warning</option>
                                <option value="Success">Success</option>
                                <option value="Error">Error</option>
                            </Form.Select>
                        </div>
                        <div className="col-md-4">
                            <form onSubmit={handleSearch}>
                                <div className="input-group">
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Search notifications..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    <Button variant="outline-secondary" type="submit">
                                        <i className="bi bi-search"></i>
                                    </Button>
                                </div>
                            </form>
                        </div>
                        <div className="col-md-5 d-flex justify-content-md-end gap-2">
                            <span className="text-muted small align-self-center me-2">{totalCount} notification(s)</span>
                            <Button variant="outline-secondary" size="sm" className="text-dark" onClick={handleMarkAllRead} disabled={actionLoading}>
                                {actionLoading ? <Spinner animation="border" size="sm" /> : 'Mark All Read'}
                            </Button>
                            <Button variant="outline-danger" size="sm" onClick={handleDeleteAll} disabled={actionLoading}>
                                {actionLoading ? <Spinner animation="border" size="sm" /> : 'Delete All'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card shadow-sm border-0">
                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="text-muted mt-2">Loading notifications...</p>
                        </div>
                    ) : error ? (
                        <div className="text-center py-5">
                            <i className="bi bi-exclamation-triangle text-danger fs-1"></i>
                            <p className="text-danger mt-2">{error}</p>
                            <Button variant="outline-primary" size="sm" onClick={() => fetchNotifications(currentPage, filterType, searchTerm)}>
                                Retry
                            </Button>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-bell text-muted fs-1"></i>
                            <p className="text-muted mt-2">No notifications found</p>
                        </div>
                    ) : (
                        <>
                            <div className="list-group list-group-flush">
                                {notifications.map(notification => (
                                    <div
                                        key={notification.id}
                                        className={`list-group-item border-0 px-4 py-3 ${!notification.is_read ? 'bg-light bg-opacity-50' : ''}`}
                                        style={{ cursor: !notification.is_read ? 'pointer' : 'default' }}
                                        onClick={() => !notification.is_read && handleMarkRead(notification.id)}
                                    >
                                        <div className="d-flex align-items-start gap-3">
                                            <div className={`icon-box ${getIconColor(notification.notification_type)} fs-4`}>
                                                <i className={`bi ${getIcon(notification.notification_type)}`}></i>
                                            </div>
                                            <div className="flex-grow-1">
                                                <div className="d-flex justify-content-between align-items-start">
                                                    <div>
                                                        <div className="fw-bold d-flex align-items-center gap-2">
                                                            {notification.title}
                                                            {!notification.is_read && <span className="badge bg-primary rounded-circle p-1" style={{ width: '8px', height: '8px' }}></span>}
                                                        </div>
                                                        <div className="text-muted small">{notification.message}</div>
                                                        {notification.recipient_type === 'Single Company' && notification.company_name && (
                                                            <div className="text-muted small mt-1">
                                                                <i className="bi bi-building me-1"></i>{notification.company_name}
                                                            </div>
                                                        )}
                                                        {notification.recipient_type === 'All Companies' && (
                                                            <div className="text-muted small mt-1">
                                                                <i className="bi bi-globe me-1"></i>All Companies
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="text-end">
                                                        <div className="text-muted small mb-1">{formatDate(notification.created_at)}</div>
                                                        <div className="d-flex gap-1 justify-content-end">
                                                            {getTypeBadge(notification.notification_type)}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <div className="d-flex justify-content-center py-3">
                                    <nav>
                                        <ul className="pagination mb-0">
                                            <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                <button className="page-link" onClick={() => setCurrentPage(p => p - 1)}>Previous</button>
                                            </li>
                                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                                <li key={page} className={`page-item ${currentPage === page ? 'active' : ''}`}>
                                                    <button className="page-link" onClick={() => setCurrentPage(page)}>{page}</button>
                                                </li>
                                            ))}
                                            <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                <button className="page-link" onClick={() => setCurrentPage(p => p + 1)}>Next</button>
                                            </li>
                                        </ul>
                                    </nav>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <Modal
                show={showComposeModal}
                onHide={() => { setShowComposeModal(false); setFormErrors({}); }}
                size="lg"
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Send Notification</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Recipients <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={formData.recipient_type}
                                onChange={(e) => setFormData({ ...formData, recipient_type: e.target.value, company: '' })}
                                isInvalid={!!formErrors.recipient_type}
                            >
                                <option value="All Companies">All Companies</option>
                                <option value="Single Company">Single Company</option>
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">{formErrors.recipient_type}</Form.Control.Feedback>
                        </Form.Group>

                        {formData.recipient_type === 'Single Company' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Select Company <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                    isInvalid={!!formErrors.company}
                                >
                                    <option value="">-- Select Company --</option>
                                    {companies.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">{formErrors.company}</Form.Control.Feedback>
                            </Form.Group>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter notification title"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                isInvalid={!!formErrors.title}
                            />
                            <Form.Control.Feedback type="invalid">{formErrors.title}</Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Message <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={4}
                                placeholder="Enter notification message"
                                value={formData.message}
                                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                isInvalid={!!formErrors.message}
                            />
                            <Form.Control.Feedback type="invalid">{formErrors.message}</Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Type <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={formData.notification_type}
                                onChange={(e) => setFormData({ ...formData, notification_type: e.target.value })}
                                isInvalid={!!formErrors.notification_type}
                            >
                                <option value="Info">Info</option>
                                <option value="Success">Success</option>
                                <option value="Warning">Warning</option>
                                <option value="Error">Error</option>
                            </Form.Select>
                            <Form.Control.Feedback type="invalid">{formErrors.notification_type}</Form.Control.Feedback>
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => { setShowComposeModal(false); setFormErrors({}); }}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleSendNotification} disabled={sending}>
                        {sending ? <><Spinner animation="border" size="sm" className="me-1" /> Sending...</> : 'Send Notification'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default Notifications;
