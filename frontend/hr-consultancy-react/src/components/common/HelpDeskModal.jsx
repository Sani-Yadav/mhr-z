import React, { useState } from 'react';
import { Modal, Button, Form, Row, Col } from 'react-bootstrap';
import { useAuth } from '../../context/useAuth';
import axios from 'axios';
import '../../assets/css/HelpDeskModal.css';

const HelpDeskModal = ({ show, onHide }) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        category: 'General',
        priority: 'Normal',
        message: ''
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const orgId = user?.organizationId;
            // Removed strict orgId check to allow public/guest submissions

            const response = await axios.post('/api/support-tickets/', {
                ...formData,
                organization: orgId || null
            }, {
                headers: {
                    'Authorization': user?.token ? `Bearer ${user.token}` : ''
                }
            });

            if (response.status === 201) {
                alert('Your ticket has been raised! Our team will contact you soon.');
                setFormData({
                    full_name: '',
                    email: '',
                    category: 'General',
                    priority: 'Normal',
                    message: ''
                });
                onHide();
            }
        } catch (error) {
            console.error("Ticket Error:", error);
            const errorMsg = error.response?.data ?
                Object.values(error.response.data).flat().join(", ") :
                "Failed to raise ticket. Please check your network.";
            alert(`Error: ${errorMsg}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            show={show}
            onHide={onHide}
            centered
            contentClassName="glass-panel border-0 text-white"
            className="help-desk-backdrop-style" // Bootstrap modal background
        >
            {/* Note: We need to style the modal content to match the glassmorphism look from original HTML 
          The contentClassName 'glass-panel' relies on css/premium-style.css existing and impacting this.
          We also need inline styles for the specific dark glass look if not covered by class.
      */}
            <div className="help-desk-glass-container">
                <Modal.Header closeButton closeVariant="white" className="border-bottom-0">
                    <Modal.Title className="fw-bold">Human Resource Help Desk</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="text-white-50 mb-4 small">Submit your query directly to our admin team.</p>
                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3">
                            <Form.Label className="small text-white-50">Full Name</Form.Label>
                            <Form.Control
                                type="text"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                placeholder="e.g. Rahul Verma"
                                className="bg-white bg-opacity-10 border-0 text-white"
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label className="small text-white-50">Email Address</Form.Label>
                            <Form.Control
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="name@example.com"
                                className="bg-white bg-opacity-10 border-0 text-white"
                                required
                            />
                        </Form.Group>

                        <Row>
                            <Col md={6} className="mb-3">
                                <Form.Label className="small text-white-50">Category</Form.Label>
                                <Form.Select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    className="bg-white bg-opacity-10 border-0 text-white"
                                >
                                    <option value="General" className="text-dark">General Inquiry</option>
                                    <option value="Recruitment" className="text-dark">Recruitment</option>
                                    <option value="Payroll" className="text-dark">Payroll / Salary</option>
                                    <option value="Technical" className="text-dark">Technical Issue</option>
                                </Form.Select>
                            </Col>
                            <Col md={6} className="mb-3">
                                <Form.Label className="small text-white-50">Priority</Form.Label>
                                <Form.Select
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                    className="bg-white bg-opacity-10 border-0 text-white"
                                >
                                    <option value="Normal" className="text-dark">Normal</option>
                                    <option value="High" className="text-dark">High</option>
                                    <option value="Urgent" className="text-dark">Urgent</option>
                                </Form.Select>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label className="small text-white-50">Message / Query</Form.Label>
                            <Form.Control
                                as="textarea"
                                name="message"
                                value={formData.message}
                                onChange={handleChange}
                                rows={3}
                                placeholder="Describe your issue..."
                                className="bg-white bg-opacity-10 border-0 text-white"
                                required
                            />
                        </Form.Group>

                        <div className="d-grid">
                            <Button variant="primary" type="submit" className="fw-bold shadow-sm" disabled={loading}>
                                {loading ? 'Sending...' : <><i className="bi bi-send-fill me-2"></i>Submit Ticket</>}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </div>
        </Modal>
    );
};

export default HelpDeskModal;
