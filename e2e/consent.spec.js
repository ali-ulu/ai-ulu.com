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

test("after consent, the home form reports generate_lead to GA with no personal data", async ({ page }) => {
  const hits = await stubGoogle(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Kabul et" }).click();
  await expect.poll(() => hits.some((u) => u.includes("gtm.js"))).toBe(true);
  await page.fill("#name", "Test Ziyaretçi");
  await page.fill("#reach", "test@example.com");
  await page.fill("#msg", "Merhaba, bir site istiyorum.");
  await page.locator('#lead-form button[type="submit"]').click();
  await expect(page.locator("#pm-thanks")).toBeVisible({ timeout: 5000 });
  // The stubbed gtm.js is empty, so check what the page queued for the Google tag.
  const queued = await page.evaluate(() => window.dataLayer.map((x) => JSON.stringify(Array.from(x))));
  const lead = queued.filter((x) => x.includes("generate_lead"));
  expect(lead).toEqual(['["event","generate_lead",{"lead_source":"home_form"}]']);
  expect(queued.join(" ")).not.toMatch(/example\.com|Test Ziyaret|Merhaba/);
});
