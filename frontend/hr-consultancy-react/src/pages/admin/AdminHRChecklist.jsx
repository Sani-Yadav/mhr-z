import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/useAuth';
import { toast } from 'react-toastify';
import '../../assets/css/AdminHRChecklist.css';

const AdminHRChecklist = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, getAuthToken } = useAuth();

    const [checklists, setChecklists] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchChecklists = async () => {
        try {
            const token = await getAuthToken();
            const orgId = user?.organizationId;
            const res = await axios.get('/api/hr-checklists/', {
                params: { organization: orgId },
                headers: { 'Authorization': token ? `Bearer ${token}` : '' }
            });
            setChecklists(res.data);
        } catch (err) {
            console.error('Checklists fetch error:', err);
            toast.error('Failed to load HR checklists.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchChecklists();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const countCompleted = (cl) => {
        let total = 0;
        for (let i = 1; i <= 16; i++) { if (cl[`d${i}`]) total++; }
        if (cl.d17_drCertificate || cl.d17_panCard || cl.d17_voterCard ||
            cl.d17_schoolCertificate || cl.d17_aadharCard || cl.d17_dl) total++;
        if (cl.d18) total++;
        return total;
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Kya aap is checklist ko delete karna chahte ho?')) return;
        try {
            const token = await getAuthToken();
            await axios.delete(`/api/hr-checklists/${id}/`, {
                headers: { 'Authorization': token ? `Bearer ${token}` : '' }
            });
            setChecklists(prev => prev.filter(c => c.id !== id));
            toast.success('Checklist deleted.');
        } catch {
            toast.error('Delete nahi hua. Please dobara try karo.');
        }
    };

    const handleEdit = (cl) => {
        navigate('/admin/hr-checklist/form', {
            state: { searchCode: cl.emp_code, existingChecklist: cl }
        });
    };

    return (
        <div className="animate-entry">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 className="text-brand fw-bold mb-1">HR Checklist</h4>
                    <p className="text-muted small mb-0">Manage employee document checklist.</p>
                </div>
            </div>

            {/* Main Card */}
            <div className="card glass-panel shadow-sm">
                <div className="card-body p-5 text-center">
                    <div className="mb-4">
                        <i className="bi bi-checklist checklist-icon-lg"></i>
                    </div>
                    <h5 className="fw-bold mb-3">Create New HR Checklist</h5>
                    <p className="text-muted mb-4">
                        Fill in employee details and mark checklist items to generate a comprehensive document checklist.
                    </p>
                    <Link to="/admin/hr-checklist/form" state={location.state} className="btn btn-premium btn-lg">
                        <i className="bi bi-plus-circle me-2"></i>
                        Create HR Checklist
                    </Link>
                </div>
            </div>

            {/* Recent Checklists Section */}
            <div className="card glass-panel shadow-sm mt-4">
                <div className="card-header bg-white d-flex justify-content-between align-items-center">
                    <h5 className="mb-0 text-primary fw-bold">Recent Checklists</h5>
                    <button className="btn btn-sm btn-outline-secondary" onClick={fetchChecklists}>
                        <i className="bi bi-arrow-clockwise me-1"></i>Refresh
                    </button>
                </div>
                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center text-muted py-4">
                            <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                            Loading...
                        </div>
                    ) : checklists.length === 0 ? (
                        <div className="text-center text-muted py-4">
                            <i className="bi bi-inbox empty-state-icon"></i>
                            <p className="mt-3 mb-0">No checklists generated yet.</p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>Emp Code</th>
                                        <th>Employee Name</th>
                                        <th>Documents</th>
                                        <th>Status</th>
                                        <th>Last Updated</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {checklists.map(cl => {
                                        const completed = countCompleted(cl);
                                        const isComplete = completed === 18;
                                        const updatedDate = cl.updated_at
                                            ? new Date(cl.updated_at).toLocaleDateString('en-IN')
                                            : '-';
                                        return (
                                            <tr key={cl.id}>
                                                <td className="fw-bold">{cl.emp_code}</td>
                                                <td>{cl.emp_name}</td>
                                                <td>
                                                    <div className="progress" style={{ height: '8px', width: '100px' }}>
                                                        <div
                                                            className={`progress-bar ${isComplete ? 'bg-success' : 'bg-warning'}`}
                                                            style={{ width: `${(completed / 18) * 100}%` }}
                                                        ></div>
                                                    </div>
                                                    <small className="text-muted">{completed} / 18</small>
                                                </td>
                                                <td>
                                                    <span className={`badge ${isComplete ? 'bg-success' : 'bg-warning text-dark'}`}>
                                                        {isComplete ? 'FILE COMPLETE' : 'FILE PENDING'}
                                                    </span>
                                                </td>
                                                <td className="text-muted small">{updatedDate}</td>
                                                <td>
                                                    <button
                                                        className="btn btn-sm btn-outline-primary me-1"
                                                        onClick={() => handleEdit(cl)}
                                                        title="Edit"
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                    </button>
                                                    <button
                                                        className="btn btn-sm btn-outline-danger"
                                                        onClick={() => handleDelete(cl.id)}
                                                        title="Delete"
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminHRChecklist;
