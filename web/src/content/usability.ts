import { business } from "../config/business.ts";
import type { CheerioAPI } from "cheerio";
import { isService, readsReviews, type SitePage } from "./types.ts";

// The import preserved a read-only copy of the old WordPress controls.
// Leave unrelated disclosures and pages without the live form intact.
function alignEstimateCopy($: CheerioAPI) {
  $(".slot-estimate + details.project-fields").filter((_, el) =>
    $(el).children("summary").first().text().trim() === "Project information"
  ).remove();

  const request = $("#request-estimate");
  if (!request.find(".slot-estimate").length) return;
  request.children("p").filter((_, el) =>
    !$(el).children().length &&
    /^A few quick details help us review your request\.(?: Choose “Not sure” wherever you need help\.)?$/.test($(el).text().trim())
  ).remove();
  $('.gh-added-faq a[href="/contact/#gh-request-section"]').filter((_, link) =>
    $(link).text().trim() === "Contact form"
  ).attr("href", "#request-estimate").text("estimate form on this page");
}

function consolidateNotices($: CheerioAPI) {
  // The source documents remain intact. Only collapse repeated submission
  // notices on pages with the new adjacent explanation at the submit button.
  $(".gh-photo-option").remove();
  alignEstimateCopy($);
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
  if (readsReviews(page.kind)) {
    const first = $(".gh-actions").first();
    first.after('<div class="slot-trust"></div>');
    if (isService(page.kind)) first.prepend('<div class="slot-booking-link"></div>');
    const estimate = $(".gh-actions .gh-request");
    estimate.text("Request an estimate");
    if (project) estimate.attr("href", "#request-estimate");
  }

  // The import strips query parameters. Use the public profile from the
  // original review links without carrying arbitrary URL parameters over.
  $('a[href="https://www.google.com/maps"]').filter((_, anchor) =>
    $(anchor).closest("#gh-google-reviews").length > 0 ||
    $(anchor).text().trim() === "read Tim Golden Hands reviews on Google"
  ).attr("href", business.googleMaps);

  if (page.kind === "home") {
    $("#gh-google-reviews .gh-text-link").text("Read reviews on Google");
    $(".tg-commercial__list").attr({ tabindex: "0", id: "commercial-locations" })
      .before('<div class="tg-commercial__controls"></div>');
  }
  $(".gh-project-grid, .gh-handyman-work-grid, .elementor-gallery__container").each((_, grid) => {
    $(grid).addClass("swipe-projects").attr({
      tabindex: "0", role: "region", "aria-label": "Project photos",
    });
  });
}
