import { useState, useEffect } from 'react';
import { HiOutlineMenuAlt3 } from 'react-icons/hi';
import { IoClose } from 'react-icons/io5';
import Link from 'next/link';

import { Logo } from './ui/logo';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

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
      {/* The geometric connectors that create the smooth curve into the bezel */}
      <div className="notch-connector notch-connector--left" aria-hidden="true" />
      <div className="notch-connector notch-connector--right" aria-hidden="true" />

      <div className="navbar-notch__inner">
        <Link href="/" className="navbar-notch__logo group">
          <Logo className="hidden md:block w-32 h-20 text-[#2F4F4F]" />
        </Link>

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

        <div className="flex items-center gap-2 lg:gap-4">
          <Link href="/advisor" className="navbar-notch__cta" onClick={() => setIsMobileOpen(false)}>
            ابدأ الآن
          </Link>

          <button
            className="menu-toggle-notch"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            aria-label="Toggle menu"
          >
            {isMobileOpen ? <IoClose size={24} /> : <HiOutlineMenuAlt3 size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
