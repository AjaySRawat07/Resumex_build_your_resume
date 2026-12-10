import type { EditorTabMode } from "@/components/editor/types";
import type { ResumeData } from "@/types/resume";

export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  page: number;
}

export interface XrayWarning {
  id: string;
  severity: "error" | "warn";
  category:
    | "mixed_columns"
    | "missing_contact"
    | "garbled_symbols"
    | "small_text";
  title: string;
  detail: string;
  targetTab: EditorTabMode;
  actionLabel: string;
}

export interface AtsXrayReport {
  passed: boolean;
  extractedText: string;
  pageCount: number;
  charCount: number;
  minFontSize: number | null;
  columnJumpCount: number;
  warnings: XrayWarning[];
}

const GARBLED_CHAR_RE = /[\uFFFD\uE000-\uF8FF]/;
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function normalizeForLookup(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

interface LogicalLine {
  page: number;
  y: number;
  startX: number;
  text: string;
}

/**
 * Reconstructs plain text in raw PDF extraction order and inspects for:
 * 1. Mixed or multi-column reading order jumps (`mixed_columns`)
 * 2. Missing essential contact fields (`missing_contact`)
 * 3. Garbled Unicode / PUA icon glyphs (`garbled_symbols`)
 * 4. Sub-7.8pt text (`small_text`)
 */
export function analyzeExtractedPdfItems(
  items: readonly PdfTextItem[],
  data: ResumeData,
  pageCount: number
): AtsXrayReport {
  const nonEmpty = items.filter((item) => item.str.trim().length > 0);
  const warnings: XrayWarning[] = [];

  // Group raw PDF text fragments into logical visual lines in stream order
  const lines: LogicalLine[] = [];
  let currentLineText = "";
  let currentStartX = 0;
  let currentY = 0;
  let currentPage = 1;
  let prevItem: PdfTextItem | null = null;

  for (const item of items) {
    const cleanStr = item.str;
    if (!cleanStr) continue;

    if (!prevItem) {
      currentLineText = cleanStr;
      currentStartX = item.x;
      currentY = item.y;
      currentPage = item.page;
    } else if (
      item.page !== prevItem.page ||
      Math.abs(item.y - prevItem.y) > 3.5
    ) {
      if (currentLineText.trim()) {
        lines.push({
          page: currentPage,
          y: currentY,
          startX: currentStartX,
          text: currentLineText.trim(),
        });
      }
      currentLineText = cleanStr;
      currentStartX = item.x;
      currentY = item.y;
      currentPage = item.page;
    } else {
      const gap = item.x - (prevItem.x + prevItem.width);
      currentLineText +=
        gap > 2 && !currentLineText.endsWith(" ") ? ` ${cleanStr}` : cleanStr;
      if (item.x < currentStartX && item.str.trim()) {
        currentStartX = item.x;
      }
    }
    prevItem = item;
  }
  if (currentLineText.trim()) {
    lines.push({
      page: currentPage,
      y: currentY,
      startX: currentStartX,
      text: currentLineText.trim(),
    });
  }

  const extractedText = lines.map((l) => l.text).join("\n").trim();
  const charCount = extractedText.length;

  // 1. Multi-column jump & interleaving analysis across logical lines
  let columnJumpCount = 0;
  let interleavedJumpCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const prev = lines[i - 1];
    const curr = lines[i];
    if (curr.page !== prev.page) continue;

    const deltaY = curr.y - prev.y;
    const xDiff = Math.abs(curr.startX - prev.startX);

    // Significant upward reset (> 100pt) across distinct horizontal column anchors
    if (deltaY > 100 && xDiff > 80) {
      columnJumpCount += 1;
    } else if (
      deltaY > 8 &&
      deltaY <= 100 &&
      xDiff > 110 &&
      prev.startX > 160 &&
      curr.startX < 120
    ) {
      interleavedJumpCount += 1;
    }
  }

  if (interleavedJumpCount >= 3) {
    warnings.push({
      id: "warn-mixed-columns-interleaved",
      severity: "error",
      category: "mixed_columns",
      title: "Mixed left/right column interleaving detected",
      detail:
        "Adjacent text blocks jump back and forth horizontally between columns, which can merge unrelated sections in plain-text extractors. Switch to a single-column template for clean linear order.",
      targetTab: "design",
      actionLabel: "Switch layout",
    });
  } else if (columnJumpCount >= 1) {
    warnings.push({
      id: "warn-split-column-order",
      severity: "warn",
      category: "mixed_columns",
      title: "Two-column reading order split",
      detail: `Plain-text extraction reads one vertical column completely and then jumps up ${columnJumpCount} time(s) to the next column. Use a 1-column template if you prefer strict top-to-bottom linear extraction.`,
      targetTab: "design",
      actionLabel: "Adjust layout",
    });
  }

  // 2. Missing contact details check
  const normalizedExtracted = normalizeForLookup(extractedText);
  const missingContacts: string[] = [];
  const fullName = data.personalInfo.fullName.trim();
  const email = data.personalInfo.email.trim();
  const phone = data.personalInfo.phone.trim();
  const location = data.personalInfo.location.trim();

  if (!fullName) {
    missingContacts.push("Full name (not set)");
  } else if (!normalizedExtracted.includes(normalizeForLookup(fullName))) {
    missingContacts.push("Full name");
  }

  if (!email) {
    missingContacts.push("Email (not set)");
  } else if (!normalizedExtracted.includes(normalizeForLookup(email))) {
    missingContacts.push("Email");
  }

  if (phone) {
    const digitsOnly = phone.replace(/\D+/g, "");
    const extractedDigits = extractedText.replace(/\D+/g, "");
    if (digitsOnly.length >= 6 && !extractedDigits.includes(digitsOnly)) {
      missingContacts.push("Phone");
    }
  } else if (
    location &&
    !normalizedExtracted.includes(normalizeForLookup(location))
  ) {
    missingContacts.push("Location");
  }

  if (missingContacts.length > 0) {
    warnings.push({
      id: "warn-missing-contact",
      severity: "error",
      category: "missing_contact",
      title: "Missing or unreadable contact details",
      detail: `Could not verify in extracted PDF text: ${missingContacts.join(", ")}. Complete these in Profile so recruiters can reach you.`,
      targetTab: "profile",
      actionLabel: "Fix in Profile",
    });
  }

  // 3. Garbled symbols / private-use icon fonts check
  const garbledSamples = nonEmpty
    .filter(
      (item) => GARBLED_CHAR_RE.test(item.str) || CONTROL_CHAR_RE.test(item.str)
    )
    .slice(0, 3)
    .map((item) => item.str.trim());

  if (garbledSamples.length > 0) {
    warnings.push({
      id: "warn-garbled-symbols",
      severity: "error",
      category: "garbled_symbols",
      title: "Unrecognized icon or symbol glyphs detected",
      detail:
        "Some PDF glyphs decoded to replacement or private-use characters, which standard text parsers drop or corrupt.",
      targetTab: "design",
      actionLabel: "Inspect template",
    });
  }

  // 4. Text too small check (< 7.8pt)
  let minFontSize: number | null = null;
  for (const item of nonEmpty) {
    if (item.fontSize > 0) {
      if (minFontSize === null || item.fontSize < minFontSize) {
        minFontSize = Number(item.fontSize.toFixed(1));
      }
    }
  }

  if (minFontSize !== null && minFontSize < 7.8) {
    warnings.push({
      id: "warn-small-text",
      severity: "warn",
      category: "small_text",
      title: `Small text detected (${minFontSize}pt)`,
      detail: `Smallest extracted text is ${minFontSize}pt (under 7.8pt). Increase Font size in Design & layout for cleaner parsing and readability.`,
      targetTab: "design",
      actionLabel: "Increase font size",
    });
  }

  return {
    passed: warnings.length === 0,
    extractedText,
    pageCount,
    charCount,
    minFontSize,
    columnJumpCount,
    warnings,
  };
}
