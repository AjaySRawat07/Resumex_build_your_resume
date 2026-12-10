import { ALL_RESUME_SECTIONS, type ResumeSectionKey } from "@/types/resume";

/**
 * Pure immutable array reorder by index. Returns the original array reference
 * if indices are equal or out of bounds.
 */
export function reorderByIndex<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items as T[];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

/**
 * Pure immutable array reorder by item ID (used by dnd-kit `onDragEnd`).
 */
export function reorderByIds<T>(
  items: readonly T[],
  getId: (item: T) => string,
  activeId: string,
  overId: string
): T[] {
  if (activeId === overId) return items as T[];
  const oldIndex = items.findIndex((item) => getId(item) === activeId);
  const newIndex = items.findIndex((item) => getId(item) === overId);
  return reorderByIndex(items, oldIndex, newIndex);
}

/**
 * Ensures every canonical ResumeSectionKey appears exactly once while
 * preserving the user's preferred order.
 */
export function normalizeSectionOrder(
  order: readonly ResumeSectionKey[] | undefined
): ResumeSectionKey[] {
  const seen = new Set<ResumeSectionKey>();
  const normalized: ResumeSectionKey[] = [];

  for (const key of order ?? []) {
    if (ALL_RESUME_SECTIONS.includes(key) && !seen.has(key)) {
      seen.add(key);
      normalized.push(key);
    }
  }
  for (const key of ALL_RESUME_SECTIONS) {
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(key);
    }
  }
  return normalized;
}
