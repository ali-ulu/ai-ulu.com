import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { sectors } from "../src/site/content/sectors.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");

test("sector copy fits the SERP and stays unique", () => {
  const seen = new Set();
  for (const s of sectors) {
    assert.ok(s.metaTitle.length <= 60, `${s.slug}: metaTitle ${s.metaTitle.length} > 60`);
    assert.ok(s.description.length <= 160, `${s.slug}: description too long`);
    assert.ok(s.description.toLowerCase().includes(s.targetQuery.split(" ")[0].toLowerCase()), `${s.slug}: description misses the query`);
    assert.ok(!seen.has(s.metaTitle), `${s.slug}: duplicate title`);
    seen.add(s.metaTitle);
    assert.ok(s.pains.length >= 3 && s.features.length >= 4 && s.faq.length >= 3, `${s.slug}: thin page`);
  }
});

test("every sector page is built, linked from the hub and listed in the sitemap", async () => {
  const hub = await read("dist/web-sitesi/index.html");
  const sitemap = await read("dist/sitemap.xml");
  for (const s of sectors) {
    const html = await read(`dist/web-sitesi/${s.slug}/index.html`);
    assert.ok(html.includes(`rel="canonical" href="https://ai-ulu.com/web-sitesi/${s.slug}/"`), `${s.slug}: canonical`);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${s.slug}: exactly one h1`);
    assert.ok(html.includes('"FAQPage"') && html.includes('"Service"'), `${s.slug}: JSON-LD`);
    assert.ok(hub.includes(`href="/web-sitesi/${s.slug}/"`), `${s.slug}: not linked from hub`);
    assert.ok(sitemap.includes(`https://ai-ulu.com/web-sitesi/${s.slug}/`), `${s.slug}: not in sitemap`);
  }
});
