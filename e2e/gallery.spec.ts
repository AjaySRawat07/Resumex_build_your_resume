import { expect } from "@playwright/test";
import { test } from "./session";
import { ATS_XRAY_MEASURED_PASS_IDS } from "../src/components/templates/ats-xray-results";
import { TEMPLATE_REGISTRY } from "../src/components/templates/registry";

test.describe("Guest homepage", () => {
  test.use({ signedIn: false });

  test("public navigation and sample edit need no sign-in or scan", async ({ page }) => {
    const scans: string[] = [];
    page.on("request", (req) => {
      if (req.method() === "POST" && req.url().includes("parse-resume")) scans.push(req.url());
    });
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Check my resume" })).toHaveAttribute(
      "href",
      "/ats-checker"
    );
    await expect(page.getByRole("link", { name: "Build a resume" })).toHaveAttribute(
      "href",
      "/login?redirect_url=%2Fonboarding"
    );
    await page.getByRole("navigation").getByText("Templates").click();
    await expect(page.getByRole("heading", { name: "Choose a template" })).toBeInViewport();
    await page.getByRole("button", { name: "See all 20" }).click();
    await expect(page.getByRole("button", { name: /^Preview / })).toHaveCount(
      TEMPLATE_REGISTRY.length
    );
    const labelled = TEMPLATE_REGISTRY.filter((t) => ATS_XRAY_MEASURED_PASS_IDS.has(t.id));
    await expect(page.getByText("Clear text order", { exact: true })).toHaveCount(
      labelled.length
    );
    for (const template of labelled) {
      await expect(
        page.getByRole("button", { name: "Preview " + template.name }).locator("..")
      ).toContainText("Clear text order");
    }
    await page.getByRole("navigation").getByText("How it works").click();
    await page.getByRole("button", { name: "Before" }).click();
    await expect(page.getByText(/Worked on document pages/)).toBeVisible();
    await page.getByRole("button", { name: "After" }).click();
    await expect(
      page.locator("#how-it-works").getByText(/Migrated enterprise document views/)
    ).toBeVisible();
    expect(scans).toEqual([]);
  });

  test("the tablet shelf fits one row and expands to the full gallery", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/#templates");
    const previews = page.getByRole("button", { name: /^Preview / });
    await expect(previews).toHaveCount(3);
    await page.getByRole("button", { name: "See all 20" }).click();
    await expect(previews).toHaveCount(TEMPLATE_REGISTRY.length);
  });

  test("an exhausted guest gets the checker return path", async ({ page }) => {
    await page.route("**/api/ai/parse-resume", (route) =>
      route.fulfill({
        json: { authenticated: false, guestAllowance: { limit: 2, remaining: 0, used: 2 } },
      })
    );
    await page.goto("/");
    const check = page.getByRole("link", { name: "Sign in to check" });
    await expect(check).toHaveAttribute("href", "/login?redirect_url=%2Fats-checker");
    await expect(page.getByText(/0 free checks left/)).toBeVisible();
  });

  test("phone filters, colour and template survive sign-in and reach the editor", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("dialog").getByText("Templates").click();
    await expect(page.getByRole("heading", { name: "Choose a template" })).toBeInViewport();
    await page.getByRole("button", { name: "See all 20" }).click();
    await page.getByRole("button", { name: /Filters/ }).click();
    await page.getByRole("button", { name: "ATS Simple" }).click();
    await page.getByRole("button", { name: "Apply Emerald accent ink" }).click();
    await page.getByRole("button", { name: "Show templates" }).click();
    await page.getByRole("button", { name: "Preview Pure Simple ATS Resume" }).click();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("115%")).toBeVisible();
    await page.getByRole("link", { name: "Sign in to use" }).click();
    await page.getByRole("button", { name: "Test login" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Pure Simple ATS Resume");
    await expect(
      dialog.getByRole("button", { name: "Apply Emerald accent ink" })
    ).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: "Use template" }).click();
    await expect(page).toHaveURL(/editor-preview/);
    await expect(page.getByTestId("autosave-status")).toBeVisible();
    const state = await page.evaluate(
      () => JSON.parse(localStorage.getItem("resumix_guest_draft")!).state
    );
    expect(state).toMatchObject({ templateId: "pure-ats-left", accentColor: "#059669" });
  });
});

test("signed-in navigation, deep links and keyboard preview", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner").getByText("My resumes")).toBeVisible();
  await page.getByRole("navigation").getByText("Templates").click();
  await expect(page).toHaveURL(/\/templates$/);
  await page.goto("/templates?category=Tech+%26+FAANG");
  const tile = page.getByRole("button", { name: "Preview Cobalt Developer Resume" });
  await expect(tile).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Preview White Minimalist Timeline" })
  ).toHaveCount(0);
  await tile.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("Clear text order");
  await page.keyboard.press("Escape");
  await expect(tile).toBeFocused();
  await page.getByRole("link", { name: "Pricing" }).click();
  await expect(page.getByRole("heading", { name: "Free preview" })).toBeVisible();
});
