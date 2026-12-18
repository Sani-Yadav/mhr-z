import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useEmployees } from '../../context/useEmployees';
import { useAttendance } from '../../context/useAttendance';
import { Alert, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import * as XLSX from 'xlsx';
import '../../assets/css/AdminAttendance.css';

const AdminAttendance = () => {
    const { employees, loading } = useEmployees();
    const { bulkAdminAddRecords, records, refreshAttendance } = useAttendance();
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA'));
    const [timeInInputs, setTimeInInputs] = useState({});
    const [timeOutInputs, setTimeOutInputs] = useState({});
    const [attendanceState, setAttendanceState] = useState({});
    const [selectedShift, setSelectedShift] = useState('All');
    const [error, setError] = useState(null);
    const [importing, setImporting] = useState(false);
    const fileInputRef = useRef(null);
    const rowRefs = useRef({}); // For auto-scrolling

    const NON_WORKING_STATUSES = new Set(['Absent', 'Earn Leave', 'Sick Leave', 'Casual Leave', 'Pending Approval']);
    const EDITABLE_TIME_STATUSES = new Set(['Late', 'Half Day']);

    const parseDate = (dateStr) => {
        if (!dateStr) return null;
        const parts = String(dateStr).split(/[-/]/);
        if (parts.length === 3) {
            let d;
            if (parts[0].length === 4) {
                d = new Date(parts[0], parseInt(parts[1]) - 1, parts[2]);
            } else {
                d = new Date(parts[2], parseInt(parts[1]) - 1, parts[0]);
            }
            d.setHours(0, 0, 0, 0);
            return d;
        }
        let d = new Date(dateStr);
        if (!isNaN(d.getTime())) {
            d.setHours(0, 0, 0, 0);
            return d;
        }
        return null;
    };

    const toIsoDateString = (dateValue) => {
        if (!dateValue) return '';

        if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
            return dateValue.toLocaleDateString('en-CA');
        }

        if (typeof dateValue === 'number') {
            const parsedExcelDate = XLSX.SSF.parse_date_code(dateValue);
            if (parsedExcelDate) {
                const jsDate = new Date(parsedExcelDate.y, parsedExcelDate.m - 1, parsedExcelDate.d);
                jsDate.setHours(0, 0, 0, 0);
                return jsDate.toLocaleDateString('en-CA');
            }
        }

        const parsedDate = parseDate(dateValue);
        return parsedDate ? parsedDate.toLocaleDateString('en-CA') : '';
    };

    const selectedDateObj = useMemo(() => {
        const date = new Date(selectedDate);
        date.setHours(0, 0, 0, 0);
        return date;
    }, [selectedDate]);

    const normalizeTimeInputValue = (value) => {
        if (!value) return '';
        const match = String(value).trim().match(/^(\d{1,2}):(\d{2})/);
        if (!match) return '';
        const hours = String(parseInt(match[1], 10)).padStart(2, '0');
        return `${hours}:${match[2]}`;
    };

    const parseStoredTimeToInput = useCallback((storedTime) => {
        if (!storedTime) return '';
        const raw = String(storedTime).trim();
        const twelveHourMatch = raw.match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i);
        if (twelveHourMatch) {
            let [, h, m, ampm] = twelveHourMatch;
            let hours = parseInt(h, 10);
            if (ampm.toUpperCase() === 'PM' && hours < 12) hours += 12;
            if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
            return `${String(hours).padStart(2, '0')}:${m}`;
        }
        return normalizeTimeInputValue(raw);
    }, []);

    const getShiftDefaults = (emp) => {
        const fallbackByShift = {
            'General': { shiftFrom: '09:00', shiftTo: '17:30' },
            'Shift A': { shiftFrom: '06:00', shiftTo: '14:30' },
            'Shift B': { shiftFrom: '14:00', shiftTo: '22:00' },
            'Shift C': { shiftFrom: '22:00', shiftTo: '06:00' }
        };

        const fallback = fallbackByShift[emp.shift] || { shiftFrom: '', shiftTo: '' };

        return {
            shiftFrom: normalizeTimeInputValue(emp.shift_from) || fallback.shiftFrom,
            shiftTo: normalizeTimeInputValue(emp.shift_to) || fallback.shiftTo
        };
    };

    // Show employees who are active on the selected date
    const filteredEmployees = useMemo(() => (
        employees.filter(emp => {
            const joinDate = parseDate(emp.joining_date || emp.joiningDate);
            const exitDate = parseDate(emp.prev_exit_date || emp.prevExitDate);
            const hasExitValue = Boolean(emp.prev_exit_date || emp.prevExitDate);
            const isActive = (emp.status || 'Active') === 'Active';

            // Hide if a malformed exit date string is present
            if (hasExitValue && !exitDate) return false;

            // Must fall within [joinDate, exitDate] window (inclusive)
            const activeOnDate =
                (!joinDate || selectedDateObj >= joinDate) &&
                (!exitDate || selectedDateObj <= exitDate);
            if (!activeOnDate) return false;

            // Inactive without exit date should not appear
            if (!isActive && !exitDate) return false;

            // Shift filter
            if (selectedShift !== 'All') {
                return emp.shift === selectedShift;
            }

            return true;
        })
    ), [employees, selectedDateObj, selectedShift]);

    // Sync state with existing records when date or employees change
    React.useEffect(() => {
        const initialState = {};
        const initialTimeIn = {};
        const initialTimeOut = {};
        filteredEmployees.forEach(emp => {
            const existing = records.find(r =>
                (String(r.empId) === String(emp.id) || String(r.employee) === String(emp.id)) &&
                r.date === selectedDate
            );
            if (existing) {
                initialState[emp.id] = existing.status;
                const parsedTimeIn = parseStoredTimeToInput(existing.timeIn);
                const parsedTimeOut = parseStoredTimeToInput(existing.timeOut);
                if (parsedTimeIn) initialTimeIn[emp.id] = parsedTimeIn;
                if (parsedTimeOut) initialTimeOut[emp.id] = parsedTimeOut;
            }
        });
        setAttendanceState(initialState);
        setTimeInInputs(initialTimeIn);
        setTimeOutInputs(initialTimeOut);
    }, [filteredEmployees, parseStoredTimeToInput, records, selectedDate]);

    // Sync state with existing records when date or employees change

    const clearEmployeeTimeOverrides = (empId) => {
        setTimeInInputs(prev => {
            if (!(empId in prev)) return prev;
            const next = { ...prev };
            delete next[empId];
            return next;
        });

        setTimeOutInputs(prev => {
            if (!(empId in prev)) return prev;
            const next = { ...prev };
            delete next[empId];
            return next;
        });
    };

    const handleStatusChange = (emp, status) => {
        const empId = emp.id;
        setAttendanceState(prev => ({
            ...prev,
            [empId]: status
        }));
        setError(null);

        if (status === 'Present' || NON_WORKING_STATUSES.has(status)) {
            clearEmployeeTimeOverrides(empId);
        }

        // Auto-scroll logic: find current index and scroll to next
        const currentIndex = filteredEmployees.findIndex(emp => emp.id === empId);
        if (currentIndex !== -1 && currentIndex < filteredEmployees.length - 1) {
            const nextEmp = filteredEmployees[currentIndex + 1];
            setTimeout(() => {
                const nextRow = rowRefs.current[nextEmp.id];
                if (nextRow) {
                    nextRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 100);
        }
    };

    const handleTimeInChange = (empId, timeVal) => {
        setTimeInInputs(prev => ({
            ...prev,
            [empId]: timeVal
        }));
    };

    const handleTimeOutChange = (empId, timeVal) => {
        setTimeOutInputs(prev => ({
            ...prev,
            [empId]: timeVal
        }));
    };

    const formatTimeAMPM = (time24) => {
        if (!time24) return '';
        const [h, m] = time24.split(':');
        let hours = parseInt(h);
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12; // 0 becomes 12
        return `${hours}:${m} ${ampm}`;
    };

    const getEffectiveTimeValue = (emp, type, statusOverride = attendanceState[emp.id]) => {
        const status = statusOverride;
        if (status && NON_WORKING_STATUSES.has(status)) return '';

        const enteredValue = type === 'in' ? timeInInputs[emp.id] : timeOutInputs[emp.id];
        if (enteredValue) return enteredValue;

        const { shiftFrom, shiftTo } = getShiftDefaults(emp);
        return type === 'in' ? shiftFrom : shiftTo;
    };

    const isTimeEditable = (status) => EDITABLE_TIME_STATUSES.has(status);

    const normalizeStatus = (raw) => {
        if (!raw) return '';
        const v = String(raw).trim().toUpperCase();
        const map = {
            'EL': 'Earn Leave', 'EARN LEAVE': 'Earn Leave', 'EARNED LEAVE': 'Earn Leave',
            'SL': 'Sick Leave', 'SICK LEAVE': 'Sick Leave',
            'CL': 'Casual Leave', 'CASUAL LEAVE': 'Casual Leave',
            'HALF DAY': 'Half Day', 'HALFDAY': 'Half Day', 'HD': 'Half Day',
            'PRESENT': 'Present', 'P': 'Present',
            'ABSENT': 'Absent', 'A': 'Absent',
            'LATE': 'Late', 'L': 'Late',
            'PENDING APPROVAL': 'Pending Approval',
        };
        return map[v] || '';
    };

    const normalizeTimeTo12h = (value) => {
        if (!value) return '-';
        const str = String(value).trim();
        // Check if already is 09:00 AM format
        if (/^\d{1,2}:\d{2}\s+(AM|PM)$/i.test(str)) return str.toUpperCase();
        
        const t24 = str.match(/^(\d{1,2}):(\d{2})/);
        if (t24) {
            let [, h, m] = t24;
            let hrs = parseInt(h, 10);
            const mer = hrs >= 12 ? 'PM' : 'AM';
            hrs = hrs % 12 || 12;
            return `${hrs}:${m} ${mer}`;
        }
        return '-';
    };

    const handleImportFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError(null);
        setImporting(true);

        const getVal = (row, possibleNames) => {
            const keys = Object.keys(row);
            const foundKey = keys.find(k => 
                possibleNames.some(name => k.toLowerCase().replace(/\s/g, '') === name.toLowerCase().replace(/\s/g, ''))
            );
            return foundKey ? row[foundKey] : null;
        };

        try {
            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: 'array' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

            if (rows.length === 0) {
                toast.error("Excel file is empty");
                setImporting(false);
                return;
            }

            const recordsToSave = [];
            const errors = [];

            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                const rowNum = i + 2;
                
                const rawId = getVal(row, ['Employee ID', 'emp_id', 'ID', 'EmployeeID', 'Emp Id', 'EmployeeId']);
                const rawDate = getVal(row, ['Date', 'Attendance Date', 'AttendanceDate']);
                const rawStatus = getVal(row, ['Status', 'Attendance', 'AttendanceStatus']);
                const rawTimeIn = getVal(row, ['Time In', 'In Time', 'In', 'InTime']);
                const rawTimeOut = getVal(row, ['Time Out', 'Out Time', 'Out', 'OutTime']);

                if (!rawId && !rawStatus) continue; // Skip empty lines

                if (!rawId) {
                    errors.push(`Row ${rowNum}: Employee ID is missing.`);
                    continue;
                }

                const emp = employees.find(
                    (em) => String(em.emp_id).toLowerCase() === String(rawId).toLowerCase() || String(em.id) === String(rawId)
                );

                if (!emp) {
                    errors.push(`Row ${rowNum}: Employee ID "${rawId}" not found.`);
                    continue;
                }

                const dateVal = rawDate ? toIsoDateString(rawDate) : selectedDate;
                
                if (!dateVal) {
                    errors.push(`Row ${rowNum}: Invalid or missing Date.`);
                    continue;
                }

                const statusVal = normalizeStatus(rawStatus);
                if (!statusVal) {
                    errors.push(`Row ${rowNum}: Invalid Status "${rawStatus}". Use P, A, Late, SL etc.`);
                    continue;
                }

                recordsToSave.push({
                    empId: emp.id,
                    emp_id: emp.emp_id,
                    email: emp.email,
                    name: emp.name,
                    date: dateVal,
                    status: statusVal,
                    timeIn: normalizeTimeTo12h(rawTimeIn),
                    timeOut: normalizeTimeTo12h(rawTimeOut)
                });
            }

            if (errors.length > 0) {
                setError(errors.join(' | '));
                toast.error(`Import Error: ${errors[0]}${errors.length > 1 ? ' ...and more' : ''}`, { autoClose: 5000 });
                setImporting(false);
                return;
            }

            if (recordsToSave.length === 0) {
                toast.error("No valid data to import.");
                setImporting(false);
                return;
            }

            const result = await bulkAdminAddRecords(recordsToSave);
            if (result.success) {
                toast.success(`Successfully imported ${recordsToSave.length} records.`);
                if (typeof refreshAttendance === 'function') refreshAttendance();
            } else {
                setError(result.message);
                toast.error(result.message);
            }
        } catch (err) {
            console.error('Import error', err);
            toast.error("Error reading file. Ensure it is a valid Excel file.");
        } finally {
            setImporting(false);
            e.target.value = null;
        }
    };

    const formatDateDMY = (iso) => {
        const d = new Date(iso);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}-${mm}-${yyyy}`;
    };

    const handleDownloadExcel = () => {
        if (filteredEmployees.length === 0) {
            const msg = "No data to export.";
            setError(msg);
            toast.error(msg);
            return;
        }

        const dataToExport = filteredEmployees.map(emp => {
            const status = attendanceState[emp.id] || 'Not Marked';
            const effectiveTimeIn = getEffectiveTimeValue(emp, 'in', attendanceState[emp.id]);
            const effectiveTimeOut = getEffectiveTimeValue(emp, 'out', attendanceState[emp.id]);
            const timeIn = effectiveTimeIn ? formatTimeAMPM(effectiveTimeIn) : '';
            const timeOut = effectiveTimeOut ? formatTimeAMPM(effectiveTimeOut) : '';

            // Calculate work hours for export
            const calculateWorkHoursSimple = (tIn, tOut) => {
                if (!tIn || !tOut) return '-';
                const [h1, m1] = tIn.split(':').map(Number);
                const [h2, m2] = tOut.split(':').map(Number);
                let inMins = h1 * 60 + m1;
                let outMins = h2 * 60 + m2;
                if (outMins < inMins) outMins += 1440; // Next day assumption
                let total = outMins - inMins;
                const hrs = Math.floor(total / 60);
                const mins = total % 60;
                return `${hrs}h ${mins}m`;
            };

            const workHours = (effectiveTimeIn && effectiveTimeOut)
                ? calculateWorkHoursSimple(effectiveTimeIn, effectiveTimeOut)
                : '-';

            return {
                "Employee ID": emp.emp_id || emp.id,
                "Employee Name": emp.name,
                "Designation": emp.role,
                "Department": emp.department,
                "Date": formatDateDMY(selectedDate),
                "Status": status,
                "Time In": timeIn,
                "Time Out": timeOut,
                "Work Hours": workHours,
                "Shift": emp.shift || 'General'
            };
        });

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");
        XLSX.writeFile(workbook, `Attendance_${formatDateDMY(selectedDate)}_${selectedShift}.xlsx`);
    };

    const handleSave = async () => {
        setError(null);
        // Use filtered list for validation and saving
        const targetList = filteredEmployees;

        // Validation: All employees must have a status
        const unmarked = targetList.filter(emp => !attendanceState[emp.id]);

        if (unmarked.length > 0) {
            const msg = `Please mark attendance for all displayed employees! (${unmarked.length} remaining)`;
            setError(msg);
            toast.error(msg);
            return;
        }

        // Validation: If Late, Time In must be provided
        const lateWithoutTime = targetList.filter(emp =>
            attendanceState[emp.id] === 'Late' && !getEffectiveTimeValue(emp, 'in', attendanceState[emp.id])
        );
        if (lateWithoutTime.length > 0) {
            const msg = `Please enter Time In for employees marked as Late! (${lateWithoutTime.length} remaining)`;
            setError(msg);
            toast.error(msg);
            return;
        }

        // Save Data
        const recordsToSave = targetList.map(emp => {
            let timeInVal = '';
            let timeOutVal = '';
            const status = attendanceState[emp.id];
            const effectiveTimeIn = getEffectiveTimeValue(emp, 'in', status);
            const effectiveTimeOut = getEffectiveTimeValue(emp, 'out', status);

            if (!NON_WORKING_STATUSES.has(status)) {
                if (effectiveTimeIn) {
                    timeInVal = formatTimeAMPM(effectiveTimeIn);
                }
                if (effectiveTimeOut) {
                    timeOutVal = formatTimeAMPM(effectiveTimeOut);
                }
            }

            return {
                empId: emp.id,
                emp_id: emp.emp_id,
                email: emp.email,
                name: emp.name,
                date: selectedDate,
                status: attendanceState[emp.id],
                timeIn: timeInVal,
                timeOut: timeOutVal
            };
        });

        const result = await bulkAdminAddRecords(recordsToSave);

        if (result.success) {
            toast.success(result.message || 'Attendance saved successfully.');
            window.scrollTo(0, 0);
        } else {
            const msg = result.message || 'Attendance save failed.';
            setError(msg);
            toast.error(msg);
            window.scrollTo(0, 0);
        }
    };

    // Helper to get existing record
    const getExistingRecord = (empId) => {
        return records.find(r =>
            (String(r.empId) === String(empId) || String(r.employee) === String(empId)) &&
            r.date === selectedDate
        );
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center loading-container">
                <Spinner animation="border" variant="primary" />
                <span className="ms-2">Loading Employees...</span>
            </div>
        );
    }

    return (
        <div className="animate-entry">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3 animate-fade-in">
                <div>
                    <h5 className="mb-0 fw-bold text-primary" style={{ fontSize: '1.1rem' }}>
                        <i className="bi bi-calendar-check me-2"></i>
                        Bulk Attendance Marking
                    </h5>
                    <p className="text-muted mb-0" style={{ fontSize: '0.75rem' }}>Manage daily attendance records efficiently</p>
                </div>

                {/* Floating Control Bar */}
                <div className="bg-white shadow-sm rounded-3 px-3 px-md-4 py-2 d-flex flex-wrap flex-md-nowrap align-items-center gap-2 border justify-content-between control-bar">

                    {/* Date Picker Section */}
                    <div className="control-item d-flex align-items-center gap-2">
                        <i className="bi bi-calendar-event text-primary"></i>
                        <div className="d-flex flex-column">
                            <span className="text-uppercase text-muted extra-small fw-bold control-label">Select Date</span>
                            <input
                                type="date"
                                lang="en-IN"
                                className="border-0 bg-transparent fw-semibold text-dark p-0 date-input-clean"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Vertical Divider (Hidden on mobile) */}
                    <div className="vr text-muted opacity-25 vertical-divider d-none d-md-block"></div>

                    {/* Shift Selector Section */}
                    <div className="control-item d-flex align-items-center gap-2">
                        <i className="bi bi-funnel text-primary"></i>
                        <div className="d-flex flex-column">
                            <span className="text-uppercase text-muted extra-small fw-bold control-label">Filter Shift</span>
                            <select
                                className="border-0 bg-transparent fw-semibold text-dark p-0 shadow-none shift-select-clean"
                                value={selectedShift}
                                onChange={(e) => setSelectedShift(e.target.value)}
                            >
                                <option value="All">All Shifts</option>
                                <option value="General">General</option>
                                <option value="Shift A">Shift A</option>
                                <option value="Shift B">Shift B</option>
                                <option value="Shift C">Shift C</option>
                            </select>
                        </div>
                    </div>

                    {/* Vertical Divider (Hidden on mobile) */}
                    <div className="vr text-muted opacity-25 vertical-divider d-none d-md-block"></div>

                    {/* Action Buttons */}
                    <div className="d-flex align-items-center gap-2 flex-nowrap">
                        <button
                            className="cb-btn cb-btn-outline-success"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={filteredEmployees.length === 0 || importing}
                        >
                            <i className="bi bi-upload"></i>
                            {importing ? 'Importing...' : 'Bulk Import'}
                        </button>
                        <button
                            className="cb-btn cb-btn-success"
                            onClick={handleDownloadExcel}
                            disabled={filteredEmployees.length === 0}
                        >
                            <i className="bi bi-file-earmark-excel"></i> Export
                        </button>
                        <button
                            className="cb-btn cb-btn-primary"
                            onClick={handleSave}
                            disabled={filteredEmployees.length === 0}
                        >
                            <i className="bi bi-check2-circle"></i> Save Attendance
                        </button>
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleImportFile}
                        style={{ display: 'none' }}
                    />

                </div>
            </div>

            {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}

            <div className="card glass-panel shadow-sm border-0">
                <div className="card-body p-0">
                    <div className="table-responsive attendance-table-container">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light sticky-top">
                                <tr>
                                    <th className="ps-4">Employee ID</th>
                                    <th>Name</th>
                                    <th>Time In</th>
                                    <th>Time Out</th>
                                    <th className="text-center">Work Hrs</th>
                                    <th className="text-center">Status Selection</th>
                                    <th className="text-end pe-4">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredEmployees.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-5 text-muted">
                                            {employees.length === 0
                                                ? "No employees found. Please add employees first."
                                                : "No employees found for the selected shift or date."}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredEmployees.map((emp) => {
                                        const existingRecord = getExistingRecord(emp.id);
                                        const isModified = attendanceState[emp.id] && existingRecord && attendanceState[emp.id] !== existingRecord.status;
                                        const currentStatus = attendanceState[emp.id];
                                        const { shiftFrom } = getShiftDefaults(emp);
                                        const effectiveTimeIn = getEffectiveTimeValue(emp, 'in', currentStatus);
                                        const effectiveTimeOut = getEffectiveTimeValue(emp, 'out', currentStatus);
                                        const timeFieldsEditable = isTimeEditable(currentStatus);

                                        const onTimeInChange = (e) => {
                                            handleTimeInChange(emp.id, e.target.value);
                                        };

                                        // Professional Shift Logic
                                        const calculateWorkHours = (timeIn, timeOut, shiftStart) => {
                                            if (!timeIn || !timeOut) return '-';

                                            const parseTime = (t) => {
                                                const [h, m] = t.split(':').map(Number);
                                                return h * 60 + m;
                                            };

                                            const inMins = parseTime(timeIn);
                                            const outMins = parseTime(timeOut);

                                            // Handle Night Shift (Crosses Midnight)
                                            // If Out < In, assume next day (add 24h = 1440 mins)
                                            // Specific check for Shift C (starts 22:00 approx)
                                            let totalMins = outMins - inMins;
                                            if (outMins < inMins) {
                                                totalMins = (outMins + 1440) - inMins;
                                            }

                                            // Determine Shift Type & Lunch Deduction
                                            let lunchDeduction = 0;
                                            // Shift Start matching (Approximate check)
                                            // General: 09:00 -> 30 mins
                                            // Shift A: 06:00 -> 15 mins
                                            // Shift B: 14:00 -> 15 mins
                                            // Shift C: 22:00 -> 15 mins

                                            if (shiftStart) {
                                                const startH = parseInt(shiftStart.split(':')[0]);
                                                if (startH === 9) lunchDeduction = 30; // General
                                                else if (startH === 6) lunchDeduction = 15; // Shift A
                                                else if (startH === 14) lunchDeduction = 15; // Shift B
                                                else if (startH === 22) lunchDeduction = 15; // Shift C
                                            }

                                            // Deduct Lunch
                                            totalMins = totalMins - lunchDeduction;

                                            if (totalMins < 0) totalMins = 0;

                                            const hrs = Math.floor(totalMins / 60);
                                            const mins = totalMins % 60;

                                            return `${hrs}h ${mins}m`;
                                        };

                                        return (
                                            <tr
                                                key={emp.id}
                                                ref={(el) => (rowRefs.current[emp.id] = el)}
                                                className={`align-middle border-bottom attendance-row ${!attendanceState[emp.id] ? 'bg-white' : ''}`}
                                            >
                                                <td className="ps-4 fw-bold text-muted">{emp.emp_id || emp.id}</td>
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="avatar-circle bg-primary text-white me-2 d-flex align-items-center justify-content-center avatar-container">
                                                            {emp.photo ? (
                                                                <img src={emp.photo} alt={emp.name} className="avatar-img" />
                                                            ) : (
                                                                emp.name.charAt(0)
                                                            )}
                                                        </div>
                                                        <div>
                                                            <h6 className="mb-0 text-dark small">{emp.name}</h6>
                                                            <div className="d-flex gap-2">
                                                                <small className="text-muted extra-small">{emp.role}</small>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <input
                                                        type="time"
                                                        className={`form-control form-control-sm border-0 bg-light fw-bold time-input ${attendanceState[emp.id] === 'Late' ? 'text-warning' : 'text-dark'}`}
                                                        value={effectiveTimeIn || ''}
                                                        onChange={onTimeInChange}
                                                        readOnly={!timeFieldsEditable}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="time"
                                                        className="form-control form-control-sm border-0 bg-light fw-bold text-dark time-input"
                                                        value={effectiveTimeOut || ''}
                                                        onChange={(e) => handleTimeOutChange(emp.id, e.target.value)}
                                                        readOnly={!timeFieldsEditable}
                                                    />
                                                </td>
                                                <td className="text-center fw-bold text-primary">
                                                    {calculateWorkHours(effectiveTimeIn, effectiveTimeOut, shiftFrom)}
                                                </td>

                                                <td className="text-center status-cell-wide">
                                                    <div className="d-flex gap-1 justify-content-center align-items-center flex-wrap">
                                                        {['Present', 'Absent', 'Late', 'Half Day', 'EL', 'SL', 'CL'].map(statusLabel => {
                                                            // Map short labels back to full status strings for logic if needed, 
                                                            // or just use consistent values. 
                                                            // Current state uses: 'Present', 'Absent', 'Late', 'Earn Leave', 'Sick Leave', 'Casual Leave'
                                                            // Let's map display label to state value
                                                            let statusValue = statusLabel;
                                                            if (statusLabel === 'HD') statusValue = 'Half Day';
                                                            if (statusLabel === 'EL') statusValue = 'Earn Leave';
                                                            if (statusLabel === 'SL') statusValue = 'Sick Leave';
                                                            if (statusLabel === 'CL') statusValue = 'Casual Leave';

                                                            const isSelected = attendanceState[emp.id] === statusValue;

                                                            let colorClass = 'btn-light border-secondary text-secondary'; // Default visible unselected state
                                                            if (isSelected) {
                                                                if (statusValue === 'Present') colorClass = 'btn-success text-white';
                                                                else if (statusValue === 'Absent') colorClass = 'btn-danger text-white';
                                                                else if (statusValue === 'Late') colorClass = 'btn-warning text-dark';
                                                                else if (statusValue === 'Half Day') colorClass = 'btn-warning text-danger border-danger'; // Orange-ish
                                                                else colorClass = 'btn-info text-white';
                                                            }

                                                                return (
                                                                    <button
                                                                        key={statusLabel}
                                                                        className={`btn btn-sm px-3 py-1 fw-bold transition-all status-pill-btn ${isSelected ? 'shadow-sm status-pill-btn-active' : 'status-pill-btn-inactive'} ${colorClass}`}
                                                                        onClick={() => handleStatusChange(emp, statusValue)}
                                                                    >
                                                                        {statusLabel}
                                                                    </button>
                                                            );
                                                        })}
                                                    </div>
                                                </td>
                                                <td className="text-end pe-4">
                                                    {attendanceState[emp.id] ? (
                                                        <span className={`badge ${attendanceState[emp.id] === 'Present' ? 'bg-success' :
                                                            attendanceState[emp.id] === 'Absent' ? 'bg-danger' :
                                                                attendanceState[emp.id] === 'Late' ? 'bg-warning text-dark' :
                                                                    attendanceState[emp.id] === 'Half Day' ? 'bg-warning text-danger border border-danger' : 'bg-info'
                                                            }`}>
                                                            {attendanceState[emp.id]}
                                                            {/* Show time if Late */}
                                                            {attendanceState[emp.id] === 'Late' && effectiveTimeIn ? ` (${formatTimeAMPM(effectiveTimeIn)})` : ''}
                                                            {isModified ? '*' : ''}
                                                        </span>
                                                    ) : (
                                                        <span className="badge bg-light text-muted border">Pending</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default AdminAttendance;
