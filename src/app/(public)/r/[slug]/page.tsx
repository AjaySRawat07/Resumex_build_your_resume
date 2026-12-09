import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicResumeBySlugAction } from "@/actions/resume";
import { PublicShareView } from "@/components/resume/PublicShareView";

export const dynamic = "force-dynamic";

const loadPublicResume = cache(async (slug: string) => {
  return getPublicResumeBySlugAction(slug);
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resume = await loadPublicResume(slug);

  if (!resume) {
    return {
      title: "Resume Not Found | Resumix",
      description: "This shared resume link is private or does not exist.",
    };
  }

  const fullName = resume.content.personalInfo.fullName || "Candidate";
  const role = resume.content.personalInfo.role || resume.targetRole || "Resume";
  const title = `${fullName} — ${role} | Resumix`;
  const description =
    resume.content.summary?.slice(0, 155) ||
    `View ${fullName}'s ATS-ready ${role} resume powered by Resumix.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
    },
  };
}

export default async function PublicResumePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resume = await loadPublicResume(slug);

  if (!resume) {
    notFound();
  }

  return <PublicShareView resume={resume} />;
}
