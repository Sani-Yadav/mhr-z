import React, { useState } from 'react';
import { Button, Form, Card, Row, Col } from 'react-bootstrap';

const MyProfile = () => {
    const [activeTab, setActiveTab] = useState('profile');

    return (
        <div className="animate-entry">
            <div className="mb-4">
                <h4 className="text-brand fw-bold mb-0">My Profile</h4>
                <p className="text-muted small mb-0">Manage your account settings</p>
            </div>

            <Row className="align-items-start">
                <Col lg={4}>
                    <Card className="shadow-sm border-0 h-100">
                        <Card.Body className="text-center">
                            <div className="mx-auto mb-3" style={{width: '100px', height: '100px'}}>
                                <div className="w-100 h-100 bg-light rounded-circle d-flex align-items-center justify-content-center border">
                                    <i className="bi bi-person fs-1 text-muted"></i>
                                </div>
                            </div>
                            <Button variant="outline-primary" size="sm" className="mb-3">
                                Change Photo
                            </Button>
                            <h5 className="fw-bold mb-1">Super Admin</h5>
                            <p className="text-muted small mb-3">admin@hrconsultant.com</p>
                            <div className="d-grid gap-2">
                                <Button variant="danger">
                                    <i className="bi bi-box-arrow-right me-1"></i> Logout
                                </Button>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={8}>
                    <Card className="shadow-sm border-0">
                        <Card.Body className="p-0">
                            <div className="border-bottom px-3 pt-2">
                                <ul className="nav nav-tabs border-bottom-0" role="tablist">
                                    <li className="nav-item" role="presentation">
                                        <button 
                                            className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`} 
                                            onClick={() => setActiveTab('profile')}
                                        >
                                            Profile Information
                                        </button>
                                    </li>
                                    <li className="nav-item" role="presentation">
                                        <button 
                                            className={`nav-link ${activeTab === 'password' ? 'active' : ''}`} 
                                            onClick={() => setActiveTab('password')}
                                        >
                                            Change Password
                                        </button>
                                    </li>
                                    <li className="nav-item" role="presentation">
                                        <button 
                                            className={`nav-link ${activeTab === 'notifications' ? 'active' : ''}`} 
                                            onClick={() => setActiveTab('notifications')}
                                        >
                                            Notifications
                                        </button>
                                    </li>
                                </ul>
                            </div>

                            <div className="p-4">
                                {activeTab === 'profile' && (
                                    <Form>
                                        <Row className="g-3">
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label>First Name</Form.Label>
                                                    <Form.Control type="text" defaultValue="Super" />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label>Last Name</Form.Label>
                                                    <Form.Control type="text" defaultValue="Admin" />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label>Email Address</Form.Label>
                                                    <Form.Control type="email" defaultValue="admin@hrconsultant.com" />
                                                </Form.Group>
                                            </Col>
                                            <Col md={6}>
                                                <Form.Group>
                                                    <Form.Label>Phone Number</Form.Label>
                                                    <Form.Control type="text" defaultValue="+1 234 567 8900" />
                                                </Form.Group>
                                            </Col>
                                            <Col md={12}>
                                                <Form.Group>
                                                    <Form.Label>Bio</Form.Label>
                                                    <Form.Control as="textarea" rows={3} placeholder="Tell us about yourself..." />
                                                </Form.Group>
                                            </Col>
                                        </Row>
                                        <div className="mt-4 d-flex justify-content-end gap-2">
                                            <Button variant="outline-secondary" className="text-dark">Cancel</Button>
                                            <Button variant="primary">Save Changes</Button>
                                        </div>
                                    </Form>
                                )}

                                {activeTab === 'password' && (
                                    <Form>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Current Password</Form.Label>
                                            <Form.Control type="password" placeholder="Enter current password" />
                                        </Form.Group>
                                        <Form.Group className="mb-3">
                                            <Form.Label>New Password</Form.Label>
                                            <Form.Control type="password" placeholder="Enter new password" />
                                        </Form.Group>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Confirm New Password</Form.Label>
                                            <Form.Control type="password" placeholder="Confirm new password" />
                                        </Form.Group>
                                        <div className="d-flex justify-content-end gap-2">
                                            <Button variant="outline-secondary" className="text-dark">Cancel</Button>
                                            <Button variant="primary">Update Password</Button>
                                        </div>
                                    </Form>
                                )}

                                {activeTab === 'notifications' && (
                                    <div>
                                        <h6 className="fw-bold mb-4">Notification Preferences</h6>
                                        <div className="space-y-3">
                                            <Form.Check 
                                                type="switch" 
                                                id="email-notifications" 
                                                label="Email Notifications" 
                                                defaultChecked 
                                                className="mb-3"
                                            />
                                            <Form.Check 
                                                type="switch" 
                                                id="sms-notifications" 
                                                label="SMS Notifications" 
                                                className="mb-3"
                                            />
                                            <Form.Check 
                                                type="switch" 
                                                id="push-notifications" 
                                                label="Push Notifications" 
                                                defaultChecked 
                                                className="mb-3"
                                            />
                                            <Form.Check 
                                                type="switch" 
                                                id="weekly-report" 
                                                label="Weekly Report Email" 
                                                defaultChecked 
                                            />
                                        </div>
                                        <div className="mt-4 d-flex justify-content-end">
                                            <Button variant="primary">Save Preferences</Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default MyProfile;
