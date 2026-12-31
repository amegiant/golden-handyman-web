// Public details from the site's footer. Keep the display number in one place.
const phone = "302-858-9771";
const number = "+1" + phone.replace(/\D/g, "");
const googleMaps = "https://www.google.com/maps?cid=8763453059152999722";
// The owner chose the longest guarantee for the facts block of every page on December 26, 2026.
// Answers name the terms for small and large jobs.
const warranty = {
  general: "up to 1 year", maximum: "up to 180 days", duration: "30 to 180 days", large: "180 days to 1 year",
} as const;
export const warrantyHeading = "Workmanship guarantee of " + warranty.maximum;

export const business = {
  name: "Tim Golden Hands",
  legalName: "Tim Golden Hands LLC",
  origin: "https://golden-handyman.com",
  googleMaps,
  // The same company on Google, Yelp and Thumbtack. Only structured data names
  // the last two. The pages show their ratings as plain text without a link.
  profiles: [
    googleMaps,
    "https://www.yelp.com/biz/tim-golden-hands-denver",
    "https://www.thumbtack.com/co/englewood/handyman/tim-golden-hands/service/322620257681309703",
  ],
  // Thumbtack and Yelp were read on the public profiles on December 21, 2026, and Google on December 31.
  // The owner named TaskRabbit: 4.9 from 325 reviews. With 68 on Google, 125 on
  // Thumbtack and 147 on Yelp this makes 665 reviews. Update all of these together.
  ratings: { google: "4.9", taskrabbit: "4.9", thumbtack: "4.8", yelp: "4.7" },
  reviews: "600",
  // Service pages name the number of Google reviews and the month it was read.
  googleReviews: { count: 68, read: "December 2026" },
  // The owner named more than 8,000 clients on December 24, 2026.
  clients: "8,000",
  trust: ["10 years of experience", "Workmanship guarantee of " + warranty.general, "Fair, clear prices", "Insured"],
  // The owner's award. Its link carries nofollow, because the badge came with a paid package.
  award: {
    name: "Quality Business Awards 2026",
    detail: "Winner, Handyman, Centennial, CO",
    href: "https://qualitybusinessawards.com/2026/the-best-Handyman-in-Centennial-Colorado/Tim-golden-hands",
  },
  warranty,
  phone,
  tel: `tel:${number}`,
  sms: `sms:${number}`,
  email: "timgoldenhandsllc@gmail.com",
  address: {
    street: "6950 E Chenango Ave Unit 326",
    city: "Denver",
    state: "CO",
    zip: "80237",
  },
  hours: {
    schema: "Mo-Sa 08:30-21:00",
    open: "Open Monday–Saturday 8:30 AM–9:00 PM",
    closed: "Closed Sunday · Mountain Time",
    timeZone: "America/Denver",
  },
} as const;
