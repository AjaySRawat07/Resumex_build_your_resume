export interface NavLinkConfig {
  href: string;
  label: string;
  badge?: string;
}

export function publicNavLinks(signedIn: boolean): NavLinkConfig[] {
  return [
    { href: "/ats-checker", label: "Resume check" },
    { href: signedIn ? "/templates" : "/#templates", label: "Templates" },
    ...(signedIn
      ? [{ href: "/profile-review", label: "Profile review" }]
      : []),
  ];
}

export type EditorSectionId =
  | "profile"
  | "summary"
  | "experience"
  | "projects"
  | "skills"
  | "education";

export interface EditorSectionConfig {
  id: EditorSectionId;
  label: string;
}

export const EDITOR_SECTIONS: EditorSectionConfig[] = [
  { id: "profile", label: "Profile" },
  { id: "summary", label: "Summary" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
];
