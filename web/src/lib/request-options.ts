import groups from "../config/service-menu.json";
import type { SitePage } from "@/content/types";

// The first link in each group opens its overview. Several jobs appear under
// two menu headings with the same address.
const services = new Map(groups.flatMap(group => group.links.slice(1))
  .filter(link => link.href !== "/handyman-denver/")
  .map(link => [link.href, link.label]));

// Visitors describe the work in their own words. A request from a service page
// carries the name of that service, so nobody has to pick from a list.
export function requestOptions(page: SitePage) {
  return {
    service: page.kind === "city-service" ? page.heading : services.get(page.path),
    contact: page.kind === "contact",
    short: page.kind === "home",
  };
}
