"use client";

import { useState, useEffect } from 'react';
import { HiOutlineMenuAlt3 } from 'react-icons/hi';
import { IoClose } from 'react-icons/io5';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';

import { Logo } from './ui/logo';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();
  const isAdvisor = pathname === '/advisor';
  const { currentStep, resetAll } = useAppStore();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'الرئيسية', href: '/#home' },
    { label: 'عن المنصة', href: '/#features' },
    { label: 'الخدمات', href: '/#services' },
    { label: 'كيف تعمل', href: '/#how-it-works' },
    { label: 'تواصل معنا', href: '/#contact' },
  ];

  return (
    <header className={`navbar-notch ${isScrolled ? 'navbar-notch--scrolled' : ''}`}>
      {/* Curved notch connectors */}
      <div className="notch-connector notch-connector--left" aria-hidden="true" />
      <div className="notch-connector notch-connector--right" aria-hidden="true" />

      <div className="navbar-notch__inner">
        {/* Logo */}
        <Link href="/" className="navbar-notch__logo group">
          <Logo className="hidden md:block w-32 h-20 text-[#082F3E]" />
        </Link>

        {/* Dynamic Navigation Content */}
        {isAdvisor ? (
          <>
            {/* Steps - Desktop */}
            <nav className="hidden md:flex navbar-notch__nav">
              <ul className="nav-list flex items-center gap-1">
                {[
                  { num: 1, label: "بياناتك" },
                  { num: 2, label: "تحليل القرار" },
                  { num: 3, label: "العروض المناسبة" },
                ].map((step, i, arr) => (
                  <li key={step.num} className="flex items-center">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                          currentStep === step.num
                            ? "bg-navy text-white animate-pulse"
                            : currentStep > step.num
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-border text-text-secondary"
                        }`}
                      >
                        {currentStep > step.num ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        ) : (
                          step.num
                        )}
                      </span>
                      <span
                        className={`text-sm whitespace-nowrap ${
                          currentStep === step.num
                            ? "font-bold text-navy"
                            : "text-text-secondary"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    {i < arr.length - 1 && (
                      <div className="w-8 h-px bg-border/60 mx-2" />
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            {/* Steps - Mobile */}
            <div className="md:hidden text-sm text-text-secondary font-medium">
              الخطوة {currentStep} من 3
            </div>
          </>
        ) : (
          /* Normal Homepage Nav Links */
          <nav className={`navbar-notch__nav ${isMobileOpen ? 'navbar-notch__nav--open' : ''}`}>
            <ul className="nav-list">
              {navLinks.map((link, index) => (
                <li key={index}>
                  <Link
                    href={link.href}
                    className="nav-link"
                    onClick={() => setIsMobileOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Right CTA / Reset Controls */}
        <div className="flex items-center gap-2 lg:gap-4">
          {isAdvisor ? (
            <button
              onClick={resetAll}
              className="navbar-notch__cta cursor-pointer text-xs sm:text-sm font-bold whitespace-nowrap border-0"
            >
              بدء تحليل جديد
            </button>
          ) : (
            <Link href="/login" className="navbar-notch__cta" onClick={() => setIsMobileOpen(false)}>
              ابدأ الآن
            </Link>
          )}

          {!isAdvisor && (
            <button
              className="menu-toggle-notch"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              aria-label="Toggle menu"
            >
              {isMobileOpen ? <IoClose size={24} /> : <HiOutlineMenuAlt3 size={24} />}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
