import type { CheerioAPI } from "cheerio";
import type { SitePage } from "./types";
import type { VisiblePicture } from "@/server/photos/image";

export function placePictures($: CheerioAPI, page: SitePage, pictures: VisiblePicture[]) {
  const [current] = pictures;
  if (!current || page.kind !== "city") return;
  function figure(item: VisiblePicture, hero = false) {
    const box = $("<figure>").addClass("approved-work").attr("data-project-gallery", "")
      .attr(item.source === "crm" ? "data-crm" : "data-slot", "photo");
    const img = $("<img>").attr({
      src: item.src, alt: item.alt, width: "1040", height: "780", decoding: "async",
      loading: hero ? "eager" : "lazy", fetchpriority: hero ? "high" : "auto",
    });
    return box.append($("<div>").addClass("work-frame").attr("data-full", item.src).append(img),
      $("<figcaption>").text(item.caption));
  }

  // Historical photos, logos, and their alt text stay intact. A customer's
  // "Before" shot is never featured as a finished result.
  const existing = $("figure:has(> picture.illustration)").first();
  if (current.kind === "project" && existing.length) {
    const frame = figure(current, true);
    // Retain contextual links without reusing an unrelated caption.
    existing.find("figcaption a").each((_, link) => {
      frame.find("figcaption").append(" · ", $(link).clone());
    });
    existing.replaceWith(frame);
    return;
  }
  const site = $(".gh-site").first();
  const view = site.children(".gh-view").first();
  const first = (view.length ? view : site).children().first();
  const extra = $("<div>").addClass("gh-shell approved-example").append(figure(current));
  const intro = first.next(".gh-city-local");
  if (first.length) (intro.length ? intro : first).after(extra);
  else $.root().append(extra);
}
