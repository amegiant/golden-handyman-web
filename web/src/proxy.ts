import { NextResponse, type NextRequest } from "next/server";
import { legacyTarget } from "@/lib/legacy";

export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const { pathname } = request.nextUrl;
  if (pathname === "/api" || pathname.startsWith("/api/")) return;
  if (!pathname.endsWith("/") && !pathname.includes(".")) {
    const canonical = new URL(request.url);
    canonical.pathname = pathname + "/";
    return NextResponse.redirect(canonical, 308);
  }
  const target = legacyTarget(request.nextUrl);
  if (target === undefined) return;
  if (target === null) return new Response(null, {
    status: 410, headers: { "X-Robots-Tag": "noindex" },
  });
  return NextResponse.redirect(new URL(target, request.url), 301);
}

export const config = {
  matcher: ["/((?!api/|_next/|media/|wp-content/).*)"],
};
