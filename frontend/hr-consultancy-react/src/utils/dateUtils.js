/**
 * Formats a date string or Date object to DD/MM/YY
 * @param {string|Date} value 
 * @returns {string} Formatted date string (e.g., 24/02/26)
 */
export const formatDateShort = (value) => {
    if (!value || value === 'undefined') return '';
    try {
        const date = new Date(value);
        if (isNaN(date.getTime())) return value;

        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yy = String(date.getFullYear()).slice(-2);

        return `${dd}/${mm}/${yy}`;
    } catch {
        return value;
    }
};

/**
 * Formats a date string or Date object to YYYY-MM-DD for backend compatibility
 * @param {string|Date} value 
 * @returns {string} Formatted date string (e.g., 2026-02-24)
 */
export const formatDateBackend = (value) => {
    if (!value || value === 'undefined') return '';
    try {
        const date = new Date(value);
        if (isNaN(date.getTime())) return value;
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    } catch {
        return value;
    }
};
