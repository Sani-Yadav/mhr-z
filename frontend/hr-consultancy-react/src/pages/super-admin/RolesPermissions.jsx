import React, { useState, useEffect, useCallback } from 'react';
import { Badge, Button, Modal, Form, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../../context/useAuth';
import { apiUrl } from '../../config/api';

const RolesPermissions = () => {
    const { getAuthToken } = useAuth();

    const [roles, setRoles] = useState([]);
    const [allPermissions, setAllPermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedRole, setSelectedRole] = useState(null);

    const [addForm, setAddForm] = useState({ name: '', description: '', permissionIds: [] });
    const [editForm, setEditForm] = useState({ name: '', description: '', permissionIds: [] });

    const fetchRoles = useCallback(async () => {
        try {
            const token = await getAuthToken();
            const response = await axios.get(apiUrl('/api/super-admin/roles/'), {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setRoles(response.data);
        } catch {
            toast.error('Failed to load roles.');
        }
    }, [getAuthToken]);

    const fetchPermissions = useCallback(async () => {
        try {
            const token = await getAuthToken();
            const response = await axios.get(apiUrl('/api/super-admin/permissions/'), {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setAllPermissions(response.data);
        } catch {
            toast.error('Failed to load permissions.');
        }
    }, [getAuthToken]);

    useEffect(() => {
        const loadAll = async () => {
            setLoading(true);
            await Promise.all([fetchRoles(), fetchPermissions()]);
            setLoading(false);
        };
        loadAll();
    }, [fetchRoles, fetchPermissions]);

    const handleAddFormChange = (field, value) => {
        setAddForm(prev => ({ ...prev, [field]: value }));
    };

    const handleAddPermissionToggle = (permId) => {
        setAddForm(prev => {
            const ids = prev.permissionIds.includes(permId)
                ? prev.permissionIds.filter(id => id !== permId)
                : [...prev.permissionIds, permId];
            return { ...prev, permissionIds: ids };
        });
    };

    const handleEditFormChange = (field, value) => {
        setEditForm(prev => ({ ...prev, [field]: value }));
    };

    const handleEditPermissionToggle = (permId) => {
        setEditForm(prev => {
            const ids = prev.permissionIds.includes(permId)
                ? prev.permissionIds.filter(id => id !== permId)
                : [...prev.permissionIds, permId];
            return { ...prev, permissionIds: ids };
        });
    };

    const handleCreateRole = async () => {
        if (!addForm.name.trim()) {
            toast.error('Role name is required.');
            return;
        }
        if (!addForm.description.trim()) {
            toast.error('Description is required.');
            return;
        }
        if (addForm.permissionIds.length === 0) {
            toast.error('Select at least one permission.');
            return;
        }

        setSubmitting(true);
        try {
            const token = await getAuthToken();
            await axios.post(apiUrl('/api/super-admin/roles/'), {
                name: addForm.name.trim(),
                description: addForm.description.trim(),
                permission_ids: addForm.permissionIds,
            }, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            toast.success('Role created successfully!');
            setShowAddModal(false);
            setAddForm({ name: '', description: '', permissionIds: [] });
            await fetchRoles();
        } catch (error) {
            const msg = error.response?.data?.error || error.response?.data?.name?.[0] || 'Failed to create role.';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditRole = (role) => {
        setSelectedRole(role);
        setEditForm({
            name: role.name,
            description: role.description,
            permissionIds: role.permissions.map(p => p.id),
        });
        setShowEditModal(true);
    };

    const handleUpdateRole = async () => {
        if (!editForm.name.trim()) {
            toast.error('Role name is required.');
            return;
        }
        if (!editForm.description.trim()) {
            toast.error('Description is required.');
            return;
        }
        if (editForm.permissionIds.length === 0) {
            toast.error('Select at least one permission.');
            return;
        }

        setSubmitting(true);
        try {
            const token = await getAuthToken();
            await axios.put(apiUrl(`/api/super-admin/roles/${selectedRole.id}/`), {
                name: editForm.name.trim(),
                description: editForm.description.trim(),
                permission_ids: editForm.permissionIds,
            }, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            toast.success('Role updated successfully!');
            setShowEditModal(false);
            setSelectedRole(null);
            await fetchRoles();
        } catch (error) {
            const msg = error.response?.data?.error || error.response?.data?.name?.[0] || 'Failed to update role.';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteClick = (role) => {
        setSelectedRole(role);
        setShowDeleteModal(true);
    };

    const handleConfirmDelete = async () => {
        setSubmitting(true);
        try {
            const token = await getAuthToken();
            await axios.delete(apiUrl(`/api/super-admin/roles/${selectedRole.id}/`), {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            toast.success('Role deleted successfully!');
            setShowDeleteModal(false);
            setSelectedRole(null);
            await fetchRoles();
        } catch (error) {
            const msg = error.response?.data?.error || 'Failed to delete role.';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="animate-entry">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                    <div>
                        <h4 className="text-brand fw-bold mb-0">Roles & Permissions</h4>
                        <p className="text-muted small mb-0">Manage user roles and their permissions</p>
                    </div>
                </div>
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Roles & Permissions</h4>
                    <p className="text-muted small mb-0">Manage user roles and their permissions</p>
                </div>
                <Button variant="primary" onClick={() => setShowAddModal(true)}>
                    <i className="bi bi-plus-lg me-1"></i> Add Role
                </Button>
            </div>

            <div className="row g-3">
                {roles.map(role => (
                    <div key={role.id} className="col-lg-6">
                        <div className="card shadow-sm border-0 h-100">
                            <div className="card-body">
                                <div className="d-flex justify-content-between align-items-start mb-3">
                                    <div>
                                        <div className="fw-bold fs-5 d-flex align-items-center gap-2">
                                            {role.name}
                                            {role.is_default && <Badge bg="primary">Default</Badge>}
                                        </div>
                                        <div className="text-muted small">{role.description}</div>
                                    </div>
                                    <div className="d-flex gap-1">
                                        <Button 
                                            variant="outline-secondary" 
                                            size="sm"
                                            className="text-dark"
                                            onClick={() => handleEditRole(role)}
                                        >
                                            <i className="bi bi-pencil"></i>
                                        </Button>
                                        {!role.is_default && (
                                            <Button 
                                                variant="outline-danger" 
                                                size="sm"
                                                onClick={() => handleDeleteClick(role)}
                                            >
                                                <i className="bi bi-trash"></i>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                <div className="mb-3">
                                    <div className="text-muted small mb-2">Permissions</div>
                                    <div className="d-flex flex-wrap gap-1">
                                        {role.permissions.map((perm) => (
                                            <Badge key={perm.id} bg="light" text="dark" className="px-2 py-1">
                                                {perm.name}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted small">
                                        <i className="bi bi-people me-1"></i>
                                        {role.user_count} users with this role
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Add Role Modal */}
            <Modal
                show={showAddModal}
                onHide={() => setShowAddModal(false)}
                size="lg"
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Add New Role</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Role Name</Form.Label>
                            <Form.Control 
                                type="text" 
                                placeholder="Enter role name" 
                                value={addForm.name}
                                onChange={(e) => handleAddFormChange('name', e.target.value)}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Description</Form.Label>
                            <Form.Control 
                                as="textarea" 
                                rows={2} 
                                placeholder="Enter role description"
                                value={addForm.description}
                                onChange={(e) => handleAddFormChange('description', e.target.value)}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Permissions</Form.Label>
                            <div className="border rounded p-3 bg-light text-dark">
                                {allPermissions.map((perm) => (
                                    <Form.Check 
                                        key={perm.id}
                                        type="checkbox"
                                        id={`add-permission-${perm.id}`}
                                        label={perm.name}
                                        checked={addForm.permissionIds.includes(perm.id)}
                                        onChange={() => handleAddPermissionToggle(perm.id)}
                                        className="mb-2"
                                        labelClassName="text-dark"
                                    />
                                ))}
                            </div>
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAddModal(false)} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button variant="primary" onClick={handleCreateRole} disabled={submitting}>
                        {submitting ? <Spinner animation="border" size="sm" /> : 'Save Role'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Edit Role Modal */}
            <Modal
                show={showEditModal}
                onHide={() => setShowEditModal(false)}
                size="lg"
                centered
            >
                {selectedRole && (
                    <>
                        <Modal.Header closeButton>
                            <Modal.Title>Edit Role</Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <Form>
                                <Form.Group className="mb-3">
                                    <Form.Label>Role Name</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={editForm.name}
                                        onChange={(e) => handleEditFormChange('name', e.target.value)}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control 
                                        as="textarea" 
                                        rows={2} 
                                        value={editForm.description}
                                        onChange={(e) => handleEditFormChange('description', e.target.value)}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Permissions</Form.Label>
                                    <div className="border rounded p-3 bg-light text-dark">
                                        {allPermissions.map((perm) => (
                                            <Form.Check 
                                                key={perm.id}
                                                type="checkbox"
                                                id={`edit-permission-${perm.id}`}
                                                label={perm.name}
                                                checked={editForm.permissionIds.includes(perm.id)}
                                                onChange={() => handleEditPermissionToggle(perm.id)}
                                                className="mb-2"
                                                labelClassName="text-dark"
                                            />
                                        ))}
                                    </div>
                                </Form.Group>
                            </Form>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button variant="primary" onClick={handleUpdateRole} disabled={submitting}>
                                {submitting ? <Spinner animation="border" size="sm" /> : 'Update Role'}
                            </Button>
                        </Modal.Footer>
                    </>
                )}
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                show={showDeleteModal}
                onHide={() => setShowDeleteModal(false)}
                centered
            >
                <Modal.Header closeButton>
                    <Modal.Title>Delete Role</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedRole && (
                        <p>Are you sure you want to delete the role <strong>{selectedRole.name}</strong>? This action cannot be undone.</p>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={handleConfirmDelete} disabled={submitting}>
                        {submitting ? <Spinner animation="border" size="sm" /> : 'Delete Role'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default RolesPermissions;
