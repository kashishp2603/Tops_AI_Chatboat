import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import './Header.css';

export default function Header({ onTalkToCounsellor }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Courses', href: '#courses' },
    { label: 'About Us', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ];

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  const handleCtaClick = () => {
    setMobileMenuOpen(false);
    if (onTalkToCounsellor) {
      onTalkToCounsellor();
    }
  };

  return (
    <header className="tops-header">
      <div className="header-inner">
        {/* TOPS Technologies Logo (reuses existing T monogram mark) */}
        <a href="#home" className="brand-link" onClick={handleNavClick}>
          <svg
            className="brand-logo-svg"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <rect width="100" height="100" rx="20" fill="#2563eb" />
            <path d="M26 30 H74 V40 H56 V74 H44 V40 H26 Z" fill="#ffffff" />
          </svg>
          <div className="brand-wordmark">
            <span className="brand-title">TOPS Technologies</span>
            <span className="brand-tagline">IT Training &amp; Career Institute</span>
          </div>
        </a>

        {/* Desktop Navigation */}
        <nav className="desktop-nav" aria-label="Primary Navigation">
          {navLinks.map((item) => (
            <a key={item.href} href={item.href} className="nav-item-link">
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop CTA & Mobile Menu Toggle */}
        <div className="header-right">
          <button
            type="button"
            className="btn-counsellor-cta"
            onClick={handleCtaClick}
          >
            Talk to a Counsellor
          </button>

          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer">
          <nav className="mobile-nav-list" aria-label="Mobile Navigation">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="mobile-nav-link"
                onClick={handleNavClick}
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              className="btn-counsellor-cta mobile-cta-btn"
              onClick={handleCtaClick}
            >
              Talk to a Counsellor
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
