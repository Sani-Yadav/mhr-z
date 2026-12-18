import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { apiUrl } from '../config/api';
import { AttendanceContext } from './AttendanceContextObject';

export const AttendanceProvider = ({ children }) => {
    const { user, getAuthToken } = useAuth();
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);

    const extractAttendanceErrorMessage = (err) => {
        if (!err || typeof err !== 'object') {
            return 'Failed to save attendance.';
        }

        if (typeof err.detail === 'string' && err.detail.trim()) return err.detail;
        if (Array.isArray(err.non_field_errors) && err.non_field_errors[0]) return err.non_field_errors[0];
        if (typeof err.message === 'string' && err.message.trim()) return err.message;

        for (const [field, value] of Object.entries(err)) {
            if (Array.isArray(value) && value[0]) {
                return `${field}: ${value[0]}`;
            }
            if (typeof value === 'string' && value.trim()) {
                return `${field}: ${value}`;
            }
        }

        return 'Failed to save attendance.';
    };

    const fetchAttendance = useCallback(async () => {
        if (!user?.organizationId) return;
        try {
            setLoading(true);
            const token = await getAuthToken();
            const response = await fetch(apiUrl(`/api/attendance/?organization=${user.organizationId}`), {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            });
            if (response.ok) {
                const data = await response.json();
                // Map backend snake_case to frontend camelCase
                const mapped = data.map(r => ({
                    id: r.id,
                    organizationId: r.organization,
                    empId: r.employee,
                    emp_id: r.emp_id, // Custom code
                    email: r.email,
                    name: r.name,
                    date: r.date,
                    timeIn: r.time_in,
                    timeOut: r.time_out,
                    status: r.status,
                    adminAction: r.admin_action
                }));
                setRecords(mapped);
            }
        } catch (error) {
            console.error('Error fetching attendance:', error);
        } finally {
            setLoading(false);
        }
    }, [getAuthToken, user?.organizationId]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const adminAddRecord = async (data) => {
        try {
            const token = await getAuthToken();
            const body = {
                organization: user?.organizationId,
                employee: data.empId, // This is the DB ID
                emp_id: data.employeeCode || data.emp_id, // Custom code
                email: data.email,
                name: data.name,
                date: data.date,
                time_in: data.timeIn || '09:00 AM (Manual)',
                time_out: data.timeOut || '-',
                status: data.status,
                admin_action: 'Admin Marked'
            };

            const response = await fetch(apiUrl('/api/attendance/'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: JSON.stringify(body)
            });

            if (response.ok) {
                await fetchAttendance();
                return { success: true, message: 'Attendance marked successfully.' };
            } else {
                const err = await response.json();
                return { success: false, message: err.non_field_errors?.[0] || 'Already exists or error.' };
            }
        } catch {
            return { success: false, message: 'Server error.' };
        }
    };

    const bulkAdminAddRecords = async (recordsArray) => {
        try {
            const token = await getAuthToken();
            for (const data of recordsArray) {
                const existing = records.find(r =>
                    (String(r.empId) === String(data.empId)) &&
                    r.date === data.date
                );

                const body = {
                    organization: user?.organizationId,
                    employee: data.empId,
                    emp_id: data.emp_id,
                    email: data.email,
                    name: data.name,
                    date: data.date,
                    time_in: data.timeIn || '09:00 AM (Manual)',
                    time_out: data.timeOut || data.time_out || '-',
                    status: data.status,
                    admin_action: existing ? 'Admin Updated' : 'Admin Marked'
                };

                const url = apiUrl(existing ? `/api/attendance/${existing.id}/` : '/api/attendance/');
                const method = existing ? 'PATCH' : 'POST';

                const response = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': token ? `Bearer ${token}` : ''
                    },
                    body: JSON.stringify(body)
                });

                if (!response.ok) {
                    let message = 'Failed to save attendance.';
                    try {
                        const err = await response.json();
                        message = extractAttendanceErrorMessage(err);
                    } catch {
                        // ignore parse errors
                    }
                    return { success: false, message };
                }
            }
            await fetchAttendance();
            return { success: true, message: 'Attendance saved successfully.' };
        } catch (error) {
            console.error('Bulk attendance error:', error);
            return { success: false, message: 'Server error while saving attendance.' };
        }
    };

    const updateRecord = async (id, updates) => {
        try {
            const token = await getAuthToken();
            // Map camelCase to snake_case for backend
            const body = {};
            if (updates.status) body.status = updates.status;
            if (updates.timeIn) body.time_in = updates.timeIn;
            if (updates.timeOut) body.time_out = updates.timeOut;
            body.admin_action = updates.adminAction || 'Admin Updated';

            const response = await fetch(apiUrl(`/api/attendance/${id}/`), {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: JSON.stringify(body)
            });

            if (response.ok) {
                await fetchAttendance();
                return { success: true, message: 'Record updated.' };
            }
        } catch {
            return { success: false, message: 'Short error.' };
        }
    };

    const deleteRecord = async (id) => {
        try {
            const token = await getAuthToken();
            const response = await fetch(apiUrl(`/api/attendance/${id}/`), {
                method: 'DELETE',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            });
            if (response.ok) {
                setRecords(prev => prev.filter(r => r.id !== id));
                return { success: true, message: 'Record deleted.' };
            }
        } catch {
            return { success: false };
        }
    };

    const getStats = () => {
        const total = records.length;
        const present = records.filter(r => r.status === 'Present').length;
        const absent = records.filter(r => r.status === 'Absent').length;
        const late = records.filter(r => r.status === 'Late').length;
        const el = records.filter(r => r.status === 'Earn Leave').length;
        const sl = records.filter(r => r.status === 'Sick Leave').length;
        const cl = records.filter(r => r.status === 'Casual Leave').length;
        return { total, present, absent, late, el, sl, cl };
    };

    return (
        <AttendanceContext.Provider value={{
            records,
            loading,
            adminAddRecord,
            bulkAdminAddRecords,
            updateRecord,
            deleteRecord,
            getStats,
            refreshAttendance: fetchAttendance
        }}>
            {children}
        </AttendanceContext.Provider>
    );
};
