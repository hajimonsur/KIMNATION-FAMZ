"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type NomineeResult = {
  member_id: string;
  name: string;
  image_url: string;
  chapter: string;
  role: string;
  vote_count: number;
};

type HistoryEntry = {
  id: string;
  week_start: string;
  winner_name: string;
  winner_image_url: string;
  winner_chapter: string | null;
  winner_role: string | null;
  week_label: string;
  total_votes: number;
  nominee_results: NomineeResult[];
};

export function FaceWeekHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("face_of_week_history")
        .select("id,week_start,winner_name,winner_image_url,winner_chapter,winner_role,week_label,total_votes,nominee_results")
        .order("week_start", { ascending: false });
      if (active && !error) setEntries((data ?? []) as HistoryEntry[]);
      if (active) setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  if (loading || entries.length === 0) return null;

  return (
    <section className="wrap" style={{ paddingTop: 64, paddingBottom: 72 }}>
      <div style={{ marginBottom: 24 }}>
        <span className="eyebrow"><CalendarDays size={15} style={{ display: "inline", verticalAlign: "-2px" }} /> THE ARCHIVE</span>
        <h2 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", margin: "10px 0" }}>Past Faces of the Week</h2>
        <p className="muted">Celebrating the dancers who have owned the spotlight.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 270px), 1fr))", gap: 20 }}>
        {entries.map((entry) => (
          <article key={entry.id} style={{ overflow: "hidden", border: "1px solid rgba(255,255,255,.12)", borderRadius: 18, background: "#141414" }}>
            <div style={{ position: "relative", aspectRatio: "4 / 3", background: "#222" }}>
              <img src={entry.winner_image_url} alt={entry.winner_name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <span className="winner-tag" style={{ position: "absolute", left: 16, top: 16 }}><Trophy size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> {entry.week_label}</span>
            </div>
            <div style={{ padding: 20 }}>
              <h3 style={{ margin: 0, fontSize: "1.35rem" }}>{entry.winner_name}</h3>
              <p className="muted" style={{ margin: "6px 0 12px" }}>{[entry.winner_chapter, entry.winner_role].filter(Boolean).join(" · ")}</p>
              <strong>{Number(entry.total_votes).toLocaleString()} votes received</strong>
              {entry.nominee_results?.length > 0 && (
                <details style={{ marginTop: 14 }}>
                  <summary style={{ cursor: "pointer", color: "var(--brand-lime, #c8ff00)" }}>View final results</summary>
                  <div style={{ display: "grid", gap: 9, marginTop: 12 }}>
                    {[...entry.nominee_results].sort((a, b) => Number(b.vote_count) - Number(a.vote_count)).map((nominee) => (
                      <div key={nominee.member_id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                        <span>{nominee.name}</span>
                        <strong>{Number(nominee.vote_count).toLocaleString()}</strong>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
