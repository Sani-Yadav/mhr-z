import { useEffect, useState } from 'react';
import { apiUrl } from '../config/api';

export const DEFAULT_PLATFORM_LOGO = '/img/logo.jpeg';
export const PLATFORM_BRANDING_UPDATED = 'platform-branding-updated';

export const resolveMediaUrl = (value, fallback = DEFAULT_PLATFORM_LOGO) => {
    if (!value || typeof value !== 'string') return fallback;

    const cleaned = value.trim().replace(/\\/g, '/');
    if (!cleaned) return fallback;
    if (cleaned.startsWith('data:') || cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
    if (cleaned.startsWith('/media/')) return apiUrl(cleaned);
    if (cleaned.startsWith('media/')) return apiUrl(`/${cleaned}`);
    if (cleaned.startsWith('/company_logos/') || cleaned.startsWith('/landing_page/')) return apiUrl(`/media${cleaned}`);
    if (cleaned.startsWith('company_logos/') || cleaned.startsWith('landing_page/')) return apiUrl(`/media/${cleaned}`);
    if (cleaned.startsWith('/')) return apiUrl(cleaned);
    return apiUrl(`/media/${cleaned}`);
};

export const updateFavicon = (logoUrl) => {
    if (typeof document === 'undefined' || !logoUrl) return;

    const selector = "link[rel='icon'], link[rel='shortcut icon']";
    let favicon = document.querySelector(selector);
    if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        document.head.appendChild(favicon);
    }

    favicon.href = logoUrl;
};

export const notifyPlatformBrandingUpdated = (branding) => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(PLATFORM_BRANDING_UPDATED, { detail: branding }));
};

export const fetchPlatformBranding = async () => {
    const response = await fetch(apiUrl('/api/landing-page-content/'));
    if (!response.ok) return { logo: DEFAULT_PLATFORM_LOGO };

    const data = await response.json();
    return {
        ...data,
        logo: resolveMediaUrl(data?.navbar_logo),
    };
};

export const usePlatformLogo = () => {
    const [logo, setLogo] = useState(DEFAULT_PLATFORM_LOGO);

    useEffect(() => {
        let cancelled = false;

        const applyLogo = (nextLogo) => {
            if (!nextLogo || cancelled) return;
            setLogo(nextLogo);
            updateFavicon(nextLogo);
        };

        const loadLogo = async () => {
            try {
                const branding = await fetchPlatformBranding();
                applyLogo(branding.logo);
            } catch {
                applyLogo(DEFAULT_PLATFORM_LOGO);
            }
        };

        const handleUpdated = (event) => {
            applyLogo(resolveMediaUrl(event.detail?.navbar_logo || event.detail?.logo));
        };

        loadLogo();
        window.addEventListener(PLATFORM_BRANDING_UPDATED, handleUpdated);

        return () => {
            cancelled = true;
            window.removeEventListener(PLATFORM_BRANDING_UPDATED, handleUpdated);
        };
    }, []);

    return logo;
};
