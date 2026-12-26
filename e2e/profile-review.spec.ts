import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { test } from "./session";

async function checkAccessibleAndNoOverflow(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const { violations } = await new AxeBuilder({ page })
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22aa",
      "best-practice",
    ])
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

/** Tiny valid 1x1 PNG buffer for real multipart upload E2E tests. */
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

test.describe("Profile review auth and origin security", () => {
  test.use({ signedIn: false });

  test("redirects signed-out users to login and denies anonymous profile AI APIs", async ({
    page,
    request,
  }) => {
    for (const endpoint of [
      "/api/ai/profile-review",
      "/api/ai/profile-job",
      "/api/ai/profile-snapshot",
    ]) {
      const apiRes = await request.post(endpoint, { data: {} });
      expect(apiRes.status(), endpoint).toBe(401);
    }

    await page.goto("/profile-review");
    await expect(page).toHaveURL(/\/login\?redirect_url=%2Fprofile-review/);
  });
});

test("link-first intake, local URL validation, screenshot extraction with conflict resolution, and job coverage", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/dashboard");
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Profile review" })
    .click();
  await expect(page).toHaveURL(/\/profile-review$/);

  // 9A Pass: Fresh visit shows intake only — no score, no sample content
  await expect(
    page.getByRole("heading", { name: "Start with your profile link" })
  ).toBeVisible();
  await expect(page.getByText("Resumix profile score")).toHaveCount(0);

  let aiCalls = 0;
  page.on("request", (req) => {
    if (req.url().includes("/api/ai/profile-")) aiCalls++;
  });

  // Invalid lookalike host rejected locally with zero AI calls
  await page
    .getByLabel("LinkedIn profile link")
    .fill("https://linkedin.com.evil.example/in/sample-dev");
  await page
    .getByRole("textbox", { name: /^Target role/ })
    .fill("Frontend Developer");
  await page.getByRole("button", { name: /Check profile link/i }).click();
  await expect(
    page.getByRole("main").getByRole("alert").filter({ hasText: /linkedin\.com/i })
  ).toBeVisible();
  expect(aiCalls).toBe(0);

  // Valid member URL advances locally to Step 2
  await page
    .getByLabel("LinkedIn profile link")
    .fill("https://www.linkedin.com/in/sample-dev/?utm_source=share");
  await page.getByRole("button", { name: /Target job description/ }).click();
  await page
    .getByLabel("Job description text")
    .fill(
      "Required skills include React or Vue, TypeScript and accessibility testing. GraphQL is a plus."
    );
  await page.getByRole("button", { name: /Check profile link/i }).click();
  await expect(
    page.getByText("Link format checked", { exact: true })
  ).toBeVisible();
  expect(aiCalls).toBe(0);

  // Mock Task A screenshot response: first returns conflicting handle, then clean match
  let snapshotCall = 0;
  await page.route("**/api/ai/profile-snapshot", async (route) => {
    snapshotCall++;
    if (snapshotCall === 1) {
      await route.fulfill({
        status: 200,
        json: {
          sourceId: "snap-1",
          imageKind: "profile",
          visibleHandle: "different-person",
          excerpts: [
            { section: "headline", text: "Software developer", quality: "clear" },
          ],
          requestId: "req-1",
        },
      });
      return;
    }
    await route.fulfill({
      status: 200,
      json: {
        sourceId: "snap-2",
        imageKind: "profile",
        visibleHandle: "sample-dev",
        excerpts: [
          { section: "headline", text: "Software developer", quality: "clear" },
          {
            section: "about",
            text: "Frontend Developer focused on building clean UI with React and TypeScript.",
            quality: "clear",
          },
          {
            section: "skills",
            text: "React, TypeScript, CSS, Tailwind CSS",
            quality: "clear",
          },
          {
            section: "experience",
            text: "Frontend Developer — Checkout Web App\nBuilt the responsive checkout flow using React and TypeScript.",
            quality: "clear",
          },
        ],
        requestId: "req-2",
      },
    });
  });

  // Upload conflicting screenshot -> pauses merge and disables Confirm and review
  await page
    .locator('input[aria-label="Upload profile screenshots"]')
    .setInputFiles({
      name: "wrong-profile.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
  await page.getByRole("button", { name: /Read 1 screenshot/i }).click();
  await expect(
    page.getByText("Check which profile to review", { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Confirm and review/i })
  ).toBeDisabled();

  // Remove conflicting screenshot and upload matching profile screenshot
  await page.getByRole("button", { name: /Remove Screenshot 1/i }).click();
  await page
    .locator('input[aria-label="Upload profile screenshots"]')
    .setInputFiles({
      name: "my-profile.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
  await page.getByRole("button", { name: /Read 1 screenshot/i }).click();
  await expect(page.getByText(/Screenshot link handle matches/i)).toBeVisible();

  // Confirm extracted local job criteria and proceed to Step 3 review
  await page.getByLabel(/Confirm this job criteria list/i).check();
  await page.getByRole("button", { name: /Confirm and review/i }).click();
  await expect(
    page.getByRole("heading", { name: "Review for Frontend Developer" })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Resumix profile score" })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Job requirement coverage" })
  ).toBeVisible();
});

test("sample workflows for LinkedIn & Naukri: independent drafts, apply/undo, Change target job, URL validation, and clipboard fallback", async ({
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
  await page.goto("/profile-review");

  // LinkedIn sample via Try a sample -> starts at 65/100 with first correction open
  await page.getByRole("button", { name: /Try a sample/i }).click();
  await expect(page.getByText("65", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Name your role in the headline/i })
  ).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("button", { name: /Open About with a concrete project/i })
  ).toHaveAttribute("aria-expanded", "false");

  // Apply headline edit -> score lifts 65 -> 80 (+15), Undo restores 65
  await page.getByRole("button", { name: "Apply change" }).click();
  await expect(page.getByText("80", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("+15")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("65", { exact: true }).first()).toBeVisible();

  // Switch to Naukri -> starts independently on intake; Try a sample opens 70 -> 80
  await page.getByRole("button", { name: "Naukri", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Start with your profile link" })
  ).toBeVisible();
  await page.getByRole("button", { name: /Try a sample/i }).click();
  await expect(page.getByText("70", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Apply change" }).click();
  await expect(page.getByText("80", { exact: true }).first()).toBeVisible();

  // Switch back to LinkedIn -> draft stays independent at 65
  await page.getByRole("button", { name: "LinkedIn", exact: true }).click();
  await expect(page.getByText("65", { exact: true }).first()).toBeVisible();

  // Reject URL-only submission in content field
  const headlineField = page.getByLabel("Headline text", { exact: true });
  await headlineField.fill("https://linkedin.com/in/example-profile");
  await page.getByRole("button", { name: "Review score" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /URL/i })).toBeVisible();

  // Restore valid text and verify clipboard denial manual fallback
  await headlineField.fill("Frontend Developer | React");
  await page.getByRole("button", { name: "Review score" }).click();
  await expect(page.getByText("80", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Copy section", exact: true }).first().click();
  const manualBox = page.getByLabel("Manual copy text for Headline");
  await expect(manualBox).toBeVisible();
  await expect(manualBox).toHaveValue("Frontend Developer | React");
});

test("rejects cross-origin POSTs and cross-account saved resume IDs", async ({
  request,
}) => {
  for (const endpoint of [
    "/api/ai/profile-review",
    "/api/ai/profile-job",
    "/api/ai/profile-snapshot",
  ]) {
    const crossOrigin = await request.post(endpoint, {
      headers: { Origin: "https://evil.example" },
      data: {},
    });
    expect(crossOrigin.status(), endpoint).toBe(403);
  }

  const forbiddenResume = await request.post("/api/ai/profile-review", {
    data: {
      draft: {
        platform: "linkedin",
        targetRole: "Frontend Developer",
        headline: "Frontend Developer | React",
        about: "Built checkout flows with React.",
        skills: "React, TypeScript, CSS",
        experience:
          "Frontend Developer — Shop\nBuilt checkout flow using React.",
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
      await page.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme
      );
      await page.goto("/profile-review");
      await expect(page.locator("html")).toHaveClass(
        new RegExp(`\\b${theme}\\b`)
      );

      // Step 1 intake WCAG AA & typography checks
      const intakeRole = page.getByRole("textbox", { name: /^Target role/ });
      await intakeRole.fill(
        "Principal Distributed Systems and Frontend Architecture Engineering Specialist"
      );
      await expect(intakeRole).toHaveCSS("font-size", "16px");
      const roleLabel = page
        .locator("label")
        .filter({ hasText: /^Target role/ })
        .first();
      await expect(roleLabel).toHaveCSS("font-size", "14px");
      await expect(roleLabel).toHaveCSS("font-weight", "700");
      await checkAccessibleAndNoOverflow(page);

      // Enter sample review to verify Step 3 score-above-edits mobile stacking & 44px tap targets
      await page.getByRole("button", { name: /Try a sample/i }).click();
      const applyHeight = await page
        .getByRole("button", { name: "Apply change" })
        .evaluate((el) => el.getBoundingClientRect().height);
      expect(applyHeight).toBeGreaterThanOrEqual(44);

      if (width < 1024) {
        const scoreBox = await page
          .getByRole("heading", { name: "Resumix profile score" })
          .boundingBox();
        const editsBox = await page
          .getByRole("heading", { name: "Suggested edits" })
          .boundingBox();
        expect(scoreBox && editsBox && scoreBox.y < editsBox.y).toBe(true);
      }

      // Keyboard platform switch & polite screen-reader announcement + reduced motion
      const naukriBtn = page.getByRole("button", {
        name: "Naukri",
        exact: true,
      });
      await naukriBtn.focus();
      await expect(naukriBtn).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("status").filter({ hasText: /Switched to Naukri/i })
      ).toBeAttached();
      await page.getByRole("button", { name: "LinkedIn", exact: true }).click();
      await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
      await checkAccessibleAndNoOverflow(page);
    });
  }
});
