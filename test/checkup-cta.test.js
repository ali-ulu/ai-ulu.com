import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../dist/checkup/index.html", import.meta.url), "utf8");

test("checkup result offers to e-mail the report", () => {
  assert.match(html, /Raporu e-postama gönder/);
  assert.match(html, /name="email"/);
  assert.match(html, /name="consent"/);
});

test("checkup result offers a 30 minute call", () => {
  assert.match(html, /30 dakika konuşalım/);
});
