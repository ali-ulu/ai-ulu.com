import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "../src/site/config.mjs";
import { robotsTxt, aiTxt } from "../src/site/robots.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");

test("robots.txt allows crawling, lists AI crawlers and the sitemap", () => {
  const txt = robotsTxt(site);
  assert.match(txt, /^User-agent: \*\nAllow: \/$/m, "must allow all crawlers");
  for (const bot of ["GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended"]) {
    assert.ok(txt.includes(`User-agent: ${bot}\nAllow: /`), `${bot} should be allowed`);
  }
  assert.ok(txt.includes(`Sitemap: ${site.url}/sitemap.xml`), "must point at the sitemap");
});

test("ai.txt declares the AI usage policy and discovery endpoints", () => {
  const txt = aiTxt(site);
  assert.match(txt, /^# ai\.txt — AI access and usage policy/m);
  assert.match(txt, new RegExp(`^# Owner: ${site.owner} <${site.email}>$`, "m"));
  assert.match(txt, /Quote the page with\s+# attribution and a link to the source\./);
  for (const bot of ["GPTBot", "OAI-SearchBot", "Claude-SearchBot"]) {
    assert.ok(txt.includes(`User-agent: ${bot}\nAllow: /\nDisallow: /api/`), `${bot} should be allowed but not /api/`);
  }
  assert.ok(txt.includes(`Sitemap: ${site.url}/sitemap.xml`));
  assert.ok(txt.includes(`LLMs: ${site.url}/llms.txt`));
  assert.ok(txt.includes(`RSS: ${site.url}/feed.xml`));
  assert.ok(txt.includes(`Contact: mailto:${site.email}`));
});

test("IndexNow key file matches the configured key", async () => {
  const body = (await read(`dist/${site.indexNowKey}.txt`)).trim();
  assert.equal(body, site.indexNowKey);
  assert.match(site.indexNowKey, /^[a-f0-9]{32}$/, "IndexNow key must be 32 hex chars");
});

test("every page renders the liquid-glass navbar pill", async () => {
  for (const rel of ["dist/index.html", "dist/gizlilik/index.html"]) {
    const html = await read(rel);
    assert.ok(html.includes('class="nav-glass"'), `${rel} should contain the navbar`);
    assert.equal((html.match(/class="nav-glass"/g) ?? []).length, 1, `${rel} should have exactly one navbar`);
  }
});

test("site.css defines an opaque navbar that stays in place", async () => {
  const css = await read("src/site/assets/site.css");
  assert.match(css, /\.site-header\{[^}]*position:sticky[^}]*background:var\(--ink\)/, "opaque sticky bar");
  assert.doesNotMatch(css, /backdrop-filter:blur\(/, "no glass");
});
