import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import LoginModal from '../components/common/LoginModal';
import HelpDeskModal from '../components/common/HelpDeskModal';
import WhatsAppWidget from '../components/common/WhatsAppWidget';


// Styles to dynamically load
import indexCss from '../assets/css/index.css?inline';
import animCss from '../assets/css/index-animations.css?inline';

const PublicLayout = () => {
    const [showLogin, setShowLogin] = useState(() => {
        if (typeof window === 'undefined') {
            return false;
        }

        return new URLSearchParams(window.location.search).get('login') === 'true';
    });
    const [showHelpDesk, setShowHelpDesk] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('login') === 'true') {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, []);

    // Dynamically inject Landing Page CSS
    useEffect(() => {
        const styleId = 'landing-page-styles';
        // Check if already exists to prevent duplication
        if (!document.getElementById(styleId)) {
            const style = document.createElement('style');
            style.id = styleId;
            style.innerHTML = `${animCss}\n${indexCss}`;
            document.head.appendChild(style);
        }

        // Cleanup on unmount (when leaving public layout)
        return () => {
            const style = document.getElementById(styleId);
            if (style) style.remove();
        };
    }, []);

    const handleLoginClick = () => {
        setShowLogin(true);
    };

    const handleHelpDeskClick = () => {
        setShowHelpDesk(true);
    };

    return (
        <div className="public-layout">
            <Navbar onLoginClick={handleLoginClick} />

            <main>
                {/* Pass modal handlers to children (Hero Section etc) */}
                <Outlet context={{ handleLoginClick, handleHelpDeskClick }} />
            </main>

            <Footer />

            <LoginModal
                show={showLogin}
                onHide={() => setShowLogin(false)}
            />

            <HelpDeskModal
                show={showHelpDesk}
                onHide={() => setShowHelpDesk(false)}
            />

            <WhatsAppWidget />
        </div>
    );
};

export default PublicLayout;
