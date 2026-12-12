import { test, expect } from "@playwright/test";

// Critical paths a visitor takes. These run against the built site, so a change
// that breaks the form, the WhatsApp handoff or the 404 page fails here.

test("@crossbrowser home loads with a working lead form that submits and confirms", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Lara/);

  const form = page.locator("#lead-form");
  await expect(form).toBeVisible();

  await page.fill("#name", "Test Ziyaretçi");
  await page.fill("#reach", "test@example.com");
  await page.fill("#msg", "Merhaba, bir site istiyorum.");
  await form.locator('button[type="submit"]').click();

  // The success path hides the form and reveals the thank-you block.
  await expect(page.locator("#pm-thanks")).toBeVisible({ timeout: 5000 });
  await expect(form).toBeHidden();
});

test("the lead form will not submit while required fields are empty", async ({ page }) => {
  await page.goto("/");
  let posted = false;
  await page.route("**/api/lead", (route) => {
    posted = true;
    route.fulfill({ status: 200, body: JSON.stringify({ ok: true }) });
  });
  await page.locator('#lead-form button[type="submit"]').click();
  // Required fields block the submit, so nothing is sent and the form stays.
  await expect(page.locator("#lead-form")).toBeVisible();
  expect(await page.locator("#name").evaluate((el) => !el.checkValidity())).toBe(true);
  expect(posted).toBe(false);
});

test("@crossbrowser WhatsApp links point at wa.me with the number", async ({ page }) => {
  await page.goto("/");
  const links = page.locator('a[href^="https://wa.me/"]');
  expect(await links.count()).toBeGreaterThan(0);
  const href = await links.first().getAttribute("href");
  expect(href).toContain("wa.me/905079581642");
});

test("@crossbrowser checkup offers a site-specific quote and a free report", async ({ page }) => {
  await page.route("**/api/checkup?*", async (route) => {
    const host = new URL(route.request().url()).searchParams.get("site");
    const scored = host === "ornek.com";
    await route.fulfill({
      json: {
        host,
        score: scored ? 72 : null,
        grade: scored ? "C" : null,
        categories: [],
        checks: scored ? [{
          status: "fail", label: "Telefon bağlantısı", detail: "Bulunamadı",
          fix: "Tıklanabilir telefon numarası ekleyin.", max: 4, points: 0,
        }] : [],
      },
    });
  });
  await page.goto("/checkup/");
  const quote = page.getByRole("link", { name: "WhatsApp’tan teklif iste" });
  const address = page.getByRole("textbox", { name: "Site adresi" });
  const run = page.getByRole("button", { name: "Test et" });
  await expect(quote).toBeHidden();

  await address.fill("ornek.com");
  await run.click();
  await expect(quote).toBeVisible();
  const url = new URL(await quote.getAttribute("href"));
  expect(url.origin + url.pathname).toBe("https://wa.me/905079581642");
  expect(url.searchParams.get("text")).toContain("ornek.com adresindeki sitem için teklif");
  expect(url.searchParams.get("text")).toContain("Telefon bağlantısı");

  const report = page.getByRole("link", { name: "Ücretsiz raporu iste" });
  await expect(report).toHaveAttribute("href", "#ck-lead");
  await expect(page.locator('#ck-lead input[type="email"]')).toBeVisible();

  await address.fill("baska-ornek.com");
  await run.click();
  await expect(quote).toBeVisible();
  const newMessage = new URL(await quote.getAttribute("href")).searchParams.get("text");
  expect(newMessage).toBe("Merhaba, baska-ornek.com adresindeki sitem için teklif almak istiyorum.");
});

test("unknown paths render the custom 404 with a way out", async ({ page }) => {
  const res = await page.goto("/bu-sayfa-yok/");
  expect(res.status()).toBe(404);
  await expect(page.locator("h1")).toContainText(/bulamadık/i);
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});

test("sablonlar shows exactly one h1 and a no-JS fallback exists", async ({ page }) => {
  await page.goto("/sablonlar/");
  await expect(page.locator("h1")).toHaveCount(1);
  const noscript = await page.locator("noscript").first().innerHTML();
  expect(noscript).toContain("Hangi tarz");
});

test("blog post shows a visible author byline and date", async ({ page }) => {
  await page.goto("/blog/yapay-zeka-aramalarinda-gorunmek/");
  await expect(page.locator(".bl-author")).toContainText("Ali Ulu");
  await expect(page.locator(".bl-meta time").first()).toBeVisible();
});

test("@crossbrowser breadcrumbs are visible and marked up", async ({ page }) => {
  await page.goto("/blog/");
  const crumbs = page.locator(".crumbs");
  await expect(crumbs).toBeVisible();
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Blog");
});

// Responsive behaviour: the site swaps the desktop WebGL hero for a static,
// readable column under 768px and must never scroll sideways. These run on the
// mobile viewport projects as well as the desktop ones.
test("no horizontal overflow at any common viewport", async ({ page }) => {
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1350, 940]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const path of ["/", "/calismalar/", "/sablonlar/", "/blog/", "/gizlilik/"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} overflows ${overflow}px at ${w}px wide`).toBeLessThanOrEqual(1);
    }
  }
});

test("the hero falls back to a readable static column on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  // Below 768px the film must not run; the .no-3d fallback lays the copy out.
  await expect(page.locator("html")).toHaveClass(/no-3d/, { timeout: 5000 });
  const h1 = page.locator("h1").first();
  await expect(h1).toBeVisible();
  const box = await h1.boundingBox();
  expect(box.width).toBeLessThanOrEqual(390);
});

test("the mobile call bar appears after the first screen, clear of the hero", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const bar = page.locator(".callbar");
  // It must not cover the hero on first paint; it shows once the visitor scrolls.
  await expect(bar).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5));
  await expect(bar).toBeVisible();
  await expect(bar.locator('a[href^="tel:"]')).toHaveAttribute("href", "tel:+905079581642");
});
