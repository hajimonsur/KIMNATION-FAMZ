"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, Loader2, Save, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_HOMEPAGE_CONTENT,
  type HomepageContent,
} from "@/lib/homepage-content";

type FieldKey = keyof HomepageContent;

type FieldConfig = {
  key: FieldKey;
  label: string;
  hint?: string;
  multiline?: boolean;
};

const fields: {
  title: string;
  description: string;
  items: FieldConfig[];
}[] = [
  {
    title: "Homepage hero",
    description:
      "The first message visitors see when they open Kimnation Famz.",
    items: [
      { key: "heroKicker", label: "Small heading / kicker" },
      { key: "heroHeading", label: "Main heading — first line" },
      { key: "heroAccent", label: "Main heading — accent line" },
      {
        key: "heroDescription",
        label: "Hero description",
        multiline: true,
      },
      { key: "primaryCta", label: "Primary button label" },
      { key: "secondaryCta", label: "Secondary button label" },
      { key: "featureLabel", label: "Featured video label" },
      { key: "featureTitle", label: "Featured routine title" },
    ],
  },
  {
    title: "Introduction section",
    description:
      "Edit the introductory message and chapter statistic below the hero.",
    items: [
      { key: "introEyebrow", label: "Section eyebrow" },
      { key: "introTitle", label: "Introduction heading" },
      { key: "introAccent", label: "Introduction accent heading" },
      {
        key: "introDescription",
        label: "Introduction description",
        multiline: true,
      },
      { key: "statNumber", label: "Statistic number" },
      { key: "statLabel", label: "Statistic label" },
      {
        key: "statDescription",
        label: "Statistic supporting text",
        multiline: true,
      },
    ],
  },
];

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    return String(error.message);
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export function HomepageEditor() {
  const [content, setContent] = useState<HomepageContent>(
    DEFAULT_HOMEPAGE_CONTENT,
  );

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
          setContent({
            ...DEFAULT_HOMEPAGE_CONTENT,
            ...current.content,
          });
        }

        if (current?.status) {
          setStatus(draft ? "draft" : current.status);
        }
      } catch (loadError: unknown) {
        console.error("Homepage content loading error:", loadError);

        if (active) {
          setError(
            getErrorMessage(
              loadError,
              "Could not load homepage content. Check the browser console.",
            ),
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  function updateField(key: FieldKey, value: string) {
    setContent((current) => ({
      ...current,
      [key]: value,
    }));

    setFeedback("");
  }

  async function save(nextStatus: "draft" | "published") {
    setSaving(true);
    setError("");
    setFeedback("");

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Your admin session has expired. Sign in again.");
      }

      const targetSlug =
        nextStatus === "published" ? "homepage" : "homepage-draft";

      const { error: saveError } = await supabase.from("site_pages").upsert(
        {
          slug: targetSlug,
          title: nextStatus === "published" ? "Homepage" : "Homepage draft",
          content,
          status: nextStatus,
          updated_by: authData.user.id,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "slug",
        },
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

      setFeedback(
        nextStatus === "published"
          ? "Homepage changes published successfully."
          : "Draft saved. The live homepage remains unchanged.",
      );
    } catch (saveError: unknown) {
      console.error("Homepage save error:", saveError);

      setError(getErrorMessage(saveError, "Could not save homepage content."));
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

          <p>
            Update the homepage wording without editing the website source code.
          </p>
        </div>

        <a className="back-site" href="/" target="_blank" rel="noreferrer">
          <Eye size={16} /> View website
        </a>
      </div>

      <div className="homepage-editor-status">
        <span
          className={`homepage-status-pill ${
            status === "published" ? "is-published" : ""
          }`}
        >
          {status === "published" ? "Published" : "Draft / not published"}
        </span>

        <span>Changes are saved to the Kimnation CMS database.</span>
      </div>

      {fields.map((group) => (
        <section className="homepage-editor-card" key={group.title}>
          <div className="homepage-editor-card-heading">
            <div>
              <h2>{group.title}</h2>
              <p>{group.description}</p>
            </div>
          </div>

          <div className="homepage-editor-fields">
            {group.items.map((field) => (
              <label className="homepage-editor-field" key={field.key}>
                <span>{field.label}</span>

                {field.multiline ? (
                  <textarea
                    rows={3}
                    value={content[field.key]}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  />
                ) : (
                  <input
                    value={content[field.key]}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  />
                )}
              </label>
            ))}
          </div>
        </section>
      ))}

      {error && <p className="brand-feedback error">{error}</p>}

      {feedback && (
        <p className="brand-feedback success">
          <CheckCircle2 size={16} />
          {feedback}
        </p>
      )}

      <div className="homepage-editor-actions">
        <button
          type="button"
          className="brand-reset-button"
          onClick={() => {
            setContent(DEFAULT_HOMEPAGE_CONTENT);
            setFeedback("");
            setError("");
          }}
          disabled={loading || saving}
        >
          Reset form to original text
        </button>

        <div>
          <button
            type="button"
            className="homepage-draft-button"
            onClick={() => save("draft")}
            disabled={loading || saving}
          >
            {saving ? (
              <Loader2 size={16} className="spin" />
            ) : (
              <Save size={16} />
            )}
            Save draft
          </button>

          <button
            type="button"
            className="primary-cta"
            onClick={() => save("published")}
            disabled={loading || saving}
          >
            {saving ? (
              <Loader2 size={16} className="spin" />
            ) : (
              <Send size={16} />
            )}
            Publish changes
          </button>
        </div>
      </div>

      {loading && (
        <p className="admin-disclaimer">
          <Loader2 size={14} className="spin" />
          Loading saved homepage content…
        </p>
      )}

      <p className="admin-disclaimer">
        The first release edits the hero and introduction text. Images, video
        links and the remaining homepage sections will be added to the editor in
        the next stages.
      </p>
    </div>
  );
}
