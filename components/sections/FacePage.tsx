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
  const [voteLoading, setVoteLoading] = useState(false);
  const [voteMessage, setVoteMessage] = useState("");
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});
  const [totalVotes, setTotalVotes] = useState(0);
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      const supabase = createClient();

      const [crewResult, settingsResult, nomineesResult, totalsResult] = await Promise.all([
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
        supabase.rpc("get_face_of_week_vote_totals"),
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

      const counts: Record<string, number> = {};
      (totalsResult.data ?? []).forEach((row: { nominee_id: string; vote_count: number | string }) => {
        counts[row.nominee_id] = Number(row.vote_count);
      });
      setVoteCounts(counts);
      setTotalVotes(Object.values(counts).reduce((sum, count) => sum + count, 0));

      // Anonymous Supabase identity persists with this browser profile. The
      // device ID adds a second uniqueness check in the database.
      const { data: sessionData } = await supabase.auth.getSession();
      let voterId = sessionData.session?.user.id ?? null;
      if (!voterId) {
        const { data: anonymousData, error: anonymousError } =
          await supabase.auth.signInAnonymously();
        if (anonymousError) {
          setVoteMessage("Voting is temporarily unavailable. Please try again later.");
        } else {
          voterId = anonymousData.user?.id ?? null;
        }
      }

      if (voterId) {
        const deviceKey = "kimnation.face-of-week.device-id";
        let deviceId = window.localStorage.getItem(deviceKey);
        if (!deviceId) {
          deviceId = window.crypto.randomUUID();
          window.localStorage.setItem(deviceKey, deviceId);
        }
        const { data: myVote } = await supabase.rpc("get_my_face_of_week_vote", {
          p_device_id: deviceId,
        });
        if (myVote?.length) {
          setHasVoted(true);
          setChoice(myVote[0].nominee_id);
          setSubmitted(true);
          setVoteMessage("Your device has already voted this week.");
        }
      }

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
            <b>{totalVotes.toLocaleString()}</b>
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
                disabled={hasVoted}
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
            disabled={!choice || submitted || voteLoading || hasVoted}
            onClick={async () => {
              setVoteLoading(true);
              setVoteMessage("");
              try {
                const supabase = createClient();
                const { data: sessionData } = await supabase.auth.getSession();
                let voterId = sessionData.session?.user.id ?? null;

                if (!voterId) {
                  const { data, error } = await supabase.auth.signInAnonymously();
                  if (error) throw error;
                  voterId = data.user?.id ?? null;
                }
                if (!voterId) throw new Error("Could not establish a voting identity.");

                const deviceKey = "kimnation.face-of-week.device-id";
                let deviceId = window.localStorage.getItem(deviceKey);
                if (!deviceId) {
                  deviceId = window.crypto.randomUUID();
                  window.localStorage.setItem(deviceKey, deviceId);
                }

                const { data, error } = await supabase.rpc("cast_face_of_week_vote", {
                  p_nominee_id: choice,
                  p_device_id: deviceId,
                });
                if (error) throw error;
                if (!data?.success) {
                  setHasVoted(true);
                  setSubmitted(true);
                  throw new Error(data?.message || "Your vote could not be recorded.");
                }

                setHasVoted(true);
                setSubmitted(true);
                setVoteMessage("Your vote has been recorded. You can vote again next week.");
                setVoteCounts((current) => ({
                  ...current,
                  [choice]: (current[choice] ?? 0) + 1,
                }));
                setTotalVotes((current) => current + 1);
              } catch (error) {
                setVoteMessage(
                  error instanceof Error
                    ? error.message
                    : "Could not submit your vote. Please try again.",
                );
              } finally {
                setVoteLoading(false);
              }
            }}
          >
            <Vote size={17} />
            {voteLoading ? "Recording vote…" : hasVoted ? "Vote already recorded" : "Submit vote"}
          </button>

          {voteMessage && (
            <p className={hasVoted ? "success-note" : "brand-feedback error"}>
              {hasVoted && <CheckCircle2 size={16} />}
              {voteMessage}
            </p>
          )}

          <small className="muted">
            One vote per device each voting week. Votes are checked and recorded
            in Supabase, not just in this browser.
          </small>
        </div>
      </section>
    </>
  );
}
