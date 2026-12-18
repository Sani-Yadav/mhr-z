import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { toast } from 'react-toastify';
import { apiUrl } from '../config/api';
import '../assets/css/landing-page.css';

const defaultLandingContent = {
    hero_badge_text: 'Premier HR Solutions',
    hero_title: 'Mahima HR Consultancy',
    hero_highlight_text: 'Premier Recruitment & Staffing Solutions',
    hero_description: 'Connecting top talent with leading companies. We provide expert recruitment, payroll, and attendance solutions tailored for businesses in Uttar Pradesh and beyond.',
    hero_image: '/img/logo2.0.jpg',
    interface_preview_label: 'Interface Preview',
    interface_preview_title: 'Designed for Simplicity & Power',
    interface_preview_subtitle: 'Experience a clean, intuitive, and powerful dashboard that gives you complete control over your workforce management.',
    interface_preview_image: '/img/dsb1.jpeg',
};

const resolveMediaUrl = (value, fallback = '') => {
    if (!value || typeof value !== 'string') return fallback;

    const cleaned = value.trim().replace(/\\/g, '/');
    if (!cleaned) return fallback;
    if (cleaned.startsWith('data:') || cleaned.startsWith('http://') || cleaned.startsWith('https://')) return cleaned;
    if (cleaned.startsWith('/media/')) return apiUrl(cleaned);
    if (cleaned.startsWith('media/')) return apiUrl(`/${cleaned}`);
    if (cleaned.startsWith('/landing_page/')) return apiUrl(`/media${cleaned}`);
    if (cleaned.startsWith('landing_page/')) return apiUrl(`/media/${cleaned}`);
    if (cleaned.startsWith('/')) return apiUrl(cleaned);
    return apiUrl(`/media/${cleaned}`);
};

const LandingPage = () => {
    const { handleLoginClick, handleHelpDeskClick } = useOutletContext();
    const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [landingContent, setLandingContent] = useState(defaultLandingContent);

    const handleContactSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const response = await fetch(apiUrl('/api/contact-message/'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(contactForm),
            });
            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.error || 'Failed to send message. Please try again later.');
            }

            setContactForm({ name: '', email: '', subject: '', message: '' });
            toast.success(data.message || 'Message sent successfully! We will get back to you soon.');
        } catch (error) {
            toast.error(error.message || 'Failed to send message. Please try again later.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Scroll Reveal Effect (Simple implementation)
    useEffect(() => {
        const handleScroll = () => {
            const reveals = document.querySelectorAll('.reveal-up, .fade-up');
            for (let i = 0; i < reveals.length; i++) {
                const windowHeight = window.innerHeight;
                const elementTop = reveals[i].getBoundingClientRect().top;
                const elementVisible = 150;
                if (elementTop < windowHeight - elementVisible) {
                    reveals[i].classList.add('active');
                }
            }
        };

        window.addEventListener('scroll', handleScroll);
        handleScroll(); // Trigger once on load

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // SEO Implementation
    useEffect(() => {
        // Set Page Title
        document.title = "Mahima HR Consultancy - Top Job Placement & HR Solutions";

        // Set Meta Description
        let metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.name = "description";
            document.head.appendChild(metaDescription);
        }
        metaDescription.content = "Mahima HR Consultancy offers premier job placement, corporate staffing, and HR management services. Find your dream job or perfect candidate today.";

        // Canonical Tag
        let canonicalLink = document.querySelector('link[rel="canonical"]');
        if (!canonicalLink) {
            canonicalLink = document.createElement('link');
            canonicalLink.rel = "canonical";
            document.head.appendChild(canonicalLink);
        }
        canonicalLink.href = "https://mahimaconsultancy.com/";

        // Open Graph Tags (for Social Media)
        const ogTags = [
            { property: "og:title", content: "Mahima HR Consultancy - Top Job Placement & HR Solutions" },
            { property: "og:description", content: "Premier HR Consultancy. We bridge the gap between talent and opportunity." },
            { property: "og:image", content: "https://mahimaconsultancy.com/img/logo2.0.jpg" },
            { property: "og:url", content: "https://mahimaconsultancy.com/" },
            { property: "og:type", content: "website" }
        ];

        ogTags.forEach(tag => {
            let element = document.querySelector(`meta[property="${tag.property}"]`);
            if (!element) {
                element = document.createElement('meta');
                element.setAttribute('property', tag.property);
                document.head.appendChild(element);
            }
            element.setAttribute('content', tag.content);
        });

        // Twitter Card Tags
        const twitterTags = [
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:site", content: "@iamsaniydv" },
            { name: "twitter:creator", content: "@iamsaniydv" },
            { name: "twitter:title", content: "Mahima HR Consultancy - Top Job Placement & HR Solutions" },
            { name: "twitter:description", content: "Premier HR Consultancy. We bridge the gap between talent and opportunity." },
            { name: "twitter:image", content: "https://mahimaconsultancy.com/img/logo2.0.jpg" },
            { name: "twitter:url", content: "https://mahimaconsultancy.com/" }
        ];

        twitterTags.forEach(tag => {
            let element = document.querySelector(`meta[name="${tag.name}"]`);
            if (!element) {
                element = document.createElement('meta');
                element.setAttribute('name', tag.name);
                document.head.appendChild(element);
            }
            element.setAttribute('content', tag.content);
        });

        // JSON-LD Structured Data
        let script = document.querySelector('script[type="application/ld+json"]');
        if (!script) {
            script = document.createElement('script');
            script.type = "application/ld+json";
            document.head.appendChild(script);
        }
        script.text = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "EmploymentAgency",
            "name": "Mahima HR Consultancy",
            "image": "https://mahimaconsultancy.com/img/logo2.0.jpg",
            "description": "Leading HR Consultancy providing job placement, recruitment, and staffing solutions.",
            "sameAs": [
                "https://x.com/iamsaniydv"
            ],
            "address": {
                "@type": "PostalAddress",
                "streetAddress": "Delhi Rohtak Road",
                "addressLocality": "Bahadurgarh",
                "addressRegion": "Haryana",
                "postalCode": "124507",
                "addressCountry": "IN"
            },
            "contactPoint": {
                "@type": "ContactPoint",
                "telephone": "+91-9876543210",
                "contactType": "customer service"
            },
            "url": "https://mahimaconsultancy.com/"
        });

    }, []);

    useEffect(() => {
        let cancelled = false;

        const loadLandingContent = async () => {
            try {
                const response = await fetch(apiUrl('/api/landing-page-content/'));
                if (!response.ok) return;

                const data = await response.json();
                if (cancelled || !data || typeof data !== 'object') return;

                setLandingContent({
                    hero_badge_text: (data.hero_badge_text || '').trim() || defaultLandingContent.hero_badge_text,
                    hero_title: (data.hero_title || '').trim() || defaultLandingContent.hero_title,
                    hero_highlight_text: (data.hero_highlight_text || '').trim() || defaultLandingContent.hero_highlight_text,
                    hero_description: (data.hero_description || '').trim() || defaultLandingContent.hero_description,
                    hero_image: resolveMediaUrl(data.hero_image, defaultLandingContent.hero_image),
                    interface_preview_label: (data.interface_preview_label || '').trim() || defaultLandingContent.interface_preview_label,
                    interface_preview_title: (data.interface_preview_title || '').trim() || defaultLandingContent.interface_preview_title,
                    interface_preview_subtitle: (data.interface_preview_subtitle || '').trim() || defaultLandingContent.interface_preview_subtitle,
                    interface_preview_image: resolveMediaUrl(data.interface_preview_image, defaultLandingContent.interface_preview_image),
                });
            } catch {
                // Keep defaults if the landing page content API is unavailable.
            }
        };

        loadLandingContent();
        return () => { cancelled = true; };
    }, []);

    return (
        <>
            {/* Hero Section */}
            <section id="home" className="hero-section d-flex align-items-center">
                <div className="hero-shape"></div>
                <div className="hero-shape-2"></div>
                <div className="container position-relative z-1">
                    <div className="row align-items-center">
                        <div className="col-lg-6 fade-up active">
                            <span className="badge bg-light text-primary border border-primary border-opacity-10 rounded-pill px-3 py-2 mb-3 shadow-sm">
                                {landingContent.hero_badge_text}
                            </span>
                            <span className="badge bg-light text-primary border border-primary border-opacity-10 rounded-pill px-3 py-2 mb-3 shadow-sm d-none">
                                🚀 Premier HR Solutions
                            </span>
                            <h1 className="hero-title hero-title-premium mb-4">
                                {landingContent.hero_title} <br />
                                <span className="text-primary">{landingContent.hero_highlight_text}</span>
                            </h1>
                            <p className="hero-lead mb-5 text-secondary fw-medium fs-5">
                                {landingContent.hero_description}
                            </p>
                            <div className="d-flex gap-3 hero-btns">
                                <button
                                    className="btn btn-gradient btn-lg shadow-lg"
                                    onClick={handleLoginClick}
                                >
                                    <i className="bi bi-person-fill me-2"></i>Candidate Login
                                </button>
                                <button
                                    className="btn btn-white btn-lg shadow-sm border text-dark hover-lift"
                                    onClick={handleHelpDeskClick}
                                >
                                    <i className="bi bi-person-lines-fill me-2"></i>Help Desk
                                </button>
                            </div>
                            <div className="mt-4 pt-3 d-flex align-items-center gap-4 opacity-75">
                                <small className="mt-2 d-inline-block">
                                    <i className="bi bi-check-circle-fill text-primary me-1"></i>
                                    <span className="text-muted-dark">Verified Jobs</span>
                                </small>
                                <small className="mt-2 d-inline-block">
                                    <i className="bi bi-check-circle-fill text-primary me-1"></i>
                                    <span className="text-muted-dark">Top Companies</span>
                                </small>
                                <small className="mt-2 d-inline-block">
                                    <i className="bi bi-check-circle-fill text-primary me-1"></i>
                                    <span className="text-muted-dark">Fast Hiring</span>
                                </small>
                            </div>
                        </div>
                        <div className="col-lg-6 d-none d-lg-block fade-up delay-2 active">
                            <div className="glass-panel p-2 rounded-4 float-animation">
                                <img src={landingContent.hero_image} alt={landingContent.hero_title || 'Landing page hero'} className="img-fluid rounded-4 shadow-lg" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Services Section */}
            <section id="services" className="py-5">
                <div className="container py-5">
                    <div className="text-center mb-5 reveal-up">
                        <small className="text-uppercase text-primary fw-bold tracking-wider">Our Services</small>
                        <h2 className="section-heading-premium mt-2">Comprehensive HR Solutions</h2>
                        <p className="text-muted-dark mx-auto services-description">
                            Tailored recruitment strategies designed to meet the unique needs of candidates and employers alike.
                        </p>
                    </div>

                    <div className="row g-4 justify-content-center">
                        <div className="col-md-4 reveal-up">
                            <div className="service-card-premium">
                                <div className="icon-box bg-primary text-white shadow-sm mb-4">
                                    <i className="bi bi-search"></i>
                                </div>
                                <h4 className="fw-bold mb-3">Talent Acquisition</h4>
                                <p className="text-muted-dark mb-0">
                                    Precision matching of candidates to roles using advanced screening and AI-driven insights to find the perfect fit.
                                </p>
                            </div>
                        </div>
                        <div className="col-md-4 reveal-up">
                            <div className="service-card-premium">
                                <div className="icon-box bg-success text-white shadow-sm mb-4">
                                    <i className="bi bi-building"></i>
                                </div>
                                <h4 className="fw-bold mb-3">Corporate Staffing</h4>
                                <p className="text-muted-dark mb-0">
                                    End-to-end staffing solutions for enterprises, from entry-level to executive leadership across various industries.
                                </p>
                            </div>
                        </div>
                        <div className="col-md-4 reveal-up">
                            <div className="service-card-premium">
                                <div className="icon-box bg-info text-white shadow-sm mb-4">
                                    <i className="bi bi-file-bar-graph"></i>
                                </div>
                                <h4 className="fw-bold mb-3">Workforce Management</h4>
                                <p className="text-muted-dark mb-0">
                                    Streamlined attendance, payroll, and performance tracking for efficient team management and operational growth.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Dashboard Preview Section */}
            <section id="dashboard-preview" className="py-5 position-relative overflow-hidden preview-section">
                <div className="container py-5">
                    <div className="text-center mb-5 reveal-up">
                        <small className="text-uppercase text-primary fw-bold tracking-wider">{landingContent.interface_preview_label}</small>
                        <h2 className="section-heading-premium mt-2">{landingContent.interface_preview_title}</h2>
                        <p className="text-muted-dark mx-auto services-description">
                            {landingContent.interface_preview_subtitle}
                        </p>
                    </div>

                    <div className="row justify-content-center reveal-up">
                        <div className="col-lg-10">
                            {/* Browser/Window Frame */}
                            <div className="mac-window-frame shadow-lg rounded-4 overflow-hidden">
                                <div className="window-header d-flex align-items-center px-4 py-3 border-bottom">
                                    <div className="d-flex gap-2 me-4">
                                        <div className="window-dot bg-danger rounded-circle" style={{ width: '12px', height: '12px' }}></div>
                                        <div className="window-dot bg-warning rounded-circle" style={{ width: '12px', height: '12px' }}></div>
                                        <div className="window-dot bg-success rounded-circle" style={{ width: '12px', height: '12px' }}></div>
                                    </div>
                                    <div className="window-address-bar flex-grow-1 rounded px-3 py-1 text-center text-muted small border">
                                        <i className="bi bi-lock-fill me-2 text-success"></i>
                                        secure.hr-consultancy.com/admin/dashboard
                                    </div>
                                </div>
                                <div className="window-body position-relative">
                                    <img
                                        src={landingContent.interface_preview_image}
                                        className="d-block w-100"
                                        alt={landingContent.interface_preview_title || 'Interface preview'}
                                        loading="lazy"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </section>

            {/* Stats Section */}
            <section className="stats-section">
                <div className="container text-center">
                    <div className="row g-4 justify-content-center">
                        <div className="col-md-4 reveal-up">
                            <div className="stat-card-glass">
                                <span className="stat-number">5K+</span>
                                <p className="stat-label mb-0">Candidates Placed</p>
                            </div>
                        </div>
                        <div className="col-md-4 reveal-up">
                            <div className="stat-card-glass">
                                <span className="stat-number">200+</span>
                                <p className="stat-label mb-0">Corporate Partners</p>
                            </div>
                        </div>
                        <div className="col-md-4 reveal-up">
                            <div className="stat-card-glass">
                                <span className="stat-number">98%</span>
                                <p className="stat-label mb-0">Client Satisfaction</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Why Choose Us */}
            <section id="why-us" className="py-5">
                <div className="container py-5">
                    <div className="row align-items-center">
                        <div className="col-lg-6 mb-4 mb-lg-0 fade-up">
                            <img src="/img/img2.1.jpg" className="img-fluid rounded-4 shadow-lg" alt="Professional HR Team at Mahima Consultancy" loading="lazy" />
                        </div>
                        <div className="col-lg-6 ps-lg-5 fade-up delay-1">
                            <small className="text-uppercase text-primary fw-bold">Why Choose Us</small>
                            <h2 className="fw-bold mb-4 mt-2">We Build Careers & Grow Businesses</h2>

                            <div className="feature-item">
                                <div className="feature-icon"><i className="bi bi-lightning-fill"></i></div>
                                <div>
                                    <h5>Fast & Efficient Process</h5>
                                    <p className="text-muted-dark mb-0">
                                        Our streamlined protocols ensure quick turnaround times without compromising quality.
                                    </p>
                                </div>
                            </div>

                            <div className="feature-item">
                                <div className="feature-icon"><i className="bi bi-shield-check-fill"></i></div>
                                <div>
                                    <h5>Verified & Trusted</h5>
                                    <p className="text-muted-dark mb-0">
                                        Every candidate and company is thoroughly vetted to ensure safety and reliability.
                                    </p>
                                </div>
                            </div>

                            <div className="feature-item">
                                <div className="feature-icon"><i className="bi bi-headset"></i></div>
                                <div>
                                    <h5>Dedicated Support</h5>
                                    <p className="text-muted-dark mb-0">
                                        24/7 expert support to guide you through every step of your recruitment journey.
                                    </p>
                                </div>
                            </div>

                            <a href="#" className="btn btn-outline-dark rounded-pill px-4 mt-3">Learn More</a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Testimonials Section */}
            <section id="testimonials" className="py-5 position-relative testimonials-section">
                <div className="container py-5">
                    <div className="text-center mb-5 fade-up">
                        <small className="text-uppercase text-primary fw-bold tracking-wider">Testimonials</small>
                        <h2 className="fw-bold mt-2">What People Say About Us</h2>
                        <p className="text-muted-dark mx-auto testimonials-description">
                            Real stories from professionals and content creators who found success with Mahima HR Consultancy.
                        </p>
                    </div>

                    {/* Marquee Container */}
                    <div className="testimonial-marquee">
                        <div className="marquee-content py-3">
                            {/* Render helper */}
                            {[1, 2].map((group) => (
                                <React.Fragment key={group}>
                                    <div className="marquee-card">
                                        <div className="card border-0 shadow-sm h-100 p-4 testimonial-card">
                                            <div className="d-flex align-items-center mb-4">
                                                <img src="/img/sani.jpeg" alt="Reviewer" className="rounded-circle me-3 object-fit-cover" width="50" height="50" loading="lazy" />
                                                <div>
                                                    <h6 className="fw-bold mb-0">Er. Sani Yadav</h6>
                                                    <small className="text-muted">Software Engineer</small>
                                                </div>
                                                <div className="ms-auto text-warning">
                                                    <i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i>
                                                </div>
                                            </div>
                                            <p className="text-dark mb-0 fw-medium">"One of the best HR consultancies in the region. They connected me with a premium tech company within days!"</p>
                                        </div>
                                    </div>

                                    <div className="marquee-card">
                                        <div className="card border-0 shadow-sm h-100 p-4 testimonial-card">
                                            <div className="d-flex align-items-center mb-4">
                                                <img src="/img/img001.jpg" alt="Reviewer" className="rounded-circle me-3 object-fit-cover" width="50" height="50" loading="lazy" />
                                                <div>
                                                    <h6 className="fw-bold mb-0">Abhinav Partap</h6>
                                                    <small className="text-muted">Project Manager</small>
                                                </div>
                                                <div className="ms-auto text-warning">
                                                    <i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-half"></i>
                                                </div>
                                            </div>
                                            <p className="text-dark mb-0 fw-medium">"Professionalism at its peak. The entire recruitment process was transparent and efficient. Kudos to the team!"</p>
                                        </div>
                                    </div>

                                    <div className="marquee-card">
                                        <div className="card border-0 shadow-sm h-100 p-4 testimonial-card">
                                            <div className="d-flex align-items-center mb-4">
                                                <img src="/img/azad2.jpg" alt="Reviewer" className="rounded-circle me-3 object-fit-cover" width="50" height="50" loading="lazy" />
                                                <div>
                                                    <h6 className="fw-bold mb-0">Azad Yadav</h6>
                                                    <small className="text-muted">Operations Head</small>
                                                </div>
                                                <div className="ms-auto text-warning">
                                                    <i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i><i className="bi bi-star-fill"></i>
                                                </div>
                                            </div>
                                            <p className="text-dark mb-0 fw-medium">"Highly reliable for bulk hiring. We filled our operations team requirements very quickly thanks to Mahima HR."</p>
                                        </div>
                                    </div>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                </div>
            </section>



            {/* Contact & Map Section */}
            <section id="contact" className="py-5 overflow-hidden contact-section">
                <div className="container py-5">
                    <div className="text-center mb-5 reveal-up">
                        <small className="text-uppercase text-primary fw-bold tracking-wider">Get In Touch</small>
                        <h2 className="section-heading-premium mt-2">Contact & Location</h2>
                        <p className="text-muted-dark mx-auto contact-description">
                            Have questions? Send us a message or visit our office on Rohtak - Delhi Rd.
                        </p>
                    </div>

                    <div className="row g-4 reveal-up">
                        {/* Map Column */}
                        <div className="col-lg-7">
                            <div className="glass-panel p-2 rounded-4 shadow-lg overflow-hidden position-relative h-100 map-glass-container">
                                <iframe
                                    src="https://maps.google.com/maps?q=Rohtak+Delhi+Rd,+Rohtak,+Haryana&z=15&output=embed"
                                    width="100%"
                                    height="100%"
                                    className="map-iframe"
                                    allowFullScreen=""
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    title="Consultancy Location"
                                ></iframe>

                                <div className="map-location-badge">
                                    <div className="d-flex align-items-center mb-2">
                                        <div className="bg-primary bg-opacity-10 p-2 rounded-circle me-3">
                                            <i className="bi bi-geo-alt-fill text-primary"></i>
                                        </div>
                                        <h6 className="fw-bold mb-0 text-dark">Our Office</h6>
                                    </div>
                                    <p className="small text-muted-dark mb-0 fw-medium">
                                        Rohtak - Delhi Rd,<br />
                                        Rohtak, Haryana
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Contact Form Column */}
                        <div className="col-lg-5">
                            <div className="card glass-panel border-0 shadow-lg p-4 h-100 contact-form-card">
                                <h4 className="fw-bold mb-4 text-dark">Send Message</h4>
                                <form onSubmit={handleContactSubmit}>
                                    <div className="mb-3">
                                        <label className="form-label small fw-bold text-muted">Full Name</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-premium"
                                            placeholder="Your Name"
                                            required
                                            value={contactForm.name}
                                            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label small fw-bold text-muted">Email Address</label>
                                        <input
                                            type="email"
                                            className="form-control form-control-premium"
                                            placeholder="name@example.com"
                                            required
                                            value={contactForm.email}
                                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label small fw-bold text-muted">Subject</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-premium"
                                            placeholder="How can we help?"
                                            required
                                            value={contactForm.subject}
                                            onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                                        />
                                    </div>
                                    <div className="mb-4">
                                        <label className="form-label small fw-bold text-muted">Message</label>
                                        <textarea
                                            className="form-control form-control-premium"
                                            rows="4"
                                            placeholder="Your detailed message..."
                                            required
                                            value={contactForm.message}
                                            onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                                        ></textarea>
                                    </div>
                                    <button
                                        type="submit"
                                        className="btn btn-gradient w-100 py-3 fw-bold shadow"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? (
                                            <><span className="spinner-border spinner-border-sm me-2"></span>Sending...</>
                                        ) : (
                                            <><i className="bi bi-send-fill me-2"></i>Send Message</>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </section >
        </>
    );
};

export default LandingPage;
