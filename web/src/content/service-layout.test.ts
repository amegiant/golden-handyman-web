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
  expect(cityLinks).toHaveLength(35);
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
