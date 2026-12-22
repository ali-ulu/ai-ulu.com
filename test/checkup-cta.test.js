import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../dist/checkup/index.html", import.meta.url), "utf8");

test("checkup result no longer asks for an e-mail address", () => {
  assert.doesNotMatch(html, /id="ck-lead"/);
  assert.doesNotMatch(html, /type="email"/);
  assert.doesNotMatch(html, /Raporu e-postama gönder/);
});

test("checkup result hands the visitor to WhatsApp", () => {
  assert.match(html, /id="ck-wa"[^>]*href="https:\/\/wa\.me\//);
  assert.match(html, /30 dakika konuşalım/);
});

test("checkup result links to the paid report and the click is counted", () => {
  assert.match(html, /id="ck-paket" href="https:\/\/paketler\.ai-ulu\.com\/"/);
  for (const file of ["../src/site/assets/checkup.js", "../src/worker.js"]) {
    assert.match(readFileSync(new URL(file, import.meta.url), "utf8"), /"checkup_to_paket"/);
  }
});
