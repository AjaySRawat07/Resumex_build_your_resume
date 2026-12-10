import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.describe("Resumix Core E2E Flows", () => {
  test("1. Guest flow: templates -> editor -> template switch -> vector PDF export", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/templates");
    await expect(
      page.getByRole("heading", { name: "Choose Your Resume Template" })
    ).toBeVisible();

    // Hover first template card and select it to enter Guest Editor
    const firstUseBtn = page
      .getByRole("button", { name: "Use This Template" })
      .first();
    await firstUseBtn.click({ force: true });

    await expect(page).toHaveURL(/\/editor-preview/);
    await expect(page.getByText("Guest Draft")).toBeVisible();
    await expect(page.getByText("Not scored yet")).toBeVisible();

    // Switch template inside the editor preview bar
    const templateTrigger = page.getByRole("button", {
      name: /White Minimalist Timeline/i,
    });
    await templateTrigger.click();

    await page
      .getByRole("button", { name: "Classic B&W ATS Simple" })
      .click();
    await page.keyboard.press("Escape");
    await expect(
      page.locator('[data-slot="popover-trigger"]', {
        hasText: "Classic B&W ATS Simple",
      })
    ).toBeVisible();

    // Export selectable vector PDF and verify valid %PDF- file header
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /Download PDF/i }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
    const savedPath = await download.path();
    expect(savedPath).toBeTruthy();

    const pdfBytes = readFileSync(savedPath!);
    expect(pdfBytes.byteLength).toBeGreaterThan(1000);
    expect(pdfBytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    expect(pageErrors).toEqual([]);
  });

  test("2. ATS Checker rejects non-PDF files in UI and fake PDF headers on API", async ({
    page,
    request,
  }) => {
    await page.goto("/ats-checker");
    await expect(
      page.getByRole("heading", { name: /Optimise your resume for ATS/i })
    ).toBeVisible();

    // Client-side MIME guard rejects plain text file
    await page.locator('input[type="file"]').setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Plain text is not a PDF"),
    });

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Only standard PDF (.pdf) files are accepted." })
    ).toBeVisible();
    await expect(page.getByText("Resume PDF attached")).toHaveCount(0);

    // Server-side %PDF- magic header check rejects spoofed application/pdf payload
    const apiRes = await request.post("/api/ai/parse-resume", {
      multipart: {
        file: {
          name: "spoofed.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("NOT_A_PDF_MAGIC_HEADER"),
        },
      },
    });
    expect(apiRes.status()).toBe(400);
    const body = (await apiRes.json()) as { error?: string };
    expect(body.error).toContain("%PDF-");
  });

  test("3. Protected /dashboard route redirects unauthenticated users to /sign-in", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("4. Unknown public share slug /r/[slug] returns 404 page", async ({
    page,
  }) => {
    const response = await page.goto("/r/non-existent-resume-slug-404");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", {
        name: /This resume link is private or unavailable/i,
      })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Back Home/i })).toBeVisible();
  });

  test("5. Mobile (360px) smoke test across core guest routes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const routes = ["/", "/templates", "/ats-checker", "/editor-preview"];
    for (const route of routes) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `HTTP 200 expected for ${route}`).toBe(200);

      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
        );
      });
      expect(
        overflow,
        `No horizontal overflow expected on ${route} at 360px`
      ).toBeLessThanOrEqual(2);
    }

    expect(pageErrors).toEqual([]);
  });
});
