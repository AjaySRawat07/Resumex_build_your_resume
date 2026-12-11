import type { Metadata } from "next";

const DEFAULT_APP_URL = "https://resumix.app";

function parseOrigin(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(candidate).origin;
  } catch {
    return null;
  }
}

export function getAppBaseUrl(): string {
  return (
    parseOrigin(process.env.NEXT_PUBLIC_APP_URL) ??
    parseOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    parseOrigin(process.env.VERCEL_URL) ??
    DEFAULT_APP_URL
  );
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
