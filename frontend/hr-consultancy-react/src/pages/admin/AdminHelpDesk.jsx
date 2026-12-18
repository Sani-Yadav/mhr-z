import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Modal, Button, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/useAuth';
import { apiUrl } from '../../config/api';
import '../../assets/css/AdminHelpDesk.css';

const AdminHelpDesk = () => {
    const { user, getAuthToken } = useAuth();
    const TICKETS_PER_PAGE = 5;
    // --- HELP DESK & REPLY STATE ---
    const [replyModal, setReplyModal] = useState({ show: false, ticket: null });
    const [replyMessage, setReplyMessage] = useState('');
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [replying, setReplying] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    const openCount = useMemo(
        () => tickets.filter((ticket) => (ticket.status || '').toLowerCase() !== 'resolved').length,
        [tickets]
    );

    const totalPages = useMemo(
        () => Math.max(1, Math.ceil(tickets.length / TICKETS_PER_PAGE)),
        [tickets.length]
    );

    const paginatedTickets = useMemo(() => {
        const startIndex = (currentPage - 1) * TICKETS_PER_PAGE;
        return tickets.slice(startIndex, startIndex + TICKETS_PER_PAGE);
    }, [currentPage, tickets]);

    useEffect(() => {
        const fetchTickets = async () => {
            setLoading(true);
            try {
                const orgId = user?.organizationId;
                const token = await getAuthToken();
                const query = orgId ? `?organization=${orgId}` : '';
                const response = await fetch(apiUrl(`/api/support-tickets/${query}`), {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });

                if (!response.ok) {
                    throw new Error(`Failed to fetch tickets (${response.status})`);
                }

                const data = await response.json();
                setTickets(Array.isArray(data) ? data : []);
                setCurrentPage(1);
            } catch (error) {
                console.error('Help desk fetch error:', error);
                toast.error('Failed to load help desk tickets.');
                setTickets([]);
            } finally {
                setLoading(false);
            }
        };

        fetchTickets();
    }, [getAuthToken, user?.organizationId]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // Function to handle sending email reply
    const handleSendReply = async () => {
        if (!replyMessage.trim()) {
            toast.warning('Please type a message to reply.');
            return;
        }

        if (!replyModal.ticket?.id) {
            toast.error('Ticket not found. Please try again.');
            return;
        }

        setReplying(true);
        try {
            const token = await getAuthToken();

            // Simulated email success + real status update
            const response = await fetch(apiUrl(`/api/support-tickets/${replyModal.ticket.id}/`), {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    status: 'Resolved',
                    admin_reply: replyMessage.trim()
                })
            });

            if (!response.ok) {
                throw new Error(`Failed to update status (${response.status})`);
            }

            const updatedTicket = await response.json();
            setTickets((prev) =>
                prev.map((ticket) =>
                    ticket.id === updatedTicket.id ? { ...ticket, ...updatedTicket } : ticket
                )
            );

            toast.success(`Resolution email sent to: ${replyModal.ticket.email}`);
            setReplyModal({ show: false, ticket: null });
            setReplyMessage('');
        } catch (error) {
            console.error('Reply/status update error:', error);
            toast.error('Reply sent failed or status update failed. Please try again.');
        } finally {
            setReplying(false);
        }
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
        <div className="container-fluid py-4 animate-entry">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="text-brand fw-bold mb-0">Help Desk Support</h4>
                <Link to="/admin/dashboard" className="btn btn-outline-secondary btn-sm">
                    <i className="bi bi-arrow-left me-1"></i> Back to Dashboard
                </Link>
            </div>

            <div className="card shadow border-0 mb-5">
                <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom">
                    <h5 className="mb-0 text-dark fw-bold">Active Tickets</h5>
                    <Badge bg="warning" text="dark" className="px-3 py-2 rounded-pill">{openCount} New Ticket</Badge>
                </div>
                <div className="card-body p-0">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light">
                                <tr>
                                    <th className="ps-4">Ticket ID</th>
                                    <th>User / Email</th>
                                    <th>Category</th>
                                    <th>Priority</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th className="text-end pe-4">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan={7} className="text-center py-4 text-muted">Loading tickets...</td>
                                    </tr>
                                )}
                                {!loading && tickets.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="text-center py-4 text-muted">No tickets found.</td>
                                    </tr>
                                )}
                                {!loading && paginatedTickets.map(ticket => (
                                    <tr key={ticket.id}>
                                        <td className="ps-4 fw-bold text-primary">{`#TKT-${ticket.id}`}</td>
                                        <td>
                                            <div className="fw-bold text-dark">{ticket.full_name}</div>
                                            <div className="small text-muted">{ticket.email}</div>
                                        </td>
                                        <td>{ticket.category}</td>
                                        <td><Badge bg={ticket.priority === 'High' ? 'danger' : 'info'}>{ticket.priority}</Badge></td>
                                        <td>{formatDate(ticket.created_at)}</td>
                                        <td>
                                            <Badge bg={(ticket.status || '').toLowerCase() === 'resolved' ? 'success' : 'secondary'}>
                                                {ticket.status || 'Open'}
                                            </Badge>
                                        </td>
                                        <td className="text-end pe-4">
                                            {(ticket.status || '').toLowerCase() === 'resolved' ? (
                                                <Button variant="outline-success" size="sm" disabled>
                                                    <i className="bi bi-check2-circle me-1"></i> Resolved
                                                </Button>
                                            ) : (
                                                <Button variant="primary" size="sm" onClick={() => { setReplyModal({ show: true, ticket: ticket }); setReplyMessage(''); }}>
                                                    <i className="bi bi-reply-fill me-1"></i> Reply
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {!loading && tickets.length > TICKETS_PER_PAGE && (
                        <div className="helpdesk-pagination d-flex justify-content-between align-items-center px-4 py-3 border-top bg-white">
                            <div className="small text-muted">
                                Showing {(currentPage - 1) * TICKETS_PER_PAGE + 1}
                                {' '}to{' '}
                                {Math.min(currentPage * TICKETS_PER_PAGE, tickets.length)}
                                {' '}of {tickets.length} tickets
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <Button
                                    className="helpdesk-pagination-btn"
                                    size="sm"
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                                >
                                    <i className="bi bi-chevron-left me-1"></i>
                                    Previous
                                </Button>
                                <span className="helpdesk-pagination-page small fw-semibold">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <Button
                                    className="helpdesk-pagination-btn"
                                    size="sm"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                                >
                                    Next
                                    <i className="bi bi-chevron-right ms-1"></i>
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* --- REPLY MODAL --- */}
            <Modal show={replyModal.show} onHide={() => setReplyModal({ show: false, ticket: null })} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Reply to Ticket {replyModal.ticket?.id}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="mb-3">
                        <label className="small text-muted fw-bold">To:</label>
                        <div className="form-control-plaintext py-0 fw-bold">{replyModal.ticket?.full_name} &lt;{replyModal.ticket?.email}&gt;</div>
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
                    <Button variant="secondary" onClick={() => setReplyModal({ show: false, ticket: null })} disabled={replying}>Cancel</Button>
                    <Button variant="primary" onClick={handleSendReply} disabled={replying}>
                        <i className="bi bi-send-fill me-2"></i> Send Email
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default AdminHelpDesk;
