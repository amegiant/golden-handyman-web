import { expect, it } from "vitest";
import { paths, getPage } from "./pages";
import { serviceBrief } from "./service-briefs";
import { locationGuides } from "./service-layout";

const cityJobs = paths.filter(path => getPage(path)?.kind === "city-service");

it("gives every published local job a distinct, actionable first screen", () => {
  expect(cityJobs).toHaveLength(10);
  const intros = new Set<string>();
  for (const local of cityJobs) {
    const [metro] = locationGuides(local);
    expect(metro?.href, local).toBeTruthy();
    const brief = serviceBrief(local);
    const generic = serviceBrief(metro!.href);
    expect(brief.intro, local).not.toEqual(generic.intro);
    expect(brief.included, local).not.toEqual(generic.included);
    expect(new Set(brief.included).size, local).toBe(3);
    intros.add(brief.intro);
  }
  expect(intros.size).toBe(cityJobs.length);
});

it("links both ways for a published pair and never to aliases or unrelated cities", () => {
  const reached: string[] = [];
  for (const path of paths) {
    for (const { href, label } of locationGuides(path)) {
      expect(paths, path).toContain(href);
      expect(href, path).not.toBe(path);
      expect(href.split("/").at(-2), path).toBe(path.split("/").at(-2));
      expect(locationGuides(href).filter(link => link.href === path), path).toHaveLength(1);
      if (cityJobs.includes(path)) {
        expect(getPage(href)?.kind).toBe("service");
        expect(label).toContain("metro Denver");
      } else {
        expect(label).toContain(getPage(href)!.city!);
        reached.push(href);
      }
    }
  }
  expect(reached.sort()).toEqual([...cityJobs].sort());
});
