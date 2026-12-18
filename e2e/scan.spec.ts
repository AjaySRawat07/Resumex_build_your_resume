import { test } from "./session";
import { expect } from "@playwright/test";

for (const width of [360, 1280]) {
  test(`50k paste scrolls inside both fields at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ats-checker");
    await page.getByRole("button", { name: "Paste resume text" }).click();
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
import {
  decorated,
  empty,
  linkedin,
  longJob,
  resume,
  short,
} from "./fixtures/jobs";

test.describe("Authentication", () => {
  test.use({ signedIn: false });
  test("all protected APIs deny anonymous requests", async ({ request }) => {
    for (const name of ["usage", "parse-resume", "stream", "copilot"]) {
      const response = await request.fetch("/api/ai/" + name, {
        method: name === "usage" ? "GET" : "POST",
        maxRedirects: 0,
      });
      expect(response.status()).toBe(401);
    }
  });

  test("login returns to the checker and paste produces a report", async ({
    page,
  }) => {
    await page.goto("/ats-checker?from=landing");
    await expect(page).toHaveURL(
      /\/login\?redirect_url=%2Fats-checker%3Ffrom%3Dlanding/
    );
    await page.getByText("Test login").click();
    await expect(page).toHaveURL(/\/ats-checker\?from=landing/);
    await page.getByRole("button", { name: "Paste resume text" }).click();
    await page.getByLabel("Paste resume text", { exact: true }).fill(resume);
    await page.getByLabel("Paste target job description").fill(linkedin);
    await page.getByRole("button", { name: "Scan resume" }).click();
    await expect(
      page.getByText("Rules-based score", { exact: true })
    ).toBeVisible();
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
    const input: Record<
      string,
      string | { name: string; mimeType: string; buffer: Buffer }
    > =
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

test("reject cross-origin scans before processing", async ({ request }) => {
  const response = await request.post("/api/ai/parse-resume", {
    headers: { Origin: "https://other.example" },
    multipart: { resumeText: resume },
  });
  expect(response.status()).toBe(403);
});

test("scan validation and health", async ({ request }) => {
  for (const api of ["stream", "copilot"]) {
    expect((await request.post("/api/ai/" + api, { data: {} })).status()).toBe(
      400
    );
  }
  const oversized = await request.post("/api/ai/parse-resume", {
    multipart: { resumeText: resume, jobDescription: "a".repeat(50001) },
  });
  expect(oversized.status()).toBe(413);
  expect((await oversized.json()).code).toBe("TEXT_TOO_LONG");
  expect((await request.get("/health")).status()).toBe(200);
});

test("scanned file offers a paste fallback and retains the JD", async ({
  page,
}) => {
  await page.goto("/ats-checker");
  await page.getByLabel("Paste target job description").fill(linkedin);
  await page
    .locator('input[type="file"]')
    .setInputFiles("e2e/fixtures/image.pdf");
  await page.getByRole("button", { name: "Scan resume" }).click();
  await page
    .getByRole("button", { name: /Paste your resume text instead/ })
    .click();
  await expect(
    page.getByLabel("Paste resume text", { exact: true })
  ).toBeVisible();
  await expect(page.getByLabel("Paste target job description")).toHaveValue(
    linkedin
  );
});
