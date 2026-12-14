import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pages, renderPage } from "../src/site/pages.mjs";
import { site } from "../src/site/config.mjs";
import { posts } from "../src/site/content/blog.mjs";
import { faq } from "../src/site/content/site-content.mjs";
import { aiSummary, aiFaq, aiService } from "../src/site/ai-discovery.mjs";
import { analyzePage } from "../scripts/geo-audit.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");
const built = existsSync(join(root, "dist/index.html"));

// Two promises the GEO work rests on. First: every name in the JSON-LD is a
// name a reader can see on the page — markup that says more than the page is
// markup an assistant cannot verify. Second: the machine-readable endpoints
// say the same things as the pages, including what is not promised.

test("every schema name also appears in the page text", () => {
  for (const page of pages) {
    const html = renderPage(page);
    const facts = analyzePage({ ok: true, status: 200, body: html, finalUrl: `${site.url}${page.path}` });
    assert.ok(facts.schemaVisible, `${page.path}: JSON-LD names must be visible on the page (${facts.schemaNames.join(" | ")})`);
  }
});

test("the AI summary repeats the pages, including what is not promised", () => {
  const summary = aiSummary();
  assert.equal(summary.name, site.name);
  assert.equal(summary.url, site.url);
  assert.equal(summary.owner.name, site.owner);
  assert.equal(summary.posts, posts.length);
  assert.ok(summary.areaServed.includes("Türkiye"), "country is listed");
  assert.equal(summary.priceFrom.amount, site.priceFromAmount);
  assert.equal(summary.priceFrom.currency, "TRY");
  // Every service URL in the summary is a page the site actually ships.
  for (const service of summary.services) {
    const path = new URL(service.url).pathname;
    assert.ok(pages.some((p) => p.path === path), `${service.name} points at ${path}`);
  }
  // The promises the site never makes must be stated here too.
  const text = summary.notGuaranteed.join(" ").toLowerCase();
  for (const phrase of ["sıra", "görünme", "süre"]) assert.ok(text.includes(phrase), `notGuaranteed mentions ${phrase}`);
});

test("the AI FAQ and service files mirror the site content", () => {
  const faqFile = aiFaq();
  assert.equal(faqFile.items.length, faq.items.length);
  for (const item of faq.items) {
    assert.ok(faqFile.items.some((entry) => entry.question === item.q && entry.answer === item.a), `missing FAQ: ${item.q}`);
  }
  const serviceFile = aiService();
  assert.ok(serviceFile.services.length >= 5);
  for (const service of serviceFile.services) {
    assert.ok(service.name && service.url && service.summary, "each service is named, linked and described");
    if (service.deliverables) assert.ok(service.deliverables.length > 0, `${service.name} deliverables are non-empty`);
  }
});

test("the built site publishes the discovery files and points at them", async () => {
  if (!built) return;
  for (const rel of ["dist/ai/summary.json", "dist/ai/faq.json", "dist/ai/service.json"]) {
    const body = JSON.parse(await read(rel));
    assert.equal(typeof body, "object", `${rel} is a JSON object`);
  }
  const aiTxt = await read("dist/.well-known/ai.txt");
  const llms = await read("dist/llms.txt");
  for (const url of ["/ai/summary.json", "/ai/service.json", "/ai/faq.json"]) {
    assert.ok(aiTxt.includes(`${site.url}${url}`), `ai.txt advertises ${url}`);
    assert.ok(llms.includes(`${site.url}${url}`), `llms.txt advertises ${url}`);
  }
});
