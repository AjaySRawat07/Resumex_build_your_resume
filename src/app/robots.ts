import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/templates", "/ats-checker", "/onboarding"],
        disallow: ["/dashboard", "/resume", "/auth-sync", "/api"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
