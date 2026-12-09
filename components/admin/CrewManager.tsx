"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2, Loader2, Pencil, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CrewMember } from "@/lib/crew";

const EMPTY_FORM = {
  name: "",
  role: "",
  chapter: "KWASU",
  tag: "Crew member",
  image_url: "",
  is_active: true,
  show_on_homepage: true,
  display_order: 0,
};

type CrewForm = typeof EMPTY_FORM;

export function CrewManager() {
  const [members, setMembers] = useState<CrewMember[]>([]);
  const [form, setForm] = useState<CrewForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const supabase = createClient();

  async function loadMembers() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("crew_members")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      setError(error.message);
    } else {
      setMembers((data ?? []) as CrewMember[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function startNew() {
    setEditingId(null);

    setForm({
      ...EMPTY_FORM,
      display_order: members.length + 1,
    });

    setFormOpen(true);
    setNotice("");
    setError("");
  }

  function startEdit(member: CrewMember) {
    setEditingId(member.id);

    setForm({
      name: member.name,
      role: member.role,
      chapter: member.chapter,
      tag: member.tag,
      image_url: member.image_url,
      is_active: member.is_active,
      show_on_homepage: member.show_on_homepage,
      display_order: member.display_order,
    });

    setFormOpen(true);
    setNotice("");
    setError("");
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  }

  async function uploadPortrait(file?: File) {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Portrait must be 10 MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");
    setNotice("");

    try {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        throw new Error("Your admin session has expired.");
      }

      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");

      const path = `crew/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("homepage-media")
        .upload(path, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("homepage-media")
        .getPublicUrl(path);

      setForm((current) => ({
        ...current,
        image_url: data.publicUrl,
      }));

      setNotice("Portrait uploaded. Save the profile to apply it.");
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Portrait upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function saveMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        throw new Error("Your admin session has expired.");
      }

      const payload = {
        ...form,
        updated_at: new Date().toISOString(),
      };

      const result = editingId
        ? await supabase
            .from("crew_members")
            .update(payload)
            .eq("id", editingId)
        : await supabase.from("crew_members").insert(payload);

      if (result.error) throw result.error;

      setNotice(
        editingId
          ? "Crew profile updated successfully."
          : "Crew member added successfully.",
      );

      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);

      await loadMembers();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save crew profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deactivateMember(member: CrewMember) {
    if (!window.confirm(`Deactivate ${member.name}?`)) return;

    setError("");
    setNotice("");

    const { error } = await supabase
      .from("crew_members")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", member.id);

    if (error) {
      setError(error.message);
      return;
    }

    setNotice(`${member.name} has been deactivated.`);
    await loadMembers();
  }

  async function changeHomepageVisibility(
    member: CrewMember,
    visible: boolean,
  ) {
    const { error } = await supabase
      .from("crew_members")
      .update({
        show_on_homepage: visible,
        updated_at: new Date().toISOString(),
      })
      .eq("id", member.id);

    if (error) {
      setError(error.message);
      return;
    }

    setNotice("Homepage visibility updated.");
    await loadMembers();
  }

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">CREW &amp; PROFILE MANAGEMENT</span>

          <h1>Members</h1>

          <p>
            Manage dancer profiles, portraits, chapters and homepage visibility.
          </p>
        </div>

        <button type="button" className="primary-cta" onClick={startNew}>
          <Plus size={16} />
          Add crew member
        </button>
      </div>

      {notice && <p className="success-note">{notice}</p>}

      {error && <p className="brand-feedback error">{error}</p>}

      {formOpen && (
        <section className="homepage-editor-card">
          <div className="homepage-editor-card-heading">
            <div>
              <h2>{editingId ? "Edit crew member" : "New crew member"}</h2>

              <p>All profile details are shared across the public website.</p>
            </div>

            <button
              type="button"
              className="brand-reset-button"
              onClick={closeForm}
              disabled={saving || uploading}
            >
              <X size={16} />
              Close
            </button>
          </div>

          <form onSubmit={saveMember}>
            <div className="homepage-editor-fields">
              <label className="homepage-editor-field">
                <span>Full name / nickname</span>

                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      name: event.target.value,
                    })
                  }
                />
              </label>

              <label className="homepage-editor-field">
                <span>Role / dance style</span>

                <input
                  value={form.role}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      role: event.target.value,
                    })
                  }
                />
              </label>

              <label className="homepage-editor-field">
                <span>Chapter</span>

                <select
                  value={form.chapter}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      chapter: event.target.value,
                    })
                  }
                >
                  <option value="KWASU">KWASU</option>
                  <option value="LAGOS">LAGOS</option>
                </select>
              </label>

              <label className="homepage-editor-field">
                <span>Crew tag</span>

                <input
                  value={form.tag}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      tag: event.target.value,
                    })
                  }
                />
              </label>

              <label className="homepage-editor-field">
                <span>Display order</span>

                <input
                  type="number"
                  min="0"
                  value={form.display_order}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      display_order: Number(event.target.value),
                    })
                  }
                />
              </label>

              <label className="homepage-editor-field">
                <span>Portrait image</span>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(event) => uploadPortrait(event.target.files?.[0])}
                />
              </label>
            </div>

            {uploading && (
              <p className="admin-disclaimer">
                <Loader2 size={15} className="spin" />
                Uploading portrait…
              </p>
            )}

            {form.image_url && (
              <img
                src={form.image_url}
                alt="Crew portrait preview"
                style={{
                  width: 150,
                  height: 170,
                  objectFit: "cover",
                  borderRadius: 12,
                  marginTop: 16,
                }}
              />
            )}

            <div className="homepage-editor-fields" style={{ marginTop: 18 }}>
              <label className="homepage-section-toggle">
                <input
                  type="checkbox"
                  checked={form.show_on_homepage}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      show_on_homepage: event.target.checked,
                    })
                  }
                />

                <span>Show in homepage Crew &amp; Tour</span>
              </label>
            </div>

            <div className="homepage-editor-actions">
              <button
                className="primary-cta"
                type="submit"
                disabled={saving || uploading}
              >
                {saving ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <Save size={16} />
                )}
                Save profile
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="homepage-editor-card">
        <div className="homepage-editor-card-heading">
          <div>
            <h2>Crew directory</h2>

            <p>{members.length} crew profiles in the database.</p>
          </div>
        </div>

        {loading ? (
          <p className="admin-disclaimer">
            <Loader2 size={16} className="spin" />
            Loading members…
          </p>
        ) : members.length === 0 ? (
          <p className="admin-disclaimer">
            No crew profiles found. Add your first crew member.
          </p>
        ) : (
          <div className="admin-records">
            {members.map((member) => (
              <div className="admin-record" key={member.id}>
                <img
                  src={member.image_url}
                  alt={member.name}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    objectFit: "cover",
                  }}
                />

                <div style={{ flex: 1 }}>
                  <b>{member.name}</b>

                  <small>
                    {member.chapter} · {member.role} · {member.tag}
                  </small>

                  <label className="homepage-section-toggle">
                    <input
                      type="checkbox"
                      checked={member.show_on_homepage}
                      onChange={(event) =>
                        changeHomepageVisibility(member, event.target.checked)
                      }
                    />

                    <span>Show on homepage</span>
                  </label>
                </div>

                <button
                  type="button"
                  aria-label={`Edit ${member.name}`}
                  onClick={() => startEdit(member)}
                >
                  <Pencil size={16} />
                </button>

                <button
                  type="button"
                  aria-label={`Deactivate ${member.name}`}
                  onClick={() => deactivateMember(member)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
