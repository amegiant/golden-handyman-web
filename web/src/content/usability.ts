import type { CheerioAPI } from "cheerio";
import { isService, type SitePage } from "./types.ts";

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
  if (project || ["home", "areas", "section", "directory"].includes(page.kind)) {
    const first = $(".gh-actions").first();
    first.after('<div class="slot-trust"></div>');
    if (isService(page.kind)) first.prepend('<div class="slot-booking-link"></div>');
    const estimate = $(".gh-actions .gh-request");
    estimate.text("Request an estimate");
    if (project) estimate.attr("href", "#request-estimate");
  }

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
