import { expect } from "@playwright/test";
import { test } from "./session";

test("first visit offers building or uploading without sample documents", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "new-user", value: "1", url: baseURL! }]);
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "New resume" })).toHaveAttribute(
    "href",
    "/onboarding"
  );
  await expect(page.getByRole("link", { name: "Upload PDF" })).toHaveAttribute(
    "href",
    "/ats-checker"
  );
  await expect(page.getByText("Continue editing")).toHaveCount(0);
});

test("mobile panels keep draft, active section and scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto("/editor-preview");
  const panel = (name: string) => page.getByRole("button", { name, exact: true });
  const job = page.getByLabel("Job description", { exact: true });
  const posting = "Python and TypeScript developer working on databases.";
  await job.fill(posting);
  await panel("Edit").click();
  const field = page.getByLabel("Full name", { exact: true });
  await field.fill("Avery Patel");
  const editor = page.getByRole("region", { name: "Edit resume" });
  await editor.evaluate((el) => (el.scrollTop = 235));
  const scroll = await editor.evaluate((el) => el.scrollTop);
  expect(scroll).toBeGreaterThan(0);
  await panel("Preview").click();
  await expect(page.locator(".a4-paper-sheet")).toContainText("Avery Patel");
  await panel("Job match").click();
  await expect(job).toHaveValue(posting);
  await panel("Edit").click();
  await expect(field).toHaveValue("Avery Patel");
  await expect.poll(() => editor.evaluate((el) => el.scrollTop)).toBe(scroll);
  const section = page.getByLabel("Resume section", { exact: true });
  await section.selectOption("experience");
  await panel("Preview").click();
  await panel("Edit").click();
  await expect(section).toHaveValue("experience");
  await panel("Editor options").click();
  await page.getByRole("menuitem", { name: "Undo" }).click();
  await section.selectOption("profile");
  await expect(field).not.toHaveValue("Avery Patel");
});

test("dashboard actions require confirmation and a stale copy cannot overwrite edits", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Continue editing" })).toHaveAttribute(
    "href",
    "/resume/phase8"
  );
  await page
    .getByRole("button", { name: /Actions for/ })
    .first()
    .click();
  await expect(page.getByRole("menuitem", { name: "Share resume" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Delete resume" }).click();
  await expect(page.getByRole("heading", { name: "Delete main resume?" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Tailor a copy" }).click();
  await page.getByLabel("Company name").fill("Sample company");
  await page.getByLabel("Target role").fill("Analyst");
  await page.getByRole("button", { name: "Create & open editor" }).click();
  await expect(page).toHaveURL(/\/resume\//);
  const second = await context.newPage();
  await second.goto(page.url());
  const title = second.getByLabel("Document Name");
  await expect(title).toHaveValue("Sample company — Analyst");
  await page.getByLabel("Document Name").fill("Newer application");
  const status = page.getByTestId("autosave-status");
  await expect(status).toContainText("Saving");
  await expect(status).toContainText("Saved");
  await title.fill("Older application");
  const alert = second.locator("header").getByRole("alert");
  await expect(alert).toContainText("another tab");
  await alert.getByRole("button", { name: "Retry" }).click();
  await expect(alert).toContainText("another tab");
  await expect(title).toHaveValue("Older application");
  await second.close();
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Actions for Newer application" }).click();
  await expect(page.getByRole("menuitem", { name: "Create cover letter" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Delete resume" }).click();
  await page.getByRole("button", { name: "Delete copy" }).click();
  await expect(page.getByText("Newer application")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Continue editing" })).toHaveAttribute(
    "href",
    "/resume/phase8"
  );
});

test("undoing an added skill makes its keyword available again", async ({ page }) => {
  await page.goto("/editor-preview");
  await page
    .getByLabel("Job description", { exact: true })
    .fill("We need a developer with experience using Kubernetes, Terraform and PostgreSQL.");
  const keywords = page.locator("details").filter({ hasText: "Add a missing skill" });
  await keywords.locator("summary").click();
  const skill = keywords.getByRole("button").first();
  const name = await skill.innerText();
  await skill.click();
  const option = keywords.getByRole("button", { name, exact: true });
  await expect(option).toHaveCount(0);
  await page.getByRole("button", { name: /Undo \(Ctrl\+Z\)/ }).click();
  await expect(option).toBeEnabled();
});
