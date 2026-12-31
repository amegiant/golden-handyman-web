import data from "../../content/service-reviews.json";

// The rating is kept only where Google's letter or the open profile showed it. An old review has only its year.
export type ServiceReview = { name: string; rating?: number; text: string; date?: string };
type Choice = { reviews: string[]; about?: string; general?: boolean; watched?: boolean };

export const servicePages = data.pages as Record<string, Choice>;
const reviews = data.reviews as Record<string, ServiceReview>;

// The owner's list of December 31, 2026: which Google reviews each service page shows. Pages outside the list
// keep the previous block, also from Google. These include 13 pages which bring visitors from Google and have
// no review about their own job. The 10 other pages with such visitors are marked `watched`: with
// "watched": "earlier" they show the previous block again, and the rest of the list stays as it is.
export function chosenReviews(path: string, watched = data.watched) {
  const page = servicePages[path];
  if (!page || (page.watched && watched === "earlier")) return;
  const items = page.reviews.map(key => reviews[key]!);
  const note = page.general ? "General reviews from our customers" :
    page.about && `${items.length > 1 ? "These reviews are" : "This review is"} about ${page.about} in general`;
  return { items, note };
}
