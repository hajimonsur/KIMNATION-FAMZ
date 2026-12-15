"use client";

import { useEffect, useState } from "react";
import { Archive, Loader2, Save, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CrewMember, FaceSettings } from "@/lib/crew";

const defaults: FaceSettings = {
  id: 1,
  featured_member_id: null,
  week_label: "WEEK 48 WINNER",
  winner_badge: "🏆 WEEK 48 WINNER",
  vote_count: 1420,
  vote_label: "VOTES RECEIVED",
  spotlight_label: "FAMZ SPOTLIGHT",
  caption_label: "THIS WEEK'S FACE",
  page_eyebrow: "WEEKLY ROTATION · COMMUNITY VOTE",
  page_title: "FACE OF",
  page_accent: "THE WEEK.",
  page_description:
    "One dancer. One spotlight. The Famz decides who owns the moment.",
  voting_eyebrow: "VOTE NEXT WEEK'S FACE",
  voting_heading: "Who owns the spotlight?",
  voting_open_message: "Cast your vote for this week's Face of the Week.",
  voting_closed_message: "Voting is currently closed. Check back for the next round.",
  is_voting_open: true,
  voting_starts_at: null,
  voting_ends_at: null,
};

function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function fromDateTimeLocal(value: string) {
  return value ? new Date(value).toISOString() : null;
}

export function FaceVotingManager() {
  const supabase = createClient();

  const [members, setMembers] = useState<CrewMember[]>([]);
  const [settings, setSettings] = useState<FaceSettings>(defaults);
  const [nomineeIds, setNomineeIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [archiveWinnerId, setArchiveWinnerId] = useState("");
  const [archiving, setArchiving] = useState(false);
  const [history, setHistory] = useState<Array<{ id: string; week_start: string; winner_name: string; winner_image_url: string; total_votes: number; archived_at: string }>>([]);

  useEffect(() => {
    async function load() {
      setLoading(true);

      const [crewResult, settingsResult, nomineesResult, historyResult] = await Promise.all([
        supabase
          .from("crew_members")
          .select("*")
          .eq("is_active", true)
          .order("display_order"),
        supabase.from("face_of_week_settings").select("*").eq("id", 1).single(),
        supabase
          .from("face_of_week_nominees")
          .select("member_id")
          .eq("is_active", true),
        supabase
          .from("face_of_week_history")
          .select("id,week_start,winner_name,winner_image_url,total_votes,archived_at")
          .order("week_start", { ascending: false }),
      ]);

      if (crewResult.error) setError(crewResult.error.message);
      else setMembers((crewResult.data ?? []) as CrewMember[]);

      if (settingsResult.error) setError(settingsResult.error.message);
      else if (settingsResult.data) {
        setSettings(settingsResult.data as FaceSettings);
      }

      if (nomineesResult.error) setError(nomineesResult.error.message);
      else {
        setNomineeIds((nomineesResult.data ?? []).map((row) => row.member_id));
      }

      if (historyResult.error) setError(historyResult.error.message);
      else setHistory((historyResult.data ?? []) as typeof history);

      setLoading(false);
    }

    load();
  }, []);

  function update<K extends keyof FaceSettings>(
    key: K,
    value: FaceSettings[K],
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
    setNotice("");
  }

  function toggleNominee(id: string) {
    setNomineeIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
    setNotice("");
  }

  async function save() {
    setSaving(true);
    setNotice("");
    setError("");

    try {
      if (
        settings.voting_starts_at &&
        settings.voting_ends_at &&
        new Date(settings.voting_starts_at).getTime() >=
          new Date(settings.voting_ends_at).getTime()
      ) {
        throw new Error("Voting closing time must be later than the opening time.");
      }

      const { error: settingsError } = await supabase
        .from("face_of_week_settings")
        .upsert(
          {
            ...settings,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );

      if (settingsError) throw settingsError;

      const { error: deleteError } = await supabase
        .from("face_of_week_nominees")
        .delete()
        .neq("member_id", "00000000-0000-0000-0000-000000000000");

      if (deleteError) throw deleteError;

      if (nomineeIds.length) {
        const { error: insertError } = await supabase
          .from("face_of_week_nominees")
          .insert(
            nomineeIds.map((memberId, index) => ({
              member_id: memberId,
              display_order: index + 1,
              is_active: true,
            })),
          );

        if (insertError) throw insertError;
      }

      setNotice("Face of the Week and nominee settings saved successfully.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save Face of the Week settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  const featured = members.find(
    (member) => member.id === settings.featured_member_id,
  );

  async function archiveWeek() {
    if (!archiveWinnerId) {
      setError("Select the winner before archiving this week.");
      return;
    }

    setArchiving(true);
    setError("");
    setNotice("");
    try {
      const { data, error: archiveError } = await supabase.rpc(
        "archive_face_of_week",
        { p_winner_id: archiveWinnerId },
      );
      if (archiveError) throw archiveError;
      if (!data?.success) throw new Error(data?.message || "Could not archive this week.");

      const { data: refreshed, error: refreshError } = await supabase
        .from("face_of_week_history")
        .select("id,week_start,winner_name,winner_image_url,total_votes,archived_at")
        .order("week_start", { ascending: false });
      if (refreshError) throw refreshError;
      setHistory((refreshed ?? []) as typeof history);
      setSettings((current) => current ? {
        ...current,
        featured_member_id: archiveWinnerId,
        week_label: `${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()} WINNER`,
      } : current);
      setNomineeIds((current) => current.filter((id) => id !== archiveWinnerId));
      setArchiveWinnerId("");
      setNotice("This week's winner and final results have been archived.");
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : "Could not archive this week.");
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">COMMUNITY SPOTLIGHT</span>
          <h1>Face of the Week</h1>
          <p>
            Select the featured dancer, manage nominees and edit the spotlight
            information shown across the website.
          </p>
        </div>
      </div>

      {error && <p className="brand-feedback error">{error}</p>}
      {notice && <p className="success-note">{notice}</p>}

      {loading ? (
        <p className="admin-disclaimer">
          <Loader2 size={16} className="spin" /> Loading Face of the Week…
        </p>
      ) : (
        <>
          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Featured dancer</h2>
                <p>
                  Select an existing crew member. Their profile and photograph
                  will be reused everywhere.
                </p>
              </div>
            </div>

            <label className="homepage-editor-field">
              <span>Current Face of the Week</span>
              <select
                value={settings.featured_member_id ?? ""}
                onChange={(e) =>
                  update("featured_member_id", e.target.value || null)
                }
              >
                <option value="">Select a dancer</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {member.chapter}
                  </option>
                ))}
              </select>
            </label>

            {featured && (
              <div style={{ marginTop: 18 }}>
                <img
                  src={featured.image_url}
                  alt={featured.name}
                  style={{
                    width: 160,
                    height: 190,
                    objectFit: "cover",
                    borderRadius: 12,
                  }}
                />
                <h3>{featured.name}</h3>
                <p>{featured.role}</p>
              </div>
            )}
          </section>

          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Winner and spotlight text</h2>
                <p>All text displayed around the featured portrait.</p>
              </div>
            </div>

            <div className="homepage-editor-fields">
              <label className="homepage-editor-field">
                <span>Week label</span>
                <input
                  value={settings.week_label}
                  onChange={(e) => update("week_label", e.target.value)}
                />
              </label>

              <label className="homepage-editor-field">
                <span>Winner badge</span>
                <input
                  value={settings.winner_badge}
                  onChange={(e) => update("winner_badge", e.target.value)}
                />
              </label>


              <label className="homepage-editor-field">
                <span>Vote count label</span>
                <input
                  value={settings.vote_label}
                  onChange={(e) => update("vote_label", e.target.value)}
                />
              </label>

              <label className="homepage-editor-field">
                <span>Portrait stamp</span>
                <input
                  value={settings.spotlight_label}
                  onChange={(e) => update("spotlight_label", e.target.value)}
                />
              </label>

              <label className="homepage-editor-field">
                <span>Portrait caption</span>
                <input
                  value={settings.caption_label}
                  onChange={(e) => update("caption_label", e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Dedicated Face of the Week page</h2>
                <p>Edit the heading and description on the voting page.</p>
              </div>
            </div>

            <div className="homepage-editor-fields">
              <label className="homepage-editor-field">
                <span>Eyebrow</span>
                <input
                  value={settings.page_eyebrow}
                  onChange={(e) => update("page_eyebrow", e.target.value)}
                />
              </label>

              <label className="homepage-editor-field">
                <span>Main heading</span>
                <input
                  value={settings.page_title}
                  onChange={(e) => update("page_title", e.target.value)}
                />
              </label>

              <label className="homepage-editor-field">
                <span>Accent heading</span>
                <input
                  value={settings.page_accent}
                  onChange={(e) => update("page_accent", e.target.value)}
                />
              </label>

              <label className="homepage-editor-field">
                <span>Page description</span>
                <textarea
                  rows={3}
                  value={settings.page_description}
                  onChange={(e) => update("page_description", e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Voting controls</h2>
                <p>Control whether visitors can vote and customise the voting panel.</p>
              </div>
            </div>

            <label className="homepage-section-toggle">
              <input
                type="checkbox"
                checked={settings.is_voting_open}
                onChange={(e) => update("is_voting_open", e.target.checked)}
              />
              <span>Voting is open</span>
            </label>

            <div className="homepage-editor-fields">
              <label className="homepage-editor-field">
                <span>Voting opens</span>
                <input
                  type="datetime-local"
                  value={toDateTimeLocal(settings.voting_starts_at)}
                  onChange={(e) => update("voting_starts_at", fromDateTimeLocal(e.target.value))}
                />
              </label>
              <label className="homepage-editor-field">
                <span>Voting closes</span>
                <input
                  type="datetime-local"
                  value={toDateTimeLocal(settings.voting_ends_at)}
                  onChange={(e) => update("voting_ends_at", fromDateTimeLocal(e.target.value))}
                />
              </label>
              <label className="homepage-editor-field">
                <span>Voting eyebrow</span>
                <input
                  value={settings.voting_eyebrow}
                  onChange={(e) => update("voting_eyebrow", e.target.value)}
                />
              </label>
              <label className="homepage-editor-field">
                <span>Voting heading</span>
                <input
                  value={settings.voting_heading}
                  onChange={(e) => update("voting_heading", e.target.value)}
                />
              </label>
              <label className="homepage-editor-field">
                <span>Open message</span>
                <textarea
                  rows={2}
                  value={settings.voting_open_message}
                  onChange={(e) => update("voting_open_message", e.target.value)}
                />
              </label>
              <label className="homepage-editor-field">
                <span>Closed message</span>
                <textarea
                  rows={2}
                  value={settings.voting_closed_message}
                  onChange={(e) => update("voting_closed_message", e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Next week's nominees</h2>
                <p>
                  Select the crew members visitors can choose from. The current
                  featured dancer is excluded automatically.
                </p>
              </div>
            </div>

            <div className="homepage-section-manager">
              {members
                .filter((member) => member.id !== settings.featured_member_id)
                .map((member) => (
                  <label className="homepage-section-toggle" key={member.id}>
                    <input
                      type="checkbox"
                      checked={nomineeIds.includes(member.id)}
                      onChange={() => toggleNominee(member.id)}
                    />
                    <span>
                      {member.name} — {member.chapter} · {member.role}
                    </span>
                  </label>
                ))}
            </div>
          </section>

          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Close the week and archive the winner</h2>
                <p>After voting has closed, select the official winner. The system saves a permanent snapshot of the winner, nominees and final vote totals.</p>
              </div>
            </div>
            <label className="homepage-editor-field">
              <span>Official winner</span>
              <select value={archiveWinnerId} onChange={(event) => setArchiveWinnerId(event.target.value)}>
                <option value="">Select winner to archive</option>
                {members.filter((member) => nomineeIds.includes(member.id)).map((member) => (
                  <option key={member.id} value={member.id}>{member.name} — {member.chapter}</option>
                ))}
              </select>
            </label>
            <button type="button" className="primary-cta" onClick={archiveWeek} disabled={archiving || !archiveWinnerId}>
              {archiving ? <Loader2 size={16} className="spin" /> : <Archive size={16} />}
              Archive completed week
            </button>
          </section>

          <section className="homepage-editor-card">
            <div className="homepage-editor-card-heading">
              <div>
                <h2>Winner history</h2>
                <p>Previously archived Face of the Week winners.</p>
              </div>
            </div>
            {history.length === 0 ? <p className="admin-disclaimer">No completed weeks have been archived yet.</p> : (
              <div className="homepage-section-manager">
                {history.map((item) => (
                  <div key={item.id} className="homepage-section-toggle" style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <img src={item.winner_image_url} alt={item.winner_name} style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 10 }} />
                    <span><strong>{item.winner_name}</strong><br />Week of {new Date(`${item.week_start}T00:00:00`).toLocaleDateString("en-GB")} · {Number(item.total_votes).toLocaleString()} votes</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="homepage-editor-actions">
            <button
              type="button"
              className="primary-cta"
              onClick={save}
              disabled={saving || !settings.featured_member_id}
            >
              {saving ? (
                <Loader2 size={16} className="spin" />
              ) : (
                <Save size={16} />
              )}
              Save Face of the Week
            </button>
          </div>

          <p className="admin-disclaimer">
            Vote totals are calculated from recorded Supabase votes. Device-level
            duplicate protection remains enforced by the database.
          </p>
        </>
      )}
    </div>
  );
}
