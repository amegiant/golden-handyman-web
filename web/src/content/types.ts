export const pageKinds = [
  "home", "directory", "section", "service", "areas", "city", "city-service", "tv",
  "brand", "gallery", "about", "contact", "booking", "blog", "article", "category",
  "privacy", "terms",
] as const;

export type PageKind = (typeof pageKinds)[number];
export type PageLink = { href: string; label: string };
export type PageImage = { src: string; alt: string; width: number; height: number };
export type Question = { question: string; answer: string };
export type LinkGroup = { title: string; links: PageLink[] };

export interface SitePage {
  path: string;
  kind: PageKind;
  title: string;
  description: string;
  heading: string;
  eyebrow: string;
  promise: string;
  lead: string;
  crumbs: PageLink[];
  sections: { title: string; text: string; details?: string }[];
  faq: Question[];
  groups: LinkGroup[];
  city?: string;
  image?: PageImage;
  icon?: string;
  gallery?: PageImage[];
  options?: string[];
  published?: string;
}

export interface PublicReview {
  text: string;
  city?: string;
  services: string[];
}

export interface ReviewSummary {
  rating: number;
  count: number;
  items: PublicReview[];
}

export function isService(kind: PageKind) {
  return ["service", "city-service", "tv", "brand"].includes(kind);
}
