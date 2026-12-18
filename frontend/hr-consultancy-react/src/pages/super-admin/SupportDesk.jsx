import React, { useState, useEffect, useCallback } from 'react';
import { Badge, Button, Modal, Form, Pagination } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/useAuth';
import { apiUrl } from '../../config/api';

const SupportDesk = () => {
    const { getAuthToken } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showReplyModal, setShowReplyModal] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [replyMessage, setReplyMessage] = useState('');
    const [sendingReply, setSendingReply] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterPriority, setFilterPriority] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const PAGE_SIZE = 5;

    const fetchTickets = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const token = await getAuthToken();
            const params = new URLSearchParams();
            params.append('page', currentPage);
            params.append('page_size', PAGE_SIZE);
            if (searchQuery.trim()) params.append('search', searchQuery.trim());
            if (filterStatus !== 'all') params.append('status', filterStatus);
            if (filterPriority !== 'all') params.append('priority', filterPriority);
            const url = apiUrl(`/api/support-tickets/?${params.toString()}`);
            const response = await fetch(url, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });
            if (!response.ok) throw new Error(`Failed to fetch tickets (${response.status})`);
            const data = await response.json();
            if (data && data.results) {
                setTickets(data.results);
                setTotalCount(data.count || 0);
                setTotalPages(Math.ceil((data.count || 0) / PAGE_SIZE));
            } else {
                setTickets(Array.isArray(data) ? data : []);
                setTotalCount(Array.isArray(data) ? data.length : 0);
                setTotalPages(0);
            }
        } catch (err) {
            console.error('Support desk fetch error:', err);
            setError(err.message || 'Failed to load tickets.');
            setTickets([]);
        } finally {
            setLoading(false);
        }
    }, [getAuthToken, searchQuery, filterStatus, filterPriority, currentPage]);

    useEffect(() => {
        const timer = setTimeout(() => { fetchTickets(); }, 300);
        return () => clearTimeout(timer);
    }, [fetchTickets]);

    const goToPage = (page) => {
        if (page < 1 || page > totalPages || page === currentPage) return;
        setCurrentPage(page);
    };

    const handleFilterChange = (setter) => (value) => {
        setter(value);
        setCurrentPage(1);
    };

    const handleReplyTicket = (ticket) => {
        setSelectedTicket(ticket);
        setReplyMessage('');
        setShowReplyModal(true);
    };

    const handleSendReply = async () => {
        if (!replyMessage.trim()) {
            toast.warning('Please type a message to reply.');
            return;
        }
        if (!selectedTicket?.id) {
            toast.error('Ticket not found. Please try again.');
            return;
        }
        setSendingReply(true);
        try {
            const token = await getAuthToken();
            const response = await fetch(apiUrl(`/api/support-tickets/${selectedTicket.id}/reply/`), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ message: replyMessage.trim() })
            });
            if (!response.ok) throw new Error(`Failed to send reply (${response.status})`);
            toast.success('Reply sent successfully!');
            setShowReplyModal(false);
            setReplyMessage('');
            fetchTickets();
        } catch (err) {
            console.error('Reply error:', err);
            toast.error('Failed to send reply. Please try again.');
        } finally {
            setSendingReply(false);
        }
    };

    const handleStatusUpdate = async (ticketId, newStatus) => {
        setUpdatingStatus(true);
        try {
            const token = await getAuthToken();
            const response = await fetch(apiUrl(`/api/support-tickets/${ticketId}/update-status/`), {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ status: newStatus })
            });
            if (!response.ok) throw new Error(`Failed to update status (${response.status})`);
            toast.success(`Status updated to "${newStatus}"`);
            fetchTickets();
            if (selectedTicket && selectedTicket.id === ticketId) {
                setSelectedTicket(prev => ({ ...prev, status: newStatus }));
            }
        } catch (err) {
            console.error('Status update error:', err);
            toast.error('Failed to update status. Please try again.');
        } finally {
            setUpdatingStatus(false);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Open': return <Badge bg="danger">Open</Badge>;
            case 'In Progress': return <Badge bg="warning" text="dark">In Progress</Badge>;
            case 'Resolved': return <Badge bg="success">Resolved</Badge>;
            case 'Closed': return <Badge bg="secondary">Closed</Badge>;
            default: return <Badge bg="info">{status}</Badge>;
        }
    };

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'High': return <Badge bg="danger">High</Badge>;
            case 'Medium': return <Badge bg="warning" text="dark">Medium</Badge>;
            case 'Low': return <Badge bg="info">Low</Badge>;
            case 'Normal': return <Badge bg="info">Normal</Badge>;
            case 'Urgent': return <Badge bg="danger">Urgent</Badge>;
            default: return <Badge bg="info">{priority}</Badge>;
        }
    };

    const handleViewTicket = (ticket) => {
        setSelectedTicket(ticket);
        setShowViewModal(true);
    };

    const formatDate = (dateValue) => {
        if (!dateValue) return '-';
        const parsed = new Date(dateValue);
        if (Number.isNaN(parsed.getTime())) return String(dateValue);
        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, '0');
        const d = String(parsed.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Support Desk</h4>
                    <p className="text-muted small mb-0">Manage support tickets from all companies</p>
                </div>
            </div>

            <div className="card shadow-sm border-0 mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-4">
                            <Form.Control
                                type="text"
                                placeholder="Search ticket ID, subject, or company..."
                                value={searchQuery}
                                onChange={(e) => handleFilterChange(setSearchQuery)(e.target.value)}
                            />
                        </div>
                        <div className="col-md-3">
                            <Form.Select
                                value={filterStatus}
                                onChange={(e) => handleFilterChange(setFilterStatus)(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="Open">Open</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Closed">Closed</option>
                            </Form.Select>
                        </div>
                        <div className="col-md-3">
                            <Form.Select
                                value={filterPriority}
                                onChange={(e) => handleFilterChange(setFilterPriority)(e.target.value)}
                            >
                                <option value="all">All Priority</option>
                                <option value="High">High</option>
                                <option value="Medium">Medium</option>
                                <option value="Low">Low</option>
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
                                    <th className="ps-4">Ticket ID</th>
                                    <th>Subject</th>
                                    <th>Company</th>
                                    <th>Priority</th>
                                    <th>Status</th>
                                    <th>Raised On</th>
                                    <th className="pe-4 text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan={7} className="text-center py-4 text-muted">
                                            <i className="bi bi-hourglass-split me-2"></i>Loading tickets...
                                        </td>
                                    </tr>
                                )}
                                {!loading && error && (
                                    <tr>
                                        <td colSpan={7} className="text-center py-4 text-danger">
                                            <i className="bi bi-exclamation-triangle me-2"></i>{error}
                                        </td>
                                    </tr>
                                )}
                                {!loading && !error && tickets.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="text-center py-4 text-muted">
                                            <i className="bi bi-inbox me-2"></i>No support tickets found.
                                        </td>
                                    </tr>
                                )}
                                {!loading && !error && tickets.map(ticket => (
                                    <tr key={ticket.id}>
                                        <td className="ps-4 fw-bold">{`TKT-${ticket.id}`}</td>
                                        <td>
                                            <div className="fw-bold">{ticket.subject || ticket.category || 'No Subject'}</div>
                                            <div className="text-muted small">Raised by {ticket.full_name}</div>
                                        </td>
                                        <td>{ticket.organization_name || 'Unknown'}</td>
                                        <td>{getPriorityBadge(ticket.priority)}</td>
                                        <td>{getStatusBadge(ticket.status)}</td>
                                        <td><span className="text-muted small">{formatDate(ticket.created_at)}</span></td>
                                        <td className="pe-4 text-end">
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="me-1"
                                                onClick={() => handleViewTicket(ticket)}
                                            >
                                                <i className="bi bi-eye"></i>
                                            </Button>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={() => handleReplyTicket(ticket)}
                                            >
                                                <i className="bi bi-reply-fill me-1"></i> Reply
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {!loading && totalCount > 0 && (
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-center mt-3 gap-2">
                    <span className="text-muted small">
                        Showing {((currentPage - 1) * PAGE_SIZE) + 1} to {Math.min(currentPage * PAGE_SIZE, totalCount)} of {totalCount} tickets
                    </span>
                    {totalPages > 1 && (
                        <Pagination className="mb-0">
                            <Pagination.Prev
                                disabled={currentPage === 1}
                                onClick={() => goToPage(currentPage - 1)}
                            />
                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .filter(page => {
                                    if (totalPages <= 7) return true;
                                    if (page === 1 || page === totalPages) return true;
                                    if (Math.abs(page - currentPage) <= 1) return true;
                                    return false;
                                })
                                .reduce((acc, page, idx, arr) => {
                                    if (idx > 0 && page - arr[idx - 1] > 1) {
                                        acc.push('...');
                                    }
                                    acc.push(page);
                                    return acc;
                                }, [])
                                .map((item, idx) =>
                                    item === '...' ? (
                                        <Pagination.Ellipsis key={`ellipsis-${idx}`} disabled />
                                    ) : (
                                        <Pagination.Item
                                            key={item}
                                            active={item === currentPage}
                                            onClick={() => goToPage(item)}
                                        >
                                            {item}
                                        </Pagination.Item>
                                    )
                                )}
                            <Pagination.Next
                                disabled={currentPage === totalPages}
                                onClick={() => goToPage(currentPage + 1)}
                            />
                        </Pagination>
                    )}
                </div>
            )}

            <Modal
                show={showViewModal}
                onHide={() => setShowViewModal(false)}
                size="lg"
                centered
            >
                {selectedTicket && (
                    <>
                        <Modal.Header closeButton className="d-flex align-items-start justify-content-between">
                            <div>
                                <Modal.Title>{selectedTicket.subject || selectedTicket.category || 'No Subject'}</Modal.Title>
                                <div className="d-flex gap-2 mt-1">
                                    <span className="fw-bold text-muted small">{`TKT-${selectedTicket.id}`}</span>
                                    {getStatusBadge(selectedTicket.status)}
                                    {getPriorityBadge(selectedTicket.priority)}
                                </div>
                            </div>
                        </Modal.Header>
                        <Modal.Body>
                            <div className="mb-3">
                                <div className="text-muted small mb-1">Company</div>
                                <div className="fw-bold">{selectedTicket.organization_name || 'Unknown'}</div>
                            </div>
                            <div className="mb-3">
                                <div className="text-muted small mb-1">Raised By</div>
                                <div>{selectedTicket.full_name} ({selectedTicket.email})</div>
                            </div>
                            <div className="mb-3">
                                <div className="text-muted small mb-1">Category</div>
                                <div>{selectedTicket.category}</div>
                            </div>
                            <div className="mb-3">
                                <div className="text-muted small mb-1">Raised On</div>
                                <div>{formatDate(selectedTicket.created_at)}</div>
                            </div>
                            <div className="mb-3">
                                <div className="text-muted small mb-1">Description</div>
                                <div className="p-3 bg-light rounded text-dark">{selectedTicket.message}</div>
                            </div>

                            {selectedTicket.replies && selectedTicket.replies.length > 0 && (
                                <div className="mb-3">
                                    <div className="text-muted small mb-1 fw-bold">Conversation</div>
                                    {selectedTicket.replies.map((reply, index) => (
                                        <div key={reply.id || index} className={`p-3 rounded mb-2 ${reply.sender_role === 'super_admin' ? 'bg-primary bg-opacity-10 border-start border-primary border-3' : 'bg-light'}`}>
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <span className="fw-bold">{reply.sender_name}</span>
                                                <span className="text-muted small">{formatDate(reply.created_at)}</span>
                                            </div>
                                            <div>{reply.message}</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {selectedTicket.admin_reply && (!selectedTicket.replies || selectedTicket.replies.length === 0) && (
                                <div className="mb-3">
                                    <div className="text-muted small mb-1 fw-bold">Admin Reply</div>
                                    <div className="p-3 bg-primary bg-opacity-10 rounded text-dark border-start border-primary border-3">
                                        <div className="fw-bold mb-1">Super Admin</div>
                                        <div>{selectedTicket.admin_reply}</div>
                                    </div>
                                </div>
                            )}

                            <div>
                                <div className="text-muted small mb-1">Last Updated</div>
                                <div>{formatDate(selectedTicket.updated_at || selectedTicket.created_at)}</div>
                            </div>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                                Close
                            </Button>
                            <div className="d-flex gap-2">
                                {selectedTicket.status !== 'In Progress' && selectedTicket.status !== 'Resolved' && selectedTicket.status !== 'Closed' && (
                                    <Button
                                        variant="warning"
                                        disabled={updatingStatus}
                                        onClick={() => handleStatusUpdate(selectedTicket.id, 'In Progress')}
                                    >
                                        {updatingStatus ? 'Updating...' : 'Mark In Progress'}
                                    </Button>
                                )}
                                {selectedTicket.status !== 'Resolved' && selectedTicket.status !== 'Closed' && (
                                    <Button
                                        variant="success"
                                        disabled={updatingStatus}
                                        onClick={() => handleStatusUpdate(selectedTicket.id, 'Resolved')}
                                    >
                                        {updatingStatus ? 'Updating...' : 'Mark Resolved'}
                                    </Button>
                                )}
                                {selectedTicket.status !== 'Closed' && selectedTicket.status === 'Resolved' && (
                                    <Button
                                        variant="secondary"
                                        disabled={updatingStatus}
                                        onClick={() => handleStatusUpdate(selectedTicket.id, 'Closed')}
                                    >
                                        {updatingStatus ? 'Updating...' : 'Close Ticket'}
                                    </Button>
                                )}
                            </div>
                        </Modal.Footer>
                    </>
                )}
            </Modal>

            <Modal
                show={showReplyModal}
                onHide={() => setShowReplyModal(false)}
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Reply to TKT-{selectedTicket?.id}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="mb-3">
                        <label className="small text-muted fw-bold">To:</label>
                        <div className="form-control-plaintext py-0 fw-bold">{selectedTicket?.full_name} &lt;{selectedTicket?.email}&gt;</div>
                    </div>
                    <Form.Group>
                        <Form.Label className="small text-muted fw-bold">Your Message</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={5}
                            placeholder="Type your reply here..."
                            value={replyMessage}
                            onChange={(e) => setReplyMessage(e.target.value)}
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowReplyModal(false)} disabled={sendingReply}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleSendReply} disabled={sendingReply}>
                        <i className="bi bi-send-fill me-2"></i> {sendingReply ? 'Sending...' : 'Send'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default SupportDesk;
