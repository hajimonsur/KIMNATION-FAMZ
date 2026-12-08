"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Save,
  Send,
  Video,
  Image as ImageIcon,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_HOMEPAGE_CONTENT,
  type HomepageContent,
  type HomeSectionKey,
  HOMEPAGE_SECTION_LABELS,
  DEFAULT_SECTION_ORDER,
} from "@/lib/homepage-content";

type FieldKey = {
  [K in keyof HomepageContent]: HomepageContent[K] extends string ? K : never;
}[keyof HomepageContent];

type FieldConfig = {
  key: FieldKey;
  label: string;
  multiline?: boolean;
  inputType?: "text" | "url";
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
    ],
  },
  {
    title: "Featured routine",
    description:
      "Manage the video, thumbnail, labels and featured routine title.",
    items: [
      { key: "featureLabel", label: "Top-left badge text" },
      { key: "featureFormatLabel", label: "Top-right badge text" },
      {
        key: "featureCaptionLabel",
        label: "Caption label beneath video",
      },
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

const MAX_VIDEO_SIZE = 100 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function HomepageEditor() {
  const [content, setContent] = useState<HomepageContent>(
    DEFAULT_HOMEPAGE_CONTENT,
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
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
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load homepage content.",
          );
        }
      } finally {
        if (active) setLoading(false);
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

  function toggleSection(key: HomeSectionKey, visible: boolean) {
    setContent((current) => ({
      ...current,
      sectionVisibility: {
        ...current.sectionVisibility,
        [key]: visible,
      },
    }));

    setFeedback("");
  }

  function moveSection(key: HomeSectionKey, direction: -1 | 1) {
    setContent((current) => {
      const order = [...(current.sectionOrder ?? DEFAULT_SECTION_ORDER)];
      const index = order.indexOf(key);
      const nextIndex = index + direction;

      if (index < 0 || nextIndex < 0 || nextIndex >= order.length) {
        return current;
      }

      [order[index], order[nextIndex]] = [order[nextIndex], order[index]];

      return { ...current, sectionOrder: order };
    });

    setFeedback("");
  }

  async function uploadMedia(
    event: React.ChangeEvent<HTMLInputElement>,
    mediaType: "video" | "image",
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setFeedback("");

    const allowedTypes = mediaType === "video" ? VIDEO_TYPES : IMAGE_TYPES;

    const maximumSize = mediaType === "video" ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

    if (!allowedTypes.includes(file.type)) {
      setError(
        mediaType === "video"
          ? "Select an MP4, WebM or MOV video."
          : "Select a JPG, PNG or WebP image.",
      );
      event.target.value = "";
      return;
    }

    if (file.size > maximumSize) {
      setError(
        mediaType === "video"
          ? "Video is too large. Maximum size is 100 MB."
          : "Thumbnail is too large. Maximum size is 10 MB.",
      );
      event.target.value = "";
      return;
    }

    if (mediaType === "video") {
      setUploadingVideo(true);
    } else {
      setUploadingImage(true);
    }

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Your admin session has expired. Sign in again.");
      }

      const safeName = file.name
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, "-")
        .replace(/-+/g, "-");

      const folder =
        mediaType === "video"
          ? "featured-routine/videos"
          : "featured-routine/thumbnails";

      const filePath = `${folder}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("homepage-media")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from("homepage-media")
        .getPublicUrl(filePath);

      if (!publicData.publicUrl) {
        throw new Error("Could not generate the media URL.");
      }

      const fieldKey =
        mediaType === "video" ? "featureVideoUrl" : "featureImageUrl";

      setContent((current) => ({
        ...current,
        [fieldKey]: publicData.publicUrl,
      }));

      setFeedback(
        mediaType === "video"
          ? "Video uploaded successfully. Save or publish your changes."
          : "Thumbnail uploaded successfully. It will be used as the video poster.",
      );
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Could not upload media.",
      );
    } finally {
      if (mediaType === "video") {
        setUploadingVideo(false);
      } else {
        setUploadingImage(false);
      }

      event.target.value = "";
    }
  }

  function removeMedia(mediaType: "video" | "image") {
    setContent((current) => ({
      ...current,
      [mediaType === "video" ? "featureVideoUrl" : "featureImageUrl"]: "",
    }));

    setFeedback(
      mediaType === "video"
        ? "Video removed from the homepage content. Publish to apply."
        : "Thumbnail removed from the homepage content. Publish to apply.",
    );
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

      setFeedback(
        nextStatus === "published"
          ? "Homepage changes published successfully."
          : "Draft saved. The live homepage remains unchanged.",
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save homepage content.",
      );
    } finally {
      setSaving(false);
    }
  }

  const busy = loading || saving || uploadingVideo || uploadingImage;

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">CONTENT &amp; OPERATIONS · HOMEPAGE</span>
          <h1>Homepage editor</h1>
          <p>
            Update homepage wording, featured media and section management
            without editing website source code.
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
                    type={field.inputType ?? "text"}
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

      <section className="homepage-editor-card">
        <div className="homepage-editor-card-heading">
          <div>
            <h2>Featured routine media</h2>
            <p>
              Upload your video and its thumbnail independently. Both are
              displayed in the homepage featured routine panel.
            </p>
          </div>
        </div>

        <div
          className="homepage-editor-fields"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 20,
          }}
        >
          <div className="homepage-editor-field">
            <span>
              <Video size={16} /> Featured video
            </span>

            <label>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(event) => uploadMedia(event, "video")}
                disabled={busy}
              />
            </label>

            <p className="admin-disclaimer">
              MP4, WebM or MOV · Maximum 100 MB
            </p>

            {uploadingVideo && (
              <p className="admin-disclaimer">
                <Loader2 size={15} className="spin" />
                Uploading video…
              </p>
            )}

            {content.featureVideoUrl && (
              <>
                <video
                  src={content.featureVideoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  style={{
                    width: "100%",
                    maxHeight: 220,
                    marginTop: 12,
                    background: "#111",
                    borderRadius: 12,
                  }}
                />

                <button
                  type="button"
                  className="brand-reset-button"
                  onClick={() => removeMedia("video")}
                  disabled={busy}
                  style={{ marginTop: 10 }}
                >
                  <Trash2 size={15} /> Remove video
                </button>
              </>
            )}

            {!content.featureVideoUrl && !uploadingVideo && (
              <p className="admin-disclaimer">No video uploaded yet.</p>
            )}
          </div>

          <div className="homepage-editor-field">
            <span>
              <ImageIcon size={16} /> Video thumbnail
            </span>

            <label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => uploadMedia(event, "image")}
                disabled={busy}
              />
            </label>

            <p className="admin-disclaimer">JPG, PNG or WebP · Maximum 10 MB</p>

            {uploadingImage && (
              <p className="admin-disclaimer">
                <Loader2 size={15} className="spin" />
                Uploading thumbnail…
              </p>
            )}

            {content.featureImageUrl && (
              <>
                <img
                  src={content.featureImageUrl}
                  alt="Featured video thumbnail preview"
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 220,
                    objectFit: "cover",
                    marginTop: 12,
                    borderRadius: 12,
                  }}
                />

                <button
                  type="button"
                  className="brand-reset-button"
                  onClick={() => removeMedia("image")}
                  disabled={busy}
                  style={{ marginTop: 10 }}
                >
                  <Trash2 size={15} /> Remove thumbnail
                </button>
              </>
            )}

            {!content.featureImageUrl && !uploadingImage && (
              <p className="admin-disclaimer">No thumbnail uploaded yet.</p>
            )}
          </div>
        </div>

        <p className="admin-disclaimer">
          The thumbnail appears before playback and is used as the video poster.
          Uploading a new thumbnail does not replace your video.
        </p>
      </section>

      <section className="homepage-editor-card">
        <div className="homepage-editor-card-heading">
          <div>
            <h2>Homepage section management</h2>
            <p>
              Choose which sections appear on the public homepage and change
              their display order.
            </p>
          </div>
        </div>

        <div className="homepage-section-manager">
          {(content.sectionOrder ?? DEFAULT_SECTION_ORDER).map(
            (key, index, order) => (
              <div className="homepage-section-manager-row" key={key}>
                <label className="homepage-section-toggle">
                  <input
                    type="checkbox"
                    checked={content.sectionVisibility?.[key] ?? true}
                    onChange={(event) =>
                      toggleSection(key, event.target.checked)
                    }
                  />

                  <span>{HOMEPAGE_SECTION_LABELS[key]}</span>
                </label>

                <div className="homepage-section-order-controls">
                  <span>{index + 1}</span>

                  <button
                    type="button"
                    aria-label={`Move ${HOMEPAGE_SECTION_LABELS[key]} up`}
                    onClick={() => moveSection(key, -1)}
                    disabled={index === 0 || busy}
                  >
                    ↑
                  </button>

                  <button
                    type="button"
                    aria-label={`Move ${HOMEPAGE_SECTION_LABELS[key]} down`}
                    onClick={() => moveSection(key, 1)}
                    disabled={index === order.length - 1 || busy}
                  >
                    ↓
                  </button>
                </div>
              </div>
            ),
          )}
        </div>

        <p className="admin-disclaimer">
          The hero and introduction are included in this order. Hidden sections
          remain saved and can be restored.
        </p>
      </section>

      {error && <p className="brand-feedback error">{error}</p>}

      {feedback && (
        <p className="brand-feedback success">
          <CheckCircle2 size={16} /> {feedback}
        </p>
      )}

      <div className="homepage-editor-actions">
        <button
          type="button"
          className="brand-reset-button"
          onClick={() => {
            setContent(DEFAULT_HOMEPAGE_CONTENT);
            setFeedback("");
          }}
          disabled={busy}
        >
          Reset form to original text
        </button>

        <div>
          <button
            type="button"
            className="homepage-draft-button"
            onClick={() => save("draft")}
            disabled={busy}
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
            disabled={busy}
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
        You can manage homepage copy, featured video, thumbnail, section
        visibility and section order.
      </p>
    </div>
  );
}
