import Link from 'next/link';
import { ArrowUpRight, Play, MapPin } from 'lucide-react';
import { DEFAULT_HOMEPAGE_CONTENT, type HomepageContent } from '@/lib/homepage-content';

type HeroProps = { content?: HomepageContent };

export function Hero({ content = DEFAULT_HOMEPAGE_CONTENT }: HeroProps) {
  return (
    <section className="hero wrap">
      <div className="hero-grid" />
      <div className="hero-content">
        <div className="location-pill"><span /> KWASU (MALETE) × LAGOS</div>
        <p className="hero-kicker">{content.heroKicker}</p>
        <h1>{content.heroHeading}<br /><em>{content.heroAccent}</em></h1>
        <p className="hero-copy">{content.heroDescription}</p>
        <div className="hero-ctas">
          <Link href="/community" className="primary-cta">{content.primaryCta} <ArrowUpRight size={18} /></Link>
          <Link href="/crew-tour" className="secondary-cta"><Play size={16} /> {content.secondaryCta}</Link>
        </div>
        <div className="hero-meta"><span><MapPin size={14} /> MALETE, KWASU</span><span>×</span><span>LAGOS, NIGERIA</span></div>
      </div>
      <div className="hero-feature">
        <div className="feature-photo">
          <div className="photo-grain" />
          <span className="feature-label">{content.featureLabel}</span>
          <span className="duration">01:45 HD</span>
          <div className="play-button"><Play fill="currentColor" /></div>
        </div>
        <div className="feature-caption"><div><small>FEATURED ROUTINE</small><h3>{content.featureTitle}</h3></div><span className="online-dot" /></div>
      </div>
      <div className="hero-bottom-note">NO GATEKEEPING. JUST GOOD MOVES. <span>SCROLL TO EXPLORE ↓</span></div>
    </section>
  );
}
