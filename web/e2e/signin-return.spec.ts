import { expect, test } from "@playwright/test";

// "Sign in with buildingSMART" can be registered with the start page as return address
// (BSDD_REDIRECT_URI=https://example.org/): the start page then completes the sign-in.

test("start page completes a sign-in started in this tab", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      sessionStorage.setItem("bsdd-auth-flow", JSON.stringify({ verifier: "v", state: "expected", returnTo: "/" }));
    }
  });
  await page.goto("/?code=abc&state=other");
  // the state does not match: the sign-in is refused and the start page is shown
  await expect(page.getByText("The sign-in could not be verified")).toBeVisible();
  await expect(page.getByText("New dictionary")).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("start page ignores code parameters without a pending sign-in", async ({ page }) => {
  await page.goto("/?code=abc&state=xyz");
  await expect(page.getByText("New dictionary")).toBeVisible();
  await expect(page.getByText("The sign-in could not be verified")).toHaveCount(0);
});
