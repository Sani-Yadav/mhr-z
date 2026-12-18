import React from 'react';

const WhatsAppWidget = () => {
    const phoneNumber = '919992243858';
    const message = encodeURIComponent('Hello Mahima HR Consultancy, I have a query.');
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;

    return (
        <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="whatsapp-widget"
            title="Chat with us on WhatsApp"
        >
            <div className="whatsapp-icon-wrapper">
                <i className="bi bi-whatsapp"></i>
                <span className="pulse-ring"></span>
            </div>
            <div className="whatsapp-tooltip">Chat with us</div>

            <style jsx="true">{`
                .whatsapp-widget {
                    position: fixed;
                    bottom: 30px;
                    right: 30px;
                    z-index: 9999;
                    text-decoration: none;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-direction: row-reverse;
                    transition: all 0.3s ease;
                }

                .whatsapp-icon-wrapper {
                    width: 60px;
                    height: 60px;
                    background: #25d366;
                    color: white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 32px;
                    box-shadow: 0 4px 15px rgba(37, 211, 102, 0.4);
                    position: relative;
                    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                }

                .whatsapp-widget:hover .whatsapp-icon-wrapper {
                    transform: scale(1.1) rotate(5deg);
                    box-shadow: 0 8px 25px rgba(37, 211, 102, 0.6);
                }

                .whatsapp-tooltip {
                    background: white;
                    color: #333;
                    padding: 8px 16px;
                    border-radius: 12px;
                    font-size: 14px;
                    font-weight: 600;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                    opacity: 0;
                    transform: translateX(10px);
                    transition: all 0.3s ease;
                    pointer-events: none;
                    white-space: nowrap;
                    border: 1px solid rgba(0,0,0,0.05);
                }

                .whatsapp-widget:hover .whatsapp-tooltip {
                    opacity: 1;
                    transform: translateX(0);
                }

                .pulse-ring {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: #25d366;
                    border-radius: 50%;
                    z-index: -1;
                    animation: whatsapp-pulse 2s infinite;
                }

                @keyframes whatsapp-pulse {
                    0% {
                        transform: scale(1);
                        opacity: 0.6;
                    }
                    100% {
                        transform: scale(1.6);
                        opacity: 0;
                    }
                }

                @media (max-width: 768px) {
                    .whatsapp-widget {
                        bottom: 20px;
                        right: 20px;
                    }
                    .whatsapp-icon-wrapper {
                        width: 50px;
                        height: 50px;
                        font-size: 26px;
                    }
                    .whatsapp-tooltip {
                        display: none;
                    }
                }
            `}</style>
        </a>
    );
};

export default WhatsAppWidget;
