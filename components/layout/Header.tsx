"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, ArrowUpRight, UserRoundPlus } from "lucide-react";
import { AnnouncementBar } from "./AnnouncementBar";
import { BrandLogo } from "@/components/branding/BrandLogo";

const links = [
  ["Home", "/"],
  ["Community Feed", "/community"],
  ["Face of the Week", "/face-of-the-week"],
  ["Malete vs Lagos", "/malete-vs-lagos"],
  ["Charts & Moves", "/charts-moves"],
  ["Crew & Tour", "/crew-tour"],
];

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand" onClick={() => setOpen(false)} aria-label="Kimnation home">
          <BrandLogo className="brand-mark brand-logo-image" />
          <span className="brand-word">
            <strong>KIMNATION</strong>
            <small>KWASU × LAGOS</small>
          </span>
        </Link>

        <nav id="site-navigation" className={`main-nav${open ? " open" : ""}`} aria-label="Main navigation">
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          <Link className="mobile-account-link" href="/join" onClick={() => setOpen(false)}>
            <UserRoundPlus size={16} /> Join / Login
          </Link>
        </nav>

        <div className="header-actions">
          <Link className="login-btn desktop-login-btn" href="/join">
            <UserRoundPlus size={17} /> Join / Login
          </Link>
          <Link className="book-btn" href="/crew-tour">
            Book Crew <ArrowUpRight size={17} />
          </Link>
          <button
            className="menu-btn"
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="site-navigation"
          >
            {open ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </header>
      <AnnouncementBar />
      <style jsx>{`
        .site-header { position: relative; z-index: 50; }
        .mobile-account-link { display: none !important; }
        @media (max-width: 760px) {
          .site-header { min-width: 0; }
          .desktop-login-btn { display: none !important; }
          .header-actions { flex: 0 0 auto; }
          .book-btn { white-space: nowrap; }
          .menu-btn { flex: 0 0 44px; width: 44px; height: 44px; }
          .main-nav { z-index: 60; }
          .mobile-account-link {
            display: flex !important;
            align-items: center;
            gap: 9px;
            color: var(--lime) !important;
            border-bottom: 0 !important;
            margin-top: 5px;
          }
        }
        @media (max-width: 390px) {
          .brand-word strong { font-size: 17px !important; }
          .brand-word small { letter-spacing: 1.5px !important; }
          .book-btn { padding: 10px 11px !important; font-size: 10px !important; }
          .menu-btn { width: 40px; height: 40px; flex-basis: 40px; padding: 8px !important; }
        }
      `}</style>
    </>
  );
}
