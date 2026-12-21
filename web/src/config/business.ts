// Public details from the site's footer. Keep the display number in one place.
const phone = "302-858-9771";
const number = "+1" + phone.replace(/\D/g, "");
const warranty = { maximum: "up to 180 days", duration: "30 to 180 days" } as const;
export const warrantyHeading = "Workmanship guarantee of " + warranty.maximum;

export const business = {
  name: "Tim Golden Hands",
  legalName: "Tim Golden Hands LLC",
  origin: "https://golden-handyman.com",
  googleMaps: "https://www.google.com/maps?cid=8763453059152999722",
  trust: ["10 years of experience", warrantyHeading, "Insured"],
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
