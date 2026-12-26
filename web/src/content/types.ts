export const pageKinds = [
  "home", "directory", "section", "service", "areas", "city", "city-service", "tv",
  "brand", "gallery", "about", "contact", "booking", "blog", "article", "category",
  "privacy", "terms",
] as const;

export type PageKind = (typeof pageKinds)[number];
export type PageLink = { href: string; label: string };
export type Question = { question: string; answer: string };

export interface SitePage {
  path: string;
  kind: PageKind;
  title: string;
  description: string;
  heading: string;
  h1: string | null;
  canonical: string;
  robots: string;
  openGraph: Record<string, string[]>;
  twitter: Record<string, string[]>;
  schema: Record<string, unknown>[];
  images: { src: string; alt: string }[];
  crumbs: PageLink[];
  faq: Question[];
  city?: string;
  styles: string[];
  css: string;
  body: string;
  published?: string;
  /** Published in the CRM without a new build. */
  edits?: import("./page-edits").PageEdits;
  editorial?: { h1: string | null; faq: Question[]; modified: string };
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

// Section overviews use the same reading layout but have no single bookable service.
export function usesServiceLayout(kind: PageKind) {
  return isService(kind) || kind === "section";
}

export function readsReviews(kind: PageKind) {
  return isService(kind) || ["city", "home", "areas", "section", "directory"].includes(kind);
}

export function readsPrices(kind: PageKind) {
  return isService(kind) || kind === "booking";
}
