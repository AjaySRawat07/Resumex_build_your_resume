import { test } from "./session";
import { expect } from "@playwright/test";

test("only approved edits survive reload and versions restore the original", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1360, height: 1080 });
  await page.goto("/resume/phase8");
  const history = page.getByRole("button", { name: "Version history" });
  const dialog = page.getByRole("dialog");
  await history.click();
  await dialog.getByLabel("Version name").fill("Original draft");
  await dialog.getByRole("button", { name: "Save version" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Tailor to job" }).click();
  await expect(
    dialog.getByText("AI is unavailable.", { exact: false })
  ).toBeVisible();
  const apply = dialog.getByRole("button", { name: /Apply selected/ });
  await expect(apply).toBeDisabled();
  await dialog.getByRole("checkbox", { name: /Bullet 1/ }).check();
  await expect(apply).toHaveText("Apply selected (1)");
  await expect(dialog.getByText("+4 points")).toBeVisible();
  await dialog.screenshot({
    path: info.outputPath("review.png"),
    animations: "disabled",
  });
  await apply.click();
  await expect(dialog).toBeHidden();
  await page.getByLabel("Document Name").fill("Approved draft");
  await expect(page.getByTestId("autosave-status")).toContainText("Saving");
  await expect(page.getByTestId("autosave-status")).toContainText("Saved");
  await page.reload();
  await expect(page.getByLabel("Document Name")).toHaveValue("Approved draft");
  await page.setViewportSize({ width: 360, height: 800 });
  await history.click();
  await dialog.getByRole("button", { name: /Original draft/ }).click();
  await expect(dialog.getByText("Built", { exact: true })).toBeVisible();
  await expect(
    dialog.getByText("Responsible for building", { exact: true })
  ).toBeVisible();
  await expect(dialog.getByText("Skills", { exact: true })).toHaveCount(0);
  await expect(dialog.getByText("Automated", { exact: true })).toHaveCount(0);
  await dialog.screenshot({
    path: info.outputPath("restore.png"),
    animations: "disabled",
  });
  await dialog.getByRole("button", { name: "Restore this version" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await history.click();
  await expect(dialog.getByText("Before restore")).toBeVisible();
  await dialog.getByRole("button", { name: /Original draft/ }).click();
  await expect(
    dialog.getByText("This version matches the current resume.")
  ).toBeVisible();
});
