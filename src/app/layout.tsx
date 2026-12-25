import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { JetBrains_Mono, Lora, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import { shouldMountClerkProvider } from "@/lib/clerk-config";
import { getAppBaseUrl } from "@/lib/seo";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  preload: false,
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
  preload: false,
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
    colorPrimary: "var(--primary)",
    colorPrimaryForeground: "var(--primary-foreground)",
    colorForeground: "var(--ink)",
    colorMutedForeground: "var(--ink-muted)",
    colorBackground: "var(--surface)",
    colorInput: "var(--surface)",
    colorInputForeground: "var(--ink)",
    colorMuted: "var(--surface-subtle)",
    colorDanger: "var(--danger)",
    colorNeutral: "var(--ink)",
    borderRadius: "0.75rem",
    fontFamily: "var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    rootBox: "studio max-w-full",
    cardBox: "max-w-full rounded-3xl border border-hairline shadow-e2",
    card: "max-sm:px-5!",
    userButtonTrigger: "min-h-11 min-w-11 justify-center",
    avatarBox: "size-9",
    userButtonPopoverCard: "studio max-w-[94vw] border border-hairline shadow-e3",
    formButtonPrimary: "min-h-12 rounded-xl font-bold",
    formFieldInput: "min-h-12 rounded-xl text-base",
    socialButtonsBlockButton: "min-h-11 rounded-xl font-semibold",
    headerTitle: "font-sans text-xl! font-bold tracking-tight",
    footerActionLink: "font-bold",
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
      localization={{
        signIn: {
          start: { title: "Sign in to Resumix", subtitle: "Access your saved resumes." },
        },
        signUp: {
          start: { title: "Create your account", subtitle: "Save and tailor your resumes." },
        },
      }}
      signInUrl="/login"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
    >
      {content}
    </ClerkProvider>
  );
}
