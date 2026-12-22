import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import { AuthScreen, AuthSkeleton } from "../../AuthScreen";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free account to save your resumes and tailor them for different jobs.",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  return (
    <AuthScreen signup>
      <SignUp
        fallback={<AuthSkeleton signup />}
        path="/sign-up"
        routing="path"
        signInUrl="/login"
        fallbackRedirectUrl="/dashboard"
      />
    </AuthScreen>
  );
}
