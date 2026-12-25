import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: ["/dashboard", "/profile-review", "/resume", "/auth-sync", "/api", "/design", "/templates", "/pricing", "/onboarding", "/editor-preview", "/r/", "/ats-checker"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
