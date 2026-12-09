"use client";

import { MessageCircle } from "lucide-react";

export function QuickBook() {
  return (
    <>
      <a
        className="quick-book"
        href="mailto:hello@kimnation.example?subject=Kimnation%20Crew%20Booking"
        aria-label="Quick Book Kimnation"
      >
        <MessageCircle size={19} fill="currentColor" />
        <span>Quick Book</span>
      </a>
      <style jsx>{`
        .quick-book {
          position: fixed;
          right: 26px;
          bottom: 25px;
          z-index: 30;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 54px;
          background: var(--mint);
          color: #050505;
          padding: 15px 21px;
          border-radius: 40px;
          font-size: 14px;
          font-weight: 900;
          text-decoration: none;
          box-shadow: 0 8px 28px #20d66b38;
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .quick-book:hover { transform: translateY(-2px); }
        @media (max-width: 760px) {
          .quick-book {
            position: static;
            width: max-content;
            min-height: 44px;
            margin: 12px 16px 18px auto;
            padding: 11px 16px;
            font-size: 12px;
            box-shadow: 0 5px 18px #20d66b25;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .quick-book { transition: none; }
        }
      `}</style>
    </>
  );
}
