import { getPage, paths } from "@/content/pages";
import { isCity } from "@/content/service-areas";
import { isService, type SitePage } from "@/content/types";

const slug = (path: string) => path.split("/").at(-2)!;
const first = [
  "garbage-disposal-installation", "faucet-replacement", "sink-drains-minor-clogs", "toilet-unclogging",
  "toilet-repair-replacement", "drywall-repair", "sticking-door-adjustment", "door-handle-replacement",
  "deadbolt-installation", "vanity-installation", "dishwasher-installation", "range-hood-installation",
  "over-the-range-microwave-installation", "bath-shower-caulking", "baseboard-installation", "fence-repair",
  "gate-repair", "door-weatherstripping-replacement", "smoke-detector-installation", "rental-turnover-repairs",
];
const servicePaths = paths.filter(path => !path.startsWith("/services/service-areas/"));
const primary = new Map(servicePaths.map(path => [slug(path), path]));

export function furnitureBrand(path: string) {
  const name = slug(path);
  return ["ikea-pax-assembly", "lowes-assembly", "sams-club-assembly", "closetmaid-installation"].includes(name) ||
    (name.endsWith("-furniture-assembly") && name !== "baby-furniture-assembly");
}

export type Scope = { service?: string; city?: string; gallery?: boolean; section?: string };

export function photoScope(page: Pick<SitePage, "kind" | "path" | "city">): Scope | undefined {
  if (page.kind === "gallery") return { gallery: true };
  if (page.kind === "section") return { section: page.path };
  if (page.kind === "city" && isCity(page.city)) return { city: page.city };
  if (!isService(page.kind)) return;
  if (page.kind !== "city-service") return { service: page.path };
  const service = primary.get(slug(page.path));
  if (service && isCity(page.city)) return { service, city: page.city };
}

export function destinations(service: string, city: string) {
  const cityPath = paths.find(path => {
    if (!path.startsWith("/handyman-") && !path.startsWith("/services/service-areas/")) return false;
    const page = getPage(path);
    return page?.kind === "city" && page.city === city;
  });
  const nested = paths.filter(path => path.startsWith("/services/service-areas/") &&
    slug(path) === slug(service) && getPage(path)?.city === city);
  const section = paths.find(path => service !== path && path.startsWith("/services/") &&
    service.startsWith(path) && getPage(path)?.kind === "section");
  return [service, ...(section ? [section] : []), ...(cityPath ? [cityPath] : []), ...nested, "/gallery/"];
}

export function photoAudit(page: SitePage) {
  const files = page.images.map(img => img.src.split("/").at(-1)!);
  const illustration = files.some(file => /service-illustration/i.test(file));
  const image = files.some(file =>
    !/spark|^inline-|^brand-\d+\.|logo|asm-b|commons|official|commercial|illustration/i.test(file));
  const poster = page.body.includes("desk-motion-fallback");
  const priority = first.indexOf(slug(page.path));
  return {
    rank: priority < 0 ? 100 : priority + 1,
    status: image ? (illustration ? "Photo and drawing" : "Photo") :
      illustration ? "Drawing" : poster ? "Poster" : "No project photo",
    image, illustration, poster,
  };
}

export function photoChecklist() {
  const services = servicePaths.flatMap(path => {
    const page = getPage(path);
    return page && isService(page.kind) ? [{ path, heading: page.heading, ...photoAudit(page) }] : [];
  }).sort((a, b) => a.rank - b.rank || a.heading.localeCompare(b.heading, "en"));
  const reshoots = paths.flatMap(path => {
    const page = getPage(path)!;
    if (page.kind === "gallery") return [{ path, issue: "Review the mailbox photo. Keep the house number hidden." }];
    if (path.endsWith("/house-number-installation/"))
      return [{ path, issue: "Reshoot the mounting detail without showing house numbers." }];
    if (page.kind === "city" && (page.body.includes('class="illustration"') || !page.images.length))
      return [{ path, issue: "Local project photo needed." }];
    if (isService(page.kind) && page.body.includes('class="illustration"'))
      return [{ path, issue: "Replacement for a withheld image needed." }];
    return [];
  });
  return { services, reshoots };
}
