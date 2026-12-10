import { computeWordDiff } from "@/lib/word-diff";

describe("computeWordDiff", () => {
  it("computes merged word-level removed, equal, and added segments", () => {
    const parts = computeWordDiff(
      "Worked on React dashboards for users.",
      "Engineered accessible React dashboards for enterprise users."
    );

    expect(parts).toEqual([
      { type: "removed", value: "Worked on" },
      { type: "added", value: "Engineered accessible" },
      { type: "equal", value: "React dashboards for" },
      { type: "added", value: "enterprise" },
      { type: "equal", value: "users." },
    ]);
  });

  it("handles identical and empty strings cleanly", () => {
    expect(computeWordDiff("Same text", "Same text")).toEqual([
      { type: "equal", value: "Same text" },
    ]);
    expect(computeWordDiff("", "New text")).toEqual([
      { type: "added", value: "New text" },
    ]);
    expect(computeWordDiff("Old text", "")).toEqual([
      { type: "removed", value: "Old text" },
    ]);
    expect(computeWordDiff("", "")).toEqual([]);
  });
});
