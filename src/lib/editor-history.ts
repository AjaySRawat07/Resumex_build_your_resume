export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  lastPushAt: number;
}

export interface PushHistoryOptions {
  /** Maximum undo snapshots retained (default: 50). */
  maxEntries?: number;
  /**
   * Rapid consecutive edits within this window (ms) coalesce into the current
   * checkpoint so pressing Undo reverts a typed burst instead of one keystroke.
   */
  coalesceMs?: number;
  /** Current timestamp in ms (injectable for deterministic tests). */
  now?: number;
  /** Force a brand-new undo entry regardless of `coalesceMs`. */
  forceNewEntry?: boolean;
}

export const DEFAULT_MAX_HISTORY = 50;
export const DEFAULT_COALESCE_MS = 650;

export function createHistoryState<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
    lastPushAt: 0,
  };
}

function isSameSnapshot<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  options: PushHistoryOptions = {}
): HistoryState<T> {
  if (isSameSnapshot(state.present, next)) {
    return state;
  }

  const maxEntries = options.maxEntries ?? DEFAULT_MAX_HISTORY;
  const coalesceMs = options.coalesceMs ?? DEFAULT_COALESCE_MS;
  const now = options.now ?? Date.now();
  const forceNewEntry = options.forceNewEntry ?? false;

  const shouldCoalesce =
    !forceNewEntry &&
    state.past.length > 0 &&
    state.lastPushAt > 0 &&
    now - state.lastPushAt <= coalesceMs;

  if (shouldCoalesce) {
    return {
      past: state.past,
      present: next,
      future: [],
      lastPushAt: now,
    };
  }

  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > maxEntries
      ? nextPast.slice(nextPast.length - maxEntries)
      : nextPast;

  return {
    past: trimmedPast,
    present: next,
    future: [],
    lastPushAt: now,
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;

  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);

  return {
    past: nextPast,
    present: previous,
    future: [state.present, ...state.future],
    lastPushAt: 0,
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;

  const [next, ...remainingFuture] = state.future;

  return {
    past: [...state.past, state.present],
    present: next,
    future: remainingFuture,
    lastPushAt: 0,
  };
}

export function resetHistory<T>(next: T): HistoryState<T> {
  return createHistoryState(next);
}

export function canUndoHistory<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedoHistory<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}
