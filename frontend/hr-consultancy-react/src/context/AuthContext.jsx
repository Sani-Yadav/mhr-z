import { useState, useEffect, useCallback } from 'react';
import { apiUrl } from '../config/api';
import { AuthContext } from './AuthContextObject';

const STORAGE_KEY = 'mhc_user_session';

const pickFirstString = (...values) => {
    for (const value of values) {
        if (typeof value === 'string' && value.trim()) {
            return value.trim();
        }
    }
    return '';
};

const normalizeLoginPayload = (data, fallbackEmail = '') => {
    if (!data || typeof data !== 'object') return null;

    const nested = data.data && typeof data.data === 'object' ? data.data : {};
    const payload = data.payload && typeof data.payload === 'object' ? data.payload : {};
    const result = data.result && typeof data.result === 'object' ? data.result : {};

    const access = pickFirstString(
        data.access,
        data.accessToken,
        data.authToken,
        data.jwt,
        data.token,
        data.idToken,
        data?.tokens?.access,
        nested.access,
        nested.accessToken,
        nested.token,
        payload.access,
        payload.accessToken,
        payload.token,
        result.access,
        result.accessToken,
        result.token
    );

    const refresh = pickFirstString(
        data.refresh,
        data.refreshToken,
        data?.tokens?.refresh,
        nested.refresh,
        nested.refreshToken,
        payload.refresh,
        payload.refreshToken,
        result.refresh,
        result.refreshToken,
        access
    );

    const rawUser = data.user || data.admin || data.profile || nested.user || nested.admin || nested.profile || payload.user || result.user || null;

    const user = {
        email: pickFirstString(rawUser?.email, data.email, nested.email, fallbackEmail),
        name: pickFirstString(rawUser?.name, rawUser?.full_name, rawUser?.fullName, rawUser?.username, data.name, nested.name, fallbackEmail, 'Admin'),
        role: pickFirstString(rawUser?.role, data.role, nested.role) || (rawUser?.is_staff ? 'admin' : 'admin'),
        organizationId: rawUser?.organizationId || rawUser?.organization_id || rawUser?.orgId || rawUser?.org_id || data.organizationId || nested.organizationId || null,
        organizationName: pickFirstString(rawUser?.organizationName, rawUser?.organization_name, rawUser?.orgName, data.organizationName, nested.organizationName),
        organizationAddress: pickFirstString(rawUser?.organizationAddress, rawUser?.organization_address, rawUser?.orgAddress, data.organizationAddress, nested.organizationAddress),
        organizationLogo: pickFirstString(
            rawUser?.organizationLogo,
            rawUser?.organization_logo,
            rawUser?.orgLogo,
            data.organizationLogo,
            data.organization_logo,
            nested.organizationLogo,
            nested.organization_logo
        ),
    };

    if (!access || !user.email) {
        return null;
    }

    return { access, refresh, user };
};

const decodeTokenPayload = (token) => {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    try {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
        return JSON.parse(atob(padded));
    } catch {
        return null;
    }
};

const isTokenExpired = (token, skewSeconds = 0) => {
    const payload = decodeTokenPayload(token);
    // If we cannot read exp, do not force-refresh/log out.
    // We'll fall back to server-side 401 handling instead of kicking user out.
    if (!payload?.exp) return false;
    const now = Math.floor(Date.now() / 1000);
    return now >= (payload.exp - skewSeconds);
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const readStoredSession = useCallback(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return null;
        try {
            return JSON.parse(stored);
        } catch (error) {
            console.error('Failed to parse user session:', error);
            localStorage.removeItem(STORAGE_KEY);
            return null;
        }
    }, []);

    const persistSession = useCallback((sessionData) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
        setUser(sessionData);
    }, []);

    const clearSession = useCallback(() => {
        localStorage.removeItem(STORAGE_KEY);
        setUser(null);
    }, []);

    const refreshAccessToken = useCallback(async (sessionOverride = null) => {
        const currentSession = sessionOverride || readStoredSession();
        if (!currentSession?.refreshToken) return null;

        try {
            const response = await fetch(apiUrl('/api/token/refresh/'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh: currentSession.refreshToken }),
            });

            if (!response.ok) {
                // Only clear session if refresh token is definitely invalid/expired.
                if (response.status === 401 || response.status === 403) {
                    clearSession();
                }
                return null;
            }

            const data = await response.json();
            if (!data?.access) {
                clearSession();
                return null;
            }

            const refreshedSession = {
                ...currentSession,
                token: data.access,
                refreshToken: data.refresh || currentSession.refreshToken,
                loginTime: new Date().toISOString(),
            };

            persistSession(refreshedSession);
            return refreshedSession.token;
        } catch (error) {
            console.error('Token refresh error:', error);
            return null;
        }
    }, [clearSession, persistSession, readStoredSession]);

    const getAuthToken = useCallback(async () => {
        const currentSession = user || readStoredSession();
        if (!currentSession?.token) return '';

        if (!isTokenExpired(currentSession.token, 60)) {
            return currentSession.token;
        }

        const refreshed = await refreshAccessToken(currentSession);
        // If refresh fails (network/server), keep using the existing access token.
        // The API call will return 401 if it is truly expired.
        return refreshed || currentSession.token || '';
    }, [readStoredSession, refreshAccessToken, user]);

    useEffect(() => {
        const bootstrapSession = async () => {
            const storedSession = readStoredSession();
            if (!storedSession) {
                setLoading(false);
                return;
            }

            setUser(storedSession);

            // Refresh once on app start so stale access tokens do not break first API call.
            if (isTokenExpired(storedSession.token, 60) && storedSession.refreshToken) {
                await refreshAccessToken(storedSession);
            }

            setLoading(false);
        };

        bootstrapSession();
    }, [readStoredSession, refreshAccessToken]);

    useEffect(() => {
        if (!user?.token || !user?.refreshToken) return undefined;

        const ensureFreshToken = async () => {
            if (isTokenExpired(user.token, 60)) {
                await refreshAccessToken(user);
            }
        };

        const intervalId = window.setInterval(ensureFreshToken, 60000);
        const onFocus = () => { ensureFreshToken(); };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                ensureFreshToken();
            }
        };

        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            window.clearInterval(intervalId);
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [refreshAccessToken, user]);

    const login = async (email, password) => {
        try {
            const response = await fetch(apiUrl('/api/login/'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const contentType = response.headers.get('content-type') || '';
            let data = null;
            if (contentType.includes('application/json')) {
                data = await response.json();
            } else {
                const text = await response.text();
                data = {
                    detail: text?.slice(0, 200) || '',
                    rawText: text || ''
                };
            }

            if (response.ok) {
                const normalized = normalizeLoginPayload(data, email);

                if (!normalized) {
                    const rawText = data?.rawText || data?.detail || '';
                    const htmlLike = typeof rawText === 'string' && /<(!doctype|html|head|body)\b/i.test(rawText);
                    if (htmlLike) {
                        return {
                            success: false,
                            message: 'Login API returned HTML instead of JSON. Deployment routing issue lag raha hai.'
                        };
                    }

                    const serverMessage = data?.error || data?.detail || data?.message;
                    return {
                        success: false,
                        message: serverMessage || 'Login response invalid hai. Backend payload me token/user data missing hai.'
                    };
                }

                const sessionData = {
                    email: normalized.user.email,
                    name: normalized.user.name,
                    role: normalized.user.role,
                    organizationId: normalized.user.organizationId,
                    organizationName: normalized.user.organizationName,
                    organizationAddress: normalized.user.organizationAddress,
                    organizationLogo: normalized.user.organizationLogo,
                    token: normalized.access,
                    refreshToken: normalized.refresh,
                    loginTime: new Date().toISOString()
                };

                persistSession(sessionData);
                const redirectUrl = normalized.user.role === 'super_admin' ? '/super-admin/dashboard' : '/admin/dashboard';
                return { success: true, redirectUrl };
            } else {
                const serverMessage = data?.error || data?.detail || data?.message;
                if (response.status >= 500) {
                    return { success: false, message: `Server error (${response.status}). Please retry in a moment.` };
                }
                return { success: false, message: serverMessage || `Login failed (${response.status})` };
            }
        } catch (error) {
            console.error('Login Error:', error);
            return { success: false, message: 'Server not responding. Check internet or try again in 30 seconds.' };
        }
    };

    const requestPasswordReset = async (email) => {
        try {
            const response = await fetch(apiUrl('/api/auth/request-reset-otp/'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const data = await response.json();
            return { success: response.ok, message: data.message || data.error };
        } catch (error) {
            console.error('Request OTP Error:', error);
            return { success: false, message: 'Network error' };
        }
    };

    const resetPassword = async (email, otp, newPassword) => {
        try {
            const response = await fetch(apiUrl('/api/auth/reset-password/'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp, new_password: newPassword }),
            });
            const data = await response.json();
            return { success: response.ok, message: data.message || data.error };
        } catch (error) {
            console.error('Reset Password Error:', error);
            return { success: false, message: 'Network error' };
        }
    };

    const updateUser = useCallback((updatedFields) => {
        const currentSession = user || readStoredSession();
        if (!currentSession) return;

        const updatedSession = {
            ...currentSession,
            ...updatedFields
        };

        persistSession(updatedSession);
    }, [user, readStoredSession, persistSession]);

    const logout = () => {
        clearSession();
        window.location.href = '/'; // Simple redirect
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, requestPasswordReset, resetPassword, loading, getAuthToken, updateUser }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
