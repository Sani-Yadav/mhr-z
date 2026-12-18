import React, { useState, useMemo, useEffect } from 'react';
import { useAttendance } from '../../context/useAttendance';
import { useEmployees } from '../../context/useEmployees';
import { Link } from 'react-router-dom';
import { Badge, Modal, Button, Table } from 'react-bootstrap';
import '../../assets/css/admin-dashboard.css';

const AdminDashboard = () => {
    const { employees } = useEmployees();
    const { records, getStats, refreshAttendance } = useAttendance();
    const [viewMode, setViewMode] = useState('daily'); // 'daily' or 'monthly'
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA'));

    // Modal State
    const [detailModal, setDetailModal] = useState({
        show: false,
        title: '',
        data: [],
        color: 'primary'
    });

    // Derived date for display
    const formattedDisplayDate = new Date(selectedDate).toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // Auto-refresh data on mount
    useEffect(() => {
        refreshAttendance();
    }, [refreshAttendance]);

    const stats = useMemo(() => {
        if (viewMode === 'daily') {
            const todayRecords = records.filter(r => r.date === selectedDate);

            // Logic to check if an employee has a specific record today
            const getEmpByStatus = (status) => {
                return employees.filter(emp =>
                    todayRecords.some(r =>
                        (String(r.employee) === String(emp.id) ||
                            String(r.emp_id) === String(emp.emp_id) ||
                            String(r.empId) === String(emp.id)) &&
                        r.status === status
                    )
                );
            };

            const presentList = getEmpByStatus('Present');
            const absentList = getEmpByStatus('Absent');
            const lateList = getEmpByStatus('Late');
            const elList = getEmpByStatus('Earn Leave');
            const slList = getEmpByStatus('Sick Leave');
            const clList = getEmpByStatus('Casual Leave');

            return {
                total: employees.length,
                present: presentList.length,
                presentList,
                absent: absentList.length,
                absentList,
                late: lateList.length,
                lateList,
                el: elList.length,
                elList,
                sl: slList.length,
                slList,
                cl: clList.length,
                clList,
                records: todayRecords
            };
        } else {
            const overall = getStats();
            // Map status lists for monthly (simplified to records)
            return {
                ...overall,
                presentList: records.filter(r => r.status === 'Present'),
                absentList: records.filter(r => r.status === 'Absent'),
                lateList: records.filter(r => r.status === 'Late'),
                elList: records.filter(r => r.status === 'Earn Leave'),
                slList: records.filter(r => r.status === 'Sick Leave'),
                clList: records.filter(r => r.status === 'Casual Leave'),
                records: [...records].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10)
            };
        }
    }, [records, employees, viewMode, selectedDate, getStats]);

    const handleCardClick = (status, color) => {
        let list = [];
        if (status === 'Present') list = stats.presentList;
        else if (status === 'Absent') list = stats.absentList;
        else if (status === 'Late') list = stats.lateList;
        else if (status === 'Earn Leave') list = stats.elList;
        else if (status === 'Sick Leave') list = stats.slList;
        else if (status === 'Casual Leave') list = stats.clList;

        setDetailModal({
            show: true,
            title: `${status} Employees (${viewMode === 'daily' ? 'Today' : 'Overall'})`,
            data: list,
            statusKey: status, // To show correct status in modal
            color: color
        });
    };

    return (
        <div className="animate-entry" style={{ overflowX: 'hidden' }}>
            {/* Header */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div className="w-100">
                    <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center mb-1 gap-2 flex-wrap">
                        <h4 className="text-brand fw-bold mb-0 text-wrap" style={{ fontSize: 'calc(1.1rem + 0.3vw)' }}>Attendance Management</h4>
                        <Badge bg="primary" className="rounded-pill px-3 py-2 text-white border-0 dashboard-workforce-badge">
                            <i className="bi bi-people-fill me-1"></i> Total Workforce: {stats.total}
                        </Badge>
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                        <p className="text-muted small mb-0 w-100 w-sm-auto">
                            {viewMode === 'daily' ? `Daily Overview for ${formattedDisplayDate}` : 'Monthly Statistics & Recent History'}
                        </p>
                        {viewMode === 'daily' && (
                            <input
                                type="date"
                                lang="en-GB"
                                className="form-control form-control-sm border-primary text-primary fw-bold"
                                style={{ width: 'auto', minWidth: '150px', borderRadius: '8px' }}
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        )}
                    </div>
                </div>
                <div className="d-flex flex-nowrap align-items-center gap-2 ms-md-auto">
                    <Link to="/admin/attendance" className="btn btn-premium btn-sm text-nowrap shadow-sm">
                        <i className="bi bi-grid-3x3-gap me-1"></i> Bulk Marking
                    </Link>

                    <div className="btn-group shadow-sm">
                        <button
                            className={`btn btn-sm text-nowrap ${viewMode === 'daily' ? 'btn-primary' : 'btn-white border'}`}
                            onClick={() => setViewMode('daily')}
                        >
                            Daily
                        </button>
                        <button
                            className={`btn btn-sm text-nowrap ${viewMode === 'monthly' ? 'btn-primary' : 'btn-white border'}`}
                            onClick={() => setViewMode('monthly')}
                        >
                            History
                        </button>
                    </div>
                </div>
            </div>

            {/* Summary Cards Row 1 */}
            <div className="row g-3 mb-3">
                <div className="col-md-4 animate-entry">
                    <div
                        className="card shadow-sm border-0 bg-success text-white h-100 attendance-card-present"
                        onClick={() => handleCardClick('Present', 'success')}
                    >
                        <div className="card-body py-2 px-3">
                            <div className="text-white extra-small text-uppercase fw-bold opacity-75">Present</div>
                            <div className="d-flex align-items-center justify-content-between mt-1">
                                <h3 className="mb-0 text-white fw-bold">{stats.present}</h3>
                                <div className="icon-box bg-white bg-opacity-25 text-white p-2 rounded-circle">
                                    <i className="bi bi-check-lg fs-5"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-4 animate-entry delay-100">
                    <div
                        className="card shadow-sm border-0 bg-warning text-white h-100 attendance-card-late"
                        onClick={() => handleCardClick('Late', 'warning')}
                    >
                        <div className="card-body py-2 px-3">
                            <div className="text-white extra-small text-uppercase fw-bold opacity-75">Late</div>
                            <div className="d-flex align-items-center justify-content-between mt-1">
                                <h3 className="mb-0 text-white fw-bold">{stats.late || 0}</h3>
                                <div className="icon-box bg-white bg-opacity-25 text-white p-2 rounded-circle">
                                    <i className="bi bi-clock-history fs-5"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-4 animate-entry delay-200">
                    <div
                        className="card shadow-sm border-0 bg-danger text-white h-100 attendance-card-absent"
                        onClick={() => handleCardClick('Absent', 'danger')}
                    >
                        <div className="card-body py-2 px-3">
                            <div className="text-white extra-small text-uppercase fw-bold opacity-75">Absent</div>
                            <div className="d-flex align-items-center justify-content-between mt-1">
                                <h3 className="mb-0 text-white fw-bold">{stats.absent}</h3>
                                <div className="icon-box bg-white bg-opacity-25 text-white p-2 rounded-circle">
                                    <i className="bi bi-x-lg fs-5"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Cards Row 2 (Leaves) */}
            <div className="row g-3 mb-4">
                <div className="col-md-4 animate-entry delay-300">
                    <div
                        className="card shadow-sm border-0 bg-info text-white h-100 attendance-card-el"
                        onClick={() => handleCardClick('Earn Leave', 'info')}
                    >
                        <div className="card-body py-2 px-3">
                            <div className="text-white extra-small text-uppercase fw-bold opacity-75">Earn Leave (EL)</div>
                            <div className="d-flex align-items-center justify-content-between mt-1">
                                <h3 className="mb-0 text-white fw-bold">{stats.el || 0}</h3>
                                <div className="icon-box bg-white bg-opacity-25 text-white p-2 rounded-circle">
                                    <i className="bi bi-briefcase fs-5"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-4 animate-entry delay-400">
                    <div
                        className="card shadow-sm border-0 bg-primary text-white h-100 attendance-card-sl"
                        onClick={() => handleCardClick('Sick Leave', 'primary')}
                    >
                        <div className="card-body py-2 px-3">
                            <div className="text-white extra-small text-uppercase fw-bold opacity-75">Sick Leave (SL)</div>
                            <div className="d-flex align-items-center justify-content-between mt-1">
                                <h3 className="mb-0 text-white fw-bold">{stats.sl || 0}</h3>
                                <div className="icon-box bg-white bg-opacity-25 text-white p-2 rounded-circle">
                                    <i className="bi bi-hospital fs-5"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-4 animate-entry delay-500">
                    <div
                        className="card shadow-sm border-0 text-white h-100 attendance-card-cl"
                        onClick={() => handleCardClick('Casual Leave', 'warning')}
                    >
                        <div className="card-body py-2 px-3">
                            <div className="text-white extra-small text-uppercase fw-bold opacity-75">Casual Leave (CL)</div>
                            <div className="d-flex align-items-center justify-content-between mt-1">
                                <h3 className="mb-0 text-white fw-bold">{stats.cl || 0}</h3>
                                <div className="icon-box bg-white bg-opacity-25 text-white p-2 rounded-circle">
                                    <i className="bi bi-person-badge fs-5"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Drill-down Detail Modal */}
            <Modal
                show={detailModal.show}
                onHide={() => setDetailModal(prev => ({ ...prev, show: false }))}
                size="lg"
                centered
            >
                <Modal.Header closeButton className={`bg-${detailModal.color} text-white`}>
                    <Modal.Title className="fs-5 fw-bold">{detailModal.title}</Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-0">
                    <div className="table-responsive modal-table-container">
                        <Table hover striped className="mb-0">
                            <thead className="bg-light sticky-top">
                                <tr>
                                    <th className="ps-4">EMP ID</th>
                                    <th>Employee</th>
                                    <th>Role</th>
                                    <th className="text-end pe-4">Current Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {detailModal.data.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="text-center py-5 text-muted">
                                            <i className="bi bi-people fs-2 d-block mb-2 opacity-25"></i>
                                            No employees found in this category.
                                        </td>
                                    </tr>
                                ) : (
                                    detailModal.data.map(emp => (
                                        <tr key={emp.id}>
                                            <td className="ps-4 fw-bold text-muted">{emp.emp_id || emp.id}</td>
                                            <td>
                                                <div className="fw-bold text-dark">{emp.name}</div>
                                                <div className="small text-muted">{emp.email}</div>
                                            </td>
                                            <td><small className="bg-light text-dark px-2 py-1 rounded border">{emp.role}</small></td>
                                            <td className="text-end pe-4">
                                                <Badge bg={detailModal.color} className="rounded-pill px-3">
                                                    {detailModal.statusKey || 'Active'}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </Table>
                    </div>
                </Modal.Body>
                <Modal.Footer className="bg-light">
                    <Button variant="secondary" className="px-4" onClick={() => setDetailModal(prev => ({ ...prev, show: false }))}>
                        Close
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default AdminDashboard;
