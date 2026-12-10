export interface WordDiffPart {
  type: "equal" | "removed" | "added";
  value: string;
}

function tokenizeWords(text: string): string[] {
  return text.trim() ? text.trim().split(/\s+/) : [];
}

/**
 * Pure LCS word-level diff returning merged equal/removed/added segments
 * suitable for inline before/after review of AI rewrites.
 */
export function computeWordDiff(before: string, after: string): WordDiffPart[] {
  const a = tokenizeWords(before);
  const b = tokenizeWords(after);

  if (a.length === 0 && b.length === 0) return [];
  if (a.length === 0) return [{ type: "added", value: b.join(" ") }];
  if (b.length === 0) return [{ type: "removed", value: a.join(" ") }];

  const m = a.length;
  const n = b.length;

  // Guard against extreme pathological inputs
  if (m * n > 250_000) {
    return [
      { type: "removed", value: a.join(" ") },
      { type: "added", value: b.join(" ") },
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const raw: WordDiffPart[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: "equal", value: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: "removed", value: a[i] });
      i += 1;
    } else {
      raw.push({ type: "added", value: b[j] });
      j += 1;
    }
  }

  while (i < m) {
    raw.push({ type: "removed", value: a[i] });
    i += 1;
  }

  while (j < n) {
    raw.push({ type: "added", value: b[j] });
    j += 1;
  }

  // Merge adjacent parts of the same diff type for clean DOM rendering
  const merged: WordDiffPart[] = [];
  for (const part of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === part.type) {
      prev.value = `${prev.value} ${part.value}`;
    } else {
      merged.push({ ...part });
    }
  }

  return merged;
}
