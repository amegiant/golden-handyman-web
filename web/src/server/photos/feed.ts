import { feedTags } from "../feed-tags";
import { getPage } from "@/content/pages";
import type { SitePage } from "@/content/types";
import { bounded, only, record, siteConnection } from "../site-api";
import { localAdmin } from "../admin/access";
import { photoScope, type Scope } from "./catalog";
import { approvedPicture, identify, present, type Picture, type VisiblePicture } from "./image";
import { slotPictures } from "./slots";

export function photosEnabled() {
  return (process.env.SITE_PHOTOS === "enabled" && process.env.SITE_ENV === "production") ||
    (process.env.SITE_PHOTOS === "fixture" && localAdmin());
}

async function fromCrm(scope: Scope, fresh: boolean, transport: typeof fetch): Promise<Picture[]> {
  if (scope.section) return []; // The CRM accepts exact city/service filters only.
  const connection = siteConnection();
  if (!connection) return [];
  const url = new URL("/api/v1/site/" + (scope.gallery ? "gallery" : "photos"), connection.base);
  if (scope.service) url.searchParams.set("service", scope.service);
  if (scope.city) url.searchParams.set("city", scope.city);
  try {
    const headers = new Headers(connection.headers);
    if (fresh) headers.set("Cache-Control", "no-cache");
    const response = await transport(url, {
      headers, signal: AbortSignal.timeout(4000), redirect: "error",
      ...(fresh || connection.fixture ? { cache: "no-store" } : {
        cache: "force-cache", next: { revalidate: 300, tags: [feedTags.photos] },
      }),
    });
    const limit = scope.gallery ? 4 : 1;
    const body = await bounded(response, limit * 415_000);
    if (!body) return [];
    const data: unknown = JSON.parse(body.toString("utf8"));
    if (!record(data) || !only(data, ["items"]) || !Array.isArray(data.items) || data.items.length > limit) return [];
    const pictures = [];
    for (const raw of data.items) {
      const picture = await approvedPicture(raw, scope);
      if (picture) pictures.push(picture);
    }
    return pictures;
  } catch {
    return [];
  }
}

function stored(scope: Scope) {
  try {
    return slotPictures(scope);
  } catch {
    return [];
  }
}

export async function projectPictures(page: SitePage, transport = fetch): Promise<VisiblePicture[]> {
  if (!photosEnabled()) return [];
  const scope = photoScope(page);
  if (!scope) return [];
  const unique = new Map(stored(scope).map(p => [identify(p), p]));
  const slots = [...unique.values()].map(p => present(p, page.path, "slot"));
  if (slots.length && !scope.gallery) return slots;
  const crm = await fromCrm(scope, false, transport);
  const photos = [...slots];
  for (const picture of crm) {
    const id = identify(picture);
    if (unique.has(id)) continue;
    unique.set(id, picture);
    photos.push(present(picture, page.path, "crm"));
  }
  return photos;
}

// Recheck approval at the point of serving bytes. A revoked image in stale
// ISR markup may not be available, but must never leak via a cached URL.
export async function readPicture(query: URLSearchParams, transport = fetch) {
  if (!photosEnabled()) return;
  const id = query.get("id") ?? "";
  const source = query.get("source");
  if (query.size !== 3 || !/^[a-f0-9]{64}$/.test(id) || !["crm", "slot"].includes(source ?? "")) return;
  const page = getPage(query.get("page") ?? "");
  const scope = page && photoScope(page);
  if (!scope) return;
  const current = source === "slot" ? stored(scope) : await fromCrm(scope, true, transport);
  return current.find(p => identify(p) === id)?.bytes;
}
