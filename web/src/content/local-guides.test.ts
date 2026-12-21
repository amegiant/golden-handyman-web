import { expect, it } from "vitest";
import { prepareDocument } from "./document";
import { getPage, paths } from "./pages";

const city = "/services/service-areas/centennial/";
const village = "/services/service-areas/greenwood-village/";
const local = paths.filter(p => getPage(p)?.kind === "city-service" && (p.startsWith(city) || p.startsWith(village)));

it.each(local)("links directly between the local and metro guide for %s", path => {
  const slug = path.split("/").at(-2)!;
  const metro = paths.filter(p => p.startsWith("/services/") && !p.startsWith("/services/service-areas/")
    && p.endsWith("/" + slug + "/"));
  expect(metro).toHaveLength(1);
  const $ = prepareDocument(getPage(metro[0]!)!);
  const target = $(".gh-prose .service-location-guide").find("a").filter((_, el) => $(el).attr("href") === path);
  expect(target).toHaveLength(1);
  expect($(".gh-also-serving").text()).not.toContain("Local versions");
  const location = prepareDocument(getPage(path)!);
  expect(location(`a[href="${metro[0]}"]`).length).toBeGreaterThan(0);
});

it("resolves the service area directory links and section anchors", () => {
  const $ = prepareDocument(getPage("/services/service-areas/")!);
  for (const anchor of $(".gh-coverage-main a[href^='/']")) {
    const [path, fragment] = $(anchor).attr("href")!.split("#");
    const destination = getPage(path!);
    expect(destination, path).toBeDefined();
    if (fragment) expect(prepareDocument(destination!)(`[id="${fragment}"]`), fragment).toHaveLength(1);
  }
});

it.each(["/handyman-golden/", "/handyman-denver/", village])("keeps supplemental services distinct on %s", path => {
  const $ = prepareDocument(getPage(path)!);
  const extras = $(".gh-city-svc a");
  expect(extras.length).toBeGreaterThan(0);
  for (const link of extras) {
    const href = $(link).attr("href")!;
    expect($(`a[href="${href}"]`), href).toHaveLength(1);
    expect(paths).toContain(href);
  }
});
