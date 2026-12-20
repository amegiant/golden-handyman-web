import { NextResponse, type NextRequest } from "next/server";
import { legacyTarget } from "@/lib/legacy";

export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const { pathname } = request.nextUrl;
  if (pathname === "/api" || pathname.startsWith("/api/")) return;
  const canonical = new URL(request.url);
  if (pathname.endsWith("/") && /\.(?:xml|txt|php)\/$/.test(pathname)) {
    canonical.pathname = pathname.slice(0, -1);
  } else if (!pathname.endsWith("/") && !pathname.includes(".")) {
    canonical.pathname = pathname + "/";
  }
  // Resolve the old rule first so /feed goes straight to /blog/.
  const target = legacyTarget(canonical);
  if (target === undefined) {
    if (canonical.pathname !== pathname) return NextResponse.redirect(canonical, 301);
    return;
  }
  if (target === null) return new Response(null, {
    status: 410, headers: { "X-Robots-Tag": "noindex" },
  });
  return NextResponse.redirect(new URL(target, request.url), 301);
}

export const config = {
  matcher: ["/((?!api/|_next/|media/|wp-content/).*)"],
};
