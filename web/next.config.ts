import type { NextConfig } from "next";

const config: NextConfig = {
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    if (process.env.SITE_ENV === "production") return [];
    return [{
      source: "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }];
  },
};

export default config;
