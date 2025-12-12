import { expect, Page } from "@playwright/test";
import { randomUUID } from "crypto";

export const fixtureUser = {
  email: "testuser@example.com",
  password: "TestPassword123!",
};

export function createTestUser() {
  return {
    email: `test_${randomUUID()}@example.com`,
    password: "SecureTestPassword123!",
  };
}

export async function login(
  page: Page,
  user: { email: string; password: string },
) {
  await page.goto("/login");
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL("/");
}

export async function registerUser(
  page: Page,
  user: { email: string; password: string },
) {
  await page.goto("/register");
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password1"]', user.password);
  await page.fill('input[name="password2"]', user.password);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL("/");
}

export async function logout(page: Page) {
  await page.click('button:has-text("Logout")');
  await expect(page).toHaveURL("/login");
}
