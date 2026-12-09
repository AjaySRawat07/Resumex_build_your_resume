import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Plus_Jakarta_Sans, JetBrains_Mono, Lora } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import { shouldMountClerkProvider } from "@/lib/clerk-config";
import { getAppBaseUrl } from "@/lib/seo";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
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
    colorPrimary: "#4F46E5",
    borderRadius: "0.75rem",
    fontFamily: "var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    formButtonPrimary:
      "bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-sm transition-colors",
    card: "shadow-[0_8px_30px_rgba(15,23,42,0.08)] border border-border rounded-xl",
    footerActionLink: "text-[#4F46E5] hover:text-[#4338CA] font-medium",
    headerTitle: "font-semibold tracking-tight",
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
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} ${lora.variable}`}
    >
      <body
        className={`${plusJakartaSans.className} min-h-screen bg-background font-sans text-foreground antialiased`}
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
