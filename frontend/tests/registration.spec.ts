import { test, expect } from "@playwright/test";
import { createTestUser, registerUser } from "./helpers/auth";

test("documents are viewable on homepage when registered", async ({ page }) => {
  const testUser = createTestUser();

  await registerUser(page, testUser);

  await expect(
    page.getByRole("heading", { name: "Language Reader" }),
  ).toBeVisible();
});
