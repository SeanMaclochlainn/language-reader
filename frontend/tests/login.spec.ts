import { test, expect } from "@playwright/test";
import { fixtureUser, login, logout } from "./helpers/auth";

test("user can login", async ({ page }) => {
  await login(page, fixtureUser);
  await logout(page);

  await page.fill('input[name="email"]', fixtureUser.email);
  await page.fill('input[name="password"]', fixtureUser.password);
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
    "We couldn't sign you in. Please try again.",
  );
});
