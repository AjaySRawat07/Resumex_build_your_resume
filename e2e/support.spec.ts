import { expect } from "@playwright/test";
import { test } from "./session";

test("unavailable sign-up still offers a guest resume check", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/sign-up");
  await expect(page.getByRole("heading", { name: "Sign-up is unavailable" })).toBeVisible();
  await page.getByRole("link", { name: "Check my resume" }).click();
  await expect(page).toHaveURL(/\/ats-checker$/);
});

test("footer dialogs return keyboard focus and fit a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/pricing");
  for (const name of ["Privacy policy", "Terms of service", "Contact"]) {
    const trigger = page.getByRole("button", { name, exact: true });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
});

test("a feedback error and retry remain visible in landscape", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("/resume/phase8");
  await page.getByRole("button", { name: "Report an AI suggestion" }).click();
  const field = page.getByLabel("What was incorrect?", { exact: false });
  await field.fill("This suggestion changed my job title.");
  const send = page.getByRole("button", { name: "Send feedback" });
  await send.click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeInViewport({ ratio: 1 });
  await expect(send).toBeInViewport({ ratio: 1 });
  await expect(field).toHaveValue("This suggestion changed my job title.");
});
