import { timingSafeEqual } from "node:crypto";
import { business } from "@/config/business";
import { bounded } from "../site-api";

type HeaderReader = Pick<Headers, "get">;

export function localAdmin() {
  return process.env.SITE_ADMIN_MODE === "fixture" && process.env.NODE_ENV === "development" &&
    process.env.SITE_ENV !== "production" && process.env.CRM_PUBLIC_READS === "fixture" &&
    !process.env.CRM_SITE_TOKEN && !process.env.SITE_ADMIN_GATE &&
    /^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(process.env.SITE_ADMIN_ORIGIN ?? "");
}

// The private edge must authenticate the owner, drop incoming identity
// headers and inject proof only into the owner's protected routes.
// Every server reader and writer checks this independently of the proxy.
export function owner(headers: HeaderReader, write = false) {
  const local = localAdmin();
  const origin = local ? process.env.SITE_ADMIN_ORIGIN : business.origin;
  if (!origin || !URL.canParse(origin) || headers.get("host") !== new URL(origin).host ||
      (write && (headers.get("origin") !== origin || headers.get("sec-fetch-site") !== "same-origin"))) return false;
  if (local) return true;
  if (process.env.SITE_ADMIN_MODE !== "enabled" || process.env.SITE_ENV !== "production") return false;
  const expected = Buffer.from(process.env.SITE_ADMIN_GATE ?? "");
  const proof = Buffer.from(headers.get("x-site-admin-gate") ?? "");
  return expected.length >= 32 && proof.length === expected.length && timingSafeEqual(expected, proof);
}

export function privateReply(status: number, body = "", location?: string) {
  const headers = new Headers({
    "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex",
  });
  if (location) headers.set("Location", location);
  return new Response(body, { status, headers });
}

export async function adminForm(request: Request, limit: number, multipart = false) {
  const type = request.headers.get("content-type") ?? "";
  if (!owner(request.headers, true)) return;
  if (multipart ? !/^multipart\/form-data;\s*boundary=/i.test(type) :
    type.split(";")[0]?.toLowerCase() !== "application/x-www-form-urlencoded") return;
  try {
    const bytes = await bounded(new Response(request.body, { headers: request.headers }), limit);
    if (bytes) return await new Response(new Uint8Array(bytes), { headers: { "Content-Type": type } }).formData();
  } catch {
    // Invalid body. Never display or log its contents.
  }
}
