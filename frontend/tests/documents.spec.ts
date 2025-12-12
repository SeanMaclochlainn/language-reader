import { test, expect } from "@playwright/test";
import { fixtureUser, login } from "./helpers/auth";

test("documents are listed after login", async ({ page }) => {
  await login(page, fixtureUser);

  await expect(page.locator(".document-item")).not.toHaveCount(0);
});
