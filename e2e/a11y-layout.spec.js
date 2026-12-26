import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";

// axe in jsdom (test/a11y.test.js) can only run the rules that need no layout, so
// colour contrast and landmark/structure rules were never checked. This runs the
// same engine in a real browser, which is where those rules exist.
const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const pages = ["/", "/calismalar/", "/sablonlar/", "/blog/", "/sss/", "/checkup/", "/kaynaklar/", "/teklif-hesapla/", "/hakkimizda/", "/en/"];

for (const path of pages) {
  test(`axe finds no violations on ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    // Contrast sampled mid fade-in reads as a violation: let the short entry
    // animations finish. The 8s preloader fallback is excluded on purpose.
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter((a) => a.effect.getComputedTiming().endTime < 3000)
      .map((a) => a.finished.catch(() => {}))));
    await page.addScriptTag({ content: axeSrc });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run(document, { resultTypes: ["violations"] });
      return result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        targets: v.nodes.map((n) => n.target.join(" ")),
      }));
    });
    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });
}
