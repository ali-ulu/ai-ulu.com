import { test } from "node:test";
import assert from "node:assert/strict";
import { pages, renderPage } from "../src/site/pages.mjs";
import { posts } from "../src/site/content/blog.mjs";
import { postBody } from "../src/site/components/blog.mjs";
import { site } from "../src/site/config.mjs";

const expected = [
  "/hizmetler/",
  "/seo-hizmeti/",
  "/geo-hizmeti/",
  "/e-ticaret-sitesi/",
  "/ozel-web-yazilimi/",
  "/web-sitesi-bakim/",
];

test("the six service routes are registered exactly once", () => {
  for (const path of expected) {
    assert.equal(pages.filter((page) => page.path === path).length, 1, path);
  }
});

test("service pages have unique titles, descriptions, canonical URLs and one H1", () => {
  const seenTitles = new Set();
  for (const path of expected) {
    const page = pages.find((item) => item.path === path);
    assert.ok(page.title.length > 15, path + " title");
    assert.ok(page.description.length > 60, path + " description");
    assert.ok(!seenTitles.has(page.title), "duplicate title: " + page.title);
    seenTitles.add(page.title);
    const html = renderPage(page);
    assert.ok(html.includes(`<link rel="canonical" href="https://ai-ulu.com${path}">`), path + " canonical");
    assert.equal((html.match(/<h1\b/g) || []).length, 1, path + " H1 count");
    assert.ok(html.includes('"@type":"Service"'), path + " Service schema");
    assert.ok(html.includes('"@type":"FAQPage"'), path + " visible FAQ schema");
    assert.ok(html.includes("Fiyatlandırma"), path + " price scope");
  }
});

test("service pages link to the free checkup and the service hub", () => {
  for (const path of expected.slice(1)) {
    const html = renderPage(pages.find((item) => item.path === path));
    assert.ok(html.includes('href="/checkup/"'), path + " checkup link");
    assert.ok(html.includes('href="/hizmetler/"'), path + " hub link");
  }
});

test("the service hub links to all five commercial service pages in the service list", () => {
  const html = renderPage(pages.find((item) => item.path === "/hizmetler/"));
  const start = html.indexOf("<h2>Hizmet kapsamı</h2>");
  const end = html.indexOf("<h2>Çalışma şekli</h2>");
  const serviceList = html.slice(start, end);
  for (const path of expected.slice(1)) assert.ok(serviceList.includes(`href="${path}"`), path);
  assert.doesNotMatch(html, /aria-label="Hizmet sayfaları"/, "do not repeat the same service links below the hub list");
});

test("SEO and GEO pages split one-time and ongoing deliverables", () => {
  for (const path of ["/seo-hizmeti/", "/geo-hizmeti/"]) {
    const html = renderPage(pages.find((item) => item.path === path));
    assert.ok(html.includes("<h2>Teslimatlar</h2>"), path + " needs a deliverables section");
  }
  const geo = renderPage(pages.find((item) => item.path === "/geo-hizmeti/"));
  assert.ok(geo.includes("<h2>Ölçümün sınırları</h2>"), "GEO page must state the measurement limits");
  assert.ok(geo.includes("tek yanıt genellenemez"), "GEO page must say one answer is not a sample");
});

test("service pages do not publish unapproved fixed package prices or rankings guarantees", () => {
  for (const path of expected) {
    const html = renderPage(pages.find((item) => item.path === path));
    // The e-commerce starting price is owner-approved; nothing else may carry one.
    const rest = path === "/e-ticaret-sitesi/" ? html.replaceAll(site.ecommercePriceFrom.split("'")[0], "") : html;
    assert.doesNotMatch(rest, /\d[.]?\d{0,3}\s*(₺|TL)/, path + " must not publish an unapproved price");
    assert.doesNotMatch(html, /ilk sırayı garanti ediyorum|ChatGPT'de görünmeyi garanti ediyorum/i, path + " must not promise rankings");
  }
});


test("commercial blog posts link contextually to the matching service pages", () => {
  const links = {
    "web-sitesi-fiyatini-ne-belirler": ["/ozel-web-yazilimi/"],
    "yapay-zeka-aramalarinda-gorunmek": ["/geo-hizmeti/"],
    "web-sitem-var-musteri-gelmiyor": ["/seo-hizmeti/"],
    "yerel-seo-nedir": ["/seo-hizmeti/"],
    "web-sitesi-yaptirmak-istiyorum": ["/e-ticaret-sitesi/", "/ozel-web-yazilimi/"],
    "freelance-mi-ajans-mi": ["/ozel-web-yazilimi/"],
    "e-ticaret-sitesi-kurmak": ["/e-ticaret-sitesi/"],
  };
  for (const [slug, paths] of Object.entries(links)) {
    const post = posts.find((item) => item.slug === slug);
    assert.ok(post, "missing blog post: " + slug);
    const body = JSON.stringify(post.body);
    for (const path of paths) assert.ok(body.includes(path), slug + " must link to " + path);
  }
});


test("additional local SEO and commercial articles link to the relevant service", () => {
  const links = {
    "haritada-gorunmuyor": "/seo-hizmeti/",
    "google-isletme-profili-nedir": "/seo-hizmeti/",
    "google-isletme-profili-dogrulama": "/seo-hizmeti/",
    "web-sitesi-sozlesmesinde-olmasi-gerekenler": "/kurumsal-web-tasarim/",
    "instagram-varken-web-sitesi-gerekli-mi": "/kurumsal-web-tasarim/",
    "web-tasarim-ajansi-nedir": "/kurumsal-web-tasarim/",
  };
  for (const [slug, href] of Object.entries(links)) {
    const html = postBody(slug);
    const serviceCta = html.match(/<p class="bl-service-link">[\s\S]*?<\/p>/)?.[0] || "";
    assert.ok(serviceCta.includes(`href="${href}"`), `${slug} service CTA must link to ${href}`);
  }
});


test("the service hub is reachable from the main navigation and footer", async () => {
  const { nav, footerLinks } = await import("../src/site/content/site-content.mjs");
  assert.equal(nav.filter((item) => item.href === "/hizmetler/").length, 1);
  assert.equal(footerLinks.filter((item) => item.href === "/hizmetler/").length, 1);
});
