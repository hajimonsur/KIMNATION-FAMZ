"use client";
import { useState } from "react";
import { PageIntro } from "@/components/ui/PageIntro";
import { CheckCircle2 } from "lucide-react";
export default function JoinPage() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <PageIntro
        eyebrow="WELCOME TO THE MOVEMENT"
        title="JOIN THE"
        accent="FAMZ."
        copy="Create your member profile and connect with the KWASU and Lagos chapters. This is a demo registration form."
      />
      <section className="wrap join-wrap">
        <form
          className="join-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <div className="form-grid">
            <label>
              Full name
              <input required placeholder="Your full name" />
            </label>
            <label>
              Display name
              <input required placeholder="e.g. @yourdancehandle" />
            </label>
            <label>
              Email address
              <input required type="email" placeholder="you@example.com" />
            </label>
            <label>
              Phone / WhatsApp
              <input placeholder="+234..." />
            </label>
            <label>
              Choose your chapter
              <select defaultValue="" required>
                <option value="" disabled>
                  Select chapter
                </option>
                <option>KWASU (Malete)</option>
                <option>Lagos</option>
                <option>Not sure yet</option>
              </select>
            </label>
            <label>
              Dance style
              <input placeholder="Afrobeats, hip-hop, amapiano..." />
            </label>
          </div>
          <label>
            Tell the Famz about you
            <textarea placeholder="Your dance journey, interests or crew experience" />
          </label>
          <button className="primary-cta full">Create demo profile →</button>
          {sent && (
            <p className="success-note">
              <CheckCircle2 size={16} /> Demo profile captured in this page
              only. Connect Supabase Auth to enable real accounts.
            </p>
          )}
        </form>
        <aside className="join-aside">
          <span className="eyebrow">TWO HUBS. ONE FAMILY.</span>
          <h2>
            Find your
            <br />
            <em>people.</em>
          </h2>
          <p>
            From campus rehearsals to city cyphers, there's room for your style.
          </p>
          <div className="hub-row">◉ KWASU · MALETE</div>
          <div className="hub-row">◉ LAGOS CHAPTER</div>
        </aside>
      </section>
    </>
  );
}
