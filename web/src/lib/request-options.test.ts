import { expect, it } from "vitest";
import { getPage, paths } from "@/content/pages";
import { isService } from "@/content/types";
import groups from "../config/service-menu.json";
import { requestOptions } from "./request-options";

it("names the service on every request from a service page and lists each one in navigation", () => {
  const links = new Set(groups.flatMap(group => group.links.map(link => link.href)));
  const primary = paths.map(path => getPage(path)!).filter(page => isService(page.kind) && page.kind !== "city-service");
  expect(primary).toHaveLength(104);
  const names = primary.map(page => {
    expect(links.has(page.path), page.path).toBe(true);
    const { service } = requestOptions(page);
    expect(service, page.path).toBeTruthy();
    return service!;
  });
  expect(new Set(names).size).toBe(primary.length);
  expect(names.some(label => /overview|view all|browse assembly|handyman in denver/i.test(label))).toBe(false);
});

it("asks for no category on general forms and keeps the city on local job pages", () => {
  for (const page of paths.map(path => getPage(path)!)) {
    const { service } = requestOptions(page);
    if (["city", "directory", "section", "booking", "areas", "contact"].includes(page.kind)) {
      expect(service, page.path).toBeUndefined();
    }
    if (page.kind === "city-service") expect(service).toBe(page.heading);
  }
});

it("opens as one box on the home page only", () => {
  const short = paths.map(path => getPage(path)!).filter(page => requestOptions(page).short);
  expect(short.map(page => page.path)).toEqual(["/"]);
});
