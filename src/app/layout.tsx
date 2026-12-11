import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import {
  JetBrains_Mono,
  Lora,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import { shouldMountClerkProvider } from "@/lib/clerk-config";
import { getAppBaseUrl } from "@/lib/seo";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(getAppBaseUrl()),
  title: {
    default: "Resumix — AI Resume Builder & ATS Optimizer",
    template: "%s | Resumix",
  },
  description:
    "Build an ATS-ready resume in minutes with Resumix. AI-powered bullet rewriting, job description matching, and instant ATS scoring.",
  openGraph: {
    type: "website",
    siteName: "Resumix",
    title: "Resumix — AI Resume Builder & ATS Optimizer",
    description:
      "Build an ATS-ready resume in minutes with Resumix. AI-powered bullet rewriting, job description matching, and instant ATS scoring.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Resumix — AI Resume Builder & ATS Optimizer",
    description:
      "Build an ATS-ready resume in minutes with Resumix. AI-powered bullet rewriting, job description matching, and instant ATS scoring.",
  },
};

const clerkAppearance = {
  variables: {
    colorPrimary: "#1E40AF",
    borderRadius: "0.5rem",
    fontFamily: "var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    formButtonPrimary:
      "bg-ink hover:bg-ink/90 text-ink-invert shadow-e1 transition-colors",
    card: "shadow-e3 border border-hairline rounded-xl bg-surface",
    footerActionLink: "text-accent-ink hover:text-accent-ink-hover font-medium",
    headerTitle: "font-display font-semibold tracking-tight",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkMounted = shouldMountClerkProvider();

  const content = (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} ${lora.variable}`}
    >
      <body
        className={`${plusJakartaSans.className} min-h-screen bg-canvas font-sans text-ink antialiased`}
      >
        <AppProviders clerkMounted={clerkMounted}>{children}</AppProviders>
      </body>
    </html>
  );

  if (!clerkMounted) {
    return content;
  }

  return (
    <ClerkProvider
      appearance={clerkAppearance}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
    >
      {content}
    </ClerkProvider>
  );
}
