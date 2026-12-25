import { test } from "./session";
import { expect } from "@playwright/test";

for (const width of [360, 1280]) {
  test(`50k paste scrolls inside both fields at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ats-checker");
    await page.getByRole("button", { name: "Paste text" }).click();
    await page.getByRole("button", { name: /Add job description/ }).click();
    for (const label of ["Paste resume text", "Paste target job description"]) {
      const field = page.getByLabel(label, { exact: true });
      const measure = () =>
        field.evaluate((el) => [
          el.clientHeight,
          document.documentElement.scrollHeight,
          el.clientWidth,
        ]);
      const before = await measure();
      await field.focus();
      await page.keyboard.insertText("a".repeat(50_000));
      await expect(field).toHaveValue(/^a{50000}$/);
      expect(await measure()).toEqual(before);
      expect(
        await field.evaluate(
          (el) =>
            el.scrollHeight > el.clientHeight &&
            el.scrollWidth <= el.clientWidth &&
            getComputedStyle(el).overflowY === "auto"
        )
      ).toBe(true);
      await expect(page.getByText("50,000 / 50,000").last()).toBeVisible();
    }
  });
}

import { readFileSync } from "node:fs";
import { decorated, empty, linkedin, longJob, resume, short } from "./fixtures/jobs";

test.describe("Authentication", () => {
  test.use({ signedIn: false });
  test("protected APIs deny anonymous requests and private routes redirect to login", async ({
    request,
    page,
  }) => {
    for (const name of ["usage", "stream", "copilot"]) {
      const response = await request.fetch("/api/ai/" + name, {
        method: name === "usage" ? "GET" : "POST",
        maxRedirects: 0,
      });
      expect(response.status()).toBe(401);
    }

    await page.goto("/dashboard?from=landing");
    await expect(page).toHaveURL(/\/login\?redirect_url=%2Fdashboard%3Ffrom%3Dlanding/);
  });

  test("guests get 2 free ATS reviews with matching role suggestions, then login is required on attempt 3", async ({
    page,
  }) => {
    await page.goto("/ats-checker");
    await expect(page).toHaveURL(/\/ats-checker/);
    await expect(page.getByText(/2 free checks left/i)).toBeVisible();

    // Attempt 1: paste resume & LinkedIn JD without logging in
    await page.getByRole("button", { name: "Paste text" }).click();
    await page.getByLabel("Paste resume text", { exact: true }).fill(resume);
    await page.getByRole("button", { name: /Add job description/ }).click();
    await page.getByLabel("Paste target job description").fill(linkedin);
    await page.getByRole("button", { name: "Scan resume" }).click();

    await expect(page.getByText("Rules-based score", { exact: true })).toBeVisible();
    await expect(page.getByText(/1 free check left/i)).toBeVisible();

    await page.getByText("Other matching roles").click();
    await expect(page.getByText(/Each check uses one free review/)).toBeVisible();
    const roleCtas = page.getByRole("button", {
      name: /Check this role/i,
    });
    await expect(roleCtas).toHaveCount(4);

    // Attempt 2: click "Check this role" on first recommended role
    await roleCtas.first().click();
    await expect(page.getByText(/0 free checks left/i)).toBeVisible();

    // Attempt 3: scanning again while logged out prompts to sign in
    await page.getByRole("button", { name: "Edit inputs" }).click();
    await page.getByRole("button", { name: "Scan resume" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /2 free resume reviews/i })
    ).toBeVisible();
    const signInCta = page.getByRole("link", { name: /Sign in to continue/i });
    await expect(signInCta).toBeVisible();

    // Logging in returns to /ats-checker and restores scanning
    await signInCta.click();
    await expect(page).toHaveURL(/\/login\?redirect_url=%2Fats-checker/);
    await page.getByText("Test login").click();
    await expect(page).toHaveURL(/\/ats-checker/);

    await page.getByRole("button", { name: "Paste text" }).click();
    await page.getByLabel("Paste resume text", { exact: true }).fill(resume);
    await page.getByRole("button", { name: /Add job description/ }).click();
    await page.getByLabel("Paste target job description").fill(linkedin);
    await page.getByRole("button", { name: "Scan resume" }).click();
    await expect(page.getByText("Rules-based score", { exact: true })).toBeVisible();
    await page.getByText("How scoring works").click();
    await expect(page.getByText(/Only the rules below/)).toBeVisible();
    await expect(page.getByText("Target job and keywords")).toBeVisible();
    await page.getByRole("button", { name: "Report an AI suggestion" }).click();
    await expect(page.getByRole("combobox")).toHaveValue("Resume scan");
    await expect(page.getByRole("button", { name: "Send feedback" })).toBeDisabled();
  });
});

for (const [name, jd, status, code] of [
  ["text", "React developer building backend APIs", 200, "AI_UNAVAILABLE"],
  ["text", linkedin, 200, "AI_UNAVAILABLE"],
  ["image", linkedin, 422, "PDF_NO_TEXT"],
  ["columns", linkedin, 200, "AI_UNAVAILABLE"],
  ["locked", linkedin, 422, "PDF_ENCRYPTED"],
  ["large", linkedin, 413, "PDF_TOO_LARGE"],
  ["fake", linkedin, 400, "PDF_CORRUPT"],
  ["paste", linkedin, 200, "AI_UNAVAILABLE"],
  ["paste", decorated, 200, "AI_UNAVAILABLE"],
  ["paste", longJob, 200, "AI_UNAVAILABLE"],
  ["paste", empty, 200, "AI_UNAVAILABLE"],
  ["paste", short, 422, "JD_TOO_SHORT"],
] as const) {
  test(`scan ${name} with ${jd.length} characters`, async ({ request }) => {
    const input: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> =
      name === "paste"
        ? { resumeText: resume }
        : {
            file: {
              name: "resume.pdf",
              mimeType: "application/pdf",
              buffer:
                name === "large"
                  ? Buffer.alloc(5242881)
                  : name === "fake"
                    ? Buffer.from("invalid")
                    : readFileSync(`e2e/fixtures/${name}.pdf`),
            },
          };
    const response = await request.post("/api/ai/parse-resume", {
      multipart: { ...input, jobDescription: jd },
    });
    expect(response.status()).toBe(status);
    const body = await response.json();
    expect(body.code).toBe(code);
    if (status === 200) {
      expect(body.atsReport.overallScore).toBeGreaterThan(0);
      expect(body.atsReport.keywordMatch).toBeGreaterThan(0);
      expect(body.atsReport.missingKeywords).not.toContain("React");
    }
  });
}

test("accepts real-world PDF uploads with alternate browser MIME types, BOM preambles, and spec quirks", async ({
  request,
}) => {
  const validPdf = readFileSync("e2e/fixtures/text.pdf");
  const bomPdf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), validPdf]);

  function makeSyntheticPdf(objects: string[]) {
    let out = "%PDF-1.4\n";
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(Buffer.byteLength(out, "latin1"));
      out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefPos = Buffer.byteLength(out, "latin1");
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      out += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }
    out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
    return Buffer.from(out, "latin1");
  }
  const lines = [
    "Ajay Kumar - Senior Frontend Engineer",
    "Skills: React, Next.js, TypeScript, Tailwind CSS, Node.js, PostgreSQL, GraphQL",
    "Built scalable web applications improving Core Web Vitals performance by 45 percent.",
    "Collaborated with design and product teams to ship end-to-end features to 200k users.",
  ]
    .map((line, i) => `1 0 0 1 50 ${750 - i * 16} Tm (${line}) Tj`)
    .join("\n");
  const stream = (body: string) =>
    `<< /Length ${Buffer.byteLength(body, "latin1")} >>\nstream\n${body}\nendstream`;
  const noTfPdf = makeSyntheticPdf([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    stream(`BT 1 0 0 1 50 770 Tm ( ) Tj /F1 10 Tf\n${lines}\nET`),
  ]);

  for (const [label, mimeType, buffer] of [
    ["octet-stream", "application/octet-stream", validPdf],
    ["x-pdf", "application/x-pdf", validPdf],
    ["bom-prefixed", "application/pdf", bomPdf],
    ["no-tf-quirk", "application/pdf", noTfPdf],
  ] as const) {
    const res = await request.post("/api/ai/parse-resume", {
      multipart: {
        file: { name: `${label}.pdf`, mimeType, buffer },
        jobDescription: linkedin,
      },
    });
    expect(res.status(), `expected 200 for ${label}`).toBe(200);
    const body = await res.json();
    expect(body.atsReport.overallScore).toBeGreaterThan(0);
  }

  const truncatedRes = await request.post("/api/ai/parse-resume", {
    multipart: {
      file: {
        name: "truncated.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.7\n1 0 obj\n<< /Type /Catalog"),
      },
      jobDescription: linkedin,
    },
  });
  expect(truncatedRes.status()).toBe(422);
  expect((await truncatedRes.json()).code).toBe("PDF_UNREADABLE");
});

test("reject cross-origin scans before processing", async ({ request }) => {
  const response = await request.post("/api/ai/parse-resume", {
    headers: { Origin: "https://other.example" },
    multipart: { resumeText: resume },
  });
  expect(response.status()).toBe(403);
});

test("scan validation and health", async ({ request }) => {
  for (const api of ["stream", "copilot"]) {
    expect((await request.post("/api/ai/" + api, { data: {} })).status()).toBe(400);
  }
  const oversized = await request.post("/api/ai/parse-resume", {
    multipart: { resumeText: resume, jobDescription: "a".repeat(50001) },
  });
  expect(oversized.status()).toBe(413);
  expect((await oversized.json()).code).toBe("TEXT_TOO_LONG");
  expect((await request.get("/health")).status()).toBe(200);
});

test("scanned file offers a paste fallback and retains the JD", async ({ page }) => {
  await page.goto("/ats-checker");
  await page.getByRole("button", { name: /Add job description/ }).click();
  await page.getByLabel("Paste target job description").fill(linkedin);
  await page.locator('input[type="file"]').setInputFiles("e2e/fixtures/image.pdf");
  await page.getByRole("button", { name: "Scan resume" }).click();
  await page.getByRole("button", { name: /Paste your resume text instead/ }).click();
  await expect(page.getByLabel("Paste resume text", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Paste target job description")).toHaveValue(linkedin);
});

test("mobile editor previews the exported PDF and zooms inside the page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.getByRole("tab", { name: "PDF", exact: true }).click();
  const canvas = page.locator("canvas[aria-label='PDF page 1']");
  await expect(canvas).toBeVisible({ timeout: 30000 });
  const width = await canvas.evaluate((el) => el.clientWidth);
  expect(width).toBeGreaterThan(250);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => canvas.evaluate((el) => el.clientWidth)).toBeGreaterThan(width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    360
  );
});

test("cancelling a scan keeps the resume available for retry", async ({ page }, testInfo) => {
  await page.goto("/ats-checker");
  await page.getByRole("button", { name: "Paste text" }).click();
  const field = page.getByLabel("Paste resume text", { exact: true });
  await field.fill(resume);
  let unblock!: () => void;
  const gate = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  await page.route("**/api/ai/parse-resume", async (route) => {
    await gate;
    await route.abort();
  });
  try {
    await page.getByRole("button", { name: "Scan resume" }).click();
    const checklist = page.getByRole("dialog", {
      name: "Checking your resume",
    });
    await expect(checklist.getByRole("listitem")).toHaveCount(6);
    await checklist.screenshot({
      path: testInfo.outputPath("checklist.png"),
      animations: "disabled",
    });
    await checklist.getByRole("button", { name: "Cancel scan" }).click();
    await expect(checklist).toBeHidden();
    await expect(field).toHaveValue(resume);
  } finally {
    unblock();
  }
});

test("phone file check stays visible and sample preserves the original input", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ats-checker");
  let posts = 0;
  page.on("request", (req) => {
    if (req.url().includes("parse-resume") && req.method() === "POST") posts++;
  });
  await page.locator("input[type=file]").setInputFiles("e2e/fixtures/text.pdf");
  const scan = page.getByRole("button", { name: "Scan resume" });
  await expect(scan).toBeInViewport({ ratio: 1 });
  expect((await scan.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await page.getByRole("button", { name: /Add job description/ }).click();
  const job = page.getByLabel("Paste target job description");
  await job.fill(linkedin);
  await page.getByRole("button", { name: "View sample report" }).click();
  await expect(page.getByText("Sample", { exact: true })).toBeVisible();
  await page.getByText("Other matching roles").click();
  await expect(page.getByRole("button", { name: /Check this role/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Check my resume" }).click();
  await expect(job).toHaveValue(linkedin);
  await expect(page.getByText("text.pdf", { exact: true })).toBeVisible();
  expect(posts).toBe(0);
});

test("service failure preserves both fields for a retry", async ({ page }) => {
  await page.goto("/ats-checker");
  await page.getByRole("button", { name: "Paste text" }).click();
  await page.getByLabel("Paste resume text").fill(resume);
  await page.getByRole("button", { name: /Add job description/ }).click();
  await page.getByLabel("Paste target job description").fill(linkedin);
  await page.route(
    "**/api/ai/parse-resume",
    (route) =>
      route.fulfill({
        status: 503,
        json: { code: "SERVICE_UNAVAILABLE", error: "Service unavailable" },
      }),
    { times: 1 }
  );
  await page.getByRole("button", { name: "Scan resume" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Service unavailable");
  await expect(page.getByLabel("Paste target job description")).toHaveValue(linkedin);
  await expect(page.getByLabel("Paste resume text")).toHaveValue(resume);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("heading", { name: "Resume report" })).toBeVisible();
});
