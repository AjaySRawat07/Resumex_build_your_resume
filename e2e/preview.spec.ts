import { expect } from "@playwright/test";
import { test } from "./session";

test("resizing and expanding the workspace preserve edits and panel widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Summary", exact: true }).click();
  const summary = page.getByLabel("Summary copy");
  await summary.fill("I build design systems.");
  const divider = page.getByRole("separator", { name: "Resize editor and preview" });
  const preview = page.getByRole("region", { name: "Resume preview" });
  const width = () => preview.evaluate((el) => el.clientWidth);
  const initial = await width();
  await divider.hover();
  await page.mouse.down();
  await page.mouse.move(525, 420, { steps: 6 });
  await page.mouse.up();
  await expect.poll(width).toBeGreaterThan(initial);
  await divider.press("End");
  await expect.poll(width).toBeLessThan(initial);
  const resized = await width();
  await page.getByRole("button", { name: "Expand preview" }).click();
  await expect(summary).toBeHidden();
  await expect.poll(width).toBe(1280);
  await page.keyboard.press("Escape");
  await expect(summary).toHaveValue("I build design systems.");
  await expect.poll(width).toBe(resized);
  await divider.press("Enter");
  await expect.poll(width).toBe(initial);
});

test("mobile zoom, fit and reading position survive expansion and tab changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const zoom = page.getByLabel("Zoom level");
  await zoom.selectOption("150");
  await page.getByTestId("page-count-indicator").click();
  await expect(page.getByLabel("PDF page 1", { exact: true })).toBeVisible();
  const pdf = page.getByRole("region", { name: "PDF document" });
  await pdf.press("+");
  await expect(zoom).toHaveValue("125");
  await pdf.evaluate((el) => el.scrollTo(20, 65));
  const top = () => pdf.evaluate((el) => el.scrollTop);
  await expect.poll(top).toBe(65);
  await page.getByRole("button", { name: "Expand preview" }).click();
  await page.getByRole("button", { name: "Exit expanded preview" }).click();
  await expect.poll(top).toBe(65);
  await page.getByRole("tab", { name: "Resume" }).click();
  await expect(zoom).toHaveValue("150");
  await page.getByRole("tab", { name: "PDF" }).click();
  await expect(zoom).toHaveValue("125");
  await expect.poll(top).toBe(65);
  await zoom.selectOption("page");
  await expect.poll(() => pdf.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a long draft stays readable and PDF navigation follows the actual page count", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Summary", exact: true }).click();
  const summary = page.getByLabel("Summary copy");
  await summary.fill("Built dashboards for a team of eight product designers. ".repeat(100));
  const paper = page.locator(".a4-paper-sheet");
  await expect
    .poll(() => paper.evaluate((el) => el.clientHeight / el.clientWidth))
    .toBeGreaterThan(2);
  await page.getByTestId("page-count-indicator").click();
  const picker = page.getByLabel("Go to PDF page");
  await picker.selectOption("2");
  await expect(page.getByLabel("PDF page 2", { exact: true })).toBeVisible();
  const pdf = page.getByRole("region", { name: "PDF document" });
  await pdf.press("PageUp");
  await expect(picker).toHaveValue("1");
  await pdf.press("PageDown");
  await page.getByRole("tab", { name: "Resume" }).click();
  await expect(page.getByTestId("page-count-indicator")).toContainText("pages · PDF");
  await page.getByRole("tab", { name: "PDF" }).click();
  await expect(picker).toHaveValue("2");
  await summary.fill("Built dashboards.");
  await expect(page.getByLabel("PDF page 1", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next PDF page" })).toBeDisabled();
});

test("a temporary PDF failure can be retried without reloading the draft", async ({ page }) => {
  await page.addInitScript(() => {
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function () {
      if (this.type !== "application/pdf") return read.call(this);
      Blob.prototype.arrayBuffer = read;
      return Promise.reject(new Error("Interrupted PDF read"));
    };
  });
  await page.goto("/editor-preview");
  const job = page.getByLabel("Job description", { exact: true });
  await job.fill("Build a new dashboard.");
  await page.getByRole("tab", { name: "PDF" }).click();
  await page.getByRole("button", { name: "Retry preview" }).click();
  await expect(page.getByLabel("PDF page 1", { exact: true })).toBeVisible();
  await expect(job).toHaveValue("Build a new dashboard.");
});

test.describe("touch preview", () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });

  test("rotating a zoomed document keeps the same reading position", async ({ page }) => {
    await page.goto("/editor-preview");
    await page.getByRole("button", { name: "Preview", exact: true }).tap();
    await page.getByRole("tab", { name: "PDF" }).tap();
    await expect(page.getByLabel("PDF page 1", { exact: true })).toBeVisible();
    await page.getByLabel("Zoom level").selectOption("300");
    const pdf = page.getByRole("region", { name: "PDF document" });
    await pdf.evaluate((el) => {
      return new Promise<void>((resolve) => {
        el.addEventListener("scroll", () => resolve(), { once: true });
        el.scrollTo(230, 412);
      });
    });
    const fraction = () =>
      pdf.evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));
    const position = await fraction();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(() => pdf.evaluate((el) => el.clientHeight)).toBeLessThan(250);
    await expect.poll(fraction).toBeCloseTo(position, 2);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => pdf.evaluate((el) => el.clientHeight)).toBeGreaterThan(580);
    await expect.poll(() => pdf.evaluate((el) => Math.abs(el.scrollTop - 412))).toBeLessThan(2);
  });
});
