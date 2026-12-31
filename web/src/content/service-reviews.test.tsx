import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import data from "../../content/service-reviews.json";
import { ServiceReviews } from "@/components/ServiceReviews";
import { paths } from "./pages";
import { chosenReviews, servicePages } from "./service-reviews";

const block = (path: string) => load(renderToStaticMarkup(<ServiceReviews {...chosenReviews(path)!} />));

it("covers the 102 pages of the list with one to three known reviews", () => {
  const listed = Object.entries(servicePages);
  expect(listed).toHaveLength(102);
  for (const [path, page] of listed) {
    expect(paths, path).toContain(path);
    expect(new Set(page.reviews).size, path).toBe(page.reviews.length);
    expect(page.reviews.length, path).toBeGreaterThan(0);
    expect(page.reviews.length, path).toBeLessThan(4);
    for (const key of page.reviews) expect(data.reviews, path).toHaveProperty(key);
    // A review about other work is always marked, once.
    expect(!!page.general && !!page.about, path).toBe(false);
  }
});

it("can bring the previous reviews back on the 11 watched pages only", () => {
  const watched = Object.keys(servicePages).filter(path => servicePages[path]!.watched);
  expect(watched).toHaveLength(11);
  for (const path of Object.keys(servicePages)) {
    expect(chosenReviews(path, "new"), path).toBeDefined();
    expect(!!chosenReviews(path, "earlier"), path).toBe(!watched.includes(path));
  }
  expect(chosenReviews("/services/plumbing-fixtures/")).toBeUndefined();
});

it("leaves the 12 pages with visitors and no review about their own job alone", () => {
  const kept = [
    "/services/assembly-home-safety/furniture-anti-tip-anchoring/",
    "/services/assembly-home-safety/murphy-bed-assembly-installation/",
    "/services/assembly-home-safety/office-depot-furniture-assembly/",
    "/services/assembly-home-safety/overhead-garage-storage-rack-installation/",
    "/services/assembly-home-safety/prefabricated-shed-assembly/",
    "/services/doors-window-screens/deadbolt-installation/",
    "/services/doors-window-screens/door-weatherstripping-replacement/",
    "/services/handyman-repairs/bath-shower-caulking/",
    "/services/handyman-repairs/interior-painting/",
    "/services/outdoor-repairs-installations/fence-repair/",
    "/services/outdoor-repairs-installations/gate-repair/",
    "/services/outdoor-repairs-installations/small-debris-removal/",
  ];
  expect(kept).toHaveLength(12);
  for (const path of kept) {
    expect(paths).toContain(path);
    expect(chosenReviews(path), path).toBeUndefined();
  }
});

it("keeps no words of a Yelp review and links to each source", () => {
  for (const review of Object.values(data.reviews)) {
    if (review.source === "yelp") expect(review).not.toHaveProperty("text");
  }
  const $ = block("/services/plumbing-fixtures/toilet-repair-replacement/");
  expect($(".review-link").map((_, el) => $(el).attr("href")).get()).toEqual(Array(2).fill("https://www.google.com/maps?cid=8763453059152999722"));
  expect($(".yelp-review").attr("data-review-id")).toBe("HbSpKQL8jIplHEoxRT9xSQ");
  expect($(".yelp-review").text()).toBe("Read Rochelle G.'s review of Tim Golden Hands on Yelp");
  expect($("script")).toHaveLength(0);
  expect($(".review-note")).toHaveLength(0);
});

it.each([
  ["/services/assembly-home-safety/ikea-furniture-assembly/", "These reviews are about furniture assembly in general"],
  ["/services/handyman-repairs/laminate-lvp-installation/", "This review is about flooring work in general"],
  ["/services/doors-window-screens/door-hinge-replacement/", "General reviews from our customers"],
])("says on %s that the reviews are general", (path, note) => {
  expect(block(path)(".review-note").text()).toBe(note);
});

it("marks a review about other work next to one about the page's job", () => {
  const $ = block("/services/drywall-repair/");
  expect($(".review-note")).toHaveLength(0);
  expect($(".review-about").map((_, el) => $(el).text()).get()).toEqual(["About room renovation in general"]);
});
