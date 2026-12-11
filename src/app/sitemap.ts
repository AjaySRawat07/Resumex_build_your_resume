import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getAppBaseUrl();
  const now = new Date();

  const routes: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "/architecture", priority: 0.9, changeFrequency: "monthly" },
    { path: "/templates", priority: 0.9, changeFrequency: "weekly" },
    { path: "/ats-checker", priority: 0.9, changeFrequency: "weekly" },
    { path: "/onboarding", priority: 0.85, changeFrequency: "weekly" },
    { path: "/pricing", priority: 0.6, changeFrequency: "monthly" },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
