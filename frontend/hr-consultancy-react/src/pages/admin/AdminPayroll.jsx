import React, { useState, useRef } from 'react';
import { useAttendance } from '../../context/useAttendance';
import { useEmployees } from '../../context/useEmployees';
import { useAuth } from '../../context/useAuth';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { toast } from 'react-toastify';
import '../../assets/css/AdminPayroll.css';

const AdminPayroll = () => {
    const { records } = useAttendance();
    const { employees } = useEmployees();
    const { user } = useAuth();

    const today = new Date();
    const [viewMode, setViewMode] = useState('daily');
    const [selectedDate, setSelectedDate] = useState(today.toLocaleDateString('en-CA'));
    const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
    const [selectedYear, setSelectedYear] = useState(today.getFullYear());
    const exportTableRef = useRef(null);

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    React.useEffect(() => {
        setCurrentPage(1);
    }, [viewMode, selectedDate, selectedMonth, selectedYear]);

    const parseExitDate = (value) => {
        const raw = (value || '').toString().trim();
        if (!raw) return null;

        const dayFirst = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        if (dayFirst) {
            const day = Number(dayFirst[1]);
            const month = Number(dayFirst[2]) - 1;
            const year = Number(dayFirst[3]);
            const parsed = new Date(year, month, day);
            if (
                parsed.getFullYear() === year &&
                parsed.getMonth() === month &&
                parsed.getDate() === day
            ) {
                return parsed;
            }
            return null;
        }

        const yearFirst = raw.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
        if (yearFirst) {
            const year = Number(yearFirst[1]);
            const month = Number(yearFirst[2]) - 1;
            const day = Number(yearFirst[3]);
            const parsed = new Date(year, month, day);
            if (
                parsed.getFullYear() === year &&
                parsed.getMonth() === month &&
                parsed.getDate() === day
            ) {
                return parsed;
            }
            return null;
        }

        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) return null;
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    };

    const parseEmploymentDate = (value) => {
        const raw = (value || '').toString().trim();
        if (!raw) return null;

        const dayFirst = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        if (dayFirst) {
            const day = Number(dayFirst[1]);
            const month = Number(dayFirst[2]) - 1;
            const year = Number(dayFirst[3]);
            const parsed = new Date(year, month, day);
            if (
                parsed.getFullYear() === year &&
                parsed.getMonth() === month &&
                parsed.getDate() === day
            ) {
                return parsed;
            }
            return null;
        }

        const yearFirst = raw.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
        if (yearFirst) {
            const year = Number(yearFirst[1]);
            const month = Number(yearFirst[2]) - 1;
            const day = Number(yearFirst[3]);
            const parsed = new Date(year, month, day);
            if (
                parsed.getFullYear() === year &&
                parsed.getMonth() === month &&
                parsed.getDate() === day
            ) {
                return parsed;
            }
            return null;
        }

        const parsed = new Date(raw);
        if (Number.isNaN(parsed.getTime())) return null;
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    };

    const getExitDate = (emp) => {
        const rawExitDate = (emp.prev_exit_date || emp.prevExitDate || '').toString().trim();
        return parseExitDate(rawExitDate);
    };

    const getJoiningDate = (emp) => {
        const rawJoiningDate = (emp.joining_date || emp.joiningDate || '').toString().trim();
        return parseEmploymentDate(rawJoiningDate);
    };

    const hasInvalidExitDate = (emp) => {
        const rawExitDate = (emp.prev_exit_date || emp.prevExitDate || '').toString().trim();
        if (!rawExitDate) return false;
        return !parseExitDate(rawExitDate);
    };

    let selectedDateObj = new Date(`${selectedDate}T00:00:00`);
    if (Number.isNaN(selectedDateObj.getTime())) {
        selectedDateObj = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    }

    const getMonthName = (monthIdx) =>
        new Date(0, monthIdx).toLocaleString('default', { month: 'long' });

    const formatLongDate = (dateObj) =>
        dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

    const formatShortDate = (isoDate) => {
        const parsed = new Date(`${isoDate}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return isoDate;
        return parsed.toLocaleDateString('en-GB');
    };

    const getDateString = (year, monthIndex, day) =>
        `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const isEmployeeActiveOnDate = (emp, currentDate) => {
        if (hasInvalidExitDate(emp)) return false;
        const joiningDate = getJoiningDate(emp);
        const exitDate = getExitDate(emp);
        const normalizedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
        const isOnOrAfterJoining = !joiningDate || normalizedDate >= joiningDate;
        const isOnOrBeforeExit = !exitDate || normalizedDate <= exitDate;
        return isOnOrAfterJoining && isOnOrBeforeExit;
    };

    const isEmployeeVisibleInSelectedMonth = (emp) => {
        if (hasInvalidExitDate(emp)) return false;
        const joiningDate = getJoiningDate(emp);
        const exitDate = getExitDate(emp);
        const monthStart = new Date(selectedYear, selectedMonth, 1);
        const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);
        const exitsAfterMonthStarts = !exitDate || exitDate >= monthStart;
        const joinedBeforeMonthEnds = !joiningDate || joiningDate <= monthEnd;
        return exitsAfterMonthStarts && joinedBeforeMonthEnds;
    };

    const canCountDayForEmployee = (emp, day) => {
        const currentDay = new Date(selectedYear, selectedMonth, day);
        return isEmployeeActiveOnDate(emp, currentDay);
    };

    const getRecordForEmployeeDate = (emp, dateStr) => {
        return records.find(r =>
            (String(r.empId) === String(emp.id) || String(r.emp_id) === String(emp.emp_id)) &&
            r.date === dateStr
        );
    };

    const getAttendanceMeta = (record, dayOfWeek) => {
        if (dayOfWeek === 0) {
            return {
                code: 'WO',
                cellClass: 'bg-light text-muted fw-bold wo-cell',
                workingDays: 0,
                weeklyOff: 1,
                absent: 0,
                earnLeave: 0,
                sickLeave: 0,
                casualLeave: 0,
                paidDays: 1,
                tooltipText: ''
            };
        }

        if (!record) {
            return {
                code: '-',
                cellClass: '',
                workingDays: 0,
                weeklyOff: 0,
                absent: 0,
                earnLeave: 0,
                sickLeave: 0,
                casualLeave: 0,
                paidDays: 0,
                tooltipText: ''
            };
        }

        switch (record.status) {
            case 'Present':
                return {
                    code: 'P',
                    cellClass: 'bg-success-subtle',
                    workingDays: 1,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 0,
                    sickLeave: 0,
                    casualLeave: 0,
                    paidDays: 1,
                    tooltipText: ''
                };
            case 'Late':
                return {
                    code: 'L',
                    cellClass: 'bg-warning-subtle',
                    workingDays: 1,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 0,
                    sickLeave: 0,
                    casualLeave: 0,
                    paidDays: 1,
                    tooltipText: `Late: ${record.timeIn || 'Time not recorded'}`
                };
            case 'Half Day':
                return {
                    code: 'HD',
                    cellClass: 'bg-warning text-danger fw-bold border-danger',
                    workingDays: 0.5,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 0,
                    sickLeave: 0,
                    casualLeave: 0,
                    paidDays: 0.5,
                    tooltipText: `Half Day Deduction (>30min Late): ${record.timeIn || '-'}`
                };
            case 'Absent':
                return {
                    code: 'A',
                    cellClass: 'bg-danger-subtle',
                    workingDays: 0,
                    weeklyOff: 0,
                    absent: 1,
                    earnLeave: 0,
                    sickLeave: 0,
                    casualLeave: 0,
                    paidDays: 0,
                    tooltipText: ''
                };
            case 'Earn Leave':
                return {
                    code: 'EL',
                    cellClass: 'bg-info-subtle',
                    workingDays: 0,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 1,
                    sickLeave: 0,
                    casualLeave: 0,
                    paidDays: 1,
                    tooltipText: ''
                };
            case 'Sick Leave':
                return {
                    code: 'SL',
                    cellClass: 'bg-info-subtle',
                    workingDays: 0,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 0,
                    sickLeave: 1,
                    casualLeave: 0,
                    paidDays: 1,
                    tooltipText: ''
                };
            case 'Casual Leave':
                return {
                    code: 'CL',
                    cellClass: 'bg-info-subtle',
                    workingDays: 0,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 0,
                    sickLeave: 0,
                    casualLeave: 1,
                    paidDays: 1,
                    tooltipText: ''
                };
            default:
                return {
                    code: '-',
                    cellClass: '',
                    workingDays: 0,
                    weeklyOff: 0,
                    absent: 0,
                    earnLeave: 0,
                    sickLeave: 0,
                    casualLeave: 0,
                    paidDays: 0,
                    tooltipText: ''
                };
        }
    };

    const visibleEmployees = employees.filter(emp =>
        viewMode === 'daily'
            ? isEmployeeActiveOnDate(emp, selectedDateObj)
            : isEmployeeVisibleInSelectedMonth(emp)
    );

    const totalPages = Math.ceil(visibleEmployees.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedVisibleEmployees = visibleEmployees.slice(startIndex, startIndex + itemsPerPage);

    const getDailyRowData = (emp) => {
        const record = getRecordForEmployeeDate(emp, selectedDate);
        const meta = getAttendanceMeta(record, selectedDateObj.getDay());
        return { record, meta };
    };

    const downloadExcel = () => {
        try {
            const wb = XLSX.utils.book_new();

            if (viewMode === 'daily') {
                const headerRow = ['EMP ID', 'NAME', 'FATHER NAME', 'DESIGNATION', 'DATE', 'STATUS', 'TIME IN', 'TIME OUT', 'PAID DAY'];
                const rows = visibleEmployees.map(emp => {
                    const { record, meta } = getDailyRowData(emp);
                    return [
                        emp.emp_id || emp.id,
                        emp.name,
                        emp.father_name || emp.fatherName || '-',
                        emp.role || emp.designation || '-',
                        formatShortDate(selectedDate),
                        meta.code,
                        record?.timeIn || '-',
                        record?.timeOut || '-',
                        meta.paidDays
                    ];
                });

                const ws = XLSX.utils.aoa_to_sheet([headerRow, ...rows]);
                ws['!cols'] = [
                    { wch: 12 }, { wch: 22 }, { wch: 22 }, { wch: 18 }, { wch: 14 },
                    { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }
                ];

                XLSX.utils.book_append_sheet(wb, ws, 'Daily Master Roll');
                XLSX.writeFile(wb, `MHC_Daily_Master_Roll_${selectedDate}.xlsx`);
                return;
            }

            const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
            const monthName = getMonthName(selectedMonth);
            const headerRow = [
                'EMP ID', 'NAME', 'FATHER NAME', 'DESIGNATION',
                ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
                'WORKING DAYS', 'WEEKLY OFF', 'ABSENT', 'EARN LEAVE', 'SICK LEAVE', 'CASUAL LEAVE', 'TOTAL PAID DAYS'
            ];

            const rows = visibleEmployees.map(emp => {
                let workingDays = 0;
                let weeklyOff = 0;
                let absent = 0;
                let earnLeave = 0;
                let sickLeave = 0;
                let casualLeave = 0;
                const dayStatus = [];

                for (let d = 1; d <= daysInMonth; d++) {
                    if (!canCountDayForEmployee(emp, d)) {
                        dayStatus.push('-');
                        continue;
                    }

                    const dateStr = getDateString(selectedYear, selectedMonth, d);
                    const record = getRecordForEmployeeDate(emp, dateStr);
                    const meta = getAttendanceMeta(record, new Date(selectedYear, selectedMonth, d).getDay());

                    dayStatus.push(meta.code);
                    workingDays += meta.workingDays;
                    weeklyOff += meta.weeklyOff;
                    absent += meta.absent;
                    earnLeave += meta.earnLeave;
                    sickLeave += meta.sickLeave;
                    casualLeave += meta.casualLeave;
                }

                return [
                    emp.emp_id || emp.id,
                    emp.name,
                    emp.father_name || emp.fatherName || '-',
                    emp.role || emp.designation || '-',
                    ...dayStatus,
                    workingDays,
                    weeklyOff,
                    absent,
                    earnLeave,
                    sickLeave,
                    casualLeave,
                    workingDays + weeklyOff + earnLeave + sickLeave + casualLeave
                ];
            });

            const ws = XLSX.utils.aoa_to_sheet([headerRow, ...rows]);
            ws['!cols'] = [
                { wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 18 },
                ...Array.from({ length: daysInMonth }, () => ({ wch: 4 })),
                { wch: 15 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 15 }, { wch: 18 }
            ];

            XLSX.utils.book_append_sheet(wb, ws, 'Monthly Master Roll');
            XLSX.writeFile(wb, `MHC_Monthly_Master_Roll_${monthName}_${selectedYear}.xlsx`);
        } catch (error) {
            console.error('Excel Error:', error);
            toast.error('Error generating Excel');
        }
    };

    const downloadDailyPdf = () => {
        const pdf = new jsPDF('l', 'pt', 'a4');
        const margin = 24;
        const pageHeight = pdf.internal.pageSize.getHeight();
        const orgName = user?.organizationName || 'Organization';
        const orgAddress = user?.organizationAddress || '';
        const title = `Daily Master Roll - ${formatLongDate(selectedDateObj)}`;

        const columns = [
            { key: 'empId', label: 'EMP ID', width: 60, align: 'center' },
            { key: 'name', label: 'NAME', width: 140, align: 'left' },
            { key: 'fatherName', label: 'FATHER NAME', width: 140, align: 'left' },
            { key: 'designation', label: 'DESIGNATION', width: 118, align: 'left' },
            { key: 'date', label: 'DATE', width: 70, align: 'center' },
            { key: 'status', label: 'STATUS', width: 52, align: 'center' },
            { key: 'timeIn', label: 'TIME IN', width: 68, align: 'center' },
            { key: 'timeOut', label: 'TIME OUT', width: 68, align: 'center' },
            { key: 'paidDay', label: 'PAID DAY', width: 56, align: 'center', highlight: true }
        ];

        const rows = visibleEmployees.map(emp => {
            const { record, meta } = getDailyRowData(emp);
            return {
                empId: emp.emp_id || emp.id,
                name: emp.name || '-',
                fatherName: emp.father_name || emp.fatherName || '-',
                designation: emp.role || emp.designation || '-',
                date: formatShortDate(selectedDate),
                status: meta.code,
                timeIn: record?.timeIn || '-',
                timeOut: record?.timeOut || '-',
                paidDay: String(meta.paidDays)
            };
        });

        const cellPaddingX = 4;
        const cellPaddingY = 4;
        const lineHeight = 9;
        const minRowHeight = 20;
        const headerHeight = 22;
        const borderColor = [135, 135, 135];
        const paidHeaderFill = [38, 114, 236];
        const paidCellFill = [225, 237, 255];
        const headerFill = [255, 255, 255];

        const renderPageHeading = () => {
            pdf.setFont('helvetica', 'normal');
            pdf.setTextColor(0, 0, 0);
            pdf.setFontSize(16);
            pdf.text(orgName, margin, 32);
            pdf.setFontSize(10);
            if (orgAddress) pdf.text(orgAddress, margin, 48);
            pdf.text(title, margin, orgAddress ? 64 : 48);
            return orgAddress ? 80 : 64;
        };

        const drawTableHeader = (y) => {
            let x = margin;
            pdf.setDrawColor(...borderColor);
            pdf.setLineWidth(0.4);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(8.5);
            columns.forEach((column) => {
                if (column.highlight) {
                    pdf.setFillColor(...paidHeaderFill);
                    pdf.setTextColor(255, 255, 255);
                } else {
                    pdf.setFillColor(...headerFill);
                    pdf.setTextColor(0, 0, 0);
                }
                pdf.rect(x, y, column.width, headerHeight, 'FD');
                pdf.text(column.label, x + (column.width / 2), y + 14, { align: 'center', baseline: 'middle' });
                x += column.width;
            });
            pdf.setTextColor(0, 0, 0);
            return y + headerHeight;
        };

        const getCellLines = (value, width) => {
            const text = String(value ?? '-');
            const usableWidth = Math.max(width - (cellPaddingX * 2), 10);
            const lines = pdf.splitTextToSize(text, usableWidth);
            return lines.length > 0 ? lines : ['-'];
        };

        let currentY = drawTableHeader(renderPageHeading());

        rows.forEach((row) => {
            const lineMap = {};
            let rowHeight = minRowHeight;

            columns.forEach((column) => {
                const lines = getCellLines(row[column.key], column.width);
                lineMap[column.key] = lines;
                rowHeight = Math.max(rowHeight, (lines.length * lineHeight) + (cellPaddingY * 2));
            });

            if (currentY + rowHeight > pageHeight - margin) {
                pdf.addPage();
                currentY = drawTableHeader(renderPageHeading());
            }

            let x = margin;
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(7.5);
            pdf.setDrawColor(...borderColor);

            columns.forEach((column) => {
                if (column.highlight) {
                    pdf.setFillColor(...paidCellFill);
                    pdf.rect(x, currentY, column.width, rowHeight, 'FD');
                } else {
                    pdf.rect(x, currentY, column.width, rowHeight);
                }
                const lines = lineMap[column.key];
                lines.forEach((line, index) => {
                    const textY = currentY + cellPaddingY + 7 + (index * lineHeight);
                    if (column.align === 'center') {
                        pdf.text(String(line), x + (column.width / 2), textY, { align: 'center' });
                    } else {
                        pdf.text(String(line), x + cellPaddingX, textY);
                    }
                });
                x += column.width;
            });

            currentY += rowHeight;
        });

        pdf.save(`Daily_Master_Roll_${selectedDate}.pdf`);
    };

    const downloadPdf = async () => {
        try {
            if (viewMode === 'daily') {
                downloadDailyPdf();
                return;
            }

            const tableElement = exportTableRef.current;
            if (!tableElement) return;

            const pdf = new jsPDF('l', 'pt', 'a4');
            const margin = 32;
            const pageWidth = pdf.internal.pageSize.getWidth();
            const orgName = user?.organizationName || 'Organization';
            const orgAddress = user?.organizationAddress || '';
            const title = viewMode === 'daily'
                ? `Daily Master Roll - ${formatLongDate(selectedDateObj)}`
                : `Monthly Master Roll - ${getMonthName(selectedMonth)} ${selectedYear}`;

            pdf.setFontSize(16);
            pdf.text(orgName, margin, 32);
            pdf.setFontSize(10);
            if (orgAddress) pdf.text(orgAddress, margin, 48);
            pdf.text(title, margin, orgAddress ? 66 : 52);

            const container = document.querySelector('.master-roll-table-container');
            const oldScrollLeft = container ? container.scrollLeft : 0;
            const oldScrollTop = container ? container.scrollTop : 0;
            if (container) {
                container.scrollLeft = 0;
                container.scrollTop = 0;
            }

            tableElement.classList.add('print-mode');
            const canvas = await html2canvas(tableElement, {
                scale: 1.5,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                windowWidth: tableElement.scrollWidth,
                windowHeight: tableElement.scrollHeight
            });
            tableElement.classList.remove('print-mode');

            if (container) {
                container.scrollLeft = oldScrollLeft;
                container.scrollTop = oldScrollTop;
            }

            const imgData = canvas.toDataURL('image/png');
            const availableWidth = pageWidth - margin * 2;
            const imgHeight = (canvas.height * availableWidth) / canvas.width;
            let yPos = orgAddress ? 80 : 68;

            if (imgHeight + yPos <= pdf.internal.pageSize.getHeight() - margin) {
                pdf.addImage(imgData, 'PNG', margin, yPos, availableWidth, imgHeight);
            } else {
                let remainingHeight = imgHeight;
                let srcY = 0;
                const pageHeight = pdf.internal.pageSize.getHeight() - margin - yPos;
                while (remainingHeight > 0) {
                    const sliceHeight = Math.min(remainingHeight, (pageHeight * canvas.height) / imgHeight);
                    const sliceCanvas = document.createElement('canvas');
                    sliceCanvas.width = canvas.width;
                    sliceCanvas.height = sliceHeight;
                    const sliceCtx = sliceCanvas.getContext('2d');
                    sliceCtx.drawImage(canvas, 0, srcY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
                    const sliceImg = sliceCanvas.toDataURL('image/png');
                    const sliceRenderedHeight = (sliceHeight * availableWidth) / canvas.width;
                    pdf.addImage(sliceImg, 'PNG', margin, yPos, availableWidth, sliceRenderedHeight);
                    remainingHeight -= sliceHeight;
                    srcY += sliceHeight;
                    if (remainingHeight > 0) {
                        pdf.addPage();
                        yPos = margin;
                    }
                }
            }

            const fileName = viewMode === 'daily'
                ? `Daily_Master_Roll_${selectedDate}.pdf`
                : `Monthly_Master_Roll_${getMonthName(selectedMonth)}_${selectedYear}.pdf`;
            pdf.save(fileName);
        } catch (error) {
            console.error('PDF Error:', error);
            toast.error('Error generating PDF');
        }
    };

    const renderDailyTable = (employeeList, isExport = false) => (
        <table ref={isExport ? exportTableRef : undefined} className="table table-bordered table-sm align-middle mb-0 text-center master-roll-table">
            <thead className="bg-light sticky-top">
                <tr>
                    <th className="sticky-column bg-light border-end text-dark fw-bold sticky-col-header-1">EMP ID</th>
                    <th className="sticky-column bg-light border-end text-dark fw-bold sticky-col-header-2">NAME</th>
                    <th className="text-dark fw-bold sticky-col-header-3">FATHER NAME</th>
                    <th className="text-dark fw-bold">DESIGNATION</th>
                    <th className="text-dark fw-bold">DATE</th>
                    <th className="text-dark fw-bold">STATUS</th>
                    <th className="text-dark fw-bold">TIME IN</th>
                    <th className="text-dark fw-bold">TIME OUT</th>
                    <th className="bg-primary-subtle">PAID DAY</th>
                </tr>
            </thead>
            <tbody>
                {employeeList.length === 0 ? (
                    <tr><td colSpan="9" className="p-4 text-center text-muted">No employees found</td></tr>
                ) : (
                    employeeList.map(emp => {
                        const { record, meta } = getDailyRowData(emp);
                        return (
                            <tr key={emp.id}>
                                <td className="sticky-column bg-white text-dark fw-bold border-end sticky-col-1">{emp.emp_id || emp.id}</td>
                                <td className="sticky-column bg-white text-start ps-2 fw-bold text-dark border-end sticky-col-2">{emp.name}</td>
                                <td className="text-start ps-2 text-dark fw-bold">{emp.father_name || emp.fatherName || '-'}</td>
                                <td className="text-start ps-2 text-dark">{emp.role || emp.designation || '-'}</td>
                                <td>{formatShortDate(selectedDate)}</td>
                                <td className={`${meta.cellClass} ${meta.tooltipText ? 'help-cursor' : ''}`.trim()} title={meta.tooltipText}>
                                    {meta.code}
                                </td>
                                <td>{record?.timeIn || '-'}</td>
                                <td>{record?.timeOut || '-'}</td>
                                <td className="fw-bold bg-primary-subtle">{meta.paidDays}</td>
                            </tr>
                        );
                    })
                )}
            </tbody>
        </table>
    );

    const renderMonthlyTable = (employeeList, isExport = false) => (
        <table ref={isExport ? exportTableRef : undefined} className="table table-bordered table-sm align-middle mb-0 text-center master-roll-table">
            <thead className="bg-light sticky-top">
                <tr>
                    <th className="sticky-column bg-light border-end text-dark fw-bold sticky-col-header-1">EMP ID</th>
                    <th className="sticky-column bg-light border-end text-dark fw-bold sticky-col-header-2">NAME</th>
                    <th className="text-dark fw-bold sticky-col-header-3">FATHER NAME</th>
                    <th className="text-dark fw-bold">DESIGNATION</th>
                    {Array.from({ length: new Date(selectedYear, selectedMonth + 1, 0).getDate() }, (_, i) => (
                        <th key={i + 1} className="day-header">{i + 1}</th>
                    ))}
                    <th className="bg-primary-subtle">WD</th>
                    <th className="bg-info-subtle">WO</th>
                    <th className="bg-danger-subtle">A</th>
                    <th className="bg-success-subtle">EL</th>
                    <th className="bg-success-subtle">SL</th>
                    <th className="bg-success-subtle">CL</th>
                    <th className="bg-primary text-white">TOTAL PAID</th>
                </tr>
            </thead>
            <tbody>
                {employeeList.length === 0 ? (
                    <tr><td colSpan="50" className="p-4 text-center text-muted">No employees found</td></tr>
                ) : (
                    employeeList.map(emp => {
                        const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
                        let workingDays = 0;
                        let weeklyOff = 0;
                        let absent = 0;
                        let earnLeave = 0;
                        let sickLeave = 0;
                        let casualLeave = 0;
                        const days = [];

                        for (let d = 1; d <= daysInMonth; d++) {
                            if (!canCountDayForEmployee(emp, d)) {
                                days.push(<td key={d}>-</td>);
                                continue;
                            }

                            const dateStr = getDateString(selectedYear, selectedMonth, d);
                            const record = getRecordForEmployeeDate(emp, dateStr);
                            const meta = getAttendanceMeta(record, new Date(selectedYear, selectedMonth, d).getDay());

                            workingDays += meta.workingDays;
                            weeklyOff += meta.weeklyOff;
                            absent += meta.absent;
                            earnLeave += meta.earnLeave;
                            sickLeave += meta.sickLeave;
                            casualLeave += meta.casualLeave;

                            days.push(
                                <td
                                    key={d}
                                    className={`${meta.cellClass} ${meta.tooltipText ? 'help-cursor' : ''}`.trim()}
                                    title={meta.tooltipText}
                                >
                                    {meta.code}
                                </td>
                            );
                        }

                        return (
                            <tr key={emp.id}>
                                <td className="sticky-column bg-white text-dark fw-bold border-end sticky-col-1">{emp.emp_id || emp.id}</td>
                                <td className="sticky-column bg-white text-start ps-2 fw-bold text-dark border-end sticky-col-2">{emp.name}</td>
                                <td className="text-start ps-2 text-dark fw-bold">{emp.father_name || emp.fatherName || '-'}</td>
                                <td className="text-start ps-2 text-dark">{emp.role || emp.designation || '-'}</td>
                                {days}
                                <td className="fw-bold">{workingDays}</td>
                                <td className="fw-bold">{weeklyOff}</td>
                                <td className="fw-bold text-danger">{absent}</td>
                                <td className="fw-bold text-success">{earnLeave}</td>
                                <td className="fw-bold text-success">{sickLeave}</td>
                                <td className="fw-bold text-success">{casualLeave}</td>
                                <td className="fw-bold bg-primary-subtle">{workingDays + weeklyOff + earnLeave + sickLeave + casualLeave}</td>
                            </tr>
                        );
                    })
                )}
            </tbody>
        </table>
    );

    return (
        <div className="animate-entry">
            <div className="p-3">
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
                    <div>
                        <h4 className="fw-bold mb-1 master-roll-title">
                            {viewMode === 'daily' ? 'Daily Master Roll' : 'Monthly Master Roll'}
                        </h4>
                        <p className="text-white small mb-0">
                            {viewMode === 'daily'
                                ? 'Track daily employee attendance and paid day status.'
                                : 'Track employee attendance and attendance-based paid days.'}
                        </p>
                    </div>

                    <div className="d-flex flex-wrap gap-2 align-items-center">
                        <select
                            className="form-select form-select-sm"
                            style={{ width: 'auto', minWidth: '110px' }}
                            value={viewMode}
                            onChange={(e) => setViewMode(e.target.value)}
                        >
                            <option value="daily">Daily</option>
                            <option value="monthly">Monthly</option>
                        </select>

                        {viewMode === 'daily' ? (
                            <input
                                type="date"
                                className="form-control form-control-sm"
                                style={{ width: 'auto', minWidth: '160px' }}
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        ) : (
                            <>
                                <select
                                    className="form-select form-select-sm"
                                    style={{ width: 'auto', minWidth: '130px' }}
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                                >
                                    {Array.from({ length: 12 }, (_, i) => (
                                        <option key={i} value={i}>
                                            {new Date(0, i).toLocaleString('default', { month: 'long' })}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    className="form-select form-select-sm"
                                    style={{ width: 'auto', minWidth: '90px' }}
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                                >
                                    {Array.from({ length: (new Date().getFullYear() + 5) - 2024 + 1 }, (_, i) => 2024 + i).map(year => (
                                        <option key={year} value={year}>{year}</option>
                                    ))}
                                </select>
                            </>
                        )}

                        <button className="btn btn-sm btn-outline-success text-nowrap" onClick={downloadExcel}>
                            <i className="bi bi-file-earmark-spreadsheet me-1"></i> Excel
                        </button>
                        <button className="btn btn-sm btn-outline-danger text-nowrap" onClick={downloadPdf}>
                            <i className="bi bi-file-earmark-pdf me-1"></i> PDF
                        </button>
                    </div>
                </div>

                <div className="card glass-panel shadow-sm animate-entry">
                    <div className="card-header border-0 bg-transparent">
                        <h5 className="mb-0 fs-6 fw-bold text-white">
                            {viewMode === 'daily'
                                ? `Daily Master Roll Preview (${formatLongDate(selectedDateObj)})`
                                : `Monthly Master Roll Preview (${new Date(selectedYear, selectedMonth).toLocaleString('default', { month: 'long', year: 'numeric' })})`}
                        </h5>
                    </div>
                    <div className="card-body bg-white p-0">
                        <div className="table-responsive master-roll-table-container">
                            {viewMode === 'daily'
                                ? renderDailyTable(paginatedVisibleEmployees)
                                : renderMonthlyTable(paginatedVisibleEmployees)}
                        </div>
                    </div>

                    {visibleEmployees.length > itemsPerPage && (
                        <div className="card-footer bg-white border-0 py-3 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
                            <div className="text-muted small">
                                Showing <span className="fw-bold text-dark">{startIndex + 1}</span> to <span className="fw-bold text-dark">{Math.min(startIndex + itemsPerPage, visibleEmployees.length)}</span> of <span className="fw-bold text-dark">{visibleEmployees.length}</span> employees
                            </div>
                            <nav>
                                <ul className="pagination pagination-sm mb-0 gap-1">
                                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                        <button className="page-link rounded-3 border-0 shadow-sm px-3 py-2" onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}>
                                            <i className="bi bi-chevron-left me-1"></i> Prev
                                        </button>
                                    </li>
                                    {[...Array(totalPages)].map((_, i) => {
                                        if (totalPages > 7) {
                                            if (i + 1 !== 1 && i + 1 !== totalPages && Math.abs(currentPage - (i + 1)) > 1) {
                                                if (Math.abs(currentPage - (i + 1)) === 2) return <li key={i + 1} className="px-1 mt-1 text-muted">...</li>;
                                                return null;
                                            }
                                        }

                                        return (
                                            <li key={i + 1} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                                                <button className={`page-link rounded-3 border-0 shadow-sm px-3 py-2 ${currentPage === i + 1 ? 'bg-primary text-white border-primary' : 'bg-light text-dark'}`} onClick={() => setCurrentPage(i + 1)}>
                                                    {i + 1}
                                                </button>
                                            </li>
                                        );
                                    })}
                                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                        <button className="page-link rounded-3 border-0 shadow-sm px-3 py-2" onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}>
                                            Next <i className="bi bi-chevron-right ms-1"></i>
                                        </button>
                                    </li>
                                </ul>
                            </nav>
                        </div>
                    )}
                </div>

                <div
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        left: '-99999px',
                        top: 0,
                        width: 'max-content',
                        background: '#fff'
                    }}
                >
                    {viewMode === 'daily'
                        ? renderDailyTable(visibleEmployees, true)
                        : renderMonthlyTable(visibleEmployees, true)}
                </div>
            </div>
        </div>
    );
};

export default AdminPayroll;
