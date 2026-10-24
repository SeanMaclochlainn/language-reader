import { test, expect, type Page } from "@playwright/test";
import { loginByApi } from "./helpers/auth";

test.describe.configure({ mode: "serial" });

const drag = async (
  page: Page,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Promise<void> => {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 12 });
  await page.mouse.up();
};

test("documents are listed after login", async ({ page }) => {
  await loginByApi(page);

  await expect(page.locator(".document-item")).not.toHaveCount(0);
});

test("user can retry a failed explanation", async ({ page }) => {
  await loginByApi(page);

  await page.goto("/documents");
  await page
    .getByRole("link", { name: "Document with failed explanation" })
    .click();

  await page.locator(".document-sentence").click();
  await expect(page.getByText("Failed to generate explanation.")).toBeVisible();

  await page.getByRole("button", { name: "Retry" }).click();

  await expect(page.getByText("Prompt used:")).toBeVisible({
    timeout: 10000,
  });

  await expect(
    page.getByText("Failed to generate explanation."),
  ).not.toBeVisible();
});

test("does not treat inline explanation text as document text", async ({
  page,
}) => {
  await loginByApi(page);
  await page.getByRole("link", { name: "Short document" }).click();

  const sentence = page.locator(".document-sentence");
  await sentence.click();
  await page.getByRole("button", { name: "Show in document" }).click();
  await page.getByRole("button", { name: "Close" }).click();

  const explanationText = page.getByText(
    "An informal first-person pronoun often used by male speakers.",
  );
  const dragPoints = await explanationText.evaluate((element) => {
    const range = document.createRange();
    range.setStart(element.firstChild!, 0);
    range.setEnd(element.firstChild!, 11);
    const bounds = range.getBoundingClientRect();
    return {
      start: {
        x: bounds.left + 1,
        y: bounds.top + bounds.height / 2,
      },
      end: {
        x: bounds.right - 1,
        y: bounds.top + bounds.height / 2,
      },
    };
  });

  await drag(page, dragPoints.start, dragPoints.end);

  await expect(page.locator(".sentence-explanation-panel")).toHaveCount(0);

  await sentence.click();
  await page.getByRole("button", { name: "Hide" }).click();
});
