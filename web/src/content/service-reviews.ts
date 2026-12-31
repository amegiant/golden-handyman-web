import data from "../../content/service-reviews.json";

type GoogleReview = { source: "google"; name: string; rating: number; text: string; date?: string; about?: string };
// Yelp doesn't allow copying a review, so only its public number is kept here. Yelp's own card shows the words.
type YelpReview = { source: "yelp"; name: string; date: string; id: string; author: string; length: number };
export type ServiceReview = GoogleReview | YelpReview;
type Choice = { reviews: string[]; about?: string; general?: boolean; watched?: boolean };

export const servicePages = data.pages as Record<string, Choice>;
const reviews = data.reviews as Record<string, ServiceReview>;

// The owner's list of December 31, 2026: which reviews each service page shows. Pages outside the list keep
// the previous block. These include 12 pages which bring visitors from Google and have no review about
// their own job. The 11 other pages with such visitors are marked `watched`: with "watched": "earlier"
// they show the previous block again, and the rest of the list stays as it is.
export function chosenReviews(path: string, watched = data.watched) {
  const page = servicePages[path];
  if (!page || (page.watched && watched === "earlier")) return;
  const items = page.reviews.map(key => reviews[key]!);
  const note = page.general ? "General reviews from our customers" :
    page.about && `${items.length > 1 ? "These reviews are" : "This review is"} about ${page.about} in general`;
  return { items, note };
}
