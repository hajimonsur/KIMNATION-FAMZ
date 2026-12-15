"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Users,
  MessageSquare,
  Trophy,
  Vote,
  Music2,
  CalendarDays,
  Image,
  Settings,
  ClipboardList,
  ArrowLeft,
  LogOut,
  Loader2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/branding/BrandLogo";

const items = [
  ["Overview", "/admin", LayoutDashboard],
  ["Page management", "/admin/pages", FileText],
  ["Members", "/admin/members", Users],
  ["Community feed", "/admin/community", MessageSquare],
  ["Competitions", "/admin/competitions", Trophy],
  ["Voting", "/admin/voting", Vote],
  ["Charts & Moves", "/admin/charts", Music2],
  ["Events & Tours", "/admin/events", CalendarDays],
  ["Booking Enquiries", "/admin/booking-enquiries", ClipboardList],
  ["Media library", "/admin/media", Image],
  ["Settings & branding", "/admin/settings", Settings],
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  if (path === "/admin/login") {
    return <>{children}</>;
  }

  async function signOut() {
    if (signingOut) return;

    setSigningOut(true);
    setSignOutError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      // Force a fresh navigation after clearing the session.
      window.location.assign("/admin/login");
    } catch (error) {
      console.error("CMS sign-out error:", error);

      setSignOutError(
        error instanceof Error
          ? error.message
          : "Unable to sign out. Please try again.",
      );

      setSigningOut(false);
    }
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-brand">
          <BrandLogo className="brand-mark brand-logo-image" />

          <b>
            KIMNATION
            <br />
            <small>ADMIN STUDIO</small>
          </b>
        </Link>

        <div className="admin-label">WORKSPACE</div>

        {items.map(([label, href, Icon]) => (
          <Link
            key={href}
            href={href}
            className={`admin-nav ${path === href ? "active" : ""}`}
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}

        <div className="admin-side-bottom">
          <span>●</span>
          Secure CMS workspace
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <div>
            <span className="eyebrow">KIMNATION / CONTROL ROOM</span>
            <b>Custom CMS</b>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="back-site"
              aria-label="Sign out of Admin Studio"
            >
              {signingOut ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <LogOut size={15} />
              )}

              {signingOut ? "Signing out..." : "Sign out"}
            </button>

            <Link href="/" className="back-site">
              <ArrowLeft size={15} />
              View website
            </Link>
          </div>
        </header>

        {signOutError && (
          <div
            role="alert"
            className="brand-feedback error"
            style={{ margin: "15px 35px 0" }}
          >
            {signOutError}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
