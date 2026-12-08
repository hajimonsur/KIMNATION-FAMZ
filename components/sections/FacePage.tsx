"use client";

import { useEffect, useState } from "react";
import { Vote, CheckCircle2 } from "lucide-react";
import { PageIntro } from "@/components/ui/PageIntro";
import { createClient } from "@/lib/supabase/client";
import type { CrewMember, FaceSettings } from "@/lib/crew";

export function FacePage() {
  const [members, setMembers] = useState<CrewMember[]>([]);
  const [featured, setFeatured] = useState<CrewMember | null>(null);
  const [settings, setSettings] = useState<FaceSettings | null>(null);
  const [choice, setChoice] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const supabase = createClient();

      const [crewResult, settingsResult, nomineesResult] = await Promise.all([
        supabase
          .from("crew_members")
          .select("*")
          .eq("is_active", true)
          .order("display_order"),
        supabase.from("face_of_week_settings").select("*").eq("id", 1).single(),
        supabase
          .from("face_of_week_nominees")
          .select("member_id,crew_members(*)")
          .eq("is_active", true)
          .order("display_order"),
      ]);

      if (!active) return;

      const crew = (crewResult.data ?? []) as CrewMember[];
      const faceSettings = settingsResult.data as FaceSettings | null;

      setMembers(
        (nomineesResult.data ?? [])
          .map((row) => row.crew_members as unknown as CrewMember)
          .filter(Boolean),
      );

      setFeatured(
        crew.find((member) => member.id === faceSettings?.featured_member_id) ??
          crew[0] ??
          null,
      );

      setSettings(faceSettings);
      setLoading(false);
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="wrap admin-disclaimer">Loading Face of the Week…</div>
    );
  }

  if (!featured || !settings) {
    return (
      <div className="wrap admin-disclaimer">
        Face of the Week information is not available yet.
      </div>
    );
  }

  return (
    <>
      <PageIntro
        eyebrow={settings.page_eyebrow}
        title={settings.page_title}
        accent={settings.page_accent}
        copy={settings.page_description}
      />

      <section className="wrap vote-layout">
        <div className="vote-feature">
          <div
            className="vote-photo"
            style={{
              backgroundImage: `linear-gradient(0deg,#090909 0%,transparent 65%),url("${featured.image_url}")`,
            }}
          >
            <span className="winner-tag">{settings.winner_badge}</span>
            <strong>{featured.name}</strong>
          </div>

          <div className="vote-summary">
            <b>{settings.vote_count.toLocaleString()}</b>
            <span>{settings.vote_label}</span>
            <p>{featured.role}</p>
          </div>
        </div>

        <div className="vote-panel">
          <span className="eyebrow">VOTE NEXT WEEK&apos;S FACE</span>
          <h2>Who owns the spotlight?</h2>

          {members.map((member) => (
            <label
              className={`nominee ${choice === member.id ? "selected" : ""}`}
              key={member.id}
            >
              <input
                type="radio"
                name="nominee"
                value={member.id}
                checked={choice === member.id}
                onChange={() => {
                  setChoice(member.id);
                  setSubmitted(false);
                }}
              />

              <img
                src={member.image_url}
                alt={member.name}
                className="avatar"
                style={{
                  width: 42,
                  height: 42,
                  objectFit: "cover",
                  borderRadius: "50%",
                }}
              />

              <span>
                <b>{member.name}</b>
                <small>
                  {member.chapter} · {member.role}
                </small>
              </span>
            </label>
          ))}

          <button
            className="primary-cta full"
            disabled={!choice || submitted}
            onClick={() => setSubmitted(true)}
          >
            <Vote size={17} />
            {submitted ? "Demo vote recorded" : "Submit demo vote"}
          </button>

          {submitted && (
            <p className="success-note">
              <CheckCircle2 size={16} />
              Your selection is stored in this preview only.
            </p>
          )}

          <small className="muted">
            Demo voting only. Production voting will require member
            authentication and server-side vote limits.
          </small>
        </div>
      </section>
    </>
  );
}
