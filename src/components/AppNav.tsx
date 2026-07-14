"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./ui/logo";

const links = [
  { href: "/dashboard", label: "لوحتي" },
  { href: "/advisor", label: "تحليل جديد" },
  { href: "/", label: "الرئيسية" },
];

export default function AppNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-border">
      <div className="max-w-[1000px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="flex items-center shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          aria-label="سُراة — الصفحة الرئيسية"
        >
          <Logo className="w-20 h-9 text-navy" />
        </Link>

        {/* Desktop links */}
        <nav aria-label="التنقل الرئيسي" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex items-center min-h-[40px] px-4 rounded-xl text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                      active
                        ? "font-bold text-navy bg-warm-bg"
                        : "font-medium text-text-secondary hover:text-navy hover:bg-warm-bg/70"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl border border-border text-sm font-semibold text-navy hover:bg-warm-bg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            حسابي
          </Link>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="app-nav-mobile"
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border text-navy hover:bg-warm-bg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {open ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {open && (
        <nav
          id="app-nav-mobile"
          aria-label="التنقل الرئيسي"
          className="md:hidden border-t border-border bg-white animate-fade-in-up"
        >
          <ul className="max-w-[1000px] mx-auto px-4 py-2">
            {[...links, { href: "/login", label: "حسابي" }].map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center min-h-[48px] px-3 rounded-xl text-sm transition-colors ${
                      active ? "font-bold text-navy bg-warm-bg" : "font-medium text-text-secondary"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
