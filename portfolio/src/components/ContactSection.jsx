import React, { useState, useEffect } from 'react';
import './ContactSection.css';

const ContactSection = () => {
  const [contacts, setContacts] = useState({
    whatsapp: '919026902613',
    phone: '+91 90269 02613',
    email: 'aryansonkar03289@gmail.com',
    instagram: 'https://www.instagram.com/arys.graphix?utm_source=qr&igsh=MW9sODh4dWRoZXFpdg%3D%3D',
    instagramHandle: '@arys.graphix',
    linkedin: 'https://www.linkedin.com/in/aryan-sonkar-b2baa42b2?utm_source=share_via&utm_content=profile&utm_medium=member_android',
    linkedinName: 'Aryan Sonkar'
  });

  useEffect(() => {
    const rawApiBase = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'https://client-portfolio-o7fz.onrender.com');
    const apiBase = rawApiBase.trim().replace(/\/+$/, '');
    fetch(`${apiBase}/api/config/contact`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && !data.error) {
          setContacts(prev => ({ ...prev, ...data }));
        }
      })
      .catch(() => {
        // Keeps default contact values
      });
  }, []);

  const safeWhatsapp = String(contacts.whatsapp || '').replace(/\D/g, '');
  const safeExternalUrl = (url, fallback) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? url : fallback;
    } catch {
      return fallback;
    }
  };
  const safeInstagram = safeExternalUrl(contacts.instagram, 'https://www.instagram.com/arys.graphix');
  const safeLinkedin = safeExternalUrl(contacts.linkedin, 'https://www.linkedin.com/in/aryan-sonkar');

  return (
    <section id="contact" className="contact-section smooth-reveal">
      <div className="contact-container">
        
        {/* Left Side: Text and Heading */}
        <div className="contact-content">
          <p className="contact-subtitle">Contact</p>
          <h2 className="contact-heading">
            Let's build<br />
            something that<br />
            makes your brand<br />
            look impossible to<br />
            ignore.
          </h2>
          <p className="contact-description">
            If you want fresh social media creatives, posters, or a stronger brand presence, reach out and let's start your next project.
          </p>
        </div>
        
        {/* Right Side: Links Column */}
        <div className="contact-links-column">
          
          <a href={`https://wa.me/${safeWhatsapp}`} target="_blank" rel="noopener noreferrer" className="contact-card card-whatsapp">
            <div className="icon-wrapper">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
            </div>
            <div className="card-text-container">
              <span className="card-title">WhatsApp</span>
              <span className="card-value">{contacts.phone}</span>
            </div>
          </a>

          <a href={`mailto:${contacts.email}`} className="contact-card card-email">
            <div className="icon-wrapper">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            </div>
            <div className="card-text-container">
              <span className="card-title">Email</span>
              <span className="card-value">{contacts.email}</span>
            </div>
          </a>

          <a href={safeInstagram} target="_blank" rel="noopener noreferrer" className="contact-card card-instagram">
            <div className="icon-wrapper">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </div>
            <div className="card-text-container">
              <span className="card-title">Instagram</span>
              <span className="card-value">{contacts.instagramHandle || '@arys.graphix'}</span>
            </div>
          </a>

          <a href={safeLinkedin} target="_blank" rel="noopener noreferrer" className="contact-card card-linkedin">
            <div className="icon-wrapper">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
            </div>
            <div className="card-text-container">
              <span className="card-title">LinkedIn</span>
              <span className="card-value">{contacts.linkedinName || 'Aryan Sonkar'}</span>
            </div>
          </a>

          <p className="contact-footer-note">
            Tap WhatsApp, Email, Instagram, or LinkedIn to connect directly for project inquiries.
          </p>

        </div>
      </div>
    </section>
  );
};

export default ContactSection;
