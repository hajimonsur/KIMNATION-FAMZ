"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2, RefreshCw, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const FALLBACK_LOGO = "/images/kimnation-logo.png";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

type BrandingValue = {
  logo_url?: string;
  logo_path?: string;
  alt_text?: string;
};

export function BrandIdentityManager() {
  const [currentLogo, setCurrentLogo] = useState(FALLBACK_LOGO);
  const [currentPath, setCurrentPath] = useState("");
  const [altText, setAltText] = useState("Kimnation Famz — Nation Full of Greatness");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBranding() {
      try {
        const supabase = createClient();
        const { data, error: queryError } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "brand_identity")
          .maybeSingle();

        if (queryError) throw queryError;

        const value = (data?.value ?? {}) as BrandingValue;
        if (!active) return;
        if (value.logo_url) setCurrentLogo(value.logo_url);
        if (value.logo_path) setCurrentPath(value.logo_path);
        if (value.alt_text) setAltText(value.alt_text);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load brand settings.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBranding();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setMessage("");
    setError("");
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Choose a PNG, JPG or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("The logo must be 5MB or smaller.");
      event.target.value = "";
      return;
    }
    setSelectedFile(file);
  }

  async function saveBranding() {
    if (!selectedFile && !altText.trim()) {
      setError("Add alternative text for the logo before saving.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Your admin session has expired. Sign in again.");

      let nextLogoUrl = currentLogo;
      let nextLogoPath = currentPath;

      if (selectedFile) {
        const extension = selectedFile.name.split(".").pop()?.toLowerCase() || "png";
        const safeExtension = ["png", "jpg", "jpeg", "webp"].includes(extension) ? extension : "png";
        const storagePath = `logos/kimnation-logo-${Date.now()}.${safeExtension}`;

        const { error: uploadError } = await supabase.storage
          .from("site-branding")
          .upload(storagePath, selectedFile, {
            cacheControl: "3600",
            contentType: selectedFile.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("site-branding")
          .getPublicUrl(storagePath);

        nextLogoUrl = publicUrlData.publicUrl;
        nextLogoPath = storagePath;
      }

      const { error: saveError } = await supabase.from("site_settings").upsert(
        {
          key: "brand_identity",
          value: {
            logo_url: nextLogoUrl,
            logo_path: nextLogoPath,
            alt_text: altText.trim(),
          },
          updated_by: authData.user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" },
      );

      if (saveError) throw saveError;

      setCurrentLogo(nextLogoUrl);
      setCurrentPath(nextLogoPath);
      setSelectedFile(null);
      setMessage("Brand identity saved. The public website will now use this logo.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The logo could not be saved.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">SITE SETTINGS · BRAND IDENTITY</span>
          <h1>Brand identity</h1>
          <p>Update the official Kimnation Famz logo without changing website code.</p>
        </div>
      </div>

      <section className="brand-manager-card">
        <div className="brand-manager-heading">
          <div>
            <h2>Official logo</h2>
            <p>This logo appears in the website header and footer.</p>
          </div>
          <span className="brand-manager-status"><CheckCircle2 size={14} /> Live branding</span>
        </div>

        <div className="brand-preview-grid">
          <div className="brand-preview-panel">
            <span className="brand-preview-label">CURRENT LOGO</span>
            <div className="brand-preview-image">
              {loading ? <Loader2 className="spin" /> : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentLogo} alt={altText} />
              )}
            </div>
            <small>{currentPath ? "Custom logo stored in Supabase" : "Using the original bundled logo"}</small>
          </div>

          <div className="brand-preview-panel">
            <span className="brand-preview-label">NEW LOGO PREVIEW</span>
            <div className="brand-preview-image">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Selected logo preview" />
              ) : <div className="brand-empty-preview"><ImagePlus size={30} /><span>Select a replacement logo</span></div>}
            </div>
            <small>PNG, JPG or WebP · Maximum 5MB</small>
          </div>
        </div>

        <label className="brand-upload-control">
          <UploadCloud size={18} />
          <span>{selectedFile ? selectedFile.name : "Choose a new logo"}</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} />
        </label>

        <label className="brand-alt-field">
          <span>Logo alternative text</span>
          <input value={altText} onChange={(event) => setAltText(event.target.value)} maxLength={160} />
          <small>Used by screen readers and when the image cannot load.</small>
        </label>

        {error && <p className="brand-feedback error">{error}</p>}
        {message && <p className="brand-feedback success"><CheckCircle2 size={16} /> {message}</p>}

        <div className="brand-manager-actions">
          <button type="button" className="brand-reset-button" onClick={() => { setSelectedFile(null); setError(""); setMessage(""); }} disabled={!selectedFile || uploading}>
            <RefreshCw size={15} /> Clear selection
          </button>
          <button type="button" className="primary-cta" onClick={saveBranding} disabled={loading || uploading || (!selectedFile && !altText.trim())}>
            {uploading ? <><Loader2 size={16} className="spin" /> Saving…</> : "Save and publish logo"}
          </button>
        </div>
      </section>

      <p className="admin-disclaimer">Only authorised CMS staff can update the logo. The previous logo file is retained in storage so a future rollback remains possible.</p>
    </div>
  );
}
