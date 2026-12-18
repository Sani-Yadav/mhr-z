import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Form } from 'react-bootstrap';
import { useAuth } from '../../context/useAuth';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
    fetchDashboardStats,
    fetchOrganizations,
    fetchEmployees,
    fetchSupportTickets,
    parseFlexibleDate,
    buildReportCSV,
    downloadCSV
} from '../../services/reportsService';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const DATE_RANGES = {
    week: { label: 'Last Week', days: 7 },
    month: { label: 'Last Month', days: 30 },
    quarter: { label: 'Last Quarter', days: 90 },
    year: { label: 'Last Year', days: 365 }
};

const filterByDateRange = (items, dateField, days) => {
    if (!items || !Array.isArray(items) || items.length === 0) return items || [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return items.filter(item => {
        const date = parseFlexibleDate(item[dateField]);
        if (!date) return false;
        return date >= cutoff;
    });
};

const getLatestDate = (items, dateField) => {
    let latest = null;
    for (const item of items) {
        const d = parseFlexibleDate(item[dateField]);
        if (d && (!latest || d > latest)) latest = d;
    }
    return latest;
};

const SuperAdminReports = () => {
    const { getAuthToken } = useAuth();
    const [dateRange, setDateRange] = useState('month');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);

    const [allOrganizations, setAllOrganizations] = useState([]);
    const [allEmployees, setAllEmployees] = useState([]);
    const [allTickets, setAllTickets] = useState([]);
    const [dashboardStats, setDashboardStats] = useState(null);

    const days = DATE_RANGES[dateRange].days;

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const token = await getAuthToken();
            const [stats, orgs, emps, tickets] = await Promise.all([
                fetchDashboardStats(token),
                fetchOrganizations(token),
                fetchEmployees(token),
                fetchSupportTickets(token)
            ]);
            setDashboardStats(stats);
            setAllOrganizations(Array.isArray(orgs) ? orgs : (orgs?.results || []));
            setAllEmployees(Array.isArray(emps) ? emps : (emps?.results || []));
            setAllTickets(Array.isArray(tickets) ? tickets : (tickets?.results || []));
        } catch (err) {
            console.error('Error loading reports data:', err);
            setError('Failed to load reports data. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [getAuthToken]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const orgMap = useMemo(() => {
        const map = {};
        allOrganizations.forEach(o => { map[o.id] = o.name; });
        return map;
    }, [allOrganizations]);

    const stats = dashboardStats?.statistics || {};
    const backendRecentReports = dashboardStats?.recent_reports || [];
    const reportDateById = backendRecentReports.reduce((acc, item) => {
        if (item.id) acc[item.id] = item.date;
        return acc;
    }, {});

    const allTimeTotalCompanies = stats.total_companies ?? allOrganizations.length;
    const activeCompanyCount = stats.active_companies ?? 0;
    const inactiveCompanyCount = stats.inactive_companies ?? 0;
    const pendingCompanyCount = stats.pending_companies ?? 0;
    const activeCompanyPercent = allTimeTotalCompanies > 0
        ? Math.round((activeCompanyCount / allTimeTotalCompanies) * 100)
        : 0;

    const filteredEmployees = useMemo(
        () => filterByDateRange(allEmployees, 'joining_date', days),
        [allEmployees, days]
    );

    const filteredOrganizations = useMemo(
        () => filterByDateRange(allOrganizations, 'created_at', days),
        [allOrganizations, days]
    );

    const filteredTickets = useMemo(
        () => filterByDateRange(allTickets, 'created_at', days),
        [allTickets, days]
    );

    const filteredPendingTickets = filteredTickets.filter(t => t.status === 'Open').length;

    const employeeStatsByCompany = useMemo(() => {
        const companyMap = {};
        filteredEmployees.forEach(emp => {
            const orgName = orgMap[emp.organization] || 'Unknown';
            if (!companyMap[orgName]) {
                companyMap[orgName] = { total: 0, active: 0 };
            }
            companyMap[orgName].total++;
            if (emp.status === 'Active' || !emp.prev_exit_date) {
                companyMap[orgName].active++;
            }
        });

        const sorted = Object.entries(companyMap)
            .sort((a, b) => b[1].total - a[1].total)
            .slice(0, 8);

        return {
            labels: sorted.map(([name]) => name),
            datasets: [
                {
                    label: 'Total Employees',
                    data: sorted.map(([, v]) => v.total),
                    backgroundColor: 'rgba(54, 162, 235, 0.7)'
                },
                {
                    label: 'Active Employees',
                    data: sorted.map(([, v]) => v.active),
                    backgroundColor: 'rgba(75, 192, 192, 0.7)'
                }
            ]
        };
    }, [filteredEmployees, orgMap]);

    const companyStatusData = useMemo(() => ({
        labels: ['Active', 'Inactive', 'Pending'],
        datasets: [
            {
                data: [activeCompanyCount, inactiveCompanyCount, pendingCompanyCount],
                backgroundColor: [
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(108, 117, 125, 0.8)',
                    'rgba(255, 193, 7, 0.8)'
                ],
                borderWidth: 2
            }
        ]
    }), [activeCompanyCount, inactiveCompanyCount, pendingCompanyCount]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: { position: 'top' }
        }
    };

    const recentReports = useMemo(() => {
        const filteredOrgDate = getLatestDate(filteredOrganizations, 'created_at');
        const filteredEmpDate = getLatestDate(filteredEmployees, 'joining_date');
        const filteredTicketDate = getLatestDate(filteredTickets, 'created_at');

        const fmt = (d) => d ? d.toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

        const reports = [
            {
                id: 'emp-count',
                name: 'Employee Count Report',
                icon: 'bi-people',
                color: 'primary',
                date: reportDateById['emp-count'] || fmt(filteredEmpDate),
                generateCSV: () => {
                    const rows = allEmployees.map(e => ({
                        Name: `${e.name || ''} ${e.surname || ''}`.trim(),
                        Email: e.email || '',
                        Company: orgMap[e.organization] || '',
                        Department: e.department || '',
                        Role: e.role || '',
                        Status: e.status || '',
                        JoiningDate: e.joining_date || '',
                        Phone: e.phone || ''
                    }));
                    return buildReportCSV(rows, [
                        { key: 'Name', label: 'Name' },
                        { key: 'Email', label: 'Email' },
                        { key: 'Company', label: 'Company' },
                        { key: 'Department', label: 'Department' },
                        { key: 'Role', label: 'Role' },
                        { key: 'Status', label: 'Status' },
                        { key: 'JoiningDate', label: 'Joining Date' },
                        { key: 'Phone', label: 'Phone' }
                    ]);
                }
            },
            {
                id: 'company-activity',
                name: 'Company Activity Report',
                icon: 'bi-building',
                color: 'success',
                date: reportDateById['company-activity'] || fmt(filteredOrgDate),
                generateCSV: () => {
                    const rows = allOrganizations.map(o => ({
                        Name: o.name || '',
                        Email: o.email || '',
                        BusinessType: o.business_type || '',
                        Mobile: o.mobile || '',
                        CreatedAt: o.created_at ? new Date(o.created_at).toLocaleDateString() : ''
                    }));
                    return buildReportCSV(rows, [
                        { key: 'Name', label: 'Company Name' },
                        { key: 'Email', label: 'Email' },
                        { key: 'BusinessType', label: 'Business Type' },
                        { key: 'Mobile', label: 'Mobile' },
                        { key: 'CreatedAt', label: 'Created Date' }
                    ]);
                }
            },
            {
                id: 'attendance-summary',
                name: 'Attendance Summary',
                icon: 'bi-calendar-check',
                color: 'info',
                date: reportDateById['attendance-summary'] || fmt(filteredEmpDate),
                generateCSV: () => {
                    const rows = filteredEmployees.map(e => ({
                        Name: `${e.name || ''} ${e.surname || ''}`.trim(),
                        Email: e.email || '',
                        Company: orgMap[e.organization] || '',
                        Department: e.department || '',
                        Status: e.status || 'Active',
                        JoiningDate: e.joining_date || ''
                    }));
                    return buildReportCSV(rows, [
                        { key: 'Name', label: 'Employee' },
                        { key: 'Email', label: 'Email' },
                        { key: 'Company', label: 'Company' },
                        { key: 'Department', label: 'Department' },
                        { key: 'Status', label: 'Status' },
                        { key: 'JoiningDate', label: 'Joining Date' }
                    ]);
                }
            },
            {
                id: 'support-tickets',
                name: 'Support Tickets Overview',
                icon: 'bi-ticket',
                color: 'warning',
                date: reportDateById['support-tickets'] || fmt(filteredTicketDate),
                generateCSV: () => {
                    const rows = allTickets.map(t => ({
                        FullName: t.full_name || '',
                        Email: t.email || '',
                        Category: t.category || '',
                        Priority: t.priority || '',
                        Status: t.status || '',
                        CreatedAt: t.created_at ? new Date(t.created_at).toLocaleDateString() : ''
                    }));
                    return buildReportCSV(rows, [
                        { key: 'FullName', label: 'Name' },
                        { key: 'Email', label: 'Email' },
                        { key: 'Category', label: 'Category' },
                        { key: 'Priority', label: 'Priority' },
                        { key: 'Status', label: 'Status' },
                        { key: 'CreatedAt', label: 'Created Date' }
                    ]);
                }
            },
            {
                id: 'payroll-overview',
                name: 'Payroll Overview',
                icon: 'bi-cash',
                color: 'danger',
                date: reportDateById['payroll-overview'] || fmt(filteredEmpDate),
                generateCSV: () => {
                    const rows = allEmployees.map(e => ({
                        Name: `${e.name || ''} ${e.surname || ''}`.trim(),
                        Company: orgMap[e.organization] || '',
                        Department: e.department || '',
                        BasicSalary: e.basic_salary || 0,
                        HRA: e.hra || 0,
                        GrossSalary: e.gross_salary || 0
                    }));
                    return buildReportCSV(rows, [
                        { key: 'Name', label: 'Employee' },
                        { key: 'Company', label: 'Company' },
                        { key: 'Department', label: 'Department' },
                        { key: 'BasicSalary', label: 'Basic Salary' },
                        { key: 'HRA', label: 'HRA' },
                        { key: 'GrossSalary', label: 'Gross Salary' }
                    ]);
                }
            }
        ];

        return reports;
    }, [allEmployees, allOrganizations, allTickets, filteredEmployees, filteredOrganizations, filteredTickets, orgMap]);

    const reportsPerPage = 5;
    const totalPages = Math.ceil(recentReports.length / reportsPerPage);
    const visibleReports = useMemo(() => {
        const start = (currentPage - 1) * reportsPerPage;
        return recentReports.slice(start, start + reportsPerPage);
    }, [currentPage, recentReports]);

    const handlePageChange = useCallback((newPage) => {
        setCurrentPage(newPage);
    }, []);

    const handleExportReport = useCallback(() => {
        const rows = [
            { metric: 'Total Employees', value: filteredEmployees.length },
            { metric: 'Total Companies', value: filteredOrganizations.length },
            { metric: 'Active Companies', value: activeCompanyCount },
            { metric: 'Active Companies %', value: `${activeCompanyPercent}%` },
            { metric: 'Pending Tickets', value: filteredPendingTickets },
            { metric: 'Date Range', value: DATE_RANGES[dateRange].label },
            { metric: 'Generated On', value: new Date().toLocaleDateString() }
        ];
        const csv = buildReportCSV(rows, [
            { key: 'metric', label: 'Metric' },
            { key: 'value', label: 'Value' }
        ]);
        downloadCSV(csv, `reports-export-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`);
    }, [filteredEmployees.length, filteredOrganizations.length, activeCompanyCount, activeCompanyPercent, filteredPendingTickets, dateRange]);

    const handleDownloadReport = useCallback((report) => {
        const csv = report.generateCSV();
        const filename = `${report.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.csv`;
        downloadCSV(csv, filename);
    }, []);

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-5">
                <div className="text-danger mb-3">
                    <i className="bi bi-exclamation-triangle fs-1"></i>
                </div>
                <h5 className="text-muted">{error}</h5>
                <Button variant="primary" onClick={loadData} className="mt-3">
                    <i className="bi bi-arrow-clockwise me-1"></i> Retry
                </Button>
            </div>
        );
    }

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <div>
                    <h4 className="text-brand fw-bold mb-0">Reports</h4>
                    <p className="text-muted small mb-0">View and generate platform-wide reports</p>
                </div>
                <div className="d-flex gap-2">
                    <Form.Select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                        style={{ width: 'auto' }}
                    >
                        <option value="week">Last Week</option>
                        <option value="month">Last Month</option>
                        <option value="quarter">Last Quarter</option>
                        <option value="year">Last Year</option>
                    </Form.Select>
                    <Button variant="primary" onClick={handleExportReport}>
                        <i className="bi bi-download me-1"></i> Export Report
                    </Button>
                </div>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-md-3">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-body text-center">
                            <div className="fs-1 text-primary mb-2">
                                <i className="bi bi-people"></i>
                            </div>
                            <h3 className="fw-bold mb-0">{filteredEmployees.length.toLocaleString()}</h3>
                            <div className="text-muted small">Total Employees</div>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-body text-center">
                            <div className="fs-1 text-success mb-2">
                                <i className="bi bi-building"></i>
                            </div>
                            <h3 className="fw-bold mb-0">{filteredOrganizations.length}</h3>
                            <div className="text-muted small">Total Companies</div>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-body text-center">
                            <div className="fs-1 text-info mb-2">
                                <i className="bi bi-check-circle"></i>
                            </div>
                            <h3 className="fw-bold mb-0">{activeCompanyPercent}%</h3>
                            <div className="text-muted small">Active Companies</div>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-body text-center">
                            <div className="fs-1 text-warning mb-2">
                                <i className="bi bi-ticket"></i>
                            </div>
                            <h3 className="fw-bold mb-0">{filteredPendingTickets}</h3>
                            <div className="text-muted small">Pending Tickets</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-lg-8">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-header bg-white border-0 pb-0">
                            <h6 className="fw-bold mb-0">Employee Distribution by Company</h6>
                        </div>
                        <div className="card-body">
                            {employeeStatsByCompany.labels.length > 0 ? (
                                <Bar data={employeeStatsByCompany} options={chartOptions} />
                            ) : (
                                <div className="text-center text-muted py-4">No employee data available</div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="col-lg-4">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-header bg-white border-0 pb-0">
                            <h6 className="fw-bold mb-0">Company Status</h6>
                        </div>
                        <div className="card-body">
                            {allTimeTotalCompanies > 0 ? (
                                <Doughnut data={companyStatusData} options={chartOptions} />
                            ) : (
                                <div className="text-center text-muted py-4">No company data available</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="card shadow-sm border-0">
                <div className="card-header bg-white border-0 pb-0">
                    <h6 className="fw-bold mb-0">Recent Reports</h6>
                </div>
                <div className="card-body">
                    <div className="list-group list-group-flush">
                                {visibleReports.map(report => (
                            <div key={report.id} className="list-group-item d-flex align-items-center gap-3 border-0 px-0 py-3">
                                <div className={`icon-box bg-${report.color} bg-opacity-10 text-${report.color} p-2 rounded-circle`}>
                                    <i className={`bi ${report.icon}`}></i>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-bold">{report.name}</div>
                                    <div className="text-muted small">Generated on {new Date(report.date).toLocaleDateString()}</div>
                                </div>
                                <div className="d-flex gap-1">
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        className="text-dark"
                                        onClick={() => handleDownloadReport(report)}
                                        title="Download Report"
                                    >
                                        <i className="bi bi-download"></i>
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                    {totalPages > 1 && (
                        <div className="d-flex justify-content-end mt-3 gap-2">
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                disabled={currentPage === 1}
                                onClick={() => handlePageChange(currentPage - 1)}
                            >
                                Previous
                            </Button>
                            <div className="align-self-center text-muted small">
                                Page {currentPage} of {totalPages}
                            </div>
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                disabled={currentPage === totalPages}
                                onClick={() => handlePageChange(currentPage + 1)}
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SuperAdminReports;
