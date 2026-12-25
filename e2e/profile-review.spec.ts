import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { test } from "./session";

async function checkAccessibleAndNoOverflow(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  const issues = violations.map(({ id, nodes }) => [
    id,
    nodes.map((node) => node.target),
  ]);
  expect(issues, page.url()).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth
  );
  expect(overflow, page.url()).toBe(0);
}

test.describe("Profile review auth and origin security", () => {
  test.use({ signedIn: false });

  test("redirects signed-out users to login and denies anonymous /api/ai/profile-review", async ({
    page,
    request,
  }) => {
    const apiRes = await request.post("/api/ai/profile-review", {
      data: { draft: {}, selectedSections: ["headline"] },
    });
    expect(apiRes.status()).toBe(401);

    await page.goto("/profile-review");
    await expect(page).toHaveURL(/\/login\?redirect_url=%2Fprofile-review/);
  });
});

test("LinkedIn and Naukri workflows: independent drafts, apply/undo, URL validation, and clipboard fallback", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error("Clipboard denied")),
      },
    });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/dashboard");
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", {
    name: "Profile review",
  }).click();
  await expect(page).toHaveURL(/\/profile-review$/);

  // LinkedIn sample starts at 65/100 with only first correction open
  await expect(page.getByRole("heading", { name: "Profile review" })).toBeVisible();
  await expect(page.getByText("65", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Name your role in the headline/i })).toHaveAttribute(
    "aria-expanded",
    "true"
  );
  await expect(page.getByRole("button", { name: /Open About with a concrete project/i })).toHaveAttribute(
    "aria-expanded",
    "false"
  );

  // Apply headline edit -> score lifts 65 -> 80 (+15), Undo restores 65
  await page.getByRole("button", { name: "Apply change" }).click();
  await expect(page.getByText("80", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("+15")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("65", { exact: true }).first()).toBeVisible();

  // Switch to Naukri -> separate sample draft (70/100), edit headline, switch back -> LinkedIn unchanged
  await page.getByRole("button", { name: "Naukri", exact: true }).click();
  await expect(page.getByText("70", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Apply change" }).click();
  await expect(page.getByText("80", { exact: true }).first()).toBeVisible();

  // Switch back to LinkedIn -> draft remains independent at 65
  await page.getByRole("button", { name: "LinkedIn", exact: true }).click();
  await expect(page.getByText("65", { exact: true }).first()).toBeVisible();

  // Reject URL-only submission and display inline error beside field
  const headlineField = page.getByLabel("Headline text", { exact: true });
  await headlineField.fill("https://linkedin.com/in/example-profile");
  await page.getByRole("button", { name: "Review score" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /URL/i })).toBeVisible();

  // Restore valid text and verify clipboard denial fallback
  await headlineField.fill("Frontend Developer | React");
  await page.getByRole("button", { name: "Review score" }).click();
  await expect(page.getByText("80", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Copy section" }).first().click();
  const manualBox = page.getByLabel("Manual copy text for Headline");
  await expect(manualBox).toBeVisible();
  await expect(manualBox).toHaveValue("Frontend Developer | React");
});

test("rejects cross-origin POST and cross-account saved resume IDs", async ({
  request,
}) => {
  const crossOrigin = await request.post("/api/ai/profile-review", {
    headers: { Origin: "https://evil.example" },
    data: { draft: {}, selectedSections: ["headline"] },
  });
  expect(crossOrigin.status()).toBe(403);

  const forbiddenResume = await request.post("/api/ai/profile-review", {
    data: {
      draft: {
        platform: "linkedin",
        targetRole: "Frontend Developer",
        headline: "Frontend Developer | React",
        about: "Built checkout flows with React.",
        skills: "React, TypeScript, CSS",
        experience: "Frontend Developer — Shop\nBuilt checkout flow using React.",
        useProjects: false,
        desiredRole: "",
        locationPreference: "",
        jobDescription: "",
        selectedResumeId: "does-not-belong-to-user",
        sectionStatus: {
          headline: "supplied",
          about: "supplied",
          skills: "supplied",
          experience: "supplied",
          preferences: "supplied",
        },
      },
      selectedSections: ["headline"],
    },
  });
  expect(forbiddenResume.status()).toBe(403);
  expect((await forbiddenResume.json()).code).toBe("RESUME_FORBIDDEN");
});

test.describe("Profile review responsive, typography, themes, and reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const [theme, width, height] of [
    ["light", 320, 640],
    ["dark", 320, 640],
    ["light", 768, 1024],
    ["dark", 1280, 800],
  ] as const) {
    test(`meets WCAG AA, typography, and zero-clipping at ${width}px in ${theme} mode`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.goto("/profile-review");
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));

      // Long target role wraps without clipping even at 320px / 200% zoom widths
      const roleInput = page.getByRole("textbox", { name: /^Target role/ });
      await roleInput.fill(
        "Principal Distributed Systems and Frontend Architecture Engineering Specialist"
      );
      await expect(roleInput).toHaveCSS("font-size", "16px");
      const roleLabel = page.locator("label").filter({ hasText: /^Target role/ }).first();
      await expect(roleLabel).toHaveCSS("font-size", "14px");
      await expect(roleLabel).toHaveCSS("font-weight", "700");

      // Confirm 44px minimum tap target on primary interactive controls
      const applyHeight = await page
        .getByRole("button", { name: "Apply change" })
        .evaluate((el) => el.getBoundingClientRect().height);
      expect(applyHeight).toBeGreaterThanOrEqual(44);

      // Keyboard platform toggle & polite screen-reader announcement
      const naukriBtn = page.getByRole("button", { name: "Naukri", exact: true });
      await naukriBtn.focus();
      await expect(naukriBtn).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("status").filter({ hasText: /Switched to Naukri/i })
      ).toBeAttached();
      await page.getByRole("button", { name: "LinkedIn", exact: true }).click();

      // On mobile (<1024px), score panel stacks above suggested edits
      if (width < 1024) {
        const scoreBox = await page
          .getByRole("heading", { name: "Resumix profile score" })
          .boundingBox();
        const editsBox = await page
          .getByRole("heading", { name: "Suggested edits" })
          .boundingBox();
        expect(scoreBox && editsBox && scoreBox.y < editsBox.y).toBe(true);
      }

      // Keyboard access + reduced motion check
      await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
      await checkAccessibleAndNoOverflow(page);
    });
  }
});
