import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import axios from 'axios';
import {
    Card,
    Col,
    Row,
    Spinner,
    Button,
    ListGroup,
    Badge,
} from 'react-bootstrap';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const StatCard = ({ title, value, icon, color, onClick }) => (
    <Card
        className={`shadow-sm border-0 h-100 bg-${color}-subtle text-${color}-emphasis`}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={(e) => {
            if (onClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onClick();
            }
        }}
        style={onClick ? { cursor: 'pointer' } : undefined}
    >
        <Card.Body>
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <h6 className="text-uppercase small fw-bold opacity-75">{title}</h6>
                    <h2 className="fw-bold mb-0">{value}</h2>
                </div>
                <div className={`icon-box-lg bg-${color} text-white rounded-3`}>
                    <i className={`bi ${icon} fs-2`}></i>
                </div>
            </div>
        </Card.Body>
    </Card>
);

const RecentActivities = ({ activities }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 3;

    // Calculate total pages based on activities and items per page
    const totalPages = Math.ceil(activities.length / itemsPerPage);

    // Get the activities for the current page
    const currentActivities = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return activities.slice(startIndex, startIndex + itemsPerPage);
    }, [activities, currentPage, itemsPerPage]);

    const handleNext = () => {
        setCurrentPage(prev => Math.min(prev + 1, totalPages));
    };

    const handlePrev = () => {
        setCurrentPage(prev => Math.max(prev - 1, 1));
    };

    const formatDate = (isoString) => {
        if (!isoString) return '';
        const date = new Date(isoString);
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    return (
        <Card className="shadow-sm border-0 h-100">
            <Card.Header className="bg-white border-0 pt-3">
                <h5 className="fw-bold text-primary mb-0">Recent Activities</h5>
                <p className="text-muted small mb-0">Newly registered companies</p>
            </Card.Header>
            <Card.Body>
                {activities.length === 0 ? (
                    <div className="text-center text-muted py-4">No recent activities.</div>
                ) : (
                    <ListGroup variant="flush">
                        {currentActivities.map(activity => (
                            <ListGroup.Item key={activity.id} className="d-flex justify-content-between align-items-center px-0">
                                <div>
                                    <div className="fw-bold">{activity.name}</div>
                                    <small className="text-muted">{activity.email}</small>
                                </div>
                                <Badge bg="light" text="dark" className="fw-normal">{formatDate(activity.created_at)}</Badge>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                )}
            </Card.Body>
            {totalPages > 1 && (
                <Card.Footer className="bg-white border-0 d-flex justify-content-between align-items-center">
                    <Button variant="outline-secondary" size="sm" onClick={handlePrev} disabled={currentPage === 1} className="text-dark">
                        <i className="bi bi-arrow-left"></i> Previous
                    </Button>
                    <span className="text-muted small">Page {currentPage} of {totalPages}</span>
                    <Button variant="outline-secondary" size="sm" onClick={handleNext} disabled={currentPage === totalPages} className="text-dark">
                        Next <i className="bi bi-arrow-right"></i>
                    </Button>
                </Card.Footer>
            )}
        </Card>
    );
};

const SuperAdminDashboard = () => {
    const { getAuthToken } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);

    // Fetch dashboard statistics from database
    const fetchDashboardStats = useCallback(async () => {
        try {
            setStatsLoading(true);
            const token = await getAuthToken();
            const response = await axios.get('/api/super-admin/dashboard-stats/', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            setStats(response.data);
        } catch (err) {
            console.error('Dashboard stats fetch error:', err);
        } finally {
            setStatsLoading(false);
        }
    }, [getAuthToken]);

    // Dynamic stats
    const companyStats = {
        totalCompanies: stats?.statistics?.total_companies ?? 0,
        activeCompanies: stats?.statistics?.active_companies ?? 0,
        totalEmployees: stats?.statistics?.total_employees ?? 0,
        activeUsers: stats?.statistics?.active_users ?? 0
    };

    const lineChartData = {
        labels: stats?.monthly_new_employees?.labels || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
            {
                label: 'New Employees Added',
                data: stats?.monthly_new_employees?.data || [0, 0, 0, 0, 0, 0],
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                tension: 0.4
            }
        ]
    };

    const barChartData = {
        labels: stats?.top_companies?.map(c => c.name) || [],
        datasets: [
            {
                label: 'Employees',
                data: stats?.top_companies?.map(c => c.employee_count) || [],
                backgroundColor: [
                    'rgba(255, 99, 132, 0.7)',
                    'rgba(54, 162, 235, 0.7)',
                    'rgba(255, 206, 86, 0.7)',
                    'rgba(75, 192, 192, 0.7)',
                    'rgba(153, 102, 255, 0.7)'
                ]
            }
        ]
    };

    const doughnutChartData = {
        labels: ['Active', 'Inactive', 'Pending'],
        datasets: [
            {
                data: [
                    stats?.statistics?.active_companies || 0,
                    stats?.statistics?.inactive_companies || 0,
                    stats?.statistics?.pending_companies || 0
                ],
                backgroundColor: [
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(108, 117, 125, 0.8)',
                    'rgba(255, 193, 7, 0.8)'
                ],
                borderColor: [
                    'rgba(40, 167, 69, 1)',
                    'rgba(108, 117, 125, 1)',
                    'rgba(255, 193, 7, 1)'
                ],
                borderWidth: 2
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: {
                position: 'top'
            }
        },
        scales: {
            y: {
                beginAtZero: true
            }
        }
    };

    const doughnutChartOptions = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: {
                position: 'top',
            },
        },
    };

    // Initial fetch of data
    useEffect(() => {
        fetchDashboardStats();
    }, [fetchDashboardStats]);

    if (statsLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Super Admin Dashboard</h4>
                    <p className="text-muted small mb-0">Welcome back! Here's an overview of your HR platform.</p>
                </div>
                <div>
                    <Button variant="outline-primary" onClick={fetchDashboardStats} disabled={statsLoading}>
                        {statsLoading ? (
                            <>
                                <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />
                                <span className="ms-2">Refreshing...</span>
                            </>
                        ) : (
                            <>
                                <i className="bi bi-arrow-clockwise me-1"></i> Refresh
                            </>
                        )}
                    </Button>
                </div>
            </div>

            <div className="row g-3 mb-4">
                <Col md={3} className="animate-entry">
                    <StatCard
                        title="Total Companies"
                        value={companyStats.totalCompanies}
                        icon="bi-buildings"
                        color="primary"
                        onClick={() => navigate('/super-admin/company-management?status=all')}
                    />
                </Col>
                <Col md={3} className="animate-entry delay-100">
                    <StatCard
                        title="Active Companies"
                        value={companyStats.activeCompanies}
                        icon="bi-check-circle"
                        color="success"
                        onClick={() => navigate('/super-admin/company-management?status=Active')}
                    />
                </Col>
                <Col md={3} className="animate-entry delay-200">
                    <StatCard title="Total Employees" value={companyStats.totalEmployees} icon="bi-people" color="info" />
                </Col>
                <Col md={3} className="animate-entry delay-300">
                    <StatCard title="Active Users" value={companyStats.activeUsers} icon="bi-person-check" color="warning" />
                </Col>
            </div>

                    <div className="row g-3 mb-4">
                        <div className="col-lg-8 animate-entry">
                            <div className="card shadow-sm border-0 h-100">
                                <div className="card-header bg-white border-0 pb-0">
                                    <h6 className="fw-bold mb-0">Growth Trends</h6>
                                </div>
                                <div className="card-body">
                                    <Line data={lineChartData} options={chartOptions} />
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-4 animate-entry delay-100">
                            <div className="card shadow-sm border-0 h-100">
                                <div className="card-header bg-white border-0 pb-0">
                                    <h6 className="fw-bold mb-0">Company Status</h6>
                                </div>
                                <div className="card-body">
                                    <Doughnut data={doughnutChartData} options={doughnutChartOptions} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="row g-3">
                        <div className="col-lg-6 animate-entry">
                            <div className="card shadow-sm border-0 h-100">
                                <div className="card-header bg-white border-0 pb-0">
                                    <h6 className="fw-bold mb-0">Top Companies by Employees</h6>
                                </div>
                                <div className="card-body">
                                    <Bar data={barChartData} options={chartOptions} />
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-6 animate-entry delay-100">
                            <div className="card shadow-sm border-0 h-100">
                                <RecentActivities activities={stats?.recent_companies || []} />
                            </div>
                        </div>
                    </div>

        </div>
    );
};

export default SuperAdminDashboard;
