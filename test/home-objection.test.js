import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");

// The biggest objection people type into search is "can I build it with AI for
// free?". The home page answers it instead of ignoring it.
test("the home page answers the 'build it with AI for free' objection", async () => {
  const home = await read("dist/index.html");
  assert.match(home, /id="neden"/, "the objection section is present");
  assert.match(home, /Yapay zekâ ile bedava yaparım/, "it names the objection");
  assert.match(
    home,
    /href="\/blog\/yapay-zeka-ile-web-sitesi-yapmak\/"/,
    "it links to the post that argues the point",
  );
  // A short heading that fits two lines on a phone carries the section.
  assert.match(home, /<h2 id="neden-title">Yapay zekâ varken <em>neden biz\?<\/em><\/h2>/, "short heading");
});

test("the packages section links to the price explainer", async () => {
  const home = await read("dist/index.html");
  assert.match(
    home,
    /id="paketler"[\s\S]*?href="\/web-sitesi-fiyatlari\/"/,
    "packages link to the price page",
  );
});

test("the packages section prices every site type and links every service", async () => {
  const { site } = await import("../src/site/config.mjs");
  const { escapeHtml } = await import("../src/site/lib/html.mjs");
  const home = await read("dist/index.html");
  const section = home.match(/id="paketler"[\s\S]*?<\/section>/)?.[0] ?? "";
  for (const price of [site.priceFrom, site.corporatePriceFrom, site.ecommercePriceFrom, site.geoPriceFrom]) {
    assert.ok(section.includes(escapeHtml(price)), price);
  }
  for (const path of ["kurumsal-web-tasarim", "e-ticaret-sitesi", "seo-hizmeti", "geo-hizmeti", "web-sitesi-bakim", "ozel-web-yazilimi"]) {
    assert.ok(section.includes(`href="/${path}/"`), path);
  }
});
