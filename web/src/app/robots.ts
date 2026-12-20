import type { MetadataRoute } from "next";
import { business } from "@/config/business";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: ["*", "GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Google-Extended", "Bingbot"],
      allow: "/", disallow: ["/api/", "/admin/"],
    }],
    sitemap: business.origin + "/sitemap_index.xml",
  };
}
