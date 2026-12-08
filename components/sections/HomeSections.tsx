import type { ReactNode } from "react";

import { Hero } from "./Hero";
import { IntroSection } from "./IntroSection";
import { CommunityPreview } from "./CommunityPreview";
import { FaceOfWeek } from "./FaceOfWeek";
import { BattleSection } from "./BattleSection";
import { ChallengeSection } from "./ChallengeSection";
import { ChartsPreview } from "./ChartsPreview";
import { CrewPreview } from "./CrewPreview";

import { createClient } from "@/lib/supabase/server";

import {
  DEFAULT_HOMEPAGE_CONTENT,
  mergeHomepageContent,
  type HomeSectionKey,
} from "@/lib/homepage-content";

export const dynamic = "force-dynamic";

export async function HomeSections() {
  let homepageContent = DEFAULT_HOMEPAGE_CONTENT;

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("site_pages")
      .select("content")
      .eq("slug", "homepage")
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      console.error("Homepage Supabase loading error:", error);
    } else if (data?.content) {
      homepageContent = mergeHomepageContent(data.content);
    } else {
      console.warn(
        "No published homepage record found. Using default content.",
      );
    }
  } catch (error) {
    console.error("Homepage rendering error:", error);
  }

  const sections: Record<HomeSectionKey, ReactNode> = {
    hero: <Hero content={homepageContent} />,
    intro: <IntroSection content={homepageContent} />,
    community: <CommunityPreview />,
    face: <FaceOfWeek />,
    battle: <BattleSection />,
    challenge: <ChallengeSection />,
    charts: <ChartsPreview />,
    crew: <CrewPreview />,
  };

  return (
    <>
      {homepageContent.sectionOrder.map((key) =>
        homepageContent.sectionVisibility[key] ? (
          <div key={key}>{sections[key]}</div>
        ) : null,
      )}
    </>
  );
}
