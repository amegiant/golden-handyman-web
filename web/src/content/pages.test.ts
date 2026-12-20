import { existsSync } from "node:fs";
import { join } from "node:path";
import { expand } from "jsonld";
import { describe, expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage, pageMetadata, paths } from "./pages";
import { pageGraph, serializeGraph } from "./schema";
import { isService, pageKinds } from "./types";

it("includes every template and preserves unknown URLs for the 404 handler", () => {
  expect(new Set(paths.map(path => getPage(path)?.kind))).toEqual(new Set(pageKinds));
  expect(getPage("/absent/")).toBeUndefined();
  expect(getPage("/services")).toBeUndefined();
});

it("prevents closing a JSON-LD element through content", () => {
  const page = { ...getPage("/")!, title: "</script><script>" };
  const json = serializeGraph(pageGraph(page));
  expect(json).not.toContain("<");
  expect(JSON.parse(json)["@graph"][1].name).toBe(page.title);
});

describe.each(paths)("%s", path => {
  const page = getPage(path)!;
  it("resolves internal navigation, media and metadata", () => {
    expect(page.path).toMatch(/^\/(?:[^/]+\/)*$/);
    expect(pageMetadata(path).title).toBe(page.title);
    expect(pageMetadata(path).alternates?.canonical).toBe(path);
    for (const link of [...page.crumbs, ...page.groups.flatMap(group => group.links)]) {
      expect(getPage(link.href), link.href).toBeDefined();
    }
    for (const image of [page.image, ...(page.gallery ?? [])]) {
      if (!image) continue;
      expect(existsSync(join(process.cwd(), "public", image.src))).toBe(true);
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      expect(typeof image.alt).toBe("string");
    }
  });

  it("expands JSON-LD offline and validates the graph against page content", async () => {
    const graph = JSON.parse(serializeGraph(pageGraph(page)));
    const expanded = await expand(graph, {
      documentLoader: async url => {
        if (url !== "https://schema.org") throw new Error("External context rejected");
        return { documentUrl: url, document: { "@context": { "@vocab": url + "/" } } };
      },
    });
    expect(expanded).toHaveLength(graph["@graph"].length);
    const ids = graph["@graph"].map((node: Record<string, string>) => node["@id"]);
    expect(new Set(ids).size).toBe(ids.length);
    const find = (type: string) => graph["@graph"].find((n: Record<string, string>) => n["@type"] === type);
    const provider = find("HomeAndConstructionBusiness");
    expect(provider).toMatchObject({
      name: business.name, areaServed: page.city ?? business.address.city,
      telephone: business.tel.slice(4),
      address: { postalCode: business.address.zip },
    });
    expect(find("BreadcrumbList")?.itemListElement ?? []).toEqual(
      page.crumbs.map(({ href, label }, i) => ({
        "@type": "ListItem", position: i + 1, name: label, item: business.origin + href,
      })),
    );
    if (isService(page.kind)) {
      expect(find("Service").provider["@id"]).toBe(provider["@id"]);
      expect(find("Service").offers).toBeUndefined();
    }
    if (page.kind === "article") {
      expect(find("BlogPosting")).toMatchObject({ headline: page.heading, datePublished: page.published });
    }
    expect(find("FAQPage")?.mainEntity ?? []).toEqual(page.faq.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })));
  });
});
