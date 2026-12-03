import React from 'react';
import { Phone, ShieldCheck } from 'lucide-react';
import './Footer.css';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="tops-footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand-col">
            <div className="footer-brand-row">
              <svg
                className="footer-logo-svg"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <rect width="100" height="100" rx="20" fill="#2563eb" />
                <path d="M26 30 H74 V40 H56 V74 H44 V40 H26 Z" fill="#ffffff" />
              </svg>
              <span className="footer-brand-name">TOPS Technologies Pvt. Ltd.</span>
            </div>
            <p className="footer-brand-desc">
              Practical IT and career-oriented training programs designed to help students build job-ready technical skills.
            </p>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-col-heading">Quick Links</h4>
            <div className="footer-nav-links">
              <a href="#home">Home</a>
              <a href="#assistant">Course Counsellor</a>
              <a href="#courses">Explore Courses</a>
              <a href="#about">About Us</a>
            </div>
          </div>

          <div className="footer-contact-col">
            <h4 className="footer-col-heading">Admissions Helpline</h4>
            <a href="tel:+919737483040" className="footer-phone-link">
              <Phone size={15} />
              <span>+91 97374 83040</span>
            </a>
            <div className="footer-cert">
              <ShieldCheck size={15} className="footer-cert-icon" />
              <span>ISO 9001:2015 Certified Institute</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {currentYear} TOPS Technologies Pvt. Ltd. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
