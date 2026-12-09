import Link from "next/link";
import { Instagram } from "lucide-react";
import { BrandLogo } from "@/components/branding/BrandLogo";

function TikTokIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.74 4.1 1.1 1.08 2.62 1.62 4.1 1.72v3.95c-1.39-.05-2.8-.38-4.02-1.05-.53-.27-1.02-.61-1.5-.96-.01 2.94.01 5.88-.02 8.82-.08 1.41-.54 2.8-1.36 3.95-1.32 1.9-3.6 3.14-5.92 3.18-1.42.08-2.84-.3-4.04-1.05-1.99-1.26-3.35-3.55-3.39-5.91-.05-1.47.32-2.94 1.09-4.2 1.23-2.05 3.5-3.4 5.89-3.44.27-.02.54-.01.81.02.02 1.45-.04 2.9-.04 4.35-.97-.31-2.08-.22-2.94.37-.63.41-1.11 1.05-1.31 1.78-.17.42-.12.88-.11 1.33.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.2-.66 2.77-1.62.18-.31.38-.63.39-1 .09-1.7.05-3.4.06-5.1.01-3.84-.01-7.68.02-11.52z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-brand">
        <div className="footer-brand-lockup">
          <BrandLogo className="footer-brand-logo" />
          <Link href="/" className="footer-logo">
            KIMNATION <span>FAMZ</span>
          </Link>
        </div>

        <p>Where KWASU campus pulse meets Lagos street-hop energy.</p>

        {/* <div className="footer-socials">
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
          >
            <Instagram size={21} strokeWidth={2} />
          </a>

          <a
            href="https://www.tiktok.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
          >
            <TikTokIcon />
          </a>
        </div> */}

        <div className="footer-socials">
          <a
            className="instagram"
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
          >
            <Instagram size={21} />
          </a>

          <a
            className="tiktok"
            href="https://www.tiktok.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
          >
            <TikTokIcon />
          </a>
        </div>
      </div>

      <div className="footer-links">
        <Link href="/community">Community</Link>
        <Link href="/face-of-the-week">Face of the Week</Link>
        <Link href="/crew-tour">Book the Crew</Link>
      </div>

      <small>
        © {new Date().getFullYear()} Kimnation Famz. All rights reserved.
      </small>
    </footer>
  );
}
