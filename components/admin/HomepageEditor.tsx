"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, Loader2, Save, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_HOMEPAGE_CONTENT,
  type HomepageContent,
  type HomeSectionKey,
  HOMEPAGE_SECTION_LABELS,
  DEFAULT_SECTION_ORDER,
} from "@/lib/homepage-content";

type FieldKey = { [K in keyof HomepageContent]: HomepageContent[K] extends string ? K : never }[keyof HomepageContent];
type FieldConfig = { key: FieldKey; label: string; hint?: string; multiline?: boolean; inputType?: "text" | "url" };

const fields: { title: string; description: string; items: FieldConfig[] }[] = [
  {
    title: "Homepage hero",
    description: "The first message visitors see when they open Kimnation Famz.",
    items: [
      { key: "heroKicker", label: "Small heading / kicker" },
      { key: "heroHeading", label: "Main heading — first line" },
      { key: "heroAccent", label: "Main heading — accent line" },
      { key: "heroDescription", label: "Hero description", multiline: true },
      { key: "primaryCta", label: "Primary button label" },
      { key: "secondaryCta", label: "Secondary button label" },
      { key: "featureLabel", label: "Featured video label" },
      { key: "featureTitle", label: "Featured routine title" },
      { key: "featureImageUrl", label: "Featured routine image URL", inputType: "url" },
      { key: "featureVideoUrl", label: "Featured routine video URL", inputType: "url" },
    ],
  },
  {
    title: "Introduction section",
    description: "Edit the introductory message and chapter statistic below the hero.",
    items: [
      { key: "introEyebrow", label: "Section eyebrow" },
      { key: "introTitle", label: "Introduction heading" },
      { key: "introAccent", label: "Introduction accent heading" },
      { key: "introDescription", label: "Introduction description", multiline: true },
      { key: "statNumber", label: "Statistic number" },
      { key: "statLabel", label: "Statistic label" },
      { key: "statDescription", label: "Statistic supporting text", multiline: true },
    ],
  },
];

export function HomepageEditor() {
  const [content, setContent] = useState<HomepageContent>(DEFAULT_HOMEPAGE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>("draft");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = createClient();
        const { data: draft, error: draftError } = await supabase
          .from("site_pages")
          .select("content,status")
          .eq("slug", "homepage-draft")
          .maybeSingle();
        if (draftError) throw draftError;

        const { data: published, error: publishedError } = await supabase
          .from("site_pages")
          .select("content,status")
          .eq("slug", "homepage")
          .maybeSingle();
        if (publishedError) throw publishedError;
        if (!active) return;

        const current = draft ?? published;
        if (current?.content && typeof current.content === "object") {
          setContent({ ...DEFAULT_HOMEPAGE_CONTENT, ...current.content });
        }
        if (current?.status) setStatus(draft ? "draft" : current.status);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load homepage content.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  function toggleSection(key: HomeSectionKey, visible: boolean) {
    setContent((current) => ({
      ...current,
      sectionVisibility: { ...current.sectionVisibility, [key]: visible },
    }));
    setFeedback("");
  }

  function moveSection(key: HomeSectionKey, direction: -1 | 1) {
    setContent((current) => {
      const order = [...(current.sectionOrder ?? DEFAULT_SECTION_ORDER)];
      const index = order.indexOf(key);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return current;
      [order[index], order[nextIndex]] = [order[nextIndex], order[index]];
      return { ...current, sectionOrder: order };
    });
    setFeedback("");
  }

  function updateField(key: FieldKey, value: string) {
    setContent((current) => ({ ...current, [key]: value }));
    setFeedback("");
  }

  async function save(nextStatus: "draft" | "published") {
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Your admin session has expired. Sign in again.");

      const targetSlug = nextStatus === "published" ? "homepage" : "homepage-draft";
      const { error: saveError } = await supabase.from("site_pages").upsert(
        {
          slug: targetSlug,
          title: nextStatus === "published" ? "Homepage" : "Homepage draft",
          content,
          status: nextStatus,
          updated_by: authData.user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" },
      );
      if (saveError) throw saveError;

      if (nextStatus === "published") {
        const { error: cleanupError } = await supabase
          .from("site_pages")
          .delete()
          .eq("slug", "homepage-draft");
        if (cleanupError) throw cleanupError;
      }

      setStatus(nextStatus);
      setFeedback(nextStatus === "published" ? "Homepage changes published successfully." : "Draft saved. The live homepage remains unchanged.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save homepage content.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">CONTENT &amp; OPERATIONS · HOMEPAGE</span>
          <h1>Homepage editor</h1>
          <p>Update the homepage wording without editing the website source code.</p>
        </div>
        <a className="back-site" href="/" target="_blank" rel="noreferrer"><Eye size={16} /> View website</a>
      </div>

      <div className="homepage-editor-status">
        <span className={`homepage-status-pill ${status === "published" ? "is-published" : ""}`}>
          {status === "published" ? "Published" : "Draft / not published"}
        </span>
        <span>Changes are saved to the Kimnation CMS database.</span>
      </div>

      {fields.map((group) => (
        <section className="homepage-editor-card" key={group.title}>
          <div className="homepage-editor-card-heading">
            <div><h2>{group.title}</h2><p>{group.description}</p></div>
          </div>
          <div className="homepage-editor-fields">
            {group.items.map((field) => (
              <label className="homepage-editor-field" key={field.key}>
                <span>{field.label}</span>
                {field.multiline ? (
                  <textarea rows={3} value={content[field.key]} onChange={(event) => updateField(field.key, event.target.value)} />
                ) : (
                  <input type={field.inputType ?? "text"} value={content[field.key]} placeholder={field.inputType === "url" ? "https://..." : undefined} onChange={(event) => updateField(field.key, event.target.value)} />
                )}
              </label>
            ))}
          </div>
        </section>
      ))}

      <section className="homepage-editor-card">
        <div className="homepage-editor-card-heading">
          <div>
            <h2>Homepage section management</h2>
            <p>Choose which sections appear on the public homepage and change their display order.</p>
          </div>
        </div>
        <div className="homepage-section-manager">
          {(content.sectionOrder ?? DEFAULT_SECTION_ORDER).map((key, index, order) => (
            <div className="homepage-section-manager-row" key={key}>
              <label className="homepage-section-toggle">
                <input
                  type="checkbox"
                  checked={content.sectionVisibility?.[key] ?? true}
                  onChange={(event) => toggleSection(key, event.target.checked)}
                />
                <span>{HOMEPAGE_SECTION_LABELS[key]}</span>
              </label>
              <div className="homepage-section-order-controls">
                <span>{index + 1}</span>
                <button type="button" aria-label={`Move ${HOMEPAGE_SECTION_LABELS[key]} up`} onClick={() => moveSection(key, -1)} disabled={index === 0 || loading || saving}>↑</button>
                <button type="button" aria-label={`Move ${HOMEPAGE_SECTION_LABELS[key]} down`} onClick={() => moveSection(key, 1)} disabled={index === order.length - 1 || loading || saving}>↓</button>
              </div>
            </div>
          ))}
        </div>
        <p className="admin-disclaimer">The hero and introduction are included in this order. Hidden sections remain saved and can be restored at any time.</p>
      </section>

      {error && <p className="brand-feedback error">{error}</p>}
      {feedback && <p className="brand-feedback success"><CheckCircle2 size={16} /> {feedback}</p>}

      <div className="homepage-editor-actions">
        <button type="button" className="brand-reset-button" onClick={() => { setContent(DEFAULT_HOMEPAGE_CONTENT); setFeedback(""); }} disabled={loading || saving}>
          Reset form to original text
        </button>
        <div>
          <button type="button" className="homepage-draft-button" onClick={() => save("draft")} disabled={loading || saving}>
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />} Save draft
          </button>
          <button type="button" className="primary-cta" onClick={() => save("published")} disabled={loading || saving}>
            {saving ? <Loader2 size={16} className="spin" /> : <Send size={16} />} Publish changes
          </button>
        </div>
      </div>
      {loading && <p className="admin-disclaimer"><Loader2 size={14} className="spin" /> Loading saved homepage content…</p>}
      <p className="admin-disclaimer">You can manage homepage copy, featured media, section visibility and section order. Save a draft to review changes before publishing.</p>
    </div>
  );
}
