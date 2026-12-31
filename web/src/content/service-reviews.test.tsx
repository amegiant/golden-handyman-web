import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import data from "../../content/service-reviews.json";
import { ServiceReviews } from "@/components/ServiceReviews";
import { paths } from "./pages";
import { chosenReviews, servicePages } from "./service-reviews";

const block = (path: string) => load(renderToStaticMarkup(<ServiceReviews {...chosenReviews(path)!} />));

it("covers the 101 pages of the list with one to three known reviews", () => {
  const listed = Object.entries(servicePages);
  expect(listed).toHaveLength(101);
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

it("can bring the previous reviews back on the 10 watched pages only", () => {
  const watched = Object.keys(servicePages).filter(path => servicePages[path]!.watched);
  expect(watched).toHaveLength(10);
  for (const path of Object.keys(servicePages)) {
    expect(chosenReviews(path, "new"), path).toBeDefined();
    expect(!!chosenReviews(path, "earlier"), path).toBe(!watched.includes(path));
  }
  expect(chosenReviews("/services/plumbing-fixtures/")).toBeUndefined();
});

it("leaves the 13 pages with visitors and no review about their own job alone", () => {
  const kept = [
    "/services/assembly-home-safety/desk-assembly/",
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
  expect(kept).toHaveLength(13);
  for (const path of kept) {
    expect(paths).toContain(path);
    expect(chosenReviews(path), path).toBeUndefined();
  }
});

it("shows reviews from Google only and links each to its source", () => {
  for (const path of Object.keys(servicePages)) {
    const $ = block(path);
    const links = $(".review-link").map((_, el) => $(el).attr("href")).get();
    expect(links, path).toEqual(Array(servicePages[path]!.reviews.length).fill("https://www.google.com/maps?cid=8763453059152999722"));
    expect($.html(), path).not.toMatch(/yelp/i);
  }
  const $ = block("/services/plumbing-fixtures/toilet-repair-replacement/");
  expect($("figcaption b").map((_, el) => $(el).text()).get()).toEqual(["Sean M.", "Eric C.", "Salvatore B."]);
  expect($("script")).toHaveLength(0);
  expect($(".review-note")).toHaveLength(0);
});

it.each([
  ["/services/plumbing-fixtures/toilet-unclogging/", "These reviews are about toilet repair in general"],
  ["/services/handyman-repairs/laminate-lvp-installation/", "General reviews from our customers"],
  ["/services/doors-window-screens/door-hinge-replacement/", "This review is about door repair in general"],
])("says on %s that the reviews are general", (path, note) => {
  expect(block(path)(".review-note").text()).toBe(note);
});

it("shows stars on every card of a row or on none, and only the year of an old review", () => {
  expect(block("/services/plumbing-fixtures/faucet-replacement/")(".review-rating")).toHaveLength(3);
  expect(block("/services/plumbing-fixtures/toilet-repair-replacement/")(".review-rating")).toHaveLength(0);
  expect(block("/services/kitchen-bathroom-fittings/dishwasher-installation/")("time").text()).toBe("2020");
});
