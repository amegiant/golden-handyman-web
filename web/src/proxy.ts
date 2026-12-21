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
  if (target === 410) {
    const body = `<!doctype html><html lang="en"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Page removed | Tim Golden Hands</title></head>
      <body><main><h1>This page has been removed</h1>
      <p><a href="/services/">Browse current handyman services</a></p></main></body></html>`;
    return new NextResponse(request.method === "HEAD" ? null : body, {
      status: 410,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex",
        "Cache-Control": "private, no-store",
      },
    });
  }
  // A missing WordPress ID can be a query on the homepage. Letting it
  // through would return 200. Render the normal 404 without redirecting.
  if (target === null) return NextResponse.rewrite(new URL("/404/", request.url), {
    status: 404, headers: { "X-Robots-Tag": "noindex", "Cache-Control": "private, no-store" },
  });
  return NextResponse.redirect(new URL(target, request.url), 301);
}

export const config = {
  matcher: ["/((?!api/|_next/|media/|wp-content/).*)"],
};
