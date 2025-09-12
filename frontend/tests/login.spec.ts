import { test, expect } from "@playwright/test";
import { createTestUser, registerUser, logout } from "./helpers/auth";

test("user can login", async ({ page }) => {
  const testUser = createTestUser();
  await registerUser(page, testUser);
  await logout(page);

  await page.fill('input[name="email"]', testUser.email);
  await page.fill('input[name="password"]', testUser.password);
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Language Reader" }),
  ).toBeVisible();
});

test("shows an error for wrong credentials", async ({ page }) => {
  await page.goto("/login");

  await page.fill('input[name="email"]', "nonexistent@example.com");
  await page.fill('input[name="password"]', "WrongPassword!123");
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL(/\/login\/?$/);

  await expect(page.getByRole("alert")).toContainText(
    "Unable to log in with provided credentials.",
  );
});
