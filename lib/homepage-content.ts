export type HomepageContent = {
  heroKicker: string;
  heroHeading: string;
  heroAccent: string;
  heroDescription: string;
  primaryCta: string;
  secondaryCta: string;
  featureLabel: string;
  featureTitle: string;
  introEyebrow: string;
  introTitle: string;
  introAccent: string;
  introDescription: string;
  statNumber: string;
  statLabel: string;
  statDescription: string;
};

export const DEFAULT_HOMEPAGE_CONTENT: HomepageContent = {
  heroKicker: "THE STREET DANCE COLLECTIVE",
  heroHeading: "KIMNATION",
  heroAccent: "FAMZ",
  heroDescription:
    "Where Kwara State University campus pulse collides with Lagos street-hop energy. High-voltage choreography, viral challenges, and unforgettable stage energy.",
  primaryCta: "Enter the community",
  secondaryCta: "Book the crew",
  featureLabel: "2026 OFFICIAL REEL",
  featureTitle: "Malete Hostel Cypher × Ikeja Linkup",
  introEyebrow: "ONE FAMILY. TWO HUBS.",
  introTitle: "ROOTED IN CAMPUS.",
  introAccent: "BUILT FOR THE STREETS.",
  introDescription:
    "From Malete to the mainland, Kimnation brings dancers together through movement, creativity and community.",
  statNumber: "02",
  statLabel: "ACTIVE CHAPTERS",
  statDescription: "One rhythm. Different cities. Same Famz energy.",
};

export function mergeHomepageContent(value: unknown): HomepageContent {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return DEFAULT_HOMEPAGE_CONTENT;
  }
  return { ...DEFAULT_HOMEPAGE_CONTENT, ...(value as Partial<HomepageContent>) };
}
