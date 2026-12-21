import { expect, it } from "vitest";
import { getPage, paths } from "./pages";
import { prepareDocument } from "./document";
import { visibleQuestions } from "./questions";
import { pageGraph } from "./schema";

const mounting = "/tv-mounting-in-the-denver-area/";
const photos = [mounting, "/services/assembly-home-safety/furniture-assembly/",
  "/services/property-maintenance/office-shelving-signs-boards/"];

it.each(paths.filter(path => path.startsWith(mounting)))("gives real estimate and photo instructions on %s", path => {
  const page = getPage(path)!;
  const $ = prepareDocument(page);
  const graph = pageGraph(page, visibleQuestions($))["@graph"];
  const service = graph.find(entry => entry["@type"] === "Service");
  expect(service?.description).toBe(page.description);
  expect($("#request-estimate .slot-estimate")).toHaveLength(1);
  expect($(".gh-actions .gh-request").first().attr("href")).toBe("#request-estimate");
  expect($.text() + JSON.stringify(graph)).not.toMatch(/calculator|anything else\?|itemized pricing|does not accept photo/i);
  if (path === mounting) {
    expect($("#gh-tv-planner #gh-tv-planner-title")).toHaveLength(1);
    expect($("#gh-tv-planner a[href='#request-estimate']")).toHaveLength(1);
    expect($("#tv-cards, #tv-estimate-lines, #listed-sum")).toHaveLength(0);
    const questions = visibleQuestions($).filter(entry => /how much/i.test(entry.question));
    expect(questions).toHaveLength(1);
    expect(questions[0]?.answer).toContain("$138 per order");
  } else expect($(`a[href="${mounting}#gh-tv-planner"]`).length).toBeGreaterThan(0);
});

it.each(photos)("points every photo control to its own full-size image link on %s", path => {
  const $ = prepareDocument(getPage(path)!);
  const controls = $(".project-photo-links a");
  const slides = $(".gh-carousel-track .gh-carousel-slide");
  expect(controls.length).toBeGreaterThan(1);
  expect(controls).toHaveLength(slides.length);
  controls.each((index, control) => {
    expect($(control).attr("href")).toBe("#" + slides.eq(index).attr("id"));
    expect(slides.eq(index).find("a.gh-carousel-frame").attr("href")).toMatch(/^\/wp-content\/uploads\//);
  });
});
