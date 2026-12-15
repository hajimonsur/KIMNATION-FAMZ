"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Search, Plus, MoreHorizontal, CheckCircle2 } from "lucide-react";

import { CrewManager } from "@/components/admin/CrewManager";
import { FaceVotingManager } from "@/components/admin/FaceVotingManager";
import { CommunityManager } from "@/components/admin/CommunityManager";
import { BookingEnquiriesManager } from "@/components/admin/BookingEnquiriesManager";

const content: Record<string, { title: string; desc: string; rows: string[] }> =
  {
    pages: {
      title: "Page management",
      desc: "Edit the public-facing pages and homepage sections.",
      rows: [
        "Homepage hero and intro",
        "About Kimnation",
        "Community guidelines",
        "Booking information",
      ],
    },

    members: {
      title: "Members",
      desc: "Manage dancer profiles and chapter assignments.",
      rows: [],
    },

    community: {
      title: "Community moderation",
      desc: "Review member registrations and submitted posts.",
      rows: [],
    },

    competitions: {
      title: "Competitions",
      desc: "Set up chapter battles, challenges and competition status.",
      rows: [
        "Malete vs Lagos · Active",
        "Face of the Week · Weekly",
        "#KimnationMaleteStep · Open",
      ],
    },

    voting: {
      title: "Voting management",
      desc: "Manage Face of the Week, nominees and displayed results.",
      rows: [],
    },

    charts: {
      title: "Charts & Moves",
      desc: "Manage featured tracks, tutorials and choreography notes.",
      rows: [
        "Malete Cruise Riddim (VIP)",
        "Lagos Street Bounce",
        "Campus Energy Switch",
      ],
    },

    events: {
      title: "Events & Tours",
      desc: "Publish upcoming campus and city appearances.",
      rows: [
        "KWASU Mass Comm & Arts Faculty Night",
        "Lagos Street Dance Link-up",
        "Kimnation End-of-Year Cypher",
      ],
    },

    "booking-enquiries": {
      title: "Booking Enquiries",
      desc: "Review and manage event booking requests submitted through the website.",
      rows: [],
    },

    media: {
      title: "Media library",
      desc: "Organise approved images, clips, posters and thumbnails.",
      rows: [
        "Official 2026 reel · Video",
        "Face of the Week portrait · Image",
        "Malete vs Lagos poster · Image",
      ],
    },

    settings: {
      title: "Site settings",
      desc: "Manage brand details, chapter labels and administrator preferences.",
      rows: [
        "Brand identity · Kimnation Famz",
        "Chapters · KWASU and Lagos",
        "Contact details · Demo values",
      ],
    },
  };

export default function AdminSection() {
  const { section } = useParams<{ section: string }>();

  const data = content[section] || content.pages;

  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState(false);

  if (section === "members") return <CrewManager />;

  if (section === "voting") return <FaceVotingManager />;

  if (section === "community") return <CommunityManager />;

  if (section === "booking-enquiries") return <BookingEnquiriesManager />;

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">CONTENT &amp; OPERATIONS</span>
          <h1>{data.title}</h1>
          <p>{data.desc}</p>
        </div>

        <button
          type="button"
          className="primary-cta"
          onClick={() => setNotice(true)}
        >
          <Plus size={16} />
          Add new
        </button>
      </div>

      {notice && (
        <p className="success-note">
          <CheckCircle2 size={16} />
          Demo action selected. This section is not yet connected to the CMS.
        </p>
      )}

      <div className="admin-table-tools">
        <label>
          <Search size={16} />

          <input
            placeholder="Search records"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <span>{data.rows.length} SAMPLE RECORDS</span>
      </div>

      <div className="admin-records">
        {data.rows
          .filter((item) => item.toLowerCase().includes(query.toLowerCase()))
          .map((record, index) => (
            <div className="admin-record" key={record}>
              <span className="record-index">0{index + 1}</span>

              <div>
                <b>{record}</b>
                <small>Content record · Demo</small>
              </div>

              <span className="record-status">
                {index === 0 ? "Published" : "Draft / review"}
              </span>

              <button type="button" aria-label="More actions">
                <MoreHorizontal size={18} />
              </button>
            </div>
          ))}
      </div>

      <p className="admin-disclaimer">
        This section is still using sample content.
      </p>
    </div>
  );
}
