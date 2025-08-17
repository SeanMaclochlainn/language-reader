import { test, expect } from "@playwright/test";
import { createTestUser, registerUser } from "./helpers/auth";

test("user can login", async ({ page }) => {
  const testUser = createTestUser();

  await registerUser(page, testUser);

  // TODO use logout once added
  await page.evaluate(() => localStorage.removeItem("authToken"));

  await page.goto("/login");
  await expect(page.locator("h2")).toContainText("Sign In");

  await page.fill('input[name="email"]', testUser.email);
  await page.fill('input[name="password"]', testUser.password);
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible();
});
