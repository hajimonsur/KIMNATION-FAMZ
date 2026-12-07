"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type BrandLogoProps = {
  className?: string;
  alt?: string;
};

const FALLBACK_LOGO = "/images/kimnation-logo.png";

export function BrandLogo({ className = "", alt = "Kimnation Famz logo" }: BrandLogoProps) {
  const [logoUrl, setLogoUrl] = useState(FALLBACK_LOGO);

  useEffect(() => {
    let active = true;

    async function loadLogo() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "brand_identity")
          .maybeSingle();

        if (active && !error && typeof data?.value?.logo_url === "string" && data.value.logo_url) {
          setLogoUrl(data.value.logo_url);
        }
      } catch {
        // Keep the bundled logo if Supabase is not configured or unavailable.
      }
    }

    loadLogo();
    return () => {
      active = false;
    };
  }, []);

  return (
    // A plain img is intentional: the URL is stored dynamically in Supabase.
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={logoUrl} alt={alt} />
  );
}
