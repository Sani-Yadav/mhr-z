import axios from 'axios';

const buildHeaders = (token) => ({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
});

export const fetchDashboardStats = async (token) => {
    const response = await axios.get('/api/super-admin/dashboard-stats/', {
        headers: buildHeaders(token)
    });
    return response.data;
};

export const fetchOrganizations = async (token) => {
    const response = await axios.get('/api/organizations/', {
        headers: buildHeaders(token)
    });
    return response.data;
};

export const fetchEmployees = async (token) => {
    const response = await axios.get('/api/employees/', {
        headers: buildHeaders(token)
    });
    return response.data;
};

export const fetchSupportTickets = async (token) => {
    const response = await axios.get('/api/support-tickets/', {
        headers: buildHeaders(token)
    });
    return response.data;
};

export const parseFlexibleDate = (dateStr) => {
    if (!dateStr) return null;
    const s = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return new Date(s);
    if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) {
        const [d, m, y] = s.split('/');
        return new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    }
    if (/^\d{2}-\d{2}-\d{4}/.test(s)) {
        const [m, d, y] = s.split('-');
        return new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    }
    const parsed = new Date(s);
    return isNaN(parsed.getTime()) ? null : parsed;
};

export const buildReportCSV = (rows, columns) => {
    const header = columns.map(c => c.label).join(',');
    const body = rows.map(row => columns.map(c => {
        const val = row[c.key] ?? '';
        const escaped = String(val).replace(/"/g, '""');
        return `"${escaped}"`;
    }).join(',')).join('\n');
    return `${header}\n${body}`;
};

export const downloadCSV = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
