import { test, expect } from "@playwright/test";
import { fixtureUser, login } from "./helpers/auth";

test("documents are listed after login", async ({ page }) => {
  await login(page, fixtureUser);

  await expect(page.locator(".document-item")).not.toHaveCount(0);
});

test("user can retry a failed explanation", async ({ page }) => {
  await login(page, fixtureUser);

  await page.goto("/");
  await page
    .getByRole("link", { name: "Document with failed explanation" })
    .click();

  await expect(page.getByText("Failed to generate explanation.")).toBeVisible();

  await page.getByRole("button", { name: "Retry" }).click();

  await expect(page.getByText("Mock explanation for:")).toBeVisible({
    timeout: 10000,
  });

  await expect(
    page.getByText("Failed to generate explanation."),
  ).not.toBeVisible();
});
