import type { NextConfig } from "next";

const privateFiles = [
  "./inventory/**", "./reports/**", "./test-results/**", "./playwright-report/**", "./.lighthouseci/**",
  "./.env*", "./*.sqlite*", "./*.db*", "./*.pem", "./*.key",
];

const config: NextConfig = {
  outputFileTracingExcludes: { "/*": privateFiles, "next-server": privateFiles },
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  images: { localPatterns: [{ pathname: "/wp-content/**" }, { pathname: "/media/**" }] },
  devIndicators: false,
  async headers() {
    const privateRoutes = ["/admin/:path*", "/api/admin/:path*"].map(source => ({
      source, headers: [
        { key: "X-Robots-Tag", value: "noindex" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    }));
    if (process.env.SITE_ENV === "production") return privateRoutes;
    return [...privateRoutes, {
      source: "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }];
  },
};

export default config;
