import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { events } from "@/lib/data";
import { SectionHeading } from "../ui/SectionHeading";
import { getCrewMembers } from "@/lib/crew";

export async function CrewPreview() {
  const dancers = (await getCrewMembers())
    .filter((dancer) => dancer.show_on_homepage)
    .slice(0, 3);

  return (
    <section className="crew-section">
      <div className="wrap">
        <div className="section-top">
          <SectionHeading
            eyebrow="AVAILABLE FOR THE CULTURE"
            title="CREW &"
            accent="TOUR."
            copy="Bring the Famz energy to your campus show, event, music video or brand activation."
          />
          <Link href="/crew-tour" className="text-link">
            Meet the crew <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="crew-grid">
          {dancers.map((dancer) => (
            <article className="crew-card" key={dancer.id}>
              <div
                className="crew-photo"
                style={{
                  backgroundImage: `linear-gradient(0deg,#101012 0%,transparent 70%),url("${dancer.image_url}")`,
                }}
              >
                <span>{dancer.chapter}</span>
              </div>
              <h3>{dancer.name}</h3>
              <p>{dancer.role}</p>
              <small>{dancer.tag}</small>
            </article>
          ))}
        </div>

        <div className="tour-row">
          <div>
            <span className="eyebrow">
              NEXT UP · CAMPUS &amp; CITY TOUR DATES
            </span>
            <h3>
              WHERE WE&apos;RE
              <br />
              <em>LANDING NEXT.</em>
            </h3>
          </div>

          <div className="event-list">
            {events.slice(0, 2).map((event) => (
              <div className="event-row" key={event.title}>
                <div className="event-date">
                  <b>{event.day}</b>
                  <small>{event.month}</small>
                </div>
                <div>
                  <b>{event.title}</b>
                  <small>
                    <MapPin size={12} /> {event.place} · {event.time}
                  </small>
                </div>
                <span className="event-type">{event.type}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="crew-cta">
          <span>
            <CalendarDays size={17} /> HAVE AN EVENT COMING UP?
          </span>
          <Link href="/crew-tour" className="book-btn">
            Book Kimnation <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
