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
const built = existsSync(join(root, "dist/en/index.html"));

const enPages = pages.filter((p) => p.lang === "en");
const byPath = new Map(pages.map((p) => [p.path, p]));

test("the English section mirrors the core Turkish pages", () => {
  const expected = new Map([
    ["/en/", "/"],
    ["/en/services/", "/hizmetler/"],
    ["/en/about/", "/hakkimizda/"],
    ["/en/work/", "/calismalar/"],
  ]);
  for (const [enPath, trPath] of expected) {
    const page = byPath.get(enPath);
    assert.ok(page, `${enPath} must exist`);
    assert.equal(page.lang, "en", `${enPath} must declare lang=en`);
    assert.equal(page.file, `${enPath.slice(1)}index.html`, `${enPath} file`);
    assert.equal(page.altPath, trPath, `${enPath} must point at its Turkish pair`);
    assert.ok(byPath.has(trPath), `${trPath} must exist`);
    assert.equal(byPath.get(trPath).altPath, enPath, `${trPath} must point back at ${enPath}`);
  }
});

test("English pages are English: lang, locale, one h1 and a Turkish switch", () => {
  for (const p of enPages) {
    const html = renderPage(p);
    assert.match(html, /<html lang="en">/, `${p.path} html lang`);
    assert.match(html, /<meta property="og:locale" content="en_US">/, `${p.path} og locale`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${p.path} needs exactly one h1`);
    assert.ok(html.includes(`<link rel="canonical" href="${site.url}${p.path}">`), `${p.path} canonical`);
    assert.match(html, /class="lang-switch" href="[^"]+" hreflang="tr" lang="tr"/, `${p.path} needs a Turkish switch`);
    assert.match(html, /Skip to content/, `${p.path} skip link is English`);
  }
});

test("paired pages carry reciprocal hreflang tags and x-default", () => {
  for (const p of enPages) {
    const html = renderPage(p);
    const tr = p.altPath;
    assert.ok(html.includes(`<link rel="alternate" hreflang="tr" href="${site.url}${tr}">`), `${p.path} tr alternate`);
    assert.ok(html.includes(`<link rel="alternate" hreflang="en" href="${site.url}${p.path}">`), `${p.path} en alternate`);
    assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="${site.url}${tr}">`), `${p.path} x-default`);
    const trHtml = renderPage(byPath.get(tr));
    assert.ok(trHtml.includes(`<link rel="alternate" hreflang="en" href="${site.url}${p.path}">`), `${tr} must point at ${p.path}`);
    assert.match(trHtml, /class="lang-switch" href="\/en\//, `${tr} needs an English switch`);
  }
});

test("every Turkish page without a pair still offers the English home", () => {
  for (const p of pages) {
    if (p.lang === "en") continue;
    const html = renderPage(p);
    const expected = p.altPath ?? "/en/";
    assert.ok(html.includes(`class="lang-switch" href="${expected}"`), `${p.path} language switch should go to ${expected}`);
  }
});

test("the English home keeps the /api/lead form contract", () => {
  const html = renderPage(byPath.get("/en/"));
  for (const name of ["name", "reach", "type", "msg", "company", "budget"]) {
    assert.match(html, new RegExp(`name="${name}"`), `${name} field is present`);
  }
  assert.match(html, /id="lead-form"/, "app.js hooks this id");
  assert.match(html, /id="form-status" role="status" aria-live="polite"/, "status region");
  assert.match(html, /id="pm-sign" data-sign="your name"/, "the signature falls back to English");
});

test("the built English pages, sitemap and llms.txt stay in step", async () => {
  if (!built) return;
  for (const p of enPages) {
    assert.ok(existsSync(join(root, "dist", p.file)), `${p.file} was built`);
  }
  const sitemap = await read("dist/sitemap.xml");
  for (const p of enPages) {
    assert.ok(sitemap.includes(`<loc>${site.url}${p.path}</loc>`), `${p.path} missing from sitemap`);
    assert.ok(
      sitemap.includes(`<xhtml:link rel="alternate" hreflang="en" href="${site.url}${p.path}"/>`),
      `${p.path} missing its hreflang alternate in the sitemap`,
    );
  }
  const llms = await read("dist/llms.txt");
  for (const p of enPages) assert.ok(llms.includes(`${site.url}${p.path}`), `${p.path} missing from llms.txt`);
});
