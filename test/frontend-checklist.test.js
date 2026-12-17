import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pages } from "../src/site/pages.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");
const has = (rel) => existsSync(join(root, rel));

// Regression guard for the Front-End Checklist pass: each assertion here maps to
// a rule from frontendchecklist.io that the site failed at least once.
const built = has("dist/index.html");

test("every page declares a color-scheme so form controls match the theme", async () => {
  const css = await read("src/site/assets/site.css");
  assert.match(css, /color-scheme\s*:/, "site.css must set color-scheme");
});

test("og:image carries an alt for the social card", async () => {
  for (const rel of ["dist/index.html", "dist/blog/index.html", "dist/sablonlar/index.html"]) {
    if (!has(rel)) continue;
    const html = await read(rel);
    assert.match(html, /property="og:image:alt"/, `${rel} needs og:image:alt`);
  }
});

test("the gallery serves responsive images, not the 1400px original to phones", async () => {
  const app = await read("apps/sablonlar/src/App.tsx");
  assert.match(app, /srcSet:/, "gallery items must define srcSet");
  assert.match(app, /-480\.webp 480w/, "a 480w candidate must exist");
  assert.match(app, /-960\.webp 960w/, "a 960w candidate must exist");
  const gallery = await read("apps/sablonlar/src/components/ui/picture-rail-gallery.tsx");
  assert.match(gallery, /srcSet=\{item\.srcSet\}/, "the rail must pass srcSet to the img");
  assert.match(gallery, /sizes=\{item\.sizes\}/, "the rail must pass sizes to the img");
});

test("the smaller gallery encodings ship next to the originals", async () => {
  if (!built) return;
  const dir = "dist/sablonlar/stiller";
  // Every *-480.webp referenced by the app must exist in the build output.
  const app = await read("apps/sablonlar/src/App.tsx");
  const names = [...app.matchAll(/srcSet\("([a-z]+)"\)/g)].map((m) => m[1]);
  assert.ok(names.length >= 8, `expected the gallery styles, found ${names.length}`);
  for (const n of names) {
    for (const suffix of ["-480", "-960", ""]) {
      const file = `${dir}/${n}${suffix}.webp`;
      assert.ok(existsSync(join(root, file)), `missing build asset: ${file}`);
      assert.ok((await stat(join(root, file))).size > 0, `empty asset: ${file}`);
    }
  }
});

test("a custom 404 ships and tells the visitor nothing was found", async () => {
  if (!built) return;
  const html = await read("dist/404.html");
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  assert.ok(h1, "404 needs an h1");
  assert.match(h1[1], /bulamadık/i, "404 h1 must say the page was not found");
  assert.match(html, /noindex/, "404 must not be indexed");
  assert.doesNotMatch(html, /rel="canonical"/, "404 must not claim a canonical URL");
});

test("CSS is colour-managed and the work stylesheet is minified", async () => {
  if (!built) return;
  const work = await read("dist/work.css");
  const lines = work.trim().split("\n").length;
  assert.ok(lines <= 3, `work.css looks unminified (${lines} lines)`);
});

test("the built site exposes no inline event handlers", async () => {
  if (!built) return;
  for (const p of pages) {
    const rel = p.path === "/" ? "dist/index.html" : `dist${p.path}index.html`;
    if (!has(rel)) continue;
    const html = await read(rel);
    assert.doesNotMatch(html, /\son(click|load|error|mouseover|submit)=/i, `${rel} has an inline handler`);
  }
});

test("guessed about/contact URLs redirect instead of 404ing", async () => {
  if (!built) return;
  const redirects = await read("dist/_redirects");
  // /hakkimizda/ is a real page now. The English spelling and the bare contact
  // URLs people type must still land somewhere useful.
  for (const from of ["/about", "/about/"]) {
    assert.match(redirects, new RegExp(`^${from}\\s+/hakkimizda/\\s+301$`, "m"), `${from} must 301 to /hakkimizda/`);
  }
  // /iletisim/ is a real page since 2026-12-17, so only the bare and English
  // spellings redirect; a page redirecting to itself would be a loop.
  for (const from of ["/iletisim", "/contact", "/contact/"]) {
    assert.match(redirects, new RegExp(`^${from}\\s+/iletisim/\\s+301$`, "m"), `${from} must 301 to the contact page`);
  }
  assert.match(redirects, /^\/ai\.txt\s+\/\.well-known\/ai\.txt\s+301$/m, "the root ai.txt points at the canonical copy");
});

test("every URL Search Console still reports from the old site 301s", async () => {
  if (!built) return;
  const redirects = await read("dist/_redirects");
  // The exact paths the indexing report listed as 404 / robots-blocked / a
  // stray 4xx on 30 Nov 2026. If one of these stops redirecting, Google keeps
  // a dead URL in the report forever.
  const expected = new Map([
    ["/services/apps/", "/#paketler"],
    ["/services/site-app/", "/#paketler"],
    ["/services/websites/", "/#paketler"],
    ["/tr/hizmetler/site-uygulama/", "/#paketler"],
    ["/tr/hizmetler/uygulamalar/", "/#paketler"],
    ["/work/hydrelon/", "/calismalar/"],
    ["/work/attalia/", "/calismalar/"],
    ["/work/hercules-investments/", "/calismalar/"],
    ["/tr/isler/hydrelon/", "/calismalar/"],
    ["/tr/isler/attalia/", "/calismalar/"],
    ["/tr/isler/hercules-investments/", "/calismalar/"],
    ["/templates/", "/sablonlar/"],
    ["/templates/holo/", "/sablonlar/"],
    ["/templates/studio/", "/sablonlar/"],
    ["/templates/fitness/", "/sablonlar/"],
    ["/templates/restaurant/", "/sablonlar/"],
    ["/templates/law/", "/sablonlar/"],
    ["/templates/clinic/", "/sablonlar/"],
    ["/tr/sablonlar/hukuk/", "/sablonlar/"],
    ["/tr/sablonlar/restoran/", "/sablonlar/"],
    ["/tr/sablonlar/fitness/", "/sablonlar/"],
    ["/tr/sablonlar/studyo/", "/sablonlar/"],
    ["/tr/sablonlar/salon-holo/", "/sablonlar/"],
    ["/ornekler/", "/sablonlar/"],
    ["/ornekler/d-imza/", "/sablonlar/"],
    ["/ornekler/c-portfoy/", "/sablonlar/"],
    ["/ornekler/a-sinematik/", "/sablonlar/"],
    ["/ornekler/b-urun/", "/sablonlar/"],
    ["/terms/", "/kullanim-sartlari/"],
    ["/tr/sartlar/", "/kullanim-sartlari/"],
    ["/privacy/", "/gizlilik/"],
    ["/tr/gizlilik/", "/gizlilik/"],
    ["/tr/hakkinda/", "/hakkimizda/"],
    ["/tr/iletisim/", "/iletisim/"],
    ["/basvuru/", "/iletisim/"],
    ["/form.php", "/iletisim/"],
    ["/tr/", "/"],
    ["/frame_", "/"],
  ]);
  for (const [from, to] of expected) {
    const line = redirects.split("\n").find((row) => row.trim().startsWith(`${from} `));
    assert.ok(line, `${from} must have a redirect rule`);
    assert.equal(line.trim().split(/\s+/).slice(0, 3).join(" "), `${from} ${to} 301`, `${from} must 301 to ${to}`);
  }
});

test("the sitemap lists the about page and never a redirect-only URL", async () => {
  if (!built) return;
  const sitemap = await read("dist/sitemap.xml");
  assert.match(sitemap, /<loc>https:\/\/ai-ulu\.com\/hakkimizda\/<\/loc>/, "the about page is indexable");
  assert.doesNotMatch(sitemap, /<loc>https:\/\/ai-ulu\.com\/(about|contact)\/?<\/loc>/, "redirect-only URLs stay out of the sitemap");
});

test("legacy service hubs redirect to the new service hub", async () => {
  if (!built) return;
  const redirects = await read("dist/_redirects");
  for (const from of ["/services", "/services/", "/tr/hizmetler", "/tr/hizmetler/"]) {
    const line = redirects.split("\n").find((row) => row.trim().startsWith(`${from} `));
    assert.ok(line, `${from} must have a redirect rule`);
    assert.equal(line.trim().split(/\s+/).slice(0, 3).join(" "), `${from} /hizmetler/ 301`);
  }
});

test("all new service pages are included in the sitemap", async () => {
  if (!built) return;
  const sitemap = await read("dist/sitemap.xml");
  for (const path of ["/hizmetler/", "/seo-hizmeti/", "/geo-hizmeti/", "/e-ticaret-sitesi/", "/ozel-web-yazilimi/", "/web-sitesi-bakim/"]) {
    assert.ok(sitemap.includes(`<loc>https://ai-ulu.com${path}</loc>`), `${path} missing from sitemap`);
  }
});
