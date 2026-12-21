import { test } from "node:test";
import assert from "node:assert/strict";
import { pages, renderPage } from "../src/site/pages.mjs";
import { site } from "../src/site/config.mjs";
import { SPECULATION_RULES } from "../src/site/components/layout.mjs";

test("site.updated is an ISO date", () => {
  assert.match(site.updated, /^\d{4}-\d{2}-\d{2}$/);
});

test("every page carries freshness signals", () => {
  for (const p of pages) {
    const html = renderPage(p);
    assert.ok(html.includes('"dateModified"'), `${p.path} missing dateModified JSON-LD`);
    assert.ok(html.includes('property="og:updated_time"'), `${p.path} missing og:updated_time`);
    assert.ok(html.includes('"@type":"WebPage"'), `${p.path} missing WebPage JSON-LD`);
  }
});

test("home page has at least 3 contextual links in the body", () => {
  const home = pages.find((p) => p.path === "/");
  const body = renderPage(home).split('<main id="main">')[1].split("</main>")[0];
  const internal = (body.match(/<a [^>]*href="(\/[^"]*|#[\w-]+)"/g) || []).length;
  assert.ok(internal >= 3, `expected >= 3 contextual body links, found ${internal}`);
});

test("speculation rules match link elements, not URL wildcards", () => {
  const rules = JSON.parse(SPECULATION_RULES);
  assert.ok(Array.isArray(rules.prefetch) && rules.prefetch.length > 0);
  assert.doesNotMatch(SPECULATION_RULES, /href_matches/, "no URL wildcard patterns that crawlers read as URLs");
  assert.match(rules.prefetch[0].where.selector_matches, /^a\[href\^="\/"\]/);
  assert.ok(rules.prefetch[0].where.selector_matches.includes(':not([href^="/api/"])'));
});

test("ProfilePage dateModified is a full ISO datetime with timezone", () => {
  for (const path of ["/hakkimizda/", "/en/about/"]) {
    const page = pages.find((p) => p.path === path);
    const html = renderPage(page);
    const match = html.match(/"@type":"ProfilePage".*?"dateModified":"([^"]+)"/);
    assert.ok(match, `${path} missing ProfilePage dateModified`);
    assert.match(match[1], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:[+-]\d{2}:\d{2}|Z)$/);
  }
});

test("the WebSite schema advertises no search that cannot run", () => {
  const home = renderPage(pages.find((p) => p.path === "/"));
  // Google retired the Sitelinks Searchbox, and the site has no search endpoint,
  // so a SearchAction would promise a feature that is not there.
  assert.doesNotMatch(home, /SearchAction/, "no SearchAction should ship");
  assert.doesNotMatch(home, /search_term_string/, "no search placeholder should ship");
});
