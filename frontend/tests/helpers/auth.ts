import { expect, Page } from "@playwright/test";

export async function loginByApi(page: Page): Promise<void> {
  await page.goto("/");
  const csrfCookie = (await page.context().cookies()).find(
    (candidate) => candidate.name === "csrftoken",
  );

  if (!csrfCookie) {
    throw new Error("csrftoken cookie not found");
  }

  const response = await page.request.post(
    "/api/_allauth/browser/v1/auth/login",
    {
      headers: {
        "X-CSRFToken": csrfCookie.value,
      },
      data: {
        email: "testuser@example.com",
        password: "TestPassword123!",
      },
    },
  );

  expect(response.ok()).toBeTruthy();

  await page.goto("/documents");
  await expect(page).toHaveURL("/documents");
}
