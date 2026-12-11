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
    await expect(page.getByTestId("autosave-status")).toBeVisible();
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

  test("6. Core editor: command palette (Ctrl+K), design controls, keyword highlights, and undo/redo", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/editor-preview");
    await expect(page.getByTestId("autosave-status")).toBeVisible();

    // 1. Open Command Palette with Ctrl+K and switch template via keyboard
    await page.keyboard.press("Control+k");
    const cmdInput = page.getByRole("combobox", {
      name: /Search editor commands/i,
    });
    await expect(cmdInput).toBeVisible();
    await cmdInput.fill("Harvard");
    await page.keyboard.press("Enter");

    await expect(
      page.locator('[data-slot="popover-trigger"]', {
        hasText: "Classic B&W ATS Simple",
      })
    ).toBeVisible();

    // 2. Undo reverts template switch; Redo restores it
    await page.getByRole("button", { name: /Undo \(Ctrl\+Z\)/i }).click();
    await expect(
      page.locator('[data-slot="popover-trigger"]', {
        hasText: "White Minimalist Timeline",
      })
    ).toBeVisible();
    await page.getByRole("button", { name: /Redo \(Ctrl\+Shift\+Z\)/i }).click();
    await expect(
      page.locator('[data-slot="popover-trigger"]', {
        hasText: "Classic B&W ATS Simple",
      })
    ).toBeVisible();

    // 3. Open Design & layout controls and verify live A4 canvas attributes update
    await page.getByRole("button", { name: /Design & layout/i }).click();
    await page.getByRole("button", { name: /Editorial/i }).click();
    await page.getByRole("button", { name: "Wide" }).click();
    await expect(
      page.locator(
        '.resumix-a4-canvas[data-font-pairing="editorial"][data-margins="wide"]'
      )
    ).toBeVisible();

    // 4. Paste JD and toggle live keyword highlights + verify matched/missing legend & Fix shortcut
    await page.getByRole("button", { name: /Job Description Match/i }).click();
    await page
      .getByLabel("Target job description")
      .fill(
        "Hiring a Full-Stack Engineer skilled in TypeScript, React, Next.js, Kubernetes, and Terraform."
      );
    await page.getByRole("button", { name: /^Keywords$/i }).click();
    const legend = page.getByLabel("Live keyword highlights legend");
    await expect(legend).toBeVisible();
    await expect(legend.getByText("TypeScript")).toBeVisible();
    await expect(legend.getByText("Kubernetes")).toBeVisible();
    await expect(page.locator(".a4-paper-sheet mark").first()).toBeVisible();

    // Click an inline preview Fix/Rewrite shortcut button to load that bullet into the enhancer
    await page.locator(".resumix-fix-bullet-btn").first().click();
    await expect(page.getByText(/Selected bullet \(/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("7. Signature AI UI: ATS X-Ray lazy pdfjs extraction & Copilot via Ctrl+K with zero console/CSP errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/editor-preview");
    await expect(page.getByTestId("autosave-status")).toBeVisible();

    // 1. Toggle ATS X-Ray ("What a text extractor reads") -> lazy loads pdfjs-dist worker & extracts text
    await page
      .getByRole("tab", { name: /What a text extractor reads/i })
      .click();

    const extracted = page.getByTestId("ats-xray-extracted-text");
    await expect(extracted).toBeVisible({ timeout: 20_000 });
    await expect(extracted).toContainText(/Rohan Deshmukh/i);
    await expect(extracted).toContainText(/CloudVault Systems/i);

    // Switch back to visual A4 preview cleanly
    await page.getByRole("tab", { name: /What a person sees/i }).click();
    await expect(page.locator(".a4-paper-sheet")).toBeVisible();

    // 2. Open Resumix Copilot via Ctrl+K Command Palette
    await page.keyboard.press("Control+k");
    const cmdInput = page.getByRole("combobox", {
      name: /Search editor commands/i,
    });
    await cmdInput.fill("Copilot");
    await page.keyboard.press("Enter");

    await expect(
      page.getByRole("heading", { name: /Resumix Copilot/i })
    ).toBeVisible();
    await expect(page.getByText(/Turn 0\/8/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("8. Phase 5C: Fit to One Page real PDF measurement, live indicator, and Ctrl+K command", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/editor-preview");
    await expect(page.getByTestId("autosave-status")).toBeVisible();

    // 1. Live page count indicator starts as a quick estimate
    const indicator = page.getByTestId("page-count-indicator");
    await expect(indicator).toBeVisible();
    await expect(indicator).toContainText(/\d+\s+pages?/i);

    // 2. Click "Fit to 1 page" -> runs real exported PDF check via lazy pdfjs-dist worker
    await page.getByTestId("fit-to-one-page-btn").click();
    await expect(
      page.getByRole("heading", { name: /Fit to One Page/i })
    ).toBeVisible();

    // Wait for real PDF verification result (already 1 page, fitted, or needs trim)
    await expect(
      page.locator(
        '[data-testid="fit-result-already-one-page"], [data-testid="fit-result-fitted"], [data-testid="fit-result-needs-trim"]'
      )
    ).toBeVisible({ timeout: 25_000 });

    // Close dialog cleanly via Escape
    await page.keyboard.press("Escape");

    // Indicator should now reflect verified PDF page count
    await expect(indicator).toContainText(/PDF/i);

    // 3. Verify "Fit resume to one page" is reachable via Ctrl+K command palette
    await page.keyboard.press("Control+k");
    const cmdInput = page.getByRole("combobox", {
      name: /Search editor commands/i,
    });
    await cmdInput.fill("Fit resume");
    await expect(
      page.getByRole("option", { name: /Fit resume to one page/i })
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // 4. Verify 360px mobile preview tab has zero horizontal overflow with page indicator + Fit button
    await page.setViewportSize({ width: 360, height: 800 });
    await page.getByRole("button", { name: /Live Preview/i }).click();
    await expect(indicator).toBeVisible();
    await expect(page.getByTestId("fit-to-one-page-btn")).toBeVisible();
    const overflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
      );
    });
    expect(overflow).toBeLessThanOrEqual(2);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
