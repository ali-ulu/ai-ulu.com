import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { resources } from "../src/site/content/kaynaklar.mjs";
import { pages, renderPage } from "../src/site/pages.mjs";

const page = pages.find((p) => p.path === "/kaynaklar/");

test("/kaynaklar/ is registered and loads its copy script", () => {
  assert.ok(page, "/kaynaklar/ must be a registered page");
  assert.ok(page.scripts.includes("/kaynaklar.js"));
});

test("every resource is on the page and each prompt block holds its exact text", () => {
  const doc = new JSDOM(renderPage(page)).window.document;
  for (const r of resources) {
    assert.ok(doc.getElementById(r.id), `card missing: ${r.id}`);
    if (r.text) {
      assert.equal(doc.getElementById(`kz-${r.id}`).textContent, r.text, `copied text differs: ${r.id}`);
      assert.ok(doc.querySelector(`[data-copy="kz-${r.id}"][hidden]`), `copy button must start hidden: ${r.id}`);
    }
    if (r.link) assert.ok(doc.querySelector(`a[href="${r.link.href}"]`), `link missing: ${r.id}`);
  }
});
