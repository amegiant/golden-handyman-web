import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { getPage, paths } from "@/content/pages";
import { isAreaPage } from "@/server/local-work";
import { SiteTemplate } from "./SiteTemplate";
import { LocalProjects } from "./LocalWork";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("emits nothing for missing local work and never displays ZIPs as links to specific jobs", () => {
  const page = getPage("/handyman-aurora/")!;
  expect(renderToStaticMarkup(<LocalProjects page={page} />)).toBe("");
  expect(renderToStaticMarkup(<LocalProjects page={page} work={{ jobs: [], popular: [], zips: [] }} />)).toBe("");
  const $ = load(renderToStaticMarkup(<LocalProjects page={page} work={{ jobs: [], popular: [], zips: ["80012"] }} />));
  expect($("h2").text()).toBe("Aurora service area");
  expect($(".area-diagram").text()).toContain("East & southeast");
  expect($("a, time")).toHaveLength(0);
});

it("keeps the 46 original documents intact with and without keyless server data", { timeout: 90_000 }, async () => {
  const service = "/services/drywall-repair/";
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_ENV", "staging");
  vi.stubEnv("CRM_BASE_URL", "http://127.0.0.1:43210");
  vi.stubEnv("CRM_SITE_TOKEN", "");
  const received: string[] = [];
  vi.stubGlobal("fetch", async (request: URL | string) => {
    const url = new URL(request);
    const city = url.searchParams.get("city");
    const route = url.pathname.split("/").at(-1);
    if (route === "jobs") {
      received.push(city ?? "overview");
      return Response.json({
        city, jobs: ["2025-03", "2025-02", "2025-01"].map(month => ({ path: service, month, completed: true })),
        popular: [service], zips: ["80202"],
      });
    }
    if (route === "reviews") return Response.json({
      rating: 4, count: 1, items: [
        { approved: true, privacyReviewed: true, source: "GOOGLE", city, text: "Fixture only.", services: [] },
      ],
    });
    return Response.json({ items: [] });
  });
  const pages = paths.map(path => getPage(path)!).filter(isAreaPage);
  for (const page of pages) {
    const render = async (mode: string) => {
      vi.stubEnv("CRM_PUBLIC_READS", mode);
      return load(renderToStaticMarkup(await SiteTemplate({ page })));
    };
    const empty = await render("off");
    expect(empty(".local-story,[data-crm]"), page.path).toHaveLength(0);
    const html = await render("fixture");
    expect(html("[data-crm=jobs] li a"), page.path).toHaveLength(3);
    expect(html("[data-crm=jobs] li time").first().attr("datetime")).toBe("2025-03");
    expect(html("[data-crm=popular] a").attr("href")).toBe(service);
    expect(html("[data-crm=coverage] .area-zips").text()).toBe("80202");
    expect(html("[data-crm=coverage] a")).toHaveLength(0);
    expect(html("[data-crm=reviews] h2").text()).toBe(page.city ? "Reviews from " + page.city : "Google reviews");
    expect(html("[data-crm=reviews] blockquote").text()).toBe("Fixture only.");
    expect(html("form[data-intent=estimate]"), page.path).toHaveLength(1);
    if (page.kind === "city-service") {
      expect(html(".service-more [data-crm=jobs]")).toHaveLength(1);
      expect(html(".service-reviews [data-crm=reviews]")).toHaveLength(1);
      html(".service-more > .local-projects, .service-reviews [data-crm=reviews]").remove();
    }
    html(".local-story,.trust-ratings").remove();
    empty(".trust-ratings").remove();
    expect(html("body").html() === empty("body").html(), page.path).toBe(true);
  }
  expect(received.sort()).toEqual(pages.map(page => page.city ?? "overview").sort());
});
