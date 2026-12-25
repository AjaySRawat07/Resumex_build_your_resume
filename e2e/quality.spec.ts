import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { test } from "./session";

async function checkView(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  const issues = violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]);
  expect(issues, page.url()).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, page.url()).toBe(0);
}

test.use({ reducedMotion: "reduce" });

for (const [theme, width, height] of [["light", 1280, 800], ["dark", 320, 640]] as const) {
  test(`accessibility and layout in ${theme} mode at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    for (const path of [
      "/", "/templates", "/ats-checker", "/editor-preview", "/dashboard",
      "/profile-review", "/resume/phase8", "/onboarding", "/pricing", "/design", "/sign-up",
    ]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
      await expect(page.locator("#main-content")).toBeVisible();
      await checkView(page);
    }
  });
}

test("skip navigation reaches the page controls and respects reduced motion", async ({ page }) => {
  await page.goto("/ats-checker");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Upload PDF" })).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
});

test("system theme follows the device and keeps resume paper white", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "system"));
  await page.goto("/editor-preview");
  const sheet = page.locator(".a4-paper-sheet").first();
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
    await expect(sheet).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(sheet).toHaveCSS("color-scheme", "light");
    await expect(sheet).toHaveCSS("word-spacing", /^(normal|0px)$/);
  }
});

test("short landscape preview keeps one row of controls and space to read", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const view = page.getByRole("region", { name: "Resume document" });
  await expect(view).toBeVisible();
  expect(await view.evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(100);
  await expect(page.getByRole("tab", { name: "ATS text" })).toBeInViewport({ ratio: 1 });
  await checkView(page);
  await page.setViewportSize({ width: 500, height: 320 });
  const template = page.getByRole("button", { name: "White Minimalist Timeline" });
  await expect(template).toBeInViewport({ ratio: 1 });
  await expect(template.getByText("White Minimalist Timeline")).toBeHidden();
  await page.getByRole("button", { name: "Expand preview" }).click();
  await expect(page.getByRole("button", { name: "Exit expanded preview" })).toBeInViewport();
  expect(await view.evaluate((el) => el.clientHeight)).toBeGreaterThan(180);
});

test("editing a section keeps the heading and announces keyboard sorting", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Resume section", { exact: true }).selectOption("experience");
  const companyLabel = page.locator("label").filter({ hasText: /^Company$/ }).first();
  await expect(companyLabel).toHaveCSS("font-size", "14px");
  await expect(companyLabel).toHaveCSS("font-weight", "700");
  await expect(page.getByLabel("Company", { exact: true }).first()).toHaveCSS("font-size", "16px");
  const handle = page.getByRole("button", { name: "Drag to reorder role 1" });
  await expect(handle).toBeVisible();
  await checkView(page);
  await handle.press("Space");
  await expect(page.getByText(/Picked up item at position 1 of 2/)).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Reordering cancelled/)).toBeAttached();
  await expect(handle).toBeFocused();
});

test.describe("guest homepage", () => {
  test.use({ signedIn: false, viewport: { width: 320, height: 568 } });

  test("defers offscreen templates and stays within the initial download budget", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/free checks left/)).toBeVisible();
    const previews = page.getByRole("button", { name: /^Preview / });
    await expect(previews).toHaveCount(0);
    const sizes = await page.evaluate(() => {
      const files = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const kib = (pattern: RegExp) => files
        .filter((entry) => pattern.test(new URL(entry.name).pathname))
        .reduce((sum, entry) => sum + entry.encodedBodySize, 0) / 1024;
      return { js: kib(/\.js$/), fonts: kib(/\.woff2$/) };
    });
    expect(sizes.js).toBeGreaterThan(0);
    expect(sizes.js).toBeLessThan(300);
    expect(sizes.fonts).toBeLessThan(110);
    await page.getByRole("button", { name: "See all 20" }).focus();
    await expect(previews).toHaveCount(4);
    await page.keyboard.press("Enter");
    await expect(previews).toHaveCount(20);
  });
});

test("gallery keeps style and colour controls in one row on a small laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/templates");
  const styles = page.getByRole("combobox", { name: "More template styles" });
  const first = page.getByRole("button", { name: "All Templates" });
  const swatch = page.getByRole("button", { name: "Apply Emerald accent ink" });
  await styles.selectOption("Executive");
  await swatch.click();
  await expect(page).toHaveURL(/category=Executive/);
  await expect(styles).toHaveValue("Executive");
  await checkView(page);
  const rows = await Promise.all([first, styles, swatch].map((control) =>
    control.evaluate((element) => Math.round(element.getBoundingClientRect().y))
  ));
  expect(new Set(rows).size).toBe(1);
  await first.click();
  await expect(styles).toHaveValue("");
  await expect(swatch).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^Preview / })).toHaveCount(20);
});

test("resume checks focus the incomplete field and preserve the draft", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/ats-checker");
  await page.getByRole("button", { name: "Paste text" }).click();
  const resume = page.getByLabel("Paste resume text", { exact: true });
  const job = page.getByLabel("Paste target job description");
  const scan = page.getByRole("button", { name: "Scan resume" });
  await page.getByRole("button", { name: /Add job description/ }).click();
  await job.fill("Short");
  await scan.click();
  await expect(resume).toBeFocused();
  await expect(resume).toHaveAccessibleDescription(/40 characters/);
  await resume.fill("Built analytics dashboards for 200 customers.");
  await page.getByRole("button", { name: /Job description/ }).click();
  await scan.click();
  await expect(job).toBeFocused();
  await expect(job).toHaveAccessibleDescription(/20 characters/);
  await expect(job).toHaveValue("Short");
  await expect(resume).toHaveValue(/dashboards/);
  await checkView(page);
});

test("bullet suggestions wait for approval and keep the original on discard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route("**/api/ai/stream", (route) =>
    route.fulfill({ contentType: "text/plain", body: "Built dashboards for 200 customers." })
  );
  await page.goto("/resume/phase8");
  await page.locator("main[aria-busy=false]").waitFor();
  await page.getByText("Rewrite a bullet", { exact: true }).click();
  const current = page.locator("details[open]").getByText(/dashboards for 200 customers/).first();
  const original = await current.innerText();
  const tools = page.getByRole("group", { name: "AI writing tools" });
  const apply = tools.getByRole("button", { name: "Apply" });
  await expect(apply).toHaveCount(0);
  await tools.getByRole("button", { name: "Concise" }).click();
  await tools.getByRole("button", { name: "Rewrite bullet" }).press("Enter");
  await expect(apply).toBeVisible();
  await expect(tools).toBeFocused();
  await checkView(page);
  await tools.getByRole("button", { name: "Discard" }).click();
  await expect(apply).toHaveCount(0);
  await expect(current).toHaveText(original);
});

test("score details and additional suggestions open without repeating keyword advice", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ats-checker");
  await page.getByRole("button", { name: "Paste text" }).click();
  await page.getByLabel("Paste resume text", { exact: true }).fill(
    "Software Engineer\nBuilt accessible React dashboards for 200 customers.\nEducation\nComputer Science"
  );
  await page.getByRole("button", { name: /Add job description/ }).click();
  await page.getByLabel("Paste target job description").fill(
    "Engineer experienced with React, TypeScript, Docker, Kubernetes and PostgreSQL."
  );
  await page.getByRole("button", { name: "Scan resume" }).click();
  await page.getByText("How scoring works").click();
  await expect(page.getByText("Weighted score", { exact: true })).toBeVisible();
  const detail = page.getByText(/Share of job terms found/);
  await expect(detail).toBeHidden();
  await page.getByText("Target job and keywords").click();
  await expect(detail).toBeVisible();
  await page.getByText(/Show \d+ more suggestion/).click();
  await expect(page.getByText("Show fewer suggestions")).toBeVisible();
  await expect(page.getByText(/Add missing skills only/)).toHaveCount(1);
  await checkView(page);
});
