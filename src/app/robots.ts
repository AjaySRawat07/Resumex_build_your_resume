import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/architecture",
          "/templates",
          "/ats-checker",
          "/onboarding",
          "/pricing",
        ],
        disallow: ["/dashboard", "/resume", "/auth-sync", "/api", "/design"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
