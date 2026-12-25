import { business } from "../config/business.ts";
import type { CheerioAPI } from "cheerio";
import { isService, readsReviews, type SitePage } from "./types.ts";

function consolidateNotices($: CheerioAPI) {
  // The source documents remain intact. Only collapse repeated submission
  // notices on pages with the new adjacent explanation at the submit button.
  $(".gh-photo-option").remove();
  $("p, small, li").each((_, item) => {
    const paragraph = $(item);
    paragraph.contents().each((_, child) => {
      if (child.type !== "text") return;
      child.data = child.data
        .replace(/A request starts the conversation; it does not confirm a price or an appointment, and Tim/g, "Tim")
        .replace(/A request starts a scope review and does not confirm a price or appointment\./g, "A request starts a scope review.")
        .replace(/A request starts a conversation; it does not confirm a price or appointment\./g, "")
        .replace(/Scope, price and timing are agreed before work begins; sending a request alone does not confirm an appointment\./g,
          "Scope, price and timing are agreed before work begins.")
        .replace(/; an estimate request does not confirm a price or appointment\./g, ".")
        .replace(/(?:Submitting (?:a|the) request|A request|Sending a request) (?:does not|doesn’t) confirm (?:a price or (?:an )?)?(?:an )?appointment\.\s*/g, "");
    });
    if (!paragraph.text().trim() && !paragraph.find("img, a, svg, input").length && paragraph.is("p, small")) paragraph.remove();
  });
}

export function prepareUsability($: CheerioAPI, page: SitePage) {
  const project = isService(page.kind) || page.kind === "city";
  if (project || $(".slot-estimate").length) consolidateNotices($);
  // The original plugin controls were imported as plain descriptions.
  // Keep the phone alternative, with one functional form at every target.
  $(".slot-estimate + .project-fields").each((_, element) => {
    const old = $(element);
    old.before(old.find(".ghsr-note"));
    old.remove();
  });
  if (page.kind === "contact") $(".slot-estimate").parent().attr("id", "form-field-name");
  $('a[href="/contact/#form-field-name"]').attr("href", "/contact/#gh-request-section");
  // This generic destination opens a blank map, not the company's reviews.
  // Recover the business CID stripped from review links by the import.
  $('a[href="https://www.google.com/maps"], a[href="https://www.google.com/maps/"]').filter((_, anchor) =>
    $(anchor).closest("#gh-google-reviews").length > 0 ||
    $(anchor).text().trim() === "read Tim Golden Hands reviews on Google"
  ).attr("href", business.googleMaps);
  $(".gh-google-reviews-link:empty").remove();
  if (readsReviews(page.kind)) {
    const first = $(".gh-actions").first();
    first.after('<div class="slot-trust"></div>');
    if (isService(page.kind)) first.prepend('<div class="slot-booking-link"></div>');
    const estimate = $(".gh-actions .gh-request");
    estimate.text("Request an estimate");
    if (project) estimate.attr("href", "#request-estimate");
  }
  // The award stands between the photo of the team and the people on it.
  $(".gh-about-intro").after('<div class="slot-award"></div>');

  if (page.kind === "home") {
    // Retain the linked service name beneath each image. The image itself
    // opens in the same accessible viewer used on the portfolio pages.
    $(".gh-project-grid article > a:has(picture)").each((_, element) => {
      const link = $(element);
      // The link may name a larger copy than the one on the page.
      const src = [link.attr("href"), link.find('source[type="image/webp"]').first().attr("srcset")]
        .find(file => file && /^\/media\/[\w.-]+\.webp$/i.test(file));
      if (!src) return;
      link.closest(".gh-project-grid").attr("data-project-gallery", "");
      link.replaceWith($("<div>").addClass("inline-project").attr("data-full", src).append(link.children()));
    });
    const logos = $(".tg-commercial__list").attr({ tabindex: "0", id: "commercial-locations" });
    const items = logos.children(".tg-commercial__item");
    // All marks share one track. Only numeric positions from this list
    // enter the styles, keeping a single image and accessible name per logo.
    if (items.length > 8) {
      logos.attr("style", `--marks:${items.length}`);
      items.each((i, item) => { $(item).attr("style", `--position:${i}`); });
    }
  }
  $(".gh-project-grid, .gh-handyman-work-grid").each((_, grid) => {
    if (page.kind === "city") {
      $(grid).addClass("city-projects");
      return;
    }
    $(grid).addClass("swipe-projects").attr({
      tabindex: "0", role: "region", "aria-label": "Project photos",
    });
  });
}
