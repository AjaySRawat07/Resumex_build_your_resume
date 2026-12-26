import "server-only";

import type { InlineImagePart } from "./provider";

export const MAX_SNAPSHOT_BYTES = 3 * 1024 * 1024; // 3 MB (well under Vercel 4.5 MB limit)
export const MAX_SNAPSHOT_DIMENSION = 4096;
export const MAX_SNAPSHOT_PIXELS = 12_000_000;
export const MAX_BATCH_SNAPSHOTS = 5;

const BATCH_TTL_MS = 30 * 60 * 1000;

export interface ValidatedSnapshotImage {
  mimeType: InlineImagePart["mimeType"];
  width: number;
  height: number;
  base64: string;
}

export type ImageValidationResult =
  | { ok: true; image: ValidatedSnapshotImage }
  | {
      ok: false;
      code:
        | "IMAGE_TOO_LARGE"
        | "IMAGE_UNSUPPORTED"
        | "IMAGE_UNREADABLE"
        | "IMAGE_DIMENSIONS_EXCEEDED";
      error: string;
    };

function parsePngDimensions(
  buf: Buffer
): { width: number; height: number } | null {
  if (buf.byteLength < 24) return null;
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47 ||
    buf[4] !== 0x0d ||
    buf[5] !== 0x0a ||
    buf[6] !== 0x1a ||
    buf[7] !== 0x0a
  ) {
    return null;
  }
  if (buf.subarray(12, 16).toString("ascii") !== "IHDR") return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height } : null;
}

function parseJpegDimensions(
  buf: Buffer
): { width: number; height: number } | null {
  if (buf.byteLength < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 4 < buf.byteLength) {
    if (buf[offset] !== 0xff) return null;
    while (offset < buf.byteLength && buf[offset] === 0xff) offset++;
    if (offset >= buf.byteLength) return null;
    const marker = buf[offset]!;
    offset++;
    // Standalone markers without length
    if (
      marker === 0xd8 ||
      marker === 0xd9 ||
      marker === 0x01 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      continue;
    }
    if (offset + 2 > buf.byteLength) return null;
    const segmentLength = buf.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buf.byteLength) {
      return null;
    }
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      if (offset + 7 > buf.byteLength) return null;
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += segmentLength;
  }
  return null;
}

function parseWebpDimensions(
  buf: Buffer
): { width: number; height: number } | null {
  if (buf.byteLength < 30) return null;
  if (
    buf.subarray(0, 4).toString("ascii") !== "RIFF" ||
    buf.subarray(8, 12).toString("ascii") !== "WEBP"
  ) {
    return null;
  }
  const chunk = buf.subarray(12, 16).toString("ascii");
  if (chunk === "VP8X" && buf.byteLength >= 30) {
    const width = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16));
    const height = 1 + (buf[27]! | (buf[28]! << 8) | (buf[29]! << 16));
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (chunk === "VP8 " && buf.byteLength >= 30) {
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null;
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (chunk === "VP8L" && buf.byteLength >= 25) {
    if (buf[20] !== 0x2f) return null;
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return width > 0 && height > 0 ? { width, height } : null;
  }
  return null;
}

/**
 * Validates screenshot magic bytes, file size cap, format, and decoded pixel
 * dimensions strictly on the server before sending to any vision model.
 */
export function validateSnapshotImage(buffer: Buffer): ImageValidationResult {
  if (buffer.byteLength === 0) {
    return {
      ok: false,
      code: "IMAGE_UNREADABLE",
      error: "This screenshot file is empty. Choose a PNG, JPEG, or WebP image.",
    };
  }
  if (buffer.byteLength > MAX_SNAPSHOT_BYTES) {
    return {
      ok: false,
      code: "IMAGE_TOO_LARGE",
      error: "Keep each screenshot at 3 MB or smaller.",
    };
  }

  let mimeType: InlineImagePart["mimeType"] | null = null;
  let dims: { width: number; height: number } | null = null;

  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    mimeType = "image/png";
    dims = parsePngDimensions(buffer);
  } else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    mimeType = "image/jpeg";
    dims = parseJpegDimensions(buffer);
  } else if (
    buffer.byteLength >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    mimeType = "image/webp";
    dims = parseWebpDimensions(buffer);
  }

  if (!mimeType) {
    return {
      ok: false,
      code: "IMAGE_UNSUPPORTED",
      error: "Upload a valid PNG, JPEG, or WebP screenshot.",
    };
  }

  if (!dims) {
    return {
      ok: false,
      code: "IMAGE_UNREADABLE",
      error: "Could not read this image's headers. Export or take a fresh screenshot.",
    };
  }

  if (
    dims.width > MAX_SNAPSHOT_DIMENSION ||
    dims.height > MAX_SNAPSHOT_DIMENSION ||
    dims.width * dims.height > MAX_SNAPSHOT_PIXELS
  ) {
    return {
      ok: false,
      code: "IMAGE_DIMENSIONS_EXCEEDED",
      error: "Image dimensions are too large. Crop or resize the screenshot and try again.",
    };
  }

  return {
    ok: true,
    image: {
      mimeType,
      width: dims.width,
      height: dims.height,
      base64: buffer.toString("base64"),
    },
  };
}

interface SnapshotBatchState {
  sourceIds: Set<string>;
  expiresAt: number;
}

const globalBatchState = globalThis as typeof globalThis & {
  resumixSnapshotBatches?: Map<string, SnapshotBatchState>;
};

const batchMap =
  globalBatchState.resumixSnapshotBatches ??
  new Map<string, SnapshotBatchState>();
if (!globalBatchState.resumixSnapshotBatches) {
  globalBatchState.resumixSnapshotBatches = batchMap;
}

/**
 * Reserves one quota allowance for a bounded batch of up to 5 screenshots per
 * review session, allowing idempotent retries of the same sourceId without
 * burning extra quota.
 */
export function checkSnapshotBatchAllowance(params: {
  userId: string;
  batchId: string;
  sourceId: string;
  now?: number;
}): {
  allowed: boolean;
  needsQuotaCharge: boolean;
  error?: string;
} {
  const now = params.now ?? Date.now();
  for (const [key, state] of batchMap.entries()) {
    if (state.expiresAt <= now) batchMap.delete(key);
  }
  const key = `${params.userId}:${params.batchId}`;
  const existing = batchMap.get(key);
  if (!existing) {
    return { allowed: true, needsQuotaCharge: true };
  }
  if (existing.sourceIds.has(params.sourceId)) {
    return { allowed: true, needsQuotaCharge: false };
  }
  if (existing.sourceIds.size >= MAX_BATCH_SNAPSHOTS) {
    return {
      allowed: false,
      needsQuotaCharge: false,
      error: `Up to ${MAX_BATCH_SNAPSHOTS} screenshots are allowed per snapshot batch.`,
    };
  }
  return { allowed: true, needsQuotaCharge: false };
}

export function recordSnapshotBatchSource(params: {
  userId: string;
  batchId: string;
  sourceId: string;
  now?: number;
}) {
  const now = params.now ?? Date.now();
  const key = `${params.userId}:${params.batchId}`;
  const existing = batchMap.get(key);
  if (existing) {
    existing.sourceIds.add(params.sourceId);
    existing.expiresAt = now + BATCH_TTL_MS;
  } else {
    batchMap.set(key, {
      sourceIds: new Set([params.sourceId]),
      expiresAt: now + BATCH_TTL_MS,
    });
  }
}

export function resetSnapshotBatchesForTest() {
  batchMap.clear();
}
