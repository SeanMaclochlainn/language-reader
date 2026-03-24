import { expect, Page } from "@playwright/test";
export const fixtureUser = {
  email: "testuser@example.com",
  password: "TestPassword123!",
};

export async function login(
  page: Page,
  user: { email: string; password: string },
): Promise<void> {
  await page.goto("/login");
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL("/");
}

export async function logout(page: Page): Promise<void> {
  await page.click('button:has-text("Logout")');
  await expect(page).toHaveURL("/login");
}
