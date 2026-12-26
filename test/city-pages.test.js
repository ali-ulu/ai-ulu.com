import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pages, renderPage } from "../src/site/pages.mjs";
import { site } from "../src/site/config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");
const built = existsSync(join(root, "dist/index.html"));

// City pages are the site's local surface: one page per city, each written for
// that city's economy. These tests keep the wiring (home link, sitemap, llms.txt)
// from silently dropping a page, and keep a copy-paste clone from shipping.
const CITIES = ["alanya", "kayseri", "bursa", "adana", "konya", "eskisehir", "denizli", "diyarbakir"];

test("every city page is registered and built", () => {
  for (const slug of CITIES) {
    const page = pages.find((p) => p.path === `/${slug}-web-tasarim/`);
    assert.ok(page, `missing page for ${slug}`);
    assert.equal(page.file, `${slug}-web-tasarim/index.html`);
    if (built) {
      assert.ok(existsSync(join(root, "dist", page.file)), `not built: ${page.file}`);
    }
  }
});

test("city pages carry a distinct title, description and single h1", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const slug of CITIES) {
    const page = pages.find((p) => p.path === `/${slug}-web-tasarim/`);
    const html = renderPage(page);
    assert.ok(page.title.length >= 10 && page.title.length <= 65, `${slug} title length ${page.title.length}`);
    // The built <title> carries " · Lara", and the SERP cuts near 60.
    assert.ok([...page.title].length + [...` · ${site.name}`].length <= 65, `${slug} full title is too long`);
    const description = [...page.description].length;
    assert.ok(description >= 70 && description <= 160, `${slug} description length ${description}`);
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${slug} needs exactly one h1`);
    titles.add(page.title);
    descriptions.add(page.description);
  }
  assert.equal(titles.size, CITIES.length, "titles must be unique");
  assert.equal(descriptions.size, CITIES.length, "descriptions must be unique");
});

test("city pages are not clones: each body is substantially its own", () => {
  // All city pages, old and new. A clone made by swapping the city name would
  // share almost every word with its source; the honest pages share the process
  // block and little else.
  const slugs = ["afyon", "istanbul", "ankara", "izmir", "mersin", "antalya", "gaziantep", ...CITIES];
  const wordsOf = (slug) => {
    const path = slug === "afyon" ? "/afyon-web-tasarim/" : `/${slug}-web-tasarim/`;
    const html = renderPage(pages.find((p) => p.path === path));
    const main = html.split('<main id="main">')[1]?.split("</main>")[0] ?? "";
    return new Set(
      main
        .replace(/<[^>]+>/g, " ")
        .split(/\s+/)
        .map((w) => w.toLocaleLowerCase("tr"))
        .filter((w) => w.length > 3),
    );
  };
  const sets = slugs.map((slug) => ({ slug, set: wordsOf(slug) }));
  for (const { slug, set } of sets) {
    // Afyon, the oldest city page, carries 140 distinct words; anything far
    // below that is a stub, not a page.
    assert.ok(set.size >= 120, `${slug} is too thin to be a real page (${set.size} distinct words)`);
  }
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++) {
      const a = sets[i];
      const b = sets[j];
      const shared = [...a.set].filter((w) => b.set.has(w)).length;
      const overlap = shared / Math.min(a.set.size, b.set.size);
      assert.ok(overlap < 0.75, `${a.slug} and ${b.slug} share ${(overlap * 100).toFixed(0)}% of their words`);
    }
  }
});

test("city pages are linked from the online service directory and the sitemap", async () => {
  const online = renderPage(pages.find((p) => p.path === "/online-web-tasarim/"));
  const home = renderPage(pages.find((p) => p.path === "/"));
  for (const slug of CITIES) {
    const href = `href="/${slug}-web-tasarim/"`;
    assert.ok(online.includes(href), `online service page must link to ${slug}`);
    assert.ok(!home.includes(href), `home page should keep city links in the online directory: ${slug}`);
  }
  if (!built) return;
  const sitemap = await read("dist/sitemap.xml");
  const llms = await read("dist/llms.txt");
  for (const slug of CITIES) {
    assert.ok(sitemap.includes(`/${slug}-web-tasarim/`), `sitemap must list ${slug}`);
    assert.ok(llms.includes(`/${slug}-web-tasarim/`), `llms.txt must list ${slug}`);
  }
});

test("each city page has a Service schema with its own city", () => {
  for (const slug of CITIES) {
    const html = renderPage(pages.find((p) => p.path === `/${slug}-web-tasarim/`));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const flat = JSON.stringify(ld);
    assert.ok(flat.includes('"@type":"Service"'), `${slug} needs a Service node`);
    assert.ok(flat.includes(`"@id":"https://ai-ulu.com/${slug}-web-tasarim/#service"`), `${slug} service @id`);
  }
});


test("Afyon commercial page answers local buyer intent and routes qualified quote requests", () => {
  const afyon = renderPage(pages.find((p) => p.path === "/afyon-web-tasarim/"));
  for (const text of [
    "Afyon web tasarım: işletmenize müşteri kazandıran web sitesi",
    "Mermer, doğal taş ve üretim",
    "Gıda, tarım ve hayvancılık",
    "Termal turizm, otel ve konaklama",
    "Fiyatı ne belirler?",
    "Google'da yerel görünürlük",
    "Afyon web tasarım teklifi alın",
    "ürün kataloğunun büyüklüğü",
  ]) {
    assert.ok(afyon.includes(text), `Afyon page should explain: ${text}`);
  }
  assert.match(afyon, /href="https:\/\/wa\.me\//, "Afyon page has a contextual WhatsApp quote CTA");
  assert.equal((afyon.match(/<h1[\s>]/g) ?? []).length, 1, "Afyon page has exactly one h1");
});

test("Afyon commercial page connects local search intent to relevant services", () => {
  const afyon = renderPage(pages.find((p) => p.path === "/afyon-web-tasarim/"));
  for (const href of [
    'href="/teklif-hesapla/"',
    'href="/kurumsal-web-tasarim/"',
    'href="/e-ticaret-sitesi/"',
    'href="/seo-hizmeti/"',
    'href="/blog/yerel-seo-nedir/"',
    'href="/hizmetler/"',
  ]) {
    assert.ok(afyon.includes(href), `Afyon page should link to ${href}`);
  }
});


test("corporate web design landing page answers buyer questions and offers a quote path", () => {
  const page = pages.find((p) => p.path === "/kurumsal-web-tasarim/");
  assert.ok(page, "corporate web design landing page exists");
  const html = renderPage(page);
  for (const text of [
    "Kurumsal web sitesi için teklif isteyin",
    "Web sitesi yapan firmalar nasıl karşılaştırılır?",
    "Kapsam:",
    "Sahiplik:",
    "Yayın sonrası:",
    "Gerçek örnek:",
    "Kurumsal web tasarım fiyatı nasıl belirlenir?",
    "Teklif sürecini hızlandırmak için",
    "Kurumsal web sitesi nasıl yapılır?",
    "Eski siteniz varsa",
    "Ziyaretçi ne arar?",
    'href="/web-sitesi-bakim/"',
    'href="/izmir-web-tasarim/"',
    'href="/web-sitesi-fiyatlari/"',
    "kısa iletişim formu",
    "15.000 ₺&#39;den başlar",
  ]) {
    assert.ok(html.includes(text), `corporate landing should include: ${text}`);
  }
  assert.match(html, /href="https:\/\/wa\.me\//, "corporate landing has a WhatsApp quote CTA");
  assert.ok(page.title.includes("Web sitesi yapan firmalar"), "title targets firm-selection intent");
  assert.ok(page.description.includes("kapsamı, teslimi"), "description previews comparison criteria");
});

test("Afyon and corporate service pages link to the buyer-intent guide", () => {
  const href = 'href="/blog/web-sitesi-yaptirmak-istiyorum/"';
  const guideLabel = "web sitesi yaptırma rehberi";
  for (const path of ["/afyon-web-tasarim/", "/kurumsal-web-tasarim/"]) {
    const html = renderPage(pages.find((p) => p.path === path));
    assert.ok(html.includes(href), `${path} should link to the buyer-intent guide`);
    assert.ok(html.includes(guideLabel), `${path} should explain why the guide is relevant`);
  }
});

test("custom web software page explains fit, use cases and delivery before requesting a quote", () => {
  const page = pages.find((p) => p.path === "/ozel-web-yazilimi/");
  assert.ok(page, "custom web software service page exists");
  const html = renderPage(page);
  for (const text of [
    "Hangi işler için özel web yazılımı gerekir?",
    "Müşteri veya bayi portalı",
    "Randevu ve başvuru yönetimi",
    "Teklif ve iş takibi",
    "Özel yazılım mı, hazır araç mı?",
    "Hazır araç daha doğru olabilir",
    "Proje sonunda ne teslim edilir?",
    "sunucu tarafı yetki kontrolleri",
    "Hazır yazılım ile özel web uygulaması arasındaki fark nedir?",
    "Özel yazılım için teklif isteyin",
    "müşteri referansı olarak değil, kendi geliştirdiğim ürünler",
  ]) {
    assert.ok(html.includes(text), `custom software page should include: ${text}`);
  }
  assert.ok(html.includes('href="/calismalar/"'), "page links to the owner's actual product work");
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, "page has exactly one h1");
});

test("every short answer that quotes a price says VAT is excluded", () => {
  let checked = 0;
  for (const page of pages) {
    const answer = renderPage(page).match(/<p class="answer">.*?<\/p>/s)?.[0];
    if (!answer?.includes("₺")) continue;
    checked += 1;
    assert.match(answer, /KDV/, `${page.path} quotes a price without the VAT note`);
  }
  assert.ok(checked >= 20, `only ${checked} priced answers found`);
});

test("no page claims a catalogue site at the brochure price, and the big-city pages show the price table", () => {
  for (const page of pages) {
    assert.doesNotMatch(renderPage(page), /katalog sitesi 5\.000/, `${page.path} prices a catalogue as a brochure site`);
  }
  for (const slug of ["izmir", "antalya", "mersin", "gaziantep"]) {
    const html = renderPage(pages.find((p) => p.path === `/${slug}-web-tasarim/`));
    assert.match(html, /<table class="bl-table/, `${slug} needs the price table`);
    assert.ok(html.includes("/blog.css"), `${slug} needs the table styles`);
  }
});

test("no page promises in-person meetings", () => {
  // Owner decision 2026-12-26: meetings are by phone or video. The one allowed
  // page explains Google's own eligibility rule for business profiles.
  for (const page of pages) {
    if (page.path === "/blog/google-isletme-profili-nedir/") continue;
    assert.doesNotMatch(renderPage(page), /yüz ?yüze/i, page.path);
  }
});
