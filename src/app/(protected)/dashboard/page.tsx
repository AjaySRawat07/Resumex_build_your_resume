import type { Metadata } from "next";
import { getUserResumesAction } from "@/actions/resume";
import { DashboardHubClient } from "@/components/dashboard/DashboardHubClient";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Your Resume Hub",
  description:
    "Manage your Master Resume, tailor role-specific variants, generate AI cover letters, and share recruiter links.",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const result = await getUserResumesAction();

  if (!result.ok) {
    return (
      <DashboardHubClient
        initialMaster={null}
        initialVariants={[]}
        loadError={result.error}
      />
    );
  }

  return (
    <DashboardHubClient
      initialMaster={result.masterResume}
      initialVariants={result.variants}
    />
  );
}
