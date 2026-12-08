"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  MapPin,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { events } from "@/lib/data";
import { PageIntro } from "@/components/ui/PageIntro";
import { createClient } from "@/lib/supabase/client";

type CrewMember = {
  id: string;
  name: string;
  role: string;
  chapter: string;
  tag: string;
  image_url: string;
  is_active: boolean;
  show_on_homepage: boolean;
  display_order: number;
};

export function CrewPage() {
  const [sent, setSent] = useState(false);
  const [members, setMembers] = useState<CrewMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCrew() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("crew_members")
          .select("*")
          .eq("is_active", true)
          .order("display_order", { ascending: true });

        if (error) throw error;

        if (active) {
          setMembers((data ?? []) as CrewMember[]);
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load crew members.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCrew();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageIntro
        eyebrow="AVAILABLE FOR THE CULTURE"
        title="CREW &"
        accent="TOUR."
        copy="Book the Kimnation Famz for campus shows, music videos, brand activations, festivals and special events."
      />

      <section className="wrap crew-page">
        <div className="crew-grid">
          {loading ? (
            <div className="admin-disclaimer">
              <Loader2 size={18} className="spin" />
              Loading crew members...
            </div>
          ) : loadError ? (
            <p className="admin-disclaimer">
              Unable to load crew profiles: {loadError}
            </p>
          ) : members.length === 0 ? (
            <p className="admin-disclaimer">
              No active crew members are currently available.
            </p>
          ) : (
            members.map((member) => (
              <article className="crew-card" key={member.id}>
                <div
                  className="crew-photo tall"
                  style={{
                    backgroundImage: `linear-gradient(0deg,#101012 0%,transparent 70%),url("${member.image_url}")`,
                  }}
                >
                  <span>{member.chapter}</span>
                </div>

                <h3>{member.name}</h3>
                <p>{member.role}</p>
                <small>{member.tag}</small>
              </article>
            ))
          )}
        </div>

        <div className="tour-row tour-page">
          <div>
            <span className="eyebrow">CAMPUS &amp; CITY TOUR DATES</span>

            <h3>
              WHERE WE&apos;RE
              <br />
              <em>LANDING NEXT.</em>
            </h3>
          </div>

          <div className="event-list">
            {events.map((event) => (
              <div className="event-row" key={event.title}>
                <div className="event-date">
                  <b>{event.day}</b>
                  <small>{event.month}</small>
                </div>

                <div>
                  <b>{event.title}</b>
                  <small>
                    <MapPin size={12} />
                    {event.place} · {event.time}
                  </small>
                </div>

                <span className="event-type">{event.type}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="booking-panel">
          <div>
            <span className="eyebrow">LET&apos;S MAKE SOMETHING MOVE</span>

            <h2>
              Book the <em>Famz.</em>
            </h2>

            <p>
              Tell us about your event. The team will follow up to discuss
              availability and details.
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSent(true);
            }}
          >
            <input required placeholder="Your name" />

            <input required type="email" placeholder="Email address" />

            <input placeholder="Phone / WhatsApp" />

            <select defaultValue="" required>
              <option value="" disabled>
                Event type
              </option>
              <option>Campus show</option>
              <option>Music video</option>
              <option>Brand activation</option>
              <option>Private event</option>
            </select>

            <textarea
              required
              placeholder="Event date, location and what you have in mind"
            />

            <button className="book-btn" type="submit">
              Send booking enquiry
              <ArrowUpRight size={16} />
            </button>

            {sent && (
              <span className="success-note">
                <CheckCircle2 size={16} />
                Demo enquiry received. No data has been sent to a server.
              </span>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
