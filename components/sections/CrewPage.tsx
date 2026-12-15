"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Users,
  CircleDot,
} from "lucide-react";
import { events } from "@/lib/data";
import { PageIntro } from "@/components/ui/PageIntro";
import { createClient } from "@/lib/supabase/client";

const crewStyles = `
  .crew-directory-heading {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 32px;
  }

  .crew-directory-heading h2 {
    margin: 12px 0;
    font-size: clamp(30px, 4vw, 48px);
    font-weight: 900;
    line-height: 1.05;
  }

  .crew-directory-heading h2 em {
    color: #c6ff00;
    font-style: normal;
  }

  .crew-directory-heading p {
    color: #999;
    max-width: 520px;
    line-height: 1.7;
    margin-top: 10px;
  }

  .crew-total {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
    color: #c6ff00;
    flex-shrink: 0;
  }

  .crew-total strong {
    font-size: 42px;
    line-height: 1;
  }

  .crew-total span {
    color: #999;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.5px;
  }

  .crew-filters {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 32px;
  }

  .crew-filters button {
    min-height: 48px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 0 20px;
    border: 1px solid #353535;
    border-radius: 999px;
    background: #171717;
    color: #aaa;
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease,
      border-color 0.2s ease;
  }

  .crew-filters button span {
    min-width: 23px;
    height: 23px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
    font-size: 11px;
  }

  .crew-filters button:hover {
    border-color: #c6ff00;
    color: #fff;
  }

  .crew-filters button.active {
    background: #c6ff00;
    border-color: #c6ff00;
    color: #101010;
  }

  .crew-filters button.active span {
    background: rgba(0, 0, 0, 0.12);
  }

  .crew-results-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
    color: #aaa;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 1.3px;
  }

  .crew-results-label small {
    color: #777;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
  }

  @media (max-width: 600px) {
    .crew-directory-heading {
      align-items: flex-start;
    }

    .crew-total strong {
      font-size: 32px;
    }

    .crew-filters {
      display: grid;
      grid-template-columns: 1fr;
      gap: 9px;
    }

    .crew-filters button {
      width: 100%;
      justify-content: flex-start;
    }

    .crew-filters button span {
      margin-left: auto;
    }
  }
`;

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

type ChapterFilter = "all" | "kwasu" | "lagos";

function belongsToChapter(chapter: string, filter: ChapterFilter) {
  if (filter === "all") return true;

  const value = chapter.toLowerCase();

  if (filter === "kwasu") {
    return value.includes("kwasu") || value.includes("malete");
  }

  return value.includes("lagos");
}

export function CrewPage() {
  const [bookingStatus, setBookingStatus] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [bookingSending, setBookingSending] = useState(false);
  const [members, setMembers] = useState<CrewMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [chapterFilter, setChapterFilter] = useState<ChapterFilter>("all");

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

  const filteredMembers = useMemo(
    () =>
      members.filter((member) =>
        belongsToChapter(member.chapter, chapterFilter),
      ),
    [members, chapterFilter],
  );

  const kwasuCount = members.filter((member) =>
    belongsToChapter(member.chapter, "kwasu"),
  ).length;

  const lagosCount = members.filter((member) =>
    belongsToChapter(member.chapter, "lagos"),
  ).length;

  return (
    <>
      <style jsx>{crewStyles}</style>

      <PageIntro
        eyebrow="AVAILABLE FOR THE CULTURE"
        title="CREW &"
        accent="TOUR."
        copy="Book the Kimnation Famz for campus shows, music videos, brand activations, festivals and special events."
      />

      <section className="wrap crew-page">
        <div className="crew-directory-heading">
          <div>
            <span className="eyebrow">ONE FAMILY. TWO HUBS.</span>

            <h2>
              EXPLORE THE <em>CREW.</em>
            </h2>

            <p>
              Discover the dancers representing Kimnation across Malete and
              Lagos.
            </p>
          </div>

          <div className="crew-total">
            <Users size={20} />
            <strong>{members.length.toString().padStart(2, "0")}</strong>
            <span>ACTIVE CREW</span>
          </div>
        </div>

        <div className="crew-filters" aria-label="Filter crew by chapter">
          <button
            type="button"
            className={chapterFilter === "all" ? "active" : ""}
            onClick={() => setChapterFilter("all")}
            aria-pressed={chapterFilter === "all"}
          >
            <CircleDot size={15} />
            All Hubs
            <span>{members.length}</span>
          </button>

          <button
            type="button"
            className={chapterFilter === "kwasu" ? "active" : ""}
            onClick={() => setChapterFilter("kwasu")}
            aria-pressed={chapterFilter === "kwasu"}
          >
            <CircleDot size={15} />
            KWASU Chapter (Malete)
            <span>{kwasuCount}</span>
          </button>

          <button
            type="button"
            className={chapterFilter === "lagos" ? "active" : ""}
            onClick={() => setChapterFilter("lagos")}
            aria-pressed={chapterFilter === "lagos"}
          >
            <CircleDot size={15} />
            Lagos Chapter
            <span>{lagosCount}</span>
          </button>
        </div>

        <div className="crew-results-label">
          <span>
            {chapterFilter === "all"
              ? "ALL CREW MEMBERS"
              : chapterFilter === "kwasu"
                ? "KWASU CHAPTER · MALETE"
                : "LAGOS CHAPTER"}
          </span>

          <small>
            {filteredMembers.length}{" "}
            {filteredMembers.length === 1 ? "member" : "members"}
          </small>
        </div>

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
          ) : filteredMembers.length === 0 ? (
            <p className="admin-disclaimer">
              {members.length === 0
                ? "No active crew members are currently available."
                : "No active members found in this chapter yet."}
            </p>
          ) : (
            filteredMembers.map((member) => (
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
            onSubmit={async (event) => {
              event.preventDefault();
              if (bookingSending) return;

              const form = event.currentTarget;
              const formData = new FormData(form);
              setBookingSending(true);
              setBookingStatus("");
              setBookingError("");

              try {
                const response = await fetch("/api/booking-enquiries", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    contact_name: formData.get("contact_name"),
                    email: formData.get("email"),
                    phone: formData.get("phone"),
                    event_type: formData.get("event_type"),
                    message: formData.get("message"),
                  }),
                });

                const result = await response.json();
                if (!response.ok) {
                  throw new Error(result.error || "Unable to submit your enquiry.");
                }

                form.reset();
                setBookingStatus(
                  result.emailSent
                    ? "Your booking enquiry has been received. The team will contact you soon."
                    : "Your enquiry has been saved. Email notification could not be sent, but the team can still view it in Admin Studio.",
                );
              } catch (error) {
                setBookingError(
                  error instanceof Error
                    ? error.message
                    : "Something went wrong. Please try again.",
                );
              } finally {
                setBookingSending(false);
              }
            }}
          >
            <input name="contact_name" required maxLength={120} placeholder="Your name" />

            <input name="email" required type="email" maxLength={254} placeholder="Email address" />

            <input name="phone" maxLength={40} placeholder="Phone / WhatsApp" />

            <select name="event_type" defaultValue="" required>
              <option value="" disabled>
                Event type
              </option>
              <option>Campus show</option>
              <option>Music video</option>
              <option>Brand activation</option>
              <option>Private event</option>
            </select>

            <textarea
              name="message"
              required
              maxLength={5000}
              placeholder="Event date, location and what you have in mind"
            />

            <button className="book-btn" type="submit" disabled={bookingSending}>
              {bookingSending ? "Sending enquiry..." : "Send booking enquiry"}
              {bookingSending ? <Loader2 size={16} className="spin" /> : <ArrowUpRight size={16} />}
            </button>

            {bookingStatus && (
              <span className="success-note" role="status">
                <CheckCircle2 size={16} />
                {bookingStatus}
              </span>
            )}
            {bookingError && (
              <span className="success-note" role="alert">
                {bookingError}
              </span>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
