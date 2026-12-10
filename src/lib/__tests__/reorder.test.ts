import {
  normalizeSectionOrder,
  reorderByIds,
  reorderByIndex,
} from "@/lib/reorder";

describe("reorder helpers (DnD sections, jobs, bullets)", () => {
  it("reorders bullets immutably by index and ignores no-op/out-of-bounds moves", () => {
    const bullets = ["First", "Second", "Third"];
    const moved = reorderByIndex(bullets, 2, 0);
    expect(moved).toEqual(["Third", "First", "Second"]);
    expect(bullets).toEqual(["First", "Second", "Third"]);

    expect(reorderByIndex(bullets, 1, 1)).toBe(bullets);
    expect(reorderByIndex(bullets, -1, 2)).toBe(bullets);
    expect(reorderByIndex(bullets, 0, 9)).toBe(bullets);
  });

  it("reorders experience jobs cleanly by ID", () => {
    const jobs = [
      { id: "exp-1", role: "Lead" },
      { id: "exp-2", role: "Senior" },
      { id: "exp-3", role: "Engineer" },
    ];
    const next = reorderByIds(jobs, (j) => j.id, "exp-1", "exp-3");
    expect(next.map((j) => j.id)).toEqual(["exp-2", "exp-3", "exp-1"]);
    expect(jobs.map((j) => j.id)).toEqual(["exp-1", "exp-2", "exp-3"]);
  });

  it("normalizes sectionOrder preserving custom ordering and filling missing keys", () => {
    const partial = normalizeSectionOrder(["skills", "experience"]);
    expect(partial).toEqual([
      "skills",
      "experience",
      "summary",
      "projects",
      "education",
    ]);

    const reordered = reorderByIds(partial, (k) => k, "education", "summary");
    expect(reordered).toEqual([
      "skills",
      "experience",
      "education",
      "summary",
      "projects",
    ]);
  });
});
