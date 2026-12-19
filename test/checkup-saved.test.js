import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

// Runs the real /checkup/ page and its script in jsdom with a stubbed API, to
// check which requests a shared link and the buttons make.
const html = readFileSync(new URL("../dist/checkup/index.html", import.meta.url), "utf8");
const script = readFileSync(new URL("../src/site/assets/checkup.js", import.meta.url), "utf8");

const RESULT = {
  host: "ornek.com",
  score: 72,
  grade: "C",
  reachable: true,
  basis: { skipped: 0 },
  categories: [{ label: "Erişim", points: 10, max: 12 }],
  checks: [{ status: "fail", label: "Telefon bağlantısı", detail: "Bulunamadı", fix: "Ekleyin.", max: 4, points: 0 }],
  geo: null,
};

async function openPage(search, answer = {}) {
  const dom = new JSDOM(html, { url: `https://ai-ulu.com/checkup/${search}`, runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const calls = [];
  window.fetch = async (url) => {
    calls.push(new URL(url, window.location.href));
    const fresh = new URL(url, window.location.href).searchParams.get("fresh") === "1";
    const body = fresh
      ? { ...RESULT, cached: false, measured_at: "2026-12-19T13:05:00.000Z" }
      : { ...RESULT, cached: true, measured_at: "2026-12-19T12:48:00.000Z", ...answer };
    return { ok: true, status: 200, json: async () => body };
  };
  window.navigator.sendBeacon = () => true;
  // Browsers expose named form controls as form.site / form.name; jsdom does not.
  const form = window.document.getElementById("ck-form");
  Object.defineProperty(form, "site", { value: window.document.getElementById("ck-site") });
  Object.defineProperty(form, "name", { value: window.document.getElementById("ck-name") });
  window.eval(script);
  const settle = () => new Promise((r) => setTimeout(r, 20));
  await settle();
  return { window, calls, settle };
}

test("the checkup page has a measurement line and a re-run button", () => {
  assert.match(html, /<p id="ck-when" class="ck-more" hidden><\/p>/);
  assert.match(html, /<button type="button" class="ck-copy" id="ck-rerun">Yeniden ölç<\/button>/);
});

test("a shared link asks for the saved result and shows when it was measured", async () => {
  const { window, calls } = await openPage("?site=ornek.com");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].pathname, "/api/checkup");
  assert.equal(calls[0].searchParams.get("site"), "ornek.com");
  assert.equal(calls[0].searchParams.has("fresh"), false, "the link must not force a live test");
  const doc = window.document;
  assert.equal(doc.getElementById("ck-out").hidden, false);
  assert.equal(doc.getElementById("ck-num").textContent, "72");
  const when = doc.getElementById("ck-when");
  assert.equal(when.hidden, false);
  assert.equal(when.textContent, "Ölçüm tarihi: 19 Aralık 2026, saat 15.48");
  window.close();
});

test("Yeniden ölç and a new test from the form both measure live", async () => {
  const { window, calls, settle } = await openPage("?site=ornek.com");
  const doc = window.document;
  doc.getElementById("ck-rerun").click();
  await settle();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].searchParams.get("fresh"), "1");
  assert.equal(calls[1].searchParams.get("site"), "ornek.com");
  assert.equal(doc.getElementById("ck-when").textContent, "Ölçüm tarihi: 19 Aralık 2026, saat 16.05");

  doc.getElementById("ck-site").value = "baska.com";
  doc.getElementById("ck-form").dispatchEvent(new window.Event("submit", { cancelable: true }));
  await settle();
  assert.equal(calls.length, 3);
  assert.equal(calls[2].searchParams.get("site"), "baska.com");
  assert.equal(calls[2].searchParams.get("fresh"), "1");
  window.close();
});

test("a result without a measurement time hides the line", async () => {
  const { window } = await openPage("?site=ornek.com", { measured_at: undefined });
  assert.equal(window.document.getElementById("ck-when").hidden, true);
  window.close();
});
