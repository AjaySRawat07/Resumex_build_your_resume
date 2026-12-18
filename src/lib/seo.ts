import { appOrigin } from "./app-origin";
import type { Metadata } from "next";

const DEFAULT_APP_URL = "https://resumix.app";

export function getAppBaseUrl(): string {
  const configured = appOrigin();
  if (!configured) return DEFAULT_APP_URL;

  try {
    const parsed = new URL(configured);
    return parsed.origin;
  } catch {
    return DEFAULT_APP_URL;
  }
}

export function buildResumixMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const baseUrl = getAppBaseUrl();
  const canonicalUrl = `${baseUrl}${path === "/" ? "" : path}`;

  const defaultOgImage = {
    url: `${baseUrl}/opengraph-image`,
    width: 1200,
    height: 630,
    alt: "Resumix — AI Resume Builder & ATS Optimizer",
  };

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      siteName: "Resumix",
      url: canonicalUrl,
      title,
      description,
      images: [defaultOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultOgImage.url],
    },
  };
}
