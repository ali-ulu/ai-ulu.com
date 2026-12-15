import { test, expect } from "@playwright/test";

// Visual regression: catch a CSS change that silently breaks layout. Only the
// stable, deterministic pages are snapshotted — the home page scrubs a 3D film
// on scroll, so it is excluded. The first run writes the baselines under
// e2e/visual.spec.js-snapshots/; commit them and later runs compare.
//
// Update baselines on purpose with: npx playwright test --update-snapshots
const PAGES = [
  { name: "calismalar", path: "/calismalar/" },
  { name: "blog", path: "/blog/" },
  { name: "gizlilik", path: "/gizlilik/" },
  { name: "kullanim-sartlari", path: "/kullanim-sartlari/" },
  { name: "404", path: "/bu-sayfa-yok/" },
];

test.describe("visual regression", () => {
  for (const { name, path } of PAGES) {
    test(`${name} looks the same`, async ({ page }, testInfo) => {
      // Baselines are engine-specific, so the snapshots only run on the desktop
      // chromium project. Mobile viewports are covered by the responsive test.
      test.skip(testInfo.project.name !== "chromium", "baselines are chromium-only");
      // The Lara chat widget is served live from agent.ai-ulu.com; keep it out of baselines.
      await page.route("https://agent.ai-ulu.com/**", (route) => route.abort());
      // The cookie banner is not part of the page layout; a saved choice keeps it out of baselines.
      await page.addInitScript(() => localStorage.setItem("ai-ulu-consent", "denied"));
      await page.goto(path);
      // Let fonts settle so the text raster is identical between runs.
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        animations: "disabled",
        maxDiffPixelRatio: 0.01,
      });
    });
  }
});
