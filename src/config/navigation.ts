export interface NavLinkConfig {
  href: string;
  label: string;
  badge?: string;
}

export const PUBLIC_NAV_LINKS: NavLinkConfig[] = [
  { href: "/templates", label: "Templates" },
  { href: "/ats-checker", label: "AI ATS Check" },
  { href: "/architecture", label: "Architecture" },
  { href: "/pricing", label: "Pricing" },
];

export type SidebarIconKey =
  | "dashboard"
  | "templates"
  | "ats"
  | "cover-letters"
  | "editor"
  | "settings";

export interface SidebarNavItem {
  id: string;
  href: string;
  label: string;
  icon: SidebarIconKey;
}

export const DASHBOARD_SIDEBAR_ITEMS: SidebarNavItem[] = [
  { id: "dashboard", href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "templates", href: "/templates", label: "Templates", icon: "templates" },
  { id: "ats-checker", href: "/ats-checker", label: "ATS Checker", icon: "ats" },
  {
    id: "cover-letters",
    href: "/dashboard#variants",
    label: "Cover Letters",
    icon: "cover-letters",
  },
];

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

export interface ColorThemeSwatch {
  id: string;
  label: string;
  hex: string;
}

export const HERO_COLOR_THEMES: ColorThemeSwatch[] = [
  { id: "cobalt", label: "Editorial Cobalt", hex: "#1E40AF" },
  { id: "signal", label: "ATS Signal Green", hex: "#047857" },
  { id: "carbon", label: "Carbon Ink", hex: "#121417" },
  { id: "slate", label: "Slate Charcoal", hex: "#334155" },
];
