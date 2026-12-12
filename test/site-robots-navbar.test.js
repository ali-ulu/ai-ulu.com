import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "../src/site/config.mjs";
import { robotsTxt, aiTxt, CRAWLER_ROLES, aiCrawlerFromUserAgent } from "../src/site/robots.mjs";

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

test("the crawler roles cover every allowed crawler exactly once", async () => {
  const { AI_CRAWLERS, CRAWLER_ROLES } = await import("../src/site/robots.mjs");
  const listed = [...CRAWLER_ROLES.search, ...CRAWLER_ROLES.training, ...CRAWLER_ROLES.user];
  assert.equal(listed.length, new Set(listed).size, "a crawler sits in two roles");
  assert.deepEqual([...listed].sort(), [...AI_CRAWLERS].sort(), "roles and AI_CRAWLERS drifted apart");
});

test("ai.txt states the policy per crawler role", () => {
  const txt = aiTxt(site);
  for (const role of Object.keys(CRAWLER_ROLES)) {
    assert.match(txt, new RegExp(`^# - ${role[0].toUpperCase()}${role.slice(1)}`, "m"), `${role} needs a policy line`);
    for (const bot of CRAWLER_ROLES[role]) assert.ok(txt.includes(bot), `${bot} missing from the policy`);
  }
});

test("a User-Agent is filed under its own crawler, not a shorter name inside it", () => {
  // The real Claude-SearchBot UA carries "claudebot" in its contact address.
  const ua = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; Claude-SearchBot/1.0; +claudebot@anthropic.com";
  assert.equal(aiCrawlerFromUserAgent(ua), "Claude-SearchBot");
  assert.equal(aiCrawlerFromUserAgent("Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)"), "GPTBot");
  assert.equal(aiCrawlerFromUserAgent("Mozilla/5.0 (compatible; Perplexity-User/1.0)"), "Perplexity-User");
  assert.equal(aiCrawlerFromUserAgent("Mozilla/5.0 Chrome/131.0 Safari/537.36"), "");
  assert.equal(aiCrawlerFromUserAgent(undefined), "");
});
