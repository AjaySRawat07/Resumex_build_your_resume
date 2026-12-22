import { expect } from "@playwright/test";
import { test } from "./session";

test("phone setup keeps answers through back, reload, template selection and editing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/onboarding");
  const next = page.getByRole("button", { name: "Continue" });
  await expect(next).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: /Land my first job/ }).press("Enter");
  await next.click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByRole("button", { name: /Up to 1 year/ }).click();
  await next.click();
  const role = page.getByLabel("Target role");
  await page.getByRole("button", { name: "Data Analyst" }).click();
  await role.fill("Research Analyst");
  await page.getByRole("button", { name: /Job description/ }).click();
  const job = page.getByLabel("Target job description");
  const posting = "Research and analyse economic data. ".repeat(120);
  await job.fill(posting);
  await page.goBack();
  await expect(page.getByRole("button", { name: /Up to 1 year/ })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await next.click();
  await page.reload();
  await expect(job).toHaveValue(posting);
  await expect(role).toHaveValue("Research Analyst");
  await page.getByRole("button", { name: "Pick template" }).click();
  await expect(page).toHaveURL(/templates\?from=onboarding/);
  await page.getByRole("button", { name: "Use recommended template" }).click();
  await expect(page).toHaveURL(/editor-preview/);
  await expect(page.getByLabel("Job description", { exact: true })).toHaveValue(posting);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.locator(".a4-paper-sheet")).toContainText(/Research Analyst/i);
});

test("upload starts in the PDF checker without spending a check", async ({ page }) => {
  let posted = false;
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().endsWith("/api/ai/parse-resume")) posted = true;
  });
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Upload PDF" }).click();
  await page.getByRole("button", { name: "Resume check" }).click();
  await expect(page.getByRole("button", { name: "Choose PDF" })).toBeVisible();
  expect(posted).toBe(false);
});

test("sharing requires sign-in, supports PDF review and can be revoked", async ({
  page,
  context,
  baseURL,
  browser,
}) => {
  await context.addCookies([{ name: "new-user", value: "share-owner", url: baseURL! }]);
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.goto("/resume/master");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: "Share resume" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("sign in");
  await dialog.getByRole("button", { name: "Enable shared link" }).click();
  const link = dialog.getByLabel("Resume link");
  await expect(link).toBeVisible();
  const url = await link.inputValue();
  await dialog.getByRole("button", { name: "Copy link" }).click();
  await expect(dialog.getByText("Copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  const viewer = await browser.newPage({ viewport: { width: 320, height: 700 } });
  try {
    await viewer.context().clearCookies();
    await viewer.goto(url);
    expect(new URL(viewer.url()).pathname).toBe("/login");
    expect(new URL(viewer.url()).searchParams.get("redirect_url")).toBe(new URL(url).pathname);
    await viewer.getByRole("button", { name: "Test login" }).click();
    await expect(viewer).toHaveURL(url);
    await expect(viewer.locator(".a4-paper-sheet")).toBeVisible();
    await viewer.getByRole("button", { name: "PDF pages" }).click();
    await expect(viewer.getByLabel("PDF page 1", { exact: true })).toBeVisible();
    const zoomIn = viewer.getByRole("button", { name: "Zoom in" });
    const previous = viewer.getByRole("button", { name: "Previous PDF page" });
    expect((await zoomIn.boundingBox())?.y).toBe((await previous.boundingBox())?.y);
    await zoomIn.click();
    await expect(viewer.getByText("125%")).toBeVisible();
    const download = viewer.waitForEvent("download");
    await viewer.getByRole("button", { name: "PDF", exact: true }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
    await dialog.getByRole("button", { name: "Turn off sharing" }).click();
    await expect(link).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /Actions for/ })).toBeFocused();
    expect((await viewer.reload())?.status()).toBe(404);
  } finally {
    await viewer.close();
  }
});

test("feedback validation and failed delivery preserve the report", async ({ page }) => {
  await page.goto("/resume/phase8");
  const trigger = page.getByRole("button", { name: "Report an AI suggestion" });
  await trigger.click();
  const topic = page.getByRole("combobox");
  await expect(topic).toHaveValue("Job match");
  await topic.selectOption("Summary");
  const field = page.getByLabel("What was incorrect?", { exact: false });
  await field.fill("    no ");
  const send = page.getByRole("button", { name: "Send feedback" });
  await expect(send).toBeDisabled();
  const message = "The rewrite added an unsupported number.";
  await field.fill(message);
  await send.click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("not configured");
  await expect(field).toHaveValue(message);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(topic).toHaveValue("Summary");
  await expect(field).toHaveValue(message);
});
