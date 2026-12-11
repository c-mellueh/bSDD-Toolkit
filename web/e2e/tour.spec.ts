import { expect, test, type Page } from "@playwright/test";
import { createProject } from "./helpers";

const ORIGIN = `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 8797)}`;
const storage = (local: Record<string, string>) => ({
  cookies: [],
  origins: [{ origin: ORIGIN, localStorage: Object.entries(local).map(([name, value]) => ({ name, value })) }],
});
/** distance between the highlight and the element (the highlight has 6 px padding and slides there) */
async function offset(page: Page, target: string) {
  const el = (await page.locator(`[data-tour="${target}"]`).first().boundingBox())!;
  const spot = (await page.locator(".tour-spotlight").boundingBox())!;
  return Math.max(Math.abs(spot.x + 6 - el.x), Math.abs(spot.y + 6 - el.y), Math.abs(spot.width - 12 - el.width), Math.abs(spot.height - 12 - el.height));
}
const tour = (page: Page) => page.getByRole("dialog", { name: /./ }).filter({ has: page.locator("#tour-title") });

test.describe("start page tour", () => {
  test.use({ storageState: storage({ "bsdd-cookie-notice": "true" }) });

  test("runs on the first visit, points at the parts and can be restarted", async ({ page }) => {
    await page.goto("/");
    await expect(tour(page)).toContainText("Welcome to the bSDD Toolkit");
    await expect(tour(page)).toContainText("1 of 8");
    await page.getByRole("button", { name: "Next" }).click();
    await expect(tour(page)).toContainText("Start a new dictionary");
    // the highlight surrounds the "New dictionary" card
    await expect.poll(() => offset(page, "start-new")).toBeLessThan(2);
    await page.keyboard.press("ArrowLeft");
    await expect(tour(page)).toContainText("Welcome");
    await page.keyboard.press("Escape");
    await expect(tour(page)).toHaveCount(0);

    await page.reload();
    await expect(page.getByText("New dictionary")).toBeVisible();
    await page.waitForTimeout(800);
    await expect(tour(page)).toHaveCount(0); // seen: not again by itself

    await page.getByRole("button", { name: "Getting started" }).click();
    for (let i = 0; i < 7; i++) await page.getByRole("button", { name: "Next" }).click();
    await expect(tour(page)).toContainText("8 of 8");
    await page.getByRole("button", { name: "Done" }).click();
    await expect(tour(page)).toHaveCount(0);
  });
});

test.describe("first visit", () => {
  test.use({ storageState: storage({}) });

  test("the tour waits for the cookie notice", async ({ page }) => {
    await page.goto("/");
    const notice = page.getByRole("region", { name: "Cookie notice" });
    await expect(notice).toBeVisible();
    await page.waitForTimeout(800);
    await expect(tour(page)).toHaveCount(0);
    await notice.getByRole("button", { name: "OK" }).click();
    await expect(tour(page)).toContainText("Welcome to the bSDD Toolkit");
  });
});

test.describe("editor tour", () => {
  test.use({ storageState: storage({ "bsdd-cookie-notice": "true", "bsdd-tours-seen": '["start"]' }) });

  test("runs when a dictionary is opened for the first time", async ({ page, request }) => {
    const id = await createProject(request);
    await page.goto(`/p/${id}`);
    await expect(tour(page)).toContainText("The dictionary editor");
    await page.getByRole("button", { name: "Next" }).click();
    await expect(tour(page)).toContainText("Overview");
    await expect.poll(() => offset(page, "nav-overview")).toBeLessThan(2);
    // through to the end
    for (let i = 0; i < 13; i++) await page.keyboard.press("ArrowRight");
    await expect(tour(page)).toContainText("15 of 15");
    await expect.poll(() => offset(page, "header-help")).toBeLessThan(2); // the help button in the header
    await page.getByRole("button", { name: "Done" }).click();
    await expect(tour(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("button", { name: "Getting started" })).toBeVisible();
    await page.waitForTimeout(800);
    await expect(tour(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Getting started" }).click();
    await expect(tour(page)).toContainText("The dictionary editor");
  });
});
