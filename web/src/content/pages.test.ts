import { existsSync } from "node:fs";
import { join } from "node:path";
import { expand } from "jsonld";
import { describe, expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage, pageMetadata, paths } from "./pages";
import { pageGraph, serializeGraph } from "./schema";
import { prepareDocument } from "./document";
import { visibleQuestions } from "./questions";
import { isService, pageKinds } from "./types";

it("includes every template and preserves unknown URLs for the 404 handler", () => {
  expect(new Set(paths.map(path => getPage(path)?.kind))).toEqual(new Set(pageKinds));
  expect(getPage("/absent/")).toBeUndefined();
  expect(getPage("/services")).toBeUndefined();
});

it("prevents closing a JSON-LD element through content", () => {
  const page = { ...getPage("/")!, schema: [{ "@type": "WebPage", name: "</script><script>" }] };
  const json = serializeGraph(pageGraph(page));
  expect(json).not.toContain("<");
  expect(JSON.parse(json)["@graph"][0].name).toBe(page.schema[0]!.name);
});

describe.each(paths)("%s", path => {
  const page = getPage(path)!;
  it("resolves internal navigation, media and metadata", () => {
    expect(page.path).toMatch(/^\/(?:[^/]+\/)*$/);
    expect(pageMetadata(getPage(path)).title).toBe(page.title);
    expect(pageMetadata(getPage(path)).alternates?.canonical).toBe(page.canonical);
    expect(pageMetadata(getPage(path)).robots).toBe(page.robots);
    for (const link of page.crumbs) {
      expect(getPage(link.href), link.href).toBeDefined();
    }
    for (const image of page.images) {
      if (!image) continue;
      expect(existsSync(join(process.cwd(), "public", image.src))).toBe(true);
      expect(typeof image.alt).toBe("string");
    }
  });

  it("expands JSON-LD offline and validates the graph against page content", async () => {
    const questions = visibleQuestions(prepareDocument(page));
    const graph = JSON.parse(serializeGraph(pageGraph(page, questions)));
    const expanded = await expand(graph, {
      documentLoader: async url => {
        if (url !== "https://schema.org") throw new Error("External context rejected");
        return { documentUrl: url, document: { "@context": { "@vocab": url + "/" } } };
      },
    });
    expect(expanded).toHaveLength(graph["@graph"].length);
    const ids = graph["@graph"].map((node: Record<string, string>) => node["@id"]);
    expect(new Set(ids).size).toBe(ids.length);
    const find = (type: string) => graph["@graph"].find((node: Record<string, string | string[]>) =>
      [node["@type"]].flat().includes(type));
    for (const node of page.schema) {
      const { "@type": types, ...original } = node;
      const actual = graph["@graph"].find((entry: Record<string, string>) => entry["@id"] === node["@id"]);
      if (types === "FAQPage") {
        // The unaltered A1 questions are archived. Public markup must match
        // the visible body, including typographic fixes and split questions.
        expect(original.mainEntity).toEqual(page.faq.map(({ question, answer }) => ({
          "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
        })));
        expect(actual).toMatchObject({ ...original, mainEntity: expect.any(Array) });
      } else if (types === "Service" && !page.city) {
        // The imported nine cities gave way to every city with its own page.
        expect(actual).toMatchObject({ ...original, areaServed: expect.any(Array) });
      } else expect(actual).toMatchObject(original);
      expect([actual["@type"]].flat()).toEqual(expect.arrayContaining([types].flat()));
    }
    const provider = find("HomeAndConstructionBusiness");
    expect(provider).toMatchObject({
      name: business.legalName, openingHours: business.hours.schema,
      address: { postalCode: business.address.zip },
    });
    expect(provider.telephone.replaceAll("-", "")).toBe(business.tel.slice(4));
    if (page.city) expect(provider.areaServed).toBeTruthy();
    else {
      expect(provider.areaServed).toHaveLength(40);
      expect(provider.areaServed[0]).toMatchObject({ "@type": "City", name: "Denver" });
    }
    const trail = find("BreadcrumbList").itemListElement;
    expect(trail.length).toBeGreaterThan(0);
    for (const [i, crumb] of trail.entries()) {
      expect(crumb.position).toBe(i + 1);
      if (crumb.item) expect(paths).toContain(new URL(crumb.item).pathname);
    }
    if (isService(page.kind) || find("Service")) {
      expect(find("Service").provider["@id"]).toBe(provider["@id"]);
      expect(find("Service").offers).toBeUndefined();
    }
    if (page.kind === "article") {
      expect(find("BlogPosting").headline).toBe(page.heading);
      expect(find("BlogPosting").datePublished.slice(0, 10)).toBe(page.published);
    }
    expect(find("FAQPage")?.mainEntity ?? []).toEqual(questions.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })));
  });
});
