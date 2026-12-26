import { existsSync } from "node:fs";
import { join } from "node:path";
import { load } from "cheerio";
import { expect, it } from "vitest";
import { prepareDocument } from "./document";
import { getPage, paths } from "./pages";
import { portfolio, team } from "./portfolio";
import { compact, visibleQuestions } from "./questions";
import { serviceBrief } from "./service-briefs";
import { cityLinks, serviceLayout } from "./service-layout";
import { usesServiceLayout } from "./types";

it("preserves every question and links to existing services and cities across the whole catalog", () => {
  const known = new Set(paths);
  expect(cityLinks).toHaveLength(40);
  for (const { href, label } of cityLinks) expect(getPage(href)?.city, href).toBe(label);
  const pages = paths.map(path => getPage(path)!).filter(page => usesServiceLayout(page.kind));
  expect(pages).toHaveLength(123);
  for (const page of pages) {
    const { path } = page;
    const $ = prepareDocument(page);
    const expected = visibleQuestions($);
    const layout = serviceLayout($, page);
    const brief = serviceBrief(path);
    expect(layout.h1, path).toBe(page.h1);
    expect(brief.intro, path).toBeTruthy();
    expect(brief.included.length, path).toBeGreaterThanOrEqual(3);
    expect(brief.included.length, path).toBeLessThanOrEqual(5);
    expect(expected.length, path).toBeGreaterThan(0);
    expect(layout.questions.map(({ question, html }) => ({
      question, answer: compact(load(html, null, false).text()),
    })), path).toEqual(expected);
    expect(new Set(layout.questions.map(q => q.question)).size, path).toBe(expected.length);
    expect(layout.links.length, path).toBeGreaterThanOrEqual(3);
    expect(layout.links.length, path).toBeLessThanOrEqual(4);
    for (const link of layout.links) {
      expect(known.has(link.href), path + " → " + link.href).toBe(true);
      expect(link.href, path).not.toBe(path);
    }
    const notes = load(layout.notes, null, false);
    expect(compact(notes.text()).length, path).toBeGreaterThan(80);
    expect(notes("form, button, input, h1, video, .project-fields, .gh-tv-planner, [href^='#form-field-']"), path).toHaveLength(0);
    expect(notes(".note-actions > div > div a"), path).toHaveLength(0);
    expect(notes.text(), path).not.toMatch(/Anything else\?|Use this setup|calculator|choose the closest option under/i);
  }
}, 60_000);

it("shows the steps of the job in the open on the five pages which have them", () => {
  const found = paths.flatMap(path => {
    const page = getPage(path)!;
    if (!usesServiceLayout(page.kind)) return [];
    const { job, notes, questions } = serviceLayout(prepareDocument(page), page);
    if (!job) return [];
    expect(job.id, path).toBe("how-the-job-goes");
    expect(notes, path).not.toContain(job.title);
    expect(notes, path).not.toContain(job.steps[0]);
    return [[path.split("/").at(-2), job.title, job.steps.length, questions.at(-4)!.question]];
  });
  expect(found.toSorted()).toEqual([
    ["deck-repair-painting-staining", "How a deck project goes", 6, "Do you repair the boards before staining?"],
    ["dishwasher-installation", "How a dishwasher installation goes", 6, "Does the new dishwasher need to be delivered before the visit?"],
    ["furniture-assembly", "How furniture assembly goes", 6, "Do all the boxes need to be there before the visit?"],
    ["garbage-disposal-installation", "How a disposal replacement goes", 6, "My disposal hums or leaks. Should I repair or replace it?"],
    ["laminate-lvp-installation", "How a flooring installation goes", 5, "Do you remove the old floor?"],
  ]);
}, 15_000);

it("keeps the approved team image distinct from genuine service and city work", () => {
  expect(team.src).toBe("/media/tim-golden-hands-hero-1672-1024x576.webp");
  expect(team.caption).toBe("Tim Golden Hands team, Denver");
  const gallery = portfolio({ kind: "gallery", path: "/gallery/" });
  expect(new Set(gallery.map(item => item.src)).size).toBe(gallery.length);
  const photos = new Set([team, ...gallery]);
  for (const path of paths) {
    const page = getPage(path)!;
    if (!usesServiceLayout(page.kind)) continue;
    const projects = portfolio(page);
    expect(projects.length, path).toBeLessThanOrEqual(6);
    expect(new Set(projects.map(item => item.src)).size, path).toBe(projects.length);
    for (const project of projects) {
      expect(project.src).not.toBe(team.src);
      photos.add(project);
    }
  }
  for (const photo of photos) {
    expect(photo.caption).toBeTruthy();
    expect(photo.alt).toBeTruthy();
    expect(photo.src).toMatch(/^\/media\/[\w.-]+\.webp$/i);
    expect(existsSync(join("public", photo.src)), photo.src).toBe(true);
  }
  const tv = portfolio(getPage("/tv-mounting-in-the-denver-area/")!);
  expect(tv.length).toBeGreaterThanOrEqual(3);
  expect(tv.every(photo => photo.category === "TV mounting")).toBe(true);
  expect(portfolio(getPage("/tv-mounting-in-the-denver-area/lg-tv-mounting/")!)).toHaveLength(0);
  expect(portfolio(getPage("/services/service-areas/greenwood-village/mantel-floating-shelf-installation/")!)).toHaveLength(0);
}, 15_000);

it("uses reviewed photos for their actual service without implying a brand or city", () => {
  const assembly = "/services/assembly-home-safety/";
  const sources = (path: string) => portfolio(getPage(path)!).map(item => item.src);
  const playsets = ["/media/wooden-swing-set-assembly.webp", "/media/backyard-climbing-wall.webp"];
  const gazebo = "/media/screened-hardtop-gazebo.webp";
  const projector = "/media/brick-wall-projector-screen.webp";
  expect(sources(assembly + "playset-assembly/")).toEqual(playsets);
  expect(sources(assembly + "gazebo-pergola-assembly/")).toEqual(["/media/white-patio-pergola.webp", gazebo]);
  expect(sources(assembly)).toEqual(expect.arrayContaining([gazebo, playsets[0]]));
  expect(sources("/services/tv-entertainment-setup/")).toContain(projector);
  expect(sources("/gallery/")).toEqual(expect.arrayContaining([projector, gazebo, ...playsets]));
  expect(sources(assembly + "sunjoy-gazebo-assembly/")).toEqual([]);
  expect(sources("/services/service-areas/centennial/gazebo-pergola-assembly/")).toEqual([]);
  expect(sources("/services/property-maintenance/office-shop-repairs/")).toHaveLength(2);
  expect(sources("/services/outdoor-repairs-installations/")).toHaveLength(4);
  // Only a photo which names the brand itself stands on a brand page.
  const samsung = "/media/tv-dark-feature-wall-web-portfolio-v2-768x1024.webp";
  expect(sources("/tv-mounting-in-the-denver-area/samsung-tv-mounting/")).toEqual([samsung]);
  for (const brand of ["sony-bravia-tv-mounting", "tcl-tv-mounting", "sanus-tv-mount-installation"]) {
    expect(sources("/tv-mounting-in-the-denver-area/" + brand + "/")).toEqual([]);
  }
  expect(sources("/services/tv-entertainment-setup/cable-concealment-soundbar-installation/")).toHaveLength(2);
  expect(sources(assembly + "sofa-assembly/")).toHaveLength(1);
});

it("shows the relevant view on each service and keeps detail shots out of the main gallery", () => {
  const sources = (path: string) => portfolio(getPage(path)!).map(photo => photo.src);
  const gallery = sources("/gallery/");
  const fence = sources("/services/outdoor-repairs-installations/fence-repair/");
  expect(fence).toEqual(["/media/white-privacy-fence-panels.webp", "/media/white-fence-corner.webp"]);
  expect(gallery).toEqual(expect.arrayContaining(fence));
  expect(sources("/services/renovation-property-improvements/fence-painting/")).toEqual([]);
  expect(sources("/services/assembly-home-safety/closet-installation/")).toEqual(["/media/wire-closet-shelves-and-rod.webp"]);
  expect(sources("/services/assembly-home-safety/closetmaid-installation/")).toEqual([]);
  expect(sources("/services/assembly-home-safety/baby-furniture-assembly/")).toEqual([
    "/media/compact-white-crib.webp", "/media/white-dresser-with-changing-tray.webp",
  ]);
  expect(sources("/services/plumbing-fixtures/vanity-installation/")).toEqual(["/media/bathroom-vanity-in-progress.webp"]);
  expect(sources("/services/service-areas/centennial/vanity-installation/")).toEqual([]);
  expect(sources("/services/service-areas/centennial/recurring-property-maintenance/")).toEqual([]);
  for (const [path, photo] of [
    ["/services/assembly-home-safety/overhead-garage-storage-rack-installation/", "/media/garage-rack-ceiling-brackets.webp"],
    ["/services/plumbing-fixtures/toilet-repair-replacement/", "/media/wall-hung-toilet-tile.webp"],
  ] as const) {
    expect(sources(path)).toContain(photo);
    expect(gallery).not.toContain(photo);
  }
});
