import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pages, renderPage } from "../src/site/pages.mjs";
import { site } from "../src/site/config.mjs";

test("no page loads a Google script before consent", () => {
  assert.ok(site.gtmId, "gtmId is configured");
  for (const p of pages) {
    const html = renderPage(p);
    assert.doesNotMatch(html, /googletagmanager|google-analytics/, `${p.path} must not name Google hosts in its HTML`);
    assert.match(html, new RegExp(`<script src="/consent\\.js" data-gtm="${site.gtmId}" defer></script>`), `${p.path} missing consent.js`);
  }
});

test("consent.js loads the tag only on a saved or fresh 'granted' and offers a way back", async () => {
  const js = await readFile(new URL("../src/site/assets/consent.js", import.meta.url), "utf8");
  assert.match(js, /saved === "granted"\) load\(\)/);
  assert.match(js, /Reddet/);
  assert.match(js, /Kabul et/);
  assert.match(js, /Çerez tercihleri/);
});

test("privacy page no longer claims the site sets no cookies", () => {
  const html = renderPage(pages.find((p) => p.path === "/gizlilik/"));
  assert.doesNotMatch(html, /Bu site çerez kullanmaz/);
  assert.match(html, /_ga/);
  assert.match(html, /Kabul et/);
});

test("every lead path reports generate_lead through the consent-gated helper", async () => {
  const read = (f) => readFile(new URL(`../src/site/assets/${f}`, import.meta.url), "utf8");
  assert.match(await read("consent.js"), /window\.aiuluEvent = .*if \(loaded\)/);
  for (const [file, source] of [["app.js", "home_form"], ["quote-wizard.js", "quote_wizard"], ["checkup.js", "checkup"]]) {
    assert.match(await read(file), new RegExp(`aiuluEvent\\?\\.\\("generate_lead", \\{ lead_source: "${source}"`), `${file} missing generate_lead`);
  }
});
