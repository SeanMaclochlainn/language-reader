import { test, expect } from "@playwright/test";

test("documents are viewable on homepage when registered", async ({ page }) => {
  const testUser = {
    username: `testuser_${Date.now()}`,
    email: `test_${Date.now()}@example.com`,
    password: "SecureTestPassword123!",
  };

  await page.goto("/register");

  await expect(page.locator("h2")).toContainText("Create Account");

  await page.fill('input[name="username"]', testUser.username);
  await page.fill('input[name="email"]', testUser.email);
  await page.fill('input[name="password1"]', testUser.password);
  await page.fill('input[name="password2"]', testUser.password);

  await page.click('button[type="submit"]');

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible();
  await expect(
    page.getByText("Error loading documents", { exact: false }),
  ).toHaveCount(0);
});
