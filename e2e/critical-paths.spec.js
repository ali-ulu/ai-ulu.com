import { test, expect } from "@playwright/test";

// Critical paths a visitor takes. These run against the built site, so a change
// that breaks the form, the WhatsApp handoff or the 404 page fails here.

test("@crossbrowser home loads with a working lead form that submits and confirms", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Lara/);
  const menu = page.locator(".nav-toggle");
  if (await menu.isVisible()) await menu.click(); // phone: links sit behind the menu button
  await expect(page.getByRole("link", { name: "Teklif sihirbazı" })).toBeVisible();
  if (await menu.isVisible()) await menu.click();
  await expect(page.getByRole("link", { name: "6 adımda teklifini oluştur" })).toBeVisible();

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

test("@crossbrowser checkup shows the report and hands over to WhatsApp", async ({ page }) => {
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

  await expect(page.locator("#ck-lead")).toHaveCount(0);
  const talk = page.locator("#ck-wa");
  await expect(talk).toBeVisible();
  const talkUrl = new URL(await talk.getAttribute("href"));
  expect(talkUrl.origin + talkUrl.pathname).toBe("https://wa.me/905079581642");
  expect(talkUrl.searchParams.get("text")).toContain("ornek.com");

  const wizard = page.getByRole("link", { name: "Kapsamı adım adım belirle" });
  await expect(wizard).toBeVisible();
  const wizardHref = new URL(await wizard.getAttribute("href"), "http://localhost:4173");
  expect(wizardHref.pathname).toBe("/teklif-hesapla/");
  expect(wizardHref.searchParams.get("site")).toBe("ornek.com");
  expect(wizardHref.searchParams.get("site_score")).toBe("72");
  expect(wizardHref.searchParams.get("from")).toBe("checkup");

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
    for (const path of ["/", "/calismalar/", "/sablonlar/", "/blog/", "/gizlilik/", "/teklif-hesapla/"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} overflows ${overflow}px at ${w}px wide`).toBeLessThanOrEqual(1);
    }
  }
});

test("header links never run under the language switch or the WhatsApp button", async ({ page }) => {
  for (const path of ["/", "/en/"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const w of [600, 768, 861, 1024, 1239, 1240, 1280, 1366, 1401, 1536]) {
      await page.setViewportSize({ width: w, height: 800 });
      const gap = await page.evaluate(() => {
        const right = Math.max(...[...document.querySelectorAll(".nav-glass nav a")].map((a) => a.getBoundingClientRect().right));
        return document.querySelector(".lang-switch").getBoundingClientRect().left - right;
      });
      expect(gap, `${path} header overlaps at ${w}px`).toBeGreaterThanOrEqual(6);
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

test("the phone menu button opens every link and Escape closes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator(".nav-toggle");
  const links = page.locator("#site-nav a");
  await expect(links.first()).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  for (const link of await links.all()) await expect(link).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(links.first()).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("@crossbrowser quote wizard completes 6 steps, preserves state on back, and posts structured lead", async ({ page }) => {
  let capturedLead = null;
  const capturedEvents = [];
  await page.route("**/api/lead", async (route) => {
    capturedLead = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, mail: "sent" }) });
  });
  await page.route("**/api/hit", async (route) => {
    const body = route.request().postDataJSON();
    if (body?.event) capturedEvents.push(body);
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });

  await page.goto("/teklif-hesapla/?utm_source=google&utm_medium=organic&utm_campaign=teklif");
  await expect(page.locator("#qw-step-label")).toHaveText("Adım 1 / 6");
  // Contact inputs must not be present on step 1.
  await expect(page.locator("#qw-name")).toHaveCount(0);

  await page.getByText("Web tasarım", { exact: true }).click();
  await expect(page.locator("#qw-pricing-note")).toContainText("5.000");
  await page.locator("#qw-next").click();

  await expect(page.locator("#qw-step-label")).toHaveText("Adım 2 / 6");
  await page.getByText("Telefondan ve WhatsApp'tan daha fazla müşteri almak").click();
  await page.getByText("İşletmeyi güvenilir ve anlaşılır biçimde tanıtmak").click();
  await page.getByText("Bilmiyorum, görüşmede netleştirelim").click();
  await expect(page.locator('input[name="goal"][value="telefon-whatsapp"]')).not.toBeChecked();
  await expect(page.locator('input[name="goal"][value="kurumsal-vitrin"]')).not.toBeChecked();
  await page.getByText("Bilmiyorum, görüşmede netleştirelim").click();
  await page.getByText("Telefondan ve WhatsApp'tan daha fazla müşteri almak").click();
  await page.getByText("İşletmeyi güvenilir ve anlaşılır biçimde tanıtmak").click();
  await page.locator("#qw-next").click();

  await expect(page.locator("#qw-step-label")).toHaveText("Adım 3 / 6");
  await page.getByText("Yeni web sitesi").click();
  // Go back and forward to verify selections are preserved.
  await page.locator("#qw-back").click();
  await expect(page.locator("#qw-step-label")).toHaveText("Adım 2 / 6");
  await expect(page.locator('input[name="goal"][value="telefon-whatsapp"]')).toBeChecked();
  await expect(page.locator('input[name="goal"][value="kurumsal-vitrin"]')).toBeChecked();
  await page.locator("#qw-next").click();
  await expect(page.locator('input[value="yeni"]')).toBeChecked();
  await page.locator("#qw-next").click();

  await expect(page.locator("#qw-step-label")).toHaveText("Adım 4 / 6");
  await page.getByText("1 ay içinde").click();
  await page.locator("#qw-budget").selectOption("0-15");
  await page.locator("#qw-next").click();

  await expect(page.locator("#qw-step-label")).toHaveText("Adım 5 / 6");
  await page.locator("#qw-site-url").fill("ornekfirma.com");
  await page.locator(".qw-example-btn").first().click();
  await page.locator("#qw-next").click();

  await expect(page.locator("#qw-step-label")).toHaveText("Adım 6 / 6");
  await page.fill("#qw-name", "Mehmet Kaya");
  await page.fill("#qw-reach", "mehmet@ornekfirma.com");
  await page.locator("#qw-submit").click();

  await expect(page.locator("#qw-done")).toBeVisible();
  expect(capturedLead).not.toBeNull();
  expect(capturedLead.service).toBe("web-tasarim");
  expect(capturedLead.utm_source).toBe("google");
  expect(capturedLead.utm_medium).toBe("organic");
  expect(capturedLead.utm_campaign).toBe("teklif");
  expect(capturedLead.answers.mode).toBe("yeni");
  expect(capturedLead.answers.goal).toEqual(["telefon-whatsapp", "kurumsal-vitrin"]);
  expect(capturedEvents.some((e) => e.event === "wizard_start" && e.meta?.startsWith("service="))).toBe(true);
  expect(capturedEvents.some((e) => e.event === "wizard_step" && e.meta?.startsWith("step="))).toBe(true);
  // Analytics uses fetch(..., keepalive); wait for the async route to be captured
  // after the success UI is visible instead of racing the request dispatch.
  await expect.poll(
    () => capturedEvents.some((e) => e.event === "wizard_complete" && e.meta?.startsWith("service=")),
  ).toBe(true);
});

test("quote wizard pre-fills checkup handoff banner and service", async ({ page }) => {
  await page.goto("/teklif-hesapla/?hizmet=geo-aeo&site=ornek.com&site_score=78&geo_score=44&findings=JSON-LD%20eksik&from=checkup");
  await expect(page.locator("#qw-checkup-banner")).toBeVisible();
  await expect(page.locator("#qw-checkup-banner")).toContainText("ornek.com");
  await expect(page.locator("#qw-checkup-banner")).toContainText("GEO puanı 44/100");
  await expect(page.locator('input[name="service"][value="geo-aeo"]')).toBeChecked();
  await expect(page.locator("#qw-pricing-note")).toContainText("Kapsam görüşmesinden sonra yazılı teklif");
});
