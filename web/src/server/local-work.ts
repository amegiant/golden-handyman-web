import { getPage, paths } from "@/content/pages";
import { isCity } from "@/content/service-areas";
import { isService, type PageLink, type SitePage } from "@/content/types";
import { only, publicFeed, record } from "./site-api";

export type CompletedJob = PageLink & { month: string };
export type LocalWork = { jobs: CompletedJob[]; popular: PageLink[]; zips: string[] };
export const isAreaPage = (page: SitePage) =>
  page.kind === "areas" || (["city", "city-service"].includes(page.kind) && isCity(page.city));

const known = new Set(paths);
const services = new Map<string, PageLink & { city?: string }>();

// Resolve the label and URL locally. Work descriptions, account fields and
// arbitrary destinations from a feed never become website content.
export function serviceFor(path: unknown, city?: string): PageLink | undefined {
  if (typeof path !== "string" || !known.has(path)) return;
  if (!services.has(path)) {
    const page = getPage(path);
    if (!page || !isService(page.kind)) return;
    const label = page.schema.find(item => item["@type"] === "Service")?.serviceType;
    if (typeof label !== "string" || !label.trim()) return;
    services.set(path, { href: path, label, city: page.city });
  }
  const service = services.get(path)!;
  if (city && service.city && city !== service.city) return;
  return { href: service.href, label: service.label };
}

const monthFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Denver", year: "numeric", month: "2-digit",
});

export function publicWork(raw: unknown, city?: string, now = Date.now()): LocalWork | undefined {
  if ((city !== undefined && !isCity(city)) || !record(raw) || raw.city !== (city ?? null) ||
      !only(raw, ["city", "jobs", "popular", "zips"])) return;
  const date = Object.fromEntries(monthFormat.formatToParts(now).map(p => [p.type, p.value]));
  const lastMonth = date.year + "-" + date.month;
  const recent = Array.isArray(raw.jobs) ? raw.jobs.slice(0, 60).flatMap(job => {
    if (!record(job) || !only(job, ["path", "month", "completed"]) || job.completed !== true ||
        typeof job.month !== "string" || !/^20\d\d-(?:0[1-9]|1[0-2])$/.test(job.month) || job.month > lastMonth) return [];
    const link = serviceFor(job.path, city);
    return link ? [{ ...link, month: job.month }] : [];
  }).sort((a, b) => b.month.localeCompare(a.month)) : [];
  const jobs = recent.length < 3 ? [] : recent.slice(0, 6);
  const popular = Array.isArray(raw.popular) ? [...new Set(raw.popular.slice(0, 30))].flatMap(path =>
    serviceFor(path, city) ?? []).slice(0, 6) : [];
  // ZIPs are a distinct city-level list. Never associate one with an
  // individual order, review or month, or accept a ZIP+4.
  const zips = Array.isArray(raw.zips) ? [...new Set(raw.zips.filter((zip): zip is string =>
    typeof zip === "string" && /^80\d{3}$/.test(zip)))].sort() : [];
  if (jobs.length || popular.length || zips.length) return { jobs, popular, zips };
}

export async function localWork(page: SitePage, transport = fetch) {
  if (!isAreaPage(page)) return;
  return publicWork(await publicFeed("jobs", page.city, transport), page.city);
}
