import type { ResumeData } from "@/types/resume";

export interface SectionFormBaseProps {
  mode: "cloud" | "guest";
  data: ResumeData;
  targetRole: string;
  jobDescription: string;
  onChange: (next: ResumeData) => void;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function moveItem<T>(arr: T[], idx: number, dir: -1 | 1): T[] {
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  const [removed] = copy.splice(idx, 1);
  copy.splice(target, 0, removed);
  return copy;
}
