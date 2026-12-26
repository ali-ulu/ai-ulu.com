import { test } from "node:test";
import assert from "node:assert/strict";
import { pages, renderPage } from "../src/site/pages.mjs";
import {
  ALL_WIZARD_SERVICES,
  DEFAULT_PRICING_RULES,
  UNVERIFIED_PRICING_NOTE,
  WIZARD_SERVICES,
  buildScopeSummary,
  findWizardService,
  resolvePricingGuidance,
} from "../src/site/content/quote-wizard.mjs";

const REQUIRED_SERVICE_IDS = [
  "web-tasarim",
  "kurumsal-web",
  "e-ticaret",
  "seo",
  "geo-aeo",
  "ozel-yazilim",
  "otomasyon",
  "site-yenileme",
  "web-sitesi-bakim",
];

test("quote wizard route is registered once with valid metadata and embedded config", () => {
  const matches = pages.filter((p) => p.path === "/teklif-hesapla/");
  assert.equal(matches.length, 1);
  const html = renderPage(matches[0]);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.ok(html.includes('<link rel="canonical" href="https://ai-ulu.com/teklif-hesapla/">'));
  assert.ok(html.includes('href="/quote-wizard.css"'));
  assert.ok(html.includes('src="/quote-wizard.js"'));
  assert.ok(html.includes('id="qw-config"'));
  assert.ok(html.includes("<noscript>"));
});

test("all 9 services plus unsure option exist with uncertainty choices and example prompts", () => {
  for (const id of REQUIRED_SERVICE_IDS) {
    const svc = findWizardService(id);
    assert.ok(svc, `missing service: ${id}`);
    assert.ok(svc.goals.length >= 4, `${id} goals`);
    assert.ok(svc.questions.length >= 3, `${id} questions`);
    assert.ok(svc.examples.length >= 2, `${id} examples`);
    for (const q of svc.questions) {
      assert.ok(q.why && q.why.length > 10, `${id}.${q.id} must explain why it is asked`);
      const hasUncertain = q.options.some((o) => /bilmiyorum|karar vermedim|emin değilim|diğer|net değil/i.test(o.label));
      assert.ok(hasUncertain, `${id}.${q.id} must provide a low-friction uncertainty option`);
    }
  }
  assert.ok(findWizardService("kararsiz"), "unsure service path must exist");
  assert.equal(findWizardService("nonexistent"), null);
});

test("pricing engine exposes only verified rules and falls back to written-quote notice", () => {
  const webPrice = resolvePricingGuidance("web-tasarim", DEFAULT_PRICING_RULES);
  assert.equal(webPrice.verified, true);
  assert.equal(webPrice.startingFromAmount, 5000);
  assert.match(webPrice.note, /5\.000/);

  assert.equal(resolvePricingGuidance("kurumsal-web", DEFAULT_PRICING_RULES).startingFromAmount, 15000);
  assert.equal(resolvePricingGuidance("e-ticaret", DEFAULT_PRICING_RULES).startingFromAmount, 30000);

  for (const svc of ALL_WIZARD_SERVICES.filter((s) => !(s.id in DEFAULT_PRICING_RULES))) {
    const guidance = resolvePricingGuidance(svc.id, DEFAULT_PRICING_RULES);
    assert.equal(guidance.verified, false, `${svc.id} must not invent pricing`);
    assert.equal(guidance.startingFromAmount, null);
    assert.equal(guidance.note, UNVERIFIED_PRICING_NOTE);
    assert.doesNotMatch(guidance.note, /\d+\s*(₺|TL)/);
  }

  // Custom verified config can be injected without code changes.
  const custom = resolvePricingGuidance("seo", {
    seo: { verified: true, startingFromAmount: 9000 },
  });
  assert.equal(custom.verified, true);
  assert.equal(custom.startingFromAmount, 9000);
  assert.match(custom.note, /9000/);
});

test("buildScopeSummary formats single, multi-select, timeline, budget and URL details", () => {
  const summary = buildScopeSummary({
    serviceId: "e-ticaret",
    goal: ["yeni-magaza", "donusum-iyilestirme"],
    answers: {
      product_band: "51-500",
      integrations: ["odeme", "kargo"],
      existing_store: "yok",
    },
    timeline: "1-ay",
    budget: "15-30",
    siteUrl: "ornek.com",
  });
  assert.match(summary, /Hizmet: E-ticaret/);
  assert.match(summary, /Hedefler: Sıfırdan online satış mağazası açmak, Sepet, ödeme veya mobil satış akışını düzeltmek/);
  assert.match(summary, /51-500 ürün/);
  assert.match(summary, /Sanal POS \/ Online ödeme, Kargo entegrasyonu/);
  assert.match(summary, /1 ay içinde/);
  assert.match(summary, /15\.000-30\.000/);
  assert.ok(WIZARD_SERVICES.length === 9);

  const legacySummary = buildScopeSummary({ serviceId: "e-ticaret", goal: "yeni-magaza" });
  assert.match(legacySummary, /Hedef: Sıfırdan online satış mağazası açmak/);
});


test("privacy policy documents anonymous wizard analytics metadata", () => {
  const privacyPage = pages.find((p) => p.path === "/gizlilik/");
  assert.ok(privacyPage, "privacy page must exist");
  const html = renderPage(privacyPage);
  assert.match(html, /hizmet kategorisi, adım numarası veya kaynak etiketi/);
  assert.match(html, /Adım cevapları ve iletişim bilgileriniz bu sayaçlara yazılmaz/);
});

test("each WhatsApp click is counted once: only app.js sends wa_click", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const dir = new URL("../src/site/assets/", import.meta.url);
  const senders = [];
  for (const f of await readdir(dir)) {
    if (f.endsWith(".js") && /"wa_click"/.test(await readFile(new URL(f, dir), "utf8"))) senders.push(f);
  }
  assert.deepEqual(senders, ["app.js"]);
});

test("no published page still points at the removed /checkup/ tool", async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const dist = new URL("../dist/", import.meta.url);
  const pages = (await readdir(dist, { recursive: true })).filter((f) => /\.(html|xml|txt)$/.test(f));
  assert.ok(pages.length > 50);
  for (const f of pages) {
    assert.ok(!(await readFile(new URL(f.replaceAll("\\", "/"), dist), "utf8")).includes("/checkup"), f);
  }
});
