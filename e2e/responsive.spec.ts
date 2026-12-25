import { expect, type Locator } from "@playwright/test";
import { test } from "./session";

async function expectTouchTarget(control: Locator) {
  await expect(control).toBeVisible();
  const box = await control.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
}

test("phone header and overlay controls keep their touch targets in both themes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/ats-checker");
  const theme = page.getByRole("button", { name: "Switch to dark mode" });
  await expectTouchTarget(theme);
  await theme.click();
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
  const menu = page.getByRole("button", { name: "Open navigation menu" });
  await expectTouchTarget(menu);
  await menu.click();
  const close = page.getByRole("dialog").getByRole("button", { name: "Close" });
  await expectTouchTarget(close);
  await close.click();
  await expect(menu).toBeFocused();
});

test("version controls and bullet text fit the smallest phone layout", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/resume/phase8");
  await page.getByRole("button", { name: "Version history" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Version name")).toBeVisible();
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Resume section", { exact: true }).selectOption("experience");
  const bullet = page.getByLabel("Bullet 1", { exact: true });
  await expect(bullet).toBeVisible();
  expect((await bullet.boundingBox())!.width).toBeGreaterThanOrEqual(200);
  await expectTouchTarget(page.getByRole("button", { name: "Drag to reorder bullet 1" }));
  await page.getByRole("button", { name: "Quantify", exact: true }).first().click();
  await expect(
    dialog.getByRole("button", { name: "Ask quantifying questions" })
  ).toBeInViewport();
});

test("keyboard selection stays visible when the command list wraps in landscape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("/resume/phase8");
  await expect(page.getByRole("button", { name: "Version history" })).toBeVisible();
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  const search = dialog.getByRole("combobox");
  await expect(search).toBeFocused();
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await search.press("ArrowUp");
  await expect(dialog.getByRole("option").last()).toBeInViewport({ ratio: 0.95 });
  await search.press("ArrowDown");
  await expect(dialog.getByRole("option").first()).toBeInViewport({ ratio: 0.95 });
  await search.press("Escape");
  await expect(dialog).toBeHidden();
});

test("mobile project highlights can be edited, reordered and removed", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/editor-preview");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Resume section", { exact: true }).selectOption("projects");
  await page.getByRole("button", { name: "Add project", exact: true }).click();
  const project = page
    .locator('[data-slot="card"]')
    .filter({
      has: page.getByRole("button", { name: "Add highlight" }),
    })
    .last();
  await project.getByRole("button", { name: "Add highlight" }).click();
  const second = project.getByLabel("Highlight 2", { exact: true });
  await second.fill("Cut page load time by 20%.");
  await project.getByRole("button", { name: "Move project highlight 2 up" }).click();
  await expect(project.getByLabel("Highlight 1", { exact: true })).toHaveValue(
    "Cut page load time by 20%."
  );
  await project.getByRole("button", { name: "Delete project highlight 2" }).click();
  await expect(second).toHaveCount(0);
});
