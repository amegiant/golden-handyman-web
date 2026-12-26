// Only named, public read models can be expired by the CRM webhook.
export const feedTags = {
  photos: "site-photos", reviews: "public-reviews", jobs: "site-jobs", prices: "site-booking",
  "service-prices": "service-prices", pages: "site-pages",
} as const;
