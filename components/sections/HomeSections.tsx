import { Hero } from './Hero';
import { IntroSection } from './IntroSection';
import { CommunityPreview } from './CommunityPreview';
import { FaceOfWeek } from './FaceOfWeek';
import { BattleSection } from './BattleSection';
import { ChallengeSection } from './ChallengeSection';
import { ChartsPreview } from './ChartsPreview';
import { CrewPreview } from './CrewPreview';
import { createClient } from '@/lib/supabase/server';
import {
  DEFAULT_HOMEPAGE_CONTENT,
  mergeHomepageContent,
  type HomeSectionKey,
} from '@/lib/homepage-content';

export async function HomeSections() {
  let homepageContent = DEFAULT_HOMEPAGE_CONTENT;

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('site_pages')
      .select('content')
      .eq('slug', 'homepage')
      .eq('status', 'published')
      .maybeSingle();

    if (data?.content) homepageContent = mergeHomepageContent(data.content);
  } catch {
    // Keep the bundled homepage copy available if the CMS is temporarily unavailable.
  }

  const sections: Record<HomeSectionKey, React.ReactNode> = {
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
        homepageContent.sectionVisibility[key] ? <div key={key}>{sections[key]}</div> : null
      )}
    </>
  );
}
