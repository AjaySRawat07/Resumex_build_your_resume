import { ImageResponse } from "next/og";
import { getPublicResumeBySlugAction } from "@/actions/resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Shared Public Resume on Resumix";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function PublicResumeOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let resume = null;
  try {
    resume = await getPublicResumeBySlugAction(slug);
  } catch {
    resume = null;
  }

  // Never leak private resume data or personal contact fields (phone/email/address)
  const fullName =
    resume?.content.personalInfo.fullName?.trim() || "Public Resume";
  const role =
    resume?.content.personalInfo.role?.trim() ||
    resume?.targetRole?.trim() ||
    "ATS-Ready Resume";
  const summarySnippet = resume?.content.summary?.trim()
    ? resume.content.summary.trim().slice(0, 140) +
      (resume.content.summary.trim().length > 140 ? "..." : "")
    : "View this clean A4 vector resume and download an ATS-safe PDF on Resumix.";

  const topSkills = resume
    ? resume.content.skills
        .flatMap((group) => group.items)
        .filter(Boolean)
        .slice(0, 6)
    : ["Vector PDF", "ATS-Ready", "Resumix"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F6F4EF",
          color: "#121417",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "#121417",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
                fontWeight: 800,
              }}
            >
              R
            </div>
            <span style={{ fontSize: "26px", fontWeight: 700 }}>Resumix</span>
          </div>

          <div
            style={{
              padding: "8px 16px",
              borderRadius: "999px",
              border: "1px solid #D9D3C7",
              backgroundColor: "#FFFFFF",
              fontSize: "18px",
              fontWeight: 600,
              color: "#1E40AF",
            }}
          >
            Public Recruiter Link
          </div>
        </div>

        {/* Candidate Identity Card (no personal phone/email/address exposed) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E4E0D8",
            borderRadius: "18px",
            padding: "40px 44px",
            boxShadow: "0 16px 38px rgba(18, 20, 23, 0.08)",
          }}
        >
          <div
            style={{
              fontSize: "54px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.025em",
            }}
          >
            {fullName}
          </div>
          <div
            style={{
              fontSize: "28px",
              fontWeight: 600,
              color: "#1E40AF",
            }}
          >
            {role}
          </div>
          <div
            style={{
              fontSize: "21px",
              lineHeight: 1.45,
              color: "#4E5561",
            }}
          >
            {summarySnippet}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginTop: "6px",
            }}
          >
            {topSkills.map((skill) => (
              <div
                key={skill}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  backgroundColor: "#EFF4FF",
                  border: "1px solid #BFDBFE",
                  color: "#1E40AF",
                  fontSize: "17px",
                  fontWeight: 600,
                }}
              >
                {skill}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "18px",
            color: "#4E5561",
            fontWeight: 600,
          }}
        >
          <span>Clean A4 layout · Selectable vector PDF download</span>
          <span style={{ color: "#047857" }}>Powered by Resumix</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
