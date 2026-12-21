import groups from "../config/service-menu.json";
import type { SitePage } from "@/content/types";

// The first link in each group opens its overview. Only individual jobs
// are choices in a request. Several jobs appear under two menu headings.
const services = new Map(groups.flatMap(group => group.links.slice(1))
  .filter(link => link.href !== "/handyman-denver/")
  .map(link => [link.href, link.label]));
const names = [...new Set(services.values())].sort((a, b) => a.localeCompare(b, "en"));

export function optionsFor(page: SitePage) {
  if (page.options?.length) return page.options;
  const service = page.kind === "city-service" ? page.heading : services.get(page.path);
  if (!service) return [];
  return [service, "More than one job", "Not sure yet"];
}

export function serviceNames() {
  return names;
}

export function requestOptions(page: SitePage) {
  const options = optionsFor(page);
  return { options, directory: !options.length, contact: page.kind === "contact" };
}
