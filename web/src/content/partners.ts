import { existsSync } from "node:fs";
import { join } from "node:path";
import input from "../../content/partners.json";

export type Partner = { name: string; description: string; href: string; logo?: string; quoteLink?: true; reciprocal?: true };

export function publicPartners(rows: unknown = input, exists = existsSync): Partner[] {
  if (!Array.isArray(rows)) return [];
  const partners: Partner[] = [];
  const links = new Set<string>();
  for (const row of rows) {
    if (!row || row.approved !== true || typeof row.name !== "string" || !row.name.trim() ||
        typeof row.description !== "string" || !row.description.trim() || typeof row.url !== "string") continue;
    const url = URL.parse(row.url);
    if (!url || url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
        url.port || !url.hostname.includes(".") || links.has(url.href)) continue;
    links.add(url.href);
    const logo = row.logoApproved === true && typeof row.logo === "string" &&
      /^\/media\/partners\/[a-z0-9_-]+\.(?:avif|webp|png|jpe?g)$/.test(row.logo) &&
      exists(join(process.cwd(), "public", row.logo)) ? row.logo : undefined;
    partners.push({ name: row.name.trim(), description: row.description.trim(), href: url.href, logo,
      ...(row.quoteLink === true ? { quoteLink: true as const } : {}),
      ...(row.reciprocal === true ? { reciprocal: true as const } : {}),
    });
  }
  return partners;
}
