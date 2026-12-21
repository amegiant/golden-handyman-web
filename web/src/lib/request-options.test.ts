import { expect, it } from "vitest";
import { getPage, paths } from "@/content/pages";
import { isService } from "@/content/types";
import groups from "../config/service-menu.json";
import { requestOptions, serviceNames } from "./request-options";

it("covers every primary service in navigation and offers each once in the form", () => {
  const links = new Set(groups.flatMap(group => group.links.map(link => link.href)));
  const primary = paths.map(path => getPage(path)!).filter(page => isService(page.kind) && page.kind !== "city-service");
  const names = serviceNames();
  expect(primary).toHaveLength(104);
  expect(names).toHaveLength(primary.length);
  for (const page of primary) {
    expect(links.has(page.path), page.path).toBe(true);
    const choice = requestOptions(page);
    expect(choice.directory, page.path).toBe(false);
    expect(names, page.path).toContain(choice.options[0]);
  }
  expect(names.some(label => /overview|view all|browse assembly|handyman in denver/i.test(label))).toBe(false);
});

it("shows the picker on general forms and the relevant option on local job pages", () => {
  for (const page of paths.map(path => getPage(path)!)) {
    const choice = requestOptions(page);
    if (["city", "directory", "section", "booking", "areas", "contact"].includes(page.kind)) {
      expect(choice.directory, page.path).toBe(true);
      expect(choice.options, page.path).toEqual([]);
    }
    if (page.kind === "city-service") expect(choice.options).toContain(page.heading);
  }
});
