import React, { useEffect, useRef, useState } from 'react';
import { Button, Form, Tab, Tabs } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { apiUrl } from '../../config/api';
import { useAuth } from '../../context/useAuth';
import {
    DEFAULT_PLATFORM_LOGO,
    fetchPlatformBranding,
    notifyPlatformBrandingUpdated,
    resolveMediaUrl,
} from '../../utils/platformBranding';

const SystemSettings = () => {
    const [activeTab, setActiveTab] = useState('general');
    const [platformLogo, setPlatformLogo] = useState(DEFAULT_PLATFORM_LOGO);
    const [logoSaving, setLogoSaving] = useState(false);
    const logoInputRef = useRef(null);
    const { getAuthToken } = useAuth();

    useEffect(() => {
        let cancelled = false;

        const loadPlatformLogo = async () => {
            try {
                const branding = await fetchPlatformBranding();
                if (!cancelled) {
                    setPlatformLogo(branding.logo);
                }
            } catch {
                if (!cancelled) {
                    setPlatformLogo(DEFAULT_PLATFORM_LOGO);
                }
            }
        };

        loadPlatformLogo();
        return () => { cancelled = true; };
    }, []);

    const handleLogoChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const previewUrl = URL.createObjectURL(file);
        setPlatformLogo(previewUrl);
        setLogoSaving(true);

        try {
            const token = await getAuthToken();
            const formData = new FormData();
            formData.append('navbar_logo', file);

            const response = await fetch(apiUrl('/api/landing-page-content/'), {
                method: 'PATCH',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data?.detail || data?.error || 'Logo update failed.');
            }

            const savedLogo = resolveMediaUrl(data?.navbar_logo);
            setPlatformLogo(savedLogo);
            notifyPlatformBrandingUpdated({ ...data, logo: savedLogo });
            toast.success('Platform logo updated.');
        } catch (error) {
            toast.error(error.message || 'Logo update failed.');
            const branding = await fetchPlatformBranding().catch(() => ({ logo: DEFAULT_PLATFORM_LOGO }));
            setPlatformLogo(branding.logo);
        } finally {
            setLogoSaving(false);
            URL.revokeObjectURL(previewUrl);
            event.target.value = '';
        }
    };

    return (
        <div className="animate-entry">
            <div className="mb-4">
                <h4 className="text-brand fw-bold mb-0">System Settings</h4>
                <p className="text-muted small mb-0">Manage platform-wide settings and configurations</p>
            </div>

            <div className="card shadow-sm border-0">
                <div className="card-body p-0">
                    <Tabs
                        activeKey={activeTab}
                        onSelect={(k) => setActiveTab(k)}
                        className="border-bottom px-3 pt-2"
                    >
                        <Tab eventKey="general" title="General">
                            <div className="p-4">
                                <h6 className="fw-bold mb-4">General Settings</h6>
                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Platform Name</Form.Label>
                                        <Form.Control type="text" value="HR Consultant Pro" />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Platform Logo</Form.Label>
                                        <div className="border rounded p-3 bg-light d-flex gap-3 align-items-center">
                                            <div className="p-2 border rounded bg-white d-flex align-items-center justify-content-center" style={{ width: 68, height: 68 }}>
                                                {platformLogo ? (
                                                    <img src={platformLogo} alt="Platform Logo" className="img-fluid rounded" style={{ maxWidth: 48, maxHeight: 48, objectFit: 'contain' }} />
                                                ) : (
                                                    <i className="bi bi-image text-dark fs-3"></i>
                                                )}
                                            </div>
                                            <Form.Control
                                                ref={logoInputRef}
                                                type="file"
                                                accept="image/*"
                                                className="d-none"
                                                onChange={handleLogoChange}
                                            />
                                            <Button
                                                variant="outline-secondary"
                                                size="sm"
                                                className="text-dark"
                                                type="button"
                                                disabled={logoSaving}
                                                onClick={() => logoInputRef.current?.click()}
                                            >
                                                {logoSaving ? 'Uploading...' : 'Change Logo'}
                                            </Button>
                                        </div>
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Timezone</Form.Label>
                                        <Form.Select defaultValue="Asia/Kolkata">
                                            <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
                                            <option value="UTC">UTC (GMT+0:00)</option>
                                            <option value="America/New_York">America/New_York (GMT-5:00)</option>
                                        </Form.Select>
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Default Language</Form.Label>
                                        <Form.Select defaultValue="en">
                                            <option value="en">English</option>
                                            <option value="hi">Hindi</option>
                                        </Form.Select>
                                    </Form.Group>
                                    <div className="d-flex justify-content-end gap-2">
                                        <Button variant="outline-secondary" className="text-dark">Reset</Button>
                                        <Button variant="primary">Save Changes</Button>
                                    </div>
                                </Form>
                            </div>
                        </Tab>

                        <Tab eventKey="email" title="Email">
                            <div className="p-4">
                                <h6 className="fw-bold mb-4">Email Configuration</h6>
                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Label>SMTP Host</Form.Label>
                                        <Form.Control type="text" placeholder="smtp.example.com" />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>SMTP Port</Form.Label>
                                        <Form.Control type="number" placeholder="587" />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>SMTP Username</Form.Label>
                                        <Form.Control type="text" placeholder="username" />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>SMTP Password</Form.Label>
                                        <Form.Control type="password" placeholder="••••••••" />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Check type="switch" id="enable-email" label="Enable Email Notifications" defaultChecked />
                                    </Form.Group>
                                    <div className="d-flex justify-content-end gap-2">
                                        <Button variant="outline-secondary" className="text-dark">Test Connection</Button>
                                        <Button variant="primary">Save Changes</Button>
                                    </div>
                                </Form>
                            </div>
                        </Tab>

                        <Tab eventKey="billing" title="Billing & Plans">
                            <div className="p-4">
                                <h6 className="fw-bold mb-4">Subscription Plans</h6>
                                <div className="row g-3 mb-4">
                                    <div className="col-md-4">
                                        <div className="card border">
                                            <div className="card-body">
                                                <h6 className="fw-bold">Basic</h6>
                                                <div className="fs-3 fw-bold mb-2">$19<span className="fs-6 text-muted">/month</span></div>
                                                <ul className="text-muted small mb-3">
                                                    <li>Up to 50 employees</li>
                                                    <li>1 company admin</li>
                                                    <li>Basic reports</li>
                                                </ul>
                                                <Button variant="outline-primary" size="sm" className="w-100">Edit Plan</Button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-md-4">
                                        <div className="card border border-primary">
                                            <div className="card-body">
                                                <div className="d-flex justify-content-between align-items-center mb-2">
                                                    <h6 className="fw-bold mb-0">Pro</h6>
                                                    <span className="badge bg-primary">Popular</span>
                                                </div>
                                                <div className="fs-3 fw-bold mb-2">$49<span className="fs-6 text-muted">/month</span></div>
                                                <ul className="text-muted small mb-3">
                                                    <li>Up to 200 employees</li>
                                                    <li>3 company admins</li>
                                                    <li>Advanced reports</li>
                                                </ul>
                                                <Button variant="primary" size="sm" className="w-100">Edit Plan</Button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-md-4">
                                        <div className="card border">
                                            <div className="card-body">
                                                <h6 className="fw-bold">Enterprise</h6>
                                                <div className="fs-3 fw-bold mb-2">$99<span className="fs-6 text-muted">/month</span></div>
                                                <ul className="text-muted small mb-3">
                                                    <li>Unlimited employees</li>
                                                    <li>Unlimited admins</li>
                                                    <li>Custom reports</li>
                                                </ul>
                                                <Button variant="outline-primary" size="sm" className="w-100">Edit Plan</Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="d-flex justify-content-end">
                                    <Button variant="primary"><i className="bi bi-plus-lg me-1"></i> Add New Plan</Button>
                                </div>
                            </div>
                        </Tab>

                        <Tab eventKey="security" title="Security">
                            <div className="p-4">
                                <h6 className="fw-bold mb-4">Security Settings</h6>
                                <Form>
                                    <Form.Group className="mb-3">
                                        <Form.Check type="switch" id="two-factor" label="Enable Two-Factor Authentication" defaultChecked />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Check type="switch" id="session-timeout" label="Enable Session Timeout" defaultChecked />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Session Timeout (minutes)</Form.Label>
                                        <Form.Control type="number" defaultValue="30" />
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Form.Check type="switch" id="password-policy" label="Enable Strong Password Policy" defaultChecked />
                                    </Form.Group>
                                    <div className="d-flex justify-content-end gap-2">
                                        <Button variant="outline-secondary">Reset</Button>
                                        <Button variant="primary">Save Changes</Button>
                                    </div>
                                </Form>
                            </div>
                        </Tab>
                    </Tabs>
                </div>
            </div>
        </div>
    );
};

export default SystemSettings;
