import { createPortal } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { attachHeader } from "@/components/HeaderControls";
import { EstimateFields } from "@/components/EstimateForm";
import { ServiceSearch } from "@/components/ServiceSearch";
import { PrivacyChoices } from "@/components/PrivacyChoices";
import { PartnerForm } from "@/components/PartnerForm";
import { BookingProvider, BookingLink, BookingPanel } from "@/components/RequestPaths";
import { firstVisit } from "@/lib/attribution";
import { enableLogoSwipe } from "./commercial";
import { enableYelpCards } from "./yelp";

firstVisit();

const header = document.querySelector<HTMLElement>(".site-header");
if (header) attachHeader(header);
const logos = document.getElementById("commercial-locations");
if (logos) enableLogoSwipe(logos);
const galleries = document.querySelectorAll<HTMLElement>("[data-project-gallery]");
if (galleries.length) void import("./gallery").then(({ enableGallery }) => galleries.forEach(enableGallery));
const yelp = document.querySelectorAll<HTMLElement>("[data-yelp-card]");
if (yelp.length) enableYelpCards(yelp);
const search = document.querySelector("[data-search-root]");
if (search) hydrateRoot(search, <ServiceSearch />);
const privacy = document.querySelector("[data-privacy-root]");
if (privacy) hydrateRoot(privacy, <PrivacyChoices />);
const partner = document.querySelector("[data-partner-root]");
if (partner) hydrateRoot(partner, <PartnerForm />);
for (const root of document.querySelectorAll<HTMLElement>("[data-estimate-root]")) {
  hydrateRoot(root, <EstimateFields {...JSON.parse(root.dataset.estimateRoot!)} />);
}

const booking = document.querySelector<HTMLElement>("[data-booking-root]");
const link = document.querySelector("[data-price-root]");
const panel = document.querySelector("[data-window-root]");
if (booking && link && panel) {
  const data = JSON.parse(booking.dataset.bookingRoot!);
  // The offer and picker share one live calendar. Keep the SSR output until
  // their replacement is ready, including the offer in structured data.
  document.querySelector("[data-booking-schema]")?.remove();
  link.replaceChildren();
  panel.replaceChildren();
  createRoot(booking).render(
    <BookingProvider {...data}>
      {createPortal(<BookingLink />, link)}
      {createPortal(<BookingPanel />, panel)}
    </BookingProvider>,
  );
}
