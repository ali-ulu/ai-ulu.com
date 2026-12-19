#!/usr/bin/env node
// Measures a list of sites with ai-ulu.com/checkup before the outreach messages
// go out, so each business opens its /checkup/?site= link and sees the saved
// report at once instead of waiting for a live test.
//
// Usage:
//   node scripts/checkup-warm.mjs liste.xlsx                 (column "website")
//   node scripts/checkup-warm.mjs liste.csv --column site
//   node scripts/checkup-warm.mjs siteler.txt                 (one address per line)
//   node scripts/checkup-warm.mjs liste.xlsx --sheet "Gonderim listesi" --dry-run
//
// Options:
//   --column NAME   column that holds the addresses (default: website, site, url, web)
//   --sheet NAME    worksheet in an .xlsx file (default: the first one)
//   --force         measure again even when a saved result exists
//   --dry-run       only list the addresses that would be measured
//   --base URL      site to call (default https://ai-ulu.com)
//   --wait SECONDS  pause after a "too many tests" answer (default 300)
//
// The server allows 30 live tests per IP per hour. The script runs one site at a
// time and, when it hits that limit, waits and tries the same site again, so a
// list longer than 30 still finishes (about an hour per extra 30 sites). A site
// that already has a saved result under 14 days old uses no live test.
// No dependencies, no paid service. Node 22+.

import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateRawSync } from "node:zlib";
import { parseHost } from "../src/checkup.js";

const DEFAULT_BASE = "https://ai-ulu.com";
const DEFAULT_COLUMNS = ["website", "site", "url", "web", "web sitesi", "adres"];
// Enough 5-minute waits to cover the one-hour window of the server's limit.
const MAX_LIMIT_RETRIES = 13;

// ---------- input readers ----------

const XML_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export function xmlText(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return XML_ENTITIES[e.toLowerCase()] ?? m;
  });
}

// Minimal ZIP reader: an .xlsx file is a ZIP of XML parts. Reads the central
// directory and inflates the entries it is asked for.
export function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Dosya bir .xlsx (zip) dosyası değil.");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Bozuk .xlsx dosyası.");
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    files.set(name, { method, size, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return (name) => {
    const f = files.get(name);
    if (!f) return null;
    const start = f.local + 30 + buf.readUInt16LE(f.local + 26) + buf.readUInt16LE(f.local + 28);
    const data = buf.subarray(start, start + f.size);
    if (f.method === 0) return data.toString("utf8");
    if (f.method === 8) return inflateRawSync(data).toString("utf8");
    throw new Error(`Desteklenmeyen sıkıştırma: ${f.method}`);
  };
}

const colIndex = (ref) => {
  const letters = (ref.match(/^[A-Z]+/i) || ["A"])[0].toUpperCase();
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

export function readXlsx(buf, sheetName = "") {
  const read = unzip(buf);
  const shared = [];
  const sst = read("xl/sharedStrings.xml");
  if (sst) {
    for (const si of sst.match(/<si\b[\s\S]*?<\/si>/g) || []) {
      // Rich text splits one string into runs; phonetic hints (rPh) are not text.
      const plain = si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
      shared.push(xmlText([...plain.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join("")));
    }
  }
  const workbook = read("xl/workbook.xml") || "";
  const rels = read("xl/_rels/workbook.xml.rels") || "";
  const sheets = [...workbook.matchAll(/<sheet\b[^>]*>/g)].map((m) => ({
    name: xmlText((m[0].match(/\bname="([^"]*)"/) || [])[1] || ""),
    rid: (m[0].match(/\br:id="([^"]*)"/) || [])[1] || "",
  }));
  const sheet = sheetName ? sheets.find((s) => s.name === sheetName) : sheets[0];
  if (sheetName && !sheet) throw new Error(`"${sheetName}" sayfası yok. Sayfalar: ${sheets.map((s) => s.name).join(", ")}`);
  let path = "xl/worksheets/sheet1.xml";
  if (sheet) {
    const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${sheet.rid}"`));
    const target = rel && (rel.match(/\bTarget="([^"]*)"/) || [])[1];
    if (target) path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
  }
  const xml = read(path);
  if (!xml) throw new Error("Çalışma sayfası okunamadı.");
  const rows = [];
  for (const row of xml.match(/<row\b[\s\S]*?<\/row>/g) || []) {
    const out = [];
    for (const c of row.match(/<c\b[^>]*\/>|<c\b[\s\S]*?<\/c>/g) || []) {
      const ref = (c.match(/\br="([A-Z]+)\d*"/i) || [])[1] || String.fromCharCode(65 + out.length);
      const type = (c.match(/\bt="([^"]*)"/) || [])[1] || "n";
      let value = "";
      if (type === "inlineStr") value = xmlText([...c.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
      else {
        const v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (v !== undefined) value = type === "s" ? shared[Number(v)] ?? "" : xmlText(v);
      }
      out[colIndex(ref)] = value;
    }
    rows.push(Array.from(out, (v) => v ?? ""));
  }
  return rows;
}

export function readCsv(text) {
  const src = text.replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0];
  const delim = [";", "\t", ","].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Picks the address column from the header row and returns unique hosts in
// list order. Cells that are not a public site address are reported, not sent.
export function hostsFromRows(rows, column = "") {
  const header = (rows[0] || []).map((h) => String(h).trim().toLowerCase());
  const wanted = column ? [column.trim().toLowerCase()] : DEFAULT_COLUMNS;
  const idx = wanted.map((w) => header.indexOf(w)).find((i) => i >= 0);
  if (idx === undefined) {
    throw new Error(`Adres sütunu bulunamadı (${wanted.join(", ")}). Başlıklar: ${header.filter(Boolean).join(", ")}. --column ile belirtin.`);
  }
  return uniqueHosts(rows.slice(1).map((r) => r[idx]));
}

export function uniqueHosts(values) {
  const hosts = [];
  const skipped = [];
  for (const v of values) {
    const raw = String(v ?? "").trim();
    if (!raw) continue;
    const host = parseHost(raw);
    if (!host) skipped.push(raw);
    else if (!hosts.includes(host)) hosts.push(host);
  }
  return { hosts, skipped };
}

export async function readHosts(file, { column = "", sheet = "" } = {}) {
  const ext = extname(file).toLowerCase();
  const buf = await readFile(file);
  if (ext === ".xlsx") return hostsFromRows(readXlsx(buf, sheet), column);
  if (ext === ".csv" || ext === ".tsv") return hostsFromRows(readCsv(buf.toString("utf8")), column);
  return uniqueHosts(buf.toString("utf8").replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.replace(/#.*/, "")));
}

// ---------- measuring ----------

export const reportLink = (base, host) => `${base.replace(/\/+$/, "")}/checkup/?site=${encodeURIComponent(host)}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function warmOne(host, { base = DEFAULT_BASE, force = false, waitMs = 300_000, fetchImpl = fetch, sleepImpl = sleep, log = () => {} } = {}) {
  const q = new URLSearchParams({ site: host });
  if (force) q.set("fresh", "1");
  const url = `${base.replace(/\/+$/, "")}/api/checkup?${q}`;
  for (let attempt = 0; ; attempt += 1) {
    let res;
    let data;
    try {
      res = await fetchImpl(url, { headers: { "user-agent": "ai-ulu-checkup-warm/1.0", accept: "application/json" } });
      data = await res.json();
    } catch (err) {
      return { host, ok: false, error: `bağlantı hatası (${err?.message || err})` };
    }
    if (res.status === 429 && attempt < MAX_LIMIT_RETRIES) {
      log(`  saatlik test sınırı doldu, ${Math.round(waitMs / 60000)} dakika bekleniyor…`);
      await sleepImpl(waitMs);
      continue;
    }
    if (!res.ok) return { host, ok: false, error: data?.error || `HTTP ${res.status}` };
    return { host: data.host || host, ok: true, data };
  }
}

const unreadable = (d) => d.reachable === false || typeof d.score !== "number";

const scoreText = (score, grade) => (typeof score === "number" ? `${score} (${grade})` : "ölçülemedi");

export function resultLine(r, base) {
  if (!r.ok) return `${r.host}  HATA: ${r.error}`;
  const d = r.data;
  const how = d.cached ? `kayıtlı sonuç, ${d.measured_at || "?"}` : "yeni ölçüm";
  const kept = !d.cached && unreadable(d) ? "  (site okunamadı, sonuç kaydedilmedi: link açılınca yeniden ölçülür)" : "";
  return `${d.host}  site ${scoreText(d.score, d.grade)}  GEO ${scoreText(d.geo?.score, d.geo?.grade)}  ${how}${kept}  ${reportLink(base, d.host)}`;
}

export function parseArgs(argv) {
  const args = { file: "", column: "", sheet: "", base: DEFAULT_BASE, force: false, dryRun: false, wait: 300 };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--column") args.column = argv[++i] || "";
    else if (a === "--sheet") args.sheet = argv[++i] || "";
    else if (a === "--base") args.base = argv[++i] || DEFAULT_BASE;
    else if (a === "--wait") args.wait = Math.max(Number(argv[++i]) || 0, 0);
    else if (a === "--force") args.force = true;
    else if (a === "--dry-run") args.dryRun = true;
    else if (a.startsWith("--")) throw new Error(`Bilinmeyen seçenek: ${a}`);
    else args.file = a;
  }
  if (!args.file) throw new Error("Kullanım: node scripts/checkup-warm.mjs liste.xlsx [--column website] [--sheet AD] [--force] [--dry-run]");
  return args;
}

export async function main(argv = process.argv.slice(2), { fetchImpl = fetch, sleepImpl = sleep, print = console.log } = {}) {
  const args = parseArgs(argv);
  const { hosts, skipped } = await readHosts(args.file, args);
  print(`${hosts.length} site bulundu.${skipped.length ? ` Geçerli adres olmadığı için atlananlar: ${skipped.join(", ")}` : ""}`);
  if (args.dryRun) {
    for (const h of hosts) print(`${h}  ${reportLink(args.base, h)}`);
    return { results: [], hosts, skipped };
  }
  const results = [];
  for (const [i, host] of hosts.entries()) {
    const r = await warmOne(host, { base: args.base, force: args.force, waitMs: args.wait * 1000, fetchImpl, sleepImpl, log: print });
    results.push(r);
    print(`${i + 1}/${hosts.length}  ${resultLine(r, args.base)}`);
  }
  const failed = results.filter((r) => !r.ok).length;
  const unread = results.filter((r) => r.ok && !r.data.cached && unreadable(r.data)).length;
  const saved = results.filter((r) => r.ok && r.data.cached).length;
  print(`Bitti: ${results.length - failed - unread} hazır (${saved} zaten kayıtlıydı), ${unread} site okunamadı, ${failed} hata.`);
  return { results, hosts, skipped };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main().then(({ results }) => {
    process.exitCode = results.some((r) => !r.ok) ? 1 : 0;
  }).catch((err) => {
    console.error(`Hata: ${err.message}`);
    process.exitCode = 1;
  });
}
