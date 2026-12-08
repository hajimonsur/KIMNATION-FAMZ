export type HomeSectionKey =
  | "hero"
  | "intro"
  | "community"
  | "face"
  | "battle"
  | "challenge"
  | "charts"
  | "crew";

export type HomepageContent = {
  heroKicker: string;
  heroHeading: string;
  heroAccent: string;
  heroDescription: string;
  primaryCta: string;
  secondaryCta: string;

  featureLabel: string;
  featureFormatLabel: string;
  featureCaptionLabel: string;
  featureTitle: string;
  featureImageUrl: string;
  featureVideoUrl: string;

  introEyebrow: string;
  introTitle: string;
  introAccent: string;
  introDescription: string;
  statNumber: string;
  statLabel: string;
  statDescription: string;

  sectionVisibility: Record<HomeSectionKey, boolean>;
  sectionOrder: HomeSectionKey[];
};

export const HOMEPAGE_SECTION_LABELS: Record<HomeSectionKey, string> = {
  hero: "Hero / Featured routine",
  intro: "Introduction / Chapters",
  community: "Community preview",
  face: "Face of the Week",
  battle: "Malete vs Lagos battle",
  challenge: "Community challenge",
  charts: "Charts & Moves",
  crew: "Crew & Tour",
};

export const DEFAULT_SECTION_ORDER: HomeSectionKey[] = [
  "hero",
  "intro",
  "community",
  "face",
  "battle",
  "challenge",
  "charts",
  "crew",
];

export const DEFAULT_SECTION_VISIBILITY: Record<HomeSectionKey, boolean> = {
  hero: true,
  intro: true,
  community: true,
  face: true,
  battle: true,
  challenge: true,
  charts: true,
  crew: true,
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
  featureFormatLabel: "FEATURED VIDEO",
  featureCaptionLabel: "FEATURED ROUTINE",
  featureTitle: "Malete Hostel Cypher × Ikeja Linkup",
  featureImageUrl: "",
  featureVideoUrl: "",

  introEyebrow: "ONE FAMILY. TWO HUBS.",
  introTitle: "ROOTED IN CAMPUS.",
  introAccent: "BUILT FOR THE STREETS.",
  introDescription:
    "From Malete to the mainland, Kimnation brings dancers together through movement, creativity and community.",
  statNumber: "02",
  statLabel: "ACTIVE CHAPTERS",
  statDescription: "One rhythm. Different cities. Same Famz energy.",

  sectionVisibility: DEFAULT_SECTION_VISIBILITY,
  sectionOrder: DEFAULT_SECTION_ORDER,
};

export function mergeHomepageContent(value: unknown): HomepageContent {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return DEFAULT_HOMEPAGE_CONTENT;
  }

  const saved = value as Partial<HomepageContent>;

  const savedVisibility =
    saved.sectionVisibility && typeof saved.sectionVisibility === "object"
      ? saved.sectionVisibility
      : {};

  const validOrder = Array.isArray(saved.sectionOrder)
    ? saved.sectionOrder.filter(
        (key): key is HomeSectionKey => key in HOMEPAGE_SECTION_LABELS,
      )
    : [];

  const sectionOrder = [
    ...validOrder,
    ...DEFAULT_SECTION_ORDER.filter((key) => !validOrder.includes(key)),
  ];

  return {
    ...DEFAULT_HOMEPAGE_CONTENT,
    ...saved,
    sectionVisibility: {
      ...DEFAULT_SECTION_VISIBILITY,
      ...savedVisibility,
    },
    sectionOrder,
  };
}
