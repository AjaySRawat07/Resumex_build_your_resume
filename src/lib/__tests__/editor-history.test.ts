import {
  canRedoHistory,
  canUndoHistory,
  createHistoryState,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
} from "@/lib/editor-history";

describe("editor-history", () => {
  it("pushes distinct checkpoints, supports undo/redo, and clears redo stack on new edit", () => {
    let state = createHistoryState({ title: "Draft 1", count: 1 });
    expect(canUndoHistory(state)).toBe(false);
    expect(canRedoHistory(state)).toBe(false);

    state = pushHistory(state, { title: "Draft 2", count: 2 }, { now: 1000 });
    state = pushHistory(state, { title: "Draft 3", count: 3 }, { now: 2500 });

    expect(state.present).toEqual({ title: "Draft 3", count: 3 });
    expect(state.past).toHaveLength(2);
    expect(canUndoHistory(state)).toBe(true);

    state = undoHistory(state);
    expect(state.present).toEqual({ title: "Draft 2", count: 2 });
    expect(canRedoHistory(state)).toBe(true);

    state = undoHistory(state);
    expect(state.present).toEqual({ title: "Draft 1", count: 1 });
    expect(canUndoHistory(state)).toBe(false);

    state = redoHistory(state);
    expect(state.present).toEqual({ title: "Draft 2", count: 2 });

    // Branching with a fresh edit must clear redo future
    state = pushHistory(state, { title: "Draft 2B", count: 9 }, { now: 5000 });
    expect(canRedoHistory(state)).toBe(false);
    expect(state.present).toEqual({ title: "Draft 2B", count: 9 });
  });

  it("coalesces rapid typing within coalesceMs unless forceNewEntry is true", () => {
    let state = createHistoryState({ text: "" });
    state = pushHistory(state, { text: "H" }, { now: 1000, coalesceMs: 650 });
    state = pushHistory(state, { text: "He" }, { now: 1200, coalesceMs: 650 });
    state = pushHistory(state, { text: "Hel" }, { now: 1400, coalesceMs: 650 });

    // Single undo entry back to ""
    expect(state.past).toHaveLength(1);
    expect(state.present).toEqual({ text: "Hel" });

    // Forced discrete action creates a separate checkpoint immediately
    state = pushHistory(
      state,
      { text: "Hello World" },
      { now: 1450, coalesceMs: 650, forceNewEntry: true }
    );
    expect(state.past).toHaveLength(2);

    state = undoHistory(state);
    expect(state.present).toEqual({ text: "Hel" });
    state = undoHistory(state);
    expect(state.present).toEqual({ text: "" });
  });

  it("ignores no-op identical snapshots, caps maxEntries, and supports resetHistory", () => {
    let state = createHistoryState({ n: 0 });
    const same = pushHistory(state, { n: 0 }, { now: 1000 });
    expect(same).toBe(state);

    for (let i = 1; i <= 6; i += 1) {
      state = pushHistory(
        state,
        { n: i },
        { now: i * 1000, maxEntries: 3, forceNewEntry: true }
      );
    }

    expect(state.past).toHaveLength(3);
    expect(state.past.map((p) => p.n)).toEqual([3, 4, 5]);
    expect(state.present.n).toBe(6);

    const reset = resetHistory({ n: 99 });
    expect(reset.past).toEqual([]);
    expect(reset.future).toEqual([]);
    expect(reset.present.n).toBe(99);
  });
});
