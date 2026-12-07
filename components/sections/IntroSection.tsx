import { SectionHeading } from '../ui/SectionHeading';
import { ChapterFilter } from './ChapterFilter';
import { DEFAULT_HOMEPAGE_CONTENT, type HomepageContent } from '@/lib/homepage-content';

type IntroSectionProps = { content?: HomepageContent };

export function IntroSection({ content = DEFAULT_HOMEPAGE_CONTENT }: IntroSectionProps) {
  return (
    <section className="intro-section wrap">
      <div>
        <SectionHeading
          eyebrow={content.introEyebrow}
          title={content.introTitle}
          accent={content.introAccent}
          copy={content.introDescription}
        />
        <ChapterFilter />
      </div>
      <div className="intro-stat">
        <strong>{content.statNumber}</strong>
        <span>{content.statLabel}</span>
        <p>{content.statDescription}</p>
      </div>
    </section>
  );
}
