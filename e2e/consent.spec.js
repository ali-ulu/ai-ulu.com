import { test, expect } from "@playwright/test";

// The Google tag must stay off until the visitor accepts, and stay off after a rejection.
async function stubGoogle(page) {
  const hits = [];
  await page.route("https://agent.ai-ulu.com/**", (route) => route.abort());
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => {
    hits.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
  });
  return hits;
}

test("first visit asks, and nothing from Google loads until Kabul et", async ({ page }) => {
  const hits = await stubGoogle(page);
  await page.goto("/");
  const banner = page.getByRole("region", { name: "Çerez tercihi" });
  await expect(banner).toBeVisible();
  await expect(banner.getByRole("button", { name: "Reddet" })).toBeVisible();
  expect(hits).toHaveLength(0);
  await banner.getByRole("button", { name: "Kabul et" }).click();
  await expect(banner).toBeHidden();
  await expect.poll(() => hits.length).toBeGreaterThan(0);
});

test("Reddet is remembered and the footer link reopens the choice", async ({ page }) => {
  const hits = await stubGoogle(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Reddet" }).click();
  await page.reload();
  await expect(page.getByRole("region", { name: "Çerez tercihi" })).toHaveCount(0);
  expect(hits).toHaveLength(0);
  await page.getByRole("button", { name: "Çerez tercihleri" }).click();
  await expect(page.getByRole("region", { name: "Çerez tercihi" })).toBeVisible();
});
