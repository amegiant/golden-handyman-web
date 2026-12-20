import { NextResponse, type NextRequest } from "next/server";
import { legacyTarget } from "@/lib/legacy";

export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const target = legacyTarget(request.nextUrl);
  if (target === undefined) return;
  if (target === null) return new Response(null, {
    status: 410, headers: { "X-Robots-Tag": "noindex" },
  });
  return NextResponse.redirect(new URL(target, request.url), 301);
}

export const config = {
  matcher: ["/", "/index.php", "/feed/:path*", "/comments/:path*", "/page/:path*", "/blog/page/:path*",
    "/category/:category/feed", "/:year/:month/:day/:slug/feed", "/sitemap.xml", "/wp-sitemap.xml",
    "/wp-commentsrss2.php", "/wp-rss2.php"],
};
