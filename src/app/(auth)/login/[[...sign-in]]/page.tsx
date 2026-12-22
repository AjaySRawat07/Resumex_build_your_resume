import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { AuthScreen, AuthSkeleton } from "../../AuthScreen";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to save and tailor your resumes.",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const { expired } = await searchParams;
  return (
    <AuthScreen expired={expired === "1"}>
      <SignIn
        fallback={<AuthSkeleton />}
        path="/login"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/dashboard"
      />
    </AuthScreen>
  );
}
