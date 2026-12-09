import type { CSSProperties } from "react";
import type { ResumeData, ResumeSectionKey } from "@/types/resume";
import type { TemplatePalette } from "../types";

export function getInitials(fullName?: string): string {
  const parts = (fullName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "RS";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function getFontStyle(
  typography: "sans" | "serif" | "mono"
): CSSProperties {
  if (typography === "serif") {
    return { fontFamily: "var(--font-lora), Georgia, serif" };
  }
  if (typography === "mono") {
    return {
      fontFamily: "var(--font-plus-jakarta), system-ui, sans-serif",
    };
  }
  return { fontFamily: "var(--font-plus-jakarta), system-ui, sans-serif" };
}

export function collectContacts(data: ResumeData): string[] {
  const { personalInfo } = data;
  return [
    personalInfo.email,
    personalInfo.phone,
    personalInfo.location,
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.portfolio,
  ]
    .map((s) => (s ?? "").trim())
    .filter(Boolean);
}

export function orderSections(
  sectionOrder: ResumeSectionKey[],
  priority: ResumeSectionKey[] = []
): ResumeSectionKey[] {
  const base: ResumeSectionKey[] =
    sectionOrder.length > 0
      ? sectionOrder
      : ["summary", "experience", "projects", "education", "skills"];

  if (priority.length === 0) return base;
  return [
    ...priority,
    ...base.filter((item) => !priority.includes(item)),
  ];
}

export function ProfileAvatar({
  avatarUrl,
  fullName,
  palette,
  size = 76,
  square = false,
  className = "",
}: {
  avatarUrl?: string;
  fullName?: string;
  palette: TemplatePalette;
  size?: number;
  square?: boolean;
  className?: string;
}) {
  const initials = getInitials(fullName);
  const radius = square ? "12px" : "9999px";

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={fullName || "Candidate portrait"}
        className={`shrink-0 object-cover ${className}`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: radius,
          border: `2px solid ${palette.secondary}`,
        }}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-bold tracking-tight ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: radius,
        backgroundColor: palette.secondary,
        color: palette.primary,
        border: `2px solid ${palette.primary}30`,
        fontSize: `${Math.round(size * 0.34)}px`,
      }}
    >
      {initials}
    </div>
  );
}

export function SkillProficiencyBar({
  label,
  percent,
  color,
  trackColor = "#E2E8F0",
  textColor = "#334155",
}: {
  label: string;
  percent: number;
  color: string;
  trackColor?: string;
  textColor?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10.5px] font-semibold">
        <span style={{ color: textColor }}>{label}</span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: trackColor }}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${percent}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
