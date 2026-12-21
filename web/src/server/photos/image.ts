import { createHash } from "node:crypto";
import sharp from "sharp";
import { isCity, type City } from "@/content/service-areas";
import { projectCategory } from "@/content/portfolio";
import { serviceFor } from "../local-work";
import { only, record } from "../site-api";
import { furnitureBrand, type Scope } from "./catalog";

export const uploadLimit = 12 * 1024 * 1024;
export const publicLimit = 300 * 1024;
export type Picture = { service: string; city: City; kind: "project" | "before"; bytes: Buffer };
export type VisiblePicture = {
  src: string; alt: string; caption: string; kind: Picture["kind"]; source: "crm" | "slot";
  category?: string;
};

export function project(service: unknown, city: unknown) {
  return isCity(city) && typeof service === "string" && !service.startsWith("/services/service-areas/") &&
    !!serviceFor(service, city);
}

export function matches(item: Pick<Picture, "city" | "service">, scope: Scope) {
  return (scope.gallery || !!scope.city || !!scope.service) && (!scope.city || item.city === scope.city) &&
    (!scope.service || item.service === scope.service);
}

export async function cleanImage(bytes: Buffer, type?: string) {
  if (!bytes.length || bytes.length > uploadLimit) return;
  const signature = bytes.subarray(0, 12);
  const media = signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff ? "jpeg" :
    signature.toString("hex", 0, 8) === "89504e470d0a1a0a" ? "png" :
    signature.toString("ascii", 0, 4) === "RIFF" && signature.toString("ascii", 8) === "WEBP" ? "webp" : "";
  if (!media || (type && type !== "image/" + media)) return;
  try {
    const image = sharp(bytes, { limitInputPixels: 36_000_000, failOn: "warning" });
    const meta = await image.metadata();
    if (meta.format !== media || (meta.pages ?? 1) !== 1 || !meta.width || !meta.height ||
        Math.min(meta.width, meta.height) < 360 || Math.max(meta.width, meta.height) > 12000 ||
        Math.max(meta.width / meta.height, meta.height / meta.width) > 3) return;
    // Orient once, never retouch the subject. Sharp drops all metadata,
    // including embedded previews and GPS, on encode by default.
    for (const side of [1440, 1080, 800]) {
      const render = await image.clone().autoOrient().resize({
        width: side, height: side, fit: "inside", withoutEnlargement: true,
      }).webp({ quality: 84 }).toBuffer();
      if (render.length <= publicLimit) return render;
    }
  } catch {
    return;
  }
}

export async function approvedPicture(raw: unknown, scope: Scope): Promise<Picture | undefined> {
  if (!record(raw) || !only(raw, ["service", "city", "kind", "approved", "privacyReviewed", "consent", "webp"]) ||
      raw.approved !== true || raw.privacyReviewed !== true || !isCity(raw.city) ||
      typeof raw.service !== "string" || !project(raw.service, raw.city) ||
      !matches({ service: raw.service, city: raw.city }, scope) ||
      (raw.kind !== "project" && raw.kind !== "before") ||
      (raw.kind === "before" && (raw.consent !== true || furnitureBrand(raw.service))) || typeof raw.webp !== "string" ||
      raw.webp.length > 4 * Math.ceil(publicLimit / 3) || !/^[a-zA-Z0-9+/]+={0,2}$/.test(raw.webp)) return;
  const input = Buffer.from(raw.webp, "base64");
  if (input.length > publicLimit || input.toString("base64") !== raw.webp) return;
  const bytes = await cleanImage(input, "image/webp");
  if (bytes) return { service: raw.service, city: raw.city, kind: raw.kind, bytes };
}

export function identify(picture: Picture) {
  return createHash("sha256").update(JSON.stringify([picture.service, picture.city, picture.kind]))
    .update(picture.bytes).digest("hex");
}

export function present(picture: Picture, path: string, source: VisiblePicture["source"]): VisiblePicture {
  const label = serviceFor(picture.service, picture.city)!.label;
  const before = picture.kind === "before";
  const caption = before ? "Before" : furnitureBrand(picture.service) ?
    "Furniture assembly · our project" : label + " · " + picture.city;
  const query = new URLSearchParams({ page: path, source, id: identify(picture) });
  return {
    src: "/api/work-photo?" + query, source, kind: picture.kind, caption,
    category: furnitureBrand(picture.service) ? "Furniture" : projectCategory(picture.service, label),
    alt: (before ? "Before · " : "") + label + " in " + picture.city,
  };
}
