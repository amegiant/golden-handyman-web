import type { CheerioAPI } from "cheerio";
import type { SitePage } from "./types";
import type { VisiblePicture } from "@/server/photos/image";

export function placePictures($: CheerioAPI, page: SitePage, pictures: VisiblePicture[]) {
  const [current] = pictures;
  if (!current) return;
  function figure(item: VisiblePicture, hero = false) {
    const box = $("<figure>").addClass("approved-work").attr(item.source === "crm" ? "data-crm" : "data-slot", "photo");
    const img = $("<img>").attr({
      src: item.src, alt: item.alt, width: "1040", height: "780", decoding: "async",
      loading: hero ? "eager" : "lazy", fetchpriority: hero ? "high" : "auto",
    });
    return box.append($("<a>").attr("href", item.src).append(img), $("<figcaption>").text(item.caption));
  }
  if (page.kind === "gallery") {
    const group = $("<div>").addClass("approved-grid").attr({ role: "region", "aria-label": "Recent project photos" });
    for (const item of pictures) group.append(figure(item));
    $(".elementor-gallery__container").first().before(group);
    return;
  }

  // Historical photos, logos, and their alt text stay intact. A customer's
  // "Before" shot is never featured as a finished result.
  const drawing = $('figure:has(img[src*="service-illustration"])').first();
  const poster = $(".desk-animation:has(img.desk-motion-fallback)").first();
  const city = page.kind === "city" ? $("figure:has(> picture.illustration)").first() : undefined;
  if (current.kind === "project" && (drawing.length || poster.length || city?.length)) {
    const existing = drawing.length ? drawing : poster.length ? poster : city!;
    const frame = figure(current, !drawing.length);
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
