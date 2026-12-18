// Central API base helper
// In local dev we keep the empty base so Vite's /api proxy continues to work.
// In production, this frontend is currently hosted on a different Render domain
// than the Django API, so we need an explicit backend fallback.
const PROD_API_BASE = 'https://mhc-hrm-system.onrender.com';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);
const runtimeHost = typeof window !== 'undefined' ? window.location.hostname : '';

// Set VITE_API_BASE when you want to override this at deploy time.
const API_BASE = import.meta.env.VITE_API_BASE || (LOCAL_HOSTS.has(runtimeHost) ? '' : PROD_API_BASE);

export const apiUrl = (path = '') => `${API_BASE}${path}`;

export default API_BASE;
