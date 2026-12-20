import groups from "../config/service-menu.json";
import type { SitePage } from "@/content/types";

const services = groups.flatMap(group => group.links);
export function optionsFor(page: SitePage) {
  if (page.options?.length) return page.options;
  const service = services.find(link => link.href === page.path)?.label;
  if (!service || /overview/i.test(service)) return [];
  return [service, "More than one job", "Not sure yet"];
}

export function serviceNames() {
  return [...new Set(services.filter(({ label }) => !/^view |overview/i.test(label)).map(link => link.label))].sort();
}
