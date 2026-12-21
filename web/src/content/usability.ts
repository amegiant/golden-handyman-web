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
  if (readsReviews(page.kind)) {
    const first = $(".gh-actions").first();
    first.after('<div class="slot-trust"></div>');
    if (isService(page.kind)) first.prepend('<div class="slot-booking-link"></div>');
    const estimate = $(".gh-actions .gh-request");
    estimate.text("Request an estimate");
    if (project) estimate.attr("href", "#request-estimate");
  }

  if (page.kind === "home") {
    $("#gh-google-reviews .gh-text-link").text("Read reviews on Google");
    const logos = $(".tg-commercial__list").attr({ tabindex: "0", id: "commercial-locations" });
    const items = logos.children(".tg-commercial__item");
    // All marks share one track. Only numeric positions from this list
    // enter the styles, keeping a single image and accessible name per logo.
    if (items.length > 8) {
      logos.attr("style", `--marks:${items.length}`);
      items.each((i, item) => { $(item).attr("style", `--position:${i}`); });
    }
  }
  // A service page links directly to the original microwave installation.
  if (page.kind === "gallery") {
    $('.e-gallery-item:has(img[src$="8CF6CB97-ADE5-46C0-A1FC-625AD63F1A3E-min.jpg"])').first().attr("id", "gh-project-microwave");
  }
  $(".elementor-gallery__container").attr({
    "data-project-gallery": "", role: "region", "aria-label": "Project photos",
  });
  $(".gh-project-grid, .gh-handyman-work-grid").each((_, grid) => {
    $(grid).addClass("swipe-projects").attr({
      tabindex: "0", role: "region", "aria-label": "Project photos",
    });
  });
}
