import React, { useMemo, useState } from 'react';
import { Modal, Table, Badge, Button } from 'react-bootstrap';
import { useAttendance } from '../../context/useAttendance';
import { useEmployees } from '../../context/useEmployees';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    Filler,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import '../../assets/css/AdminReports.css';

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    Filler
);

const AdminReports = () => {
    const { records } = useAttendance();
    const { employees } = useEmployees();
    const [timeFilter] = useState('7days');

    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [modalTitle, setModalTitle] = useState('');
    const [modalData, setModalData] = useState([]);

    // Helper to get last X days dates
    const getDates = (days) => {
        const dates = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            dates.push(d.toLocaleDateString('en-CA'));
        }
        return dates;
    };

    // Calculate Dynamic KPIs
    const kpis = useMemo(() => {
        const totalEmployees = employees;
        const todayStr = new Date().toLocaleDateString('en-CA');

        const todayRecords = records.filter(r => r.date === todayStr);

        const presentTodayList = employees.filter(emp =>
            todayRecords.some(r => (r.employee === emp.id || r.emp_id === emp.emp_id || r.empId === emp.id) && r.status === 'Present')
        );

        const lateTodayList = employees.filter(emp =>
            todayRecords.some(r => (r.employee === emp.id || r.emp_id === emp.emp_id || r.empId === emp.id) && r.status === 'Late')
        );

        const absentTodayList = employees.filter(emp =>
            todayRecords.some(r => (r.employee === emp.id || r.emp_id === emp.emp_id || r.empId === emp.id) && r.status === 'Absent')
        );

        // Attendance Rate
        const totalRecordsCount = records.length;
        const presentRecordsCount = records.filter(r => r.status === 'Present').length;
        const attendanceRate = totalRecordsCount > 0 ? Math.round((presentRecordsCount / totalRecordsCount) * 100) : 0;

        return {
            totalEmployees: totalEmployees.length,
            totalEmployeesList: totalEmployees,
            presentToday: presentTodayList.length,
            presentTodayList,
            lateToday: lateTodayList.length,
            lateTodayList,
            absentToday: absentTodayList.length,
            absentTodayList,
            attendanceRate
        };
    }, [employees, records]);

    const handleCardClick = (title, data) => {
        if (!data || data.length === 0) return;
        setModalTitle(title);
        setModalData(data);
        setShowModal(true);
    };

    const attendanceStats = useMemo(() => {
        const days = timeFilter === '30days' ? 30 : 7;
        const labels = getDates(days);

        const presentData = labels.map(date =>
            records.filter(r => r.date === date && r.status === 'Present').length
        );
        const absentData = labels.map(date =>
            records.filter(r => r.date === date && r.status === 'Absent').length
        );
        const lateData = labels.map(date =>
            records.filter(r => r.date === date && r.status === 'Late').length
        );

        return {
            labels: labels.map(d => {
                const date = new Date(d);
                const dd = String(date.getDate()).padStart(2, '0');
                const mm = String(date.getMonth() + 1).padStart(2, '0');
                const yy = String(date.getFullYear()).slice(-2);
                return `${dd}/${mm}/${yy}`;
            }),
            datasets: [
                {
                    label: 'Present',
                    data: presentData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                },
                {
                    label: 'Late',
                    data: lateData,
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                },
                {
                    label: 'Absent',
                    data: absentData,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                }
            ]
        };
    }, [records, timeFilter]);

    const sourcesData = useMemo(() => {
        const activeCount = employees.filter(e => e.status === 'Active').length;
        const leaveCount = employees.filter(e => e.status === 'On Leave' || e.status === 'Sick Leave').length;
        const otherCount = employees.length - activeCount - leaveCount;

        return {
            labels: ['Active', 'On Leave', 'Other'],
            datasets: [{
                data: [activeCount, leaveCount, otherCount],
                backgroundColor: ['#106af9ff', '#f59e0b', '#ef4444'],
                borderWidth: 0,
                hoverOffset: 10
            }]
        };
    }, [employees]);

    const sourcesOptions = {
        responsive: true,
        plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } },
            tooltip: { backgroundColor: 'rgba(17, 24, 39, 0.95)', padding: 12 }
        },
        cutout: '70%'
    };

    const attendanceOptions = {
        responsive: true,
        plugins: {
            legend: { position: 'top', labels: { usePointStyle: true, padding: 20 } },
            tooltip: { backgroundColor: 'rgba(17, 24, 39, 0.95)', padding: 12 }
        },
        scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1 } },
            x: { grid: { display: false } }
        },
        maintainAspectRatio: false,
    };

    return (
        <div className="animate-entry">
            <div className="p-3">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <h4 className="fw-bold mb-1 reports-page-title">Reports & Analytics</h4>
                        <p className="text-white small mb-0">Visual overview of workforce data.</p>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="row g-4 mb-4">
                    <div className="col-md-3">
                        <div
                            className="card shadow-sm h-100 border-0 clickable-card report-card-workforce"
                            onClick={() => handleCardClick('Total Workforce', kpis.totalEmployeesList)}
                        >
                            <div className="card-body text-white">
                                <div className="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h6 className="text-white opacity-75 text-uppercase small fw-bold mb-1">Total Workforce</h6>
                                        <h2 className="mb-0 fw-bold">{kpis.totalEmployees}</h2>
                                    </div>
                                    <div className="bg-white bg-opacity-25 p-2 rounded-3">
                                        <i className="bi bi-people fs-4"></i>
                                    </div>
                                </div>
                                <p className="text-white opacity-50 extra-small mb-0 mt-3">Click for details</p>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div
                            className="card shadow-sm h-100 border-0 clickable-card report-card-present"
                            onClick={() => handleCardClick('Present Today', kpis.presentTodayList)}
                        >
                            <div className="card-body text-white">
                                <div className="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h6 className="text-white opacity-75 text-uppercase small fw-bold mb-1">Present Today</h6>
                                        <h2 className="mb-0 fw-bold">{kpis.presentToday}</h2>
                                    </div>
                                    <div className="bg-white bg-opacity-25 p-2 rounded-3">
                                        <i className="bi bi-check2-circle fs-4"></i>
                                    </div>
                                </div>
                                <div className="d-flex align-items-center mt-3">
                                    <div className="progress flex-grow-1 bg-white bg-opacity-25 attendance-progress-container">
                                        <div
                                            className="progress-bar bg-white"
                                            style={{ width: `${(kpis.presentToday / kpis.totalEmployees) * 100 || 0}%` }}
                                        ></div>
                                    </div>
                                    <span className="ms-2 extra-small opacity-75">{Math.round((kpis.presentToday / kpis.totalEmployees) * 100) || 0}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div
                            className="card shadow-sm h-100 border-0 clickable-card report-card-late"
                            onClick={() => handleCardClick('Late Today', kpis.lateTodayList)}
                        >
                            <div className="card-body text-white">
                                <div className="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h6 className="text-white opacity-75 text-uppercase small fw-bold mb-1">Late Arrivals</h6>
                                        <h2 className="mb-0 fw-bold">{kpis.lateToday}</h2>
                                    </div>
                                    <div className="bg-white bg-opacity-25 p-2 rounded-3">
                                        <i className="bi bi-clock-history fs-4"></i>
                                    </div>
                                </div>
                                <p className="text-white opacity-50 extra-small mb-0 mt-3">Needs attention</p>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div
                            className="card shadow-sm h-100 border-0 clickable-card report-card-absent"
                            onClick={() => handleCardClick('Absent Today', kpis.absentTodayList)}
                        >
                            <div className="card-body text-white">
                                <div className="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h6 className="text-white opacity-75 text-uppercase small fw-bold mb-1">Absent Today</h6>
                                        <h2 className="mb-0 fw-bold">{kpis.absentToday}</h2>
                                    </div>
                                    <div className="bg-white bg-opacity-25 p-2 rounded-3">
                                        <i className="bi bi-x-circle fs-4"></i>
                                    </div>
                                </div>
                                <p className="text-white opacity-50 extra-small mb-0 mt-3">Click to view list</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="row g-4">
                    <div className="col-md-8">
                        <div className="card glass-panel shadow-sm">
                            <div className="card-header border-0 bg-transparent text-white fw-bold">Attendance Trends</div>
                            <div className="card-body bg-white chart-container-large">
                                <Line data={attendanceStats} options={attendanceOptions} />
                            </div>
                        </div>
                    </div>
                    <div className="col-md-4">
                        <div className="card glass-panel shadow-sm h-100">
                            <div className="card-header border-0 bg-transparent text-white fw-bold">Status Distribution</div>
                            <div className="card-body bg-white d-flex align-items-center justify-content-center">
                                <div className="chart-container-doughnut">
                                    <Doughnut data={sourcesData} options={sourcesOptions} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Details Modal */}
                <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered scrollable>
                    <Modal.Header closeButton className="bg-light">
                        <Modal.Title className="fw-bold text-primary h5">
                            <i className="bi bi-people-fill me-2"></i>{modalTitle}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="p-0">
                        <Table responsive hover className="mb-0">
                            <thead className="bg-light">
                                <tr>
                                    <th className="ps-3">EMP ID</th>
                                    <th>NAME</th>
                                    <th>ROLE</th>
                                    <th>DEPARTMENT</th>
                                    <th className="text-center">STATUS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {modalData.map(emp => (
                                    <tr key={emp.id}>
                                        <td className="ps-3 fw-bold text-secondary">{emp.emp_id}</td>
                                        <td>
                                            <div className="d-flex align-items-center">
                                                {emp.photo ? (
                                                    <img src={emp.photo} alt="" className="rounded-circle me-2 emp-avatar-img" />
                                                ) : (
                                                    <div className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center me-2 emp-avatar-placeholder">
                                                        {emp.name.charAt(0)}
                                                    </div>
                                                )}
                                                <span className="fw-bold">{emp.name}</span>
                                            </div>
                                        </td>
                                        <td><small className="text-dark">{emp.role}</small></td>
                                        <td><small className="text-dark">{emp.department}</small></td>
                                        <td className="text-center">
                                            <Badge bg={emp.status === 'Active' ? 'success' : 'secondary'} className="rounded-pill">
                                                {emp.status}
                                            </Badge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </Modal.Body>
                    <Modal.Footer className="bg-light">
                        <Button variant="secondary" size="sm" onClick={() => setShowModal(false)}>Close</Button>
                    </Modal.Footer>
                </Modal>
            </div>
        </div>
    );
};

export default AdminReports;
