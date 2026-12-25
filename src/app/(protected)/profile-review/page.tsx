import type { Metadata } from "next";
import { getUserResumesAction } from "@/actions/resume";
import { ProfileReviewClient } from "@/components/profile-review/ProfileReviewClient";
import type { SavedResumeSummary } from "@/lib/profile-review";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile review",
  description:
    "Review and improve your LinkedIn or Naukri profile for your target role with reproducible rule-based checks and grounded edit suggestions.",
  robots: { index: false, follow: false },
};

export default async function ProfileReviewPage() {
  const result = await getUserResumesAction();
  const savedResumes: SavedResumeSummary[] = [];

  if (result.ok) {
    if (result.masterResume) {
      savedResumes.push({
        id: result.masterResume.id,
        title: result.masterResume.title,
        targetRole: result.masterResume.targetRole,
        isMaster: true,
        content: result.masterResume.content,
      });
    }
    for (const variant of result.variants) {
      savedResumes.push({
        id: variant.id,
        title: variant.title,
        targetRole: variant.targetRole,
        isMaster: false,
        content: variant.content,
      });
    }
  }

  return <ProfileReviewClient savedResumes={savedResumes} />;
}
