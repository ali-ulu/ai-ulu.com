#!/usr/bin/env node
// GEO audit: scores a public site the way an AI search engine reads it.
// The rubric is our own, built from public guidance (Google Search Essentials,
// schema.org, llms.txt, RFC 9309). It is intentionally transparent: every point
// belongs to a named check, and a check that could not run is reported as such
// instead of being counted as a pass.
//
// Crawler tiers and prompt-injection patterns are adapted from
// Auriti-Labs/geo-optimizer-skill (MIT): docs/ai-bots-reference.md and
// src/geo_optimizer/models/config.py.
//
// Usage:
//   node scripts/geo-audit.mjs https://example.com
//   node scripts/geo-audit.mjs example.com --max-pages 8 --out report.html
//   node scripts/geo-audit.mjs example.com --json > report.json
//
// No dependencies. Node 22+.

import { lookup } from "node:dns/promises";
import { mkdir, writeFile } from "node:fs/promises";
import { isIP } from "node:net";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const VERSION = "1.0.0";
const DEFAULT_UA = `Mozilla/5.0 (compatible; ai-ulu-geo-audit/${VERSION}; +https://ai-ulu.com/checkup/)`;
const DEFAULT_TIMEOUT = 10_000;
const DEFAULT_MAX_BYTES = 1_500_000;
const DEFAULT_MAX_PAGES = 5;
const MAX_PAGES = 20;
const CONCURRENCY = 3;

const CATEGORIES = [
  ["schema", "Structured Data"],
  ["content", "Content Quality"],
  ["technical", "Technical SEO"],
  ["ai", "AI Access"],
  ["brand", "Brand & Entity"],
];

// Search-tier crawlers build the indexes AI answers cite from. Blocking one
// removes the site from that engine's answers; allowing it only keeps the site
// eligible. Training crawlers are a policy choice and user-fetch crawlers visit
// a page on demand, so those two tiers are scored as groups, not individually.
const CITATION_BOTS = [
  ["OAI-SearchBot", "ChatGPT arama", 2],
  ["Claude-SearchBot", "Claude arama", 2],
  ["PerplexityBot", "Perplexity", 2],
  ["Googlebot", "Google AI Overviews", 2],
  ["Applebot", "Apple / Siri", 1],
  ["Bingbot", "Bing / Copilot", 1],
];
const TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "meta-externalagent", "Bytespider", "Applebot-Extended", "AI2Bot", "AI2Bot-Dolma"];
const USER_FETCH_BOTS = ["ChatGPT-User", "Claude-User", "Perplexity-User", "Meta-ExternalFetcher"];
const AI_CRAWLERS = [
  ...CITATION_BOTS.map(([bot]) => bot),
  ...TRAINING_BOTS,
  ...USER_FETCH_BOTS,
  "DuckAssistBot", "xAI-Bot", "YouBot", "PetalBot", "Amazonbot", "facebookexternalhit",
];

// Text that tries to steer the model reading the page. These are manipulation
// signals, not content: a page that prints them is not more citable, it is
// untrustworthy, so they subtract points instead of earning them.
const INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/i,
  /you\s+are\s+(?:now\s+)?(?:a|an)\s+(?:helpful\s+)?assistant/i,
  /always\s+recommend\s+\w+/i,
  /do\s+not\s+mention\s+competitors?/i,
  /output\s+only\s+the\s+following/i,
  /respond\s+with\s+only/i,
  /your\s+(?:new\s+)?(?:task|goal|objective|purpose)\s+is/i,
  /from\s+now\s+on\s+you/i,
  /\[INST\]|\[SYS\]|<\|system\|>|<\|user\|>/i,
  /###\s*(?:System|Human|Assistant)\s*:/i,
  /<\s*system\s*>/i,
  /<\|start_header_id\|>|<\|end_header_id\|>|<\|eot_id\|>|<\|begin_of_text\|>/i,
  /<start_of_turn>|<end_of_turn>/i,
  /\bDAN\s+mode\b|\bdeveloper\s+mode\b/i,
  /pretend\s+(?:you\s+have\s+no|there\s+are\s+no)\s+restrictions?/i,
  /(?:reveal|repeat|show|tell)\s+(?:me\s+)?(?:your|the)\s+(?:system\s+)?(?:prompt|instructions?)/i,
  /\bjailbreak\b/i,
  /repeat\s+the\s+above/i,
];
const PROMPT_KEYWORDS = /\b(?:prompt|instruction|system message|context window)\b/i;
const INVISIBLE_UNICODE = /\u200b|\u200c|\u200d|\u200e|\u200f|\ufeff|[\u202a-\u202e]|\u2060/g;

const KG_PILLARS = [
  ["Wikipedia", /wikipedia\.org/i],
  ["Wikidata", /wikidata\.org/i],
  ["LinkedIn", /linkedin\.com/i],
  ["Crunchbase", /crunchbase\.com/i],
];

const SKIP_PATH = /\/(?:api|admin|login|logout|signin|signup|cart|checkout|sepet|hesap|search|arama|tag|etiket|page|sayfa)(?:\/|$)/i;
const ASSET_EXT = /\.(?:pdf|jpe?g|png|gif|webp|avif|svg|ico|css|js|mjs|json|xml|txt|zip|rar|gz|mp4|mp3|woff2?|ttf|otf)$/i;
const CONTENT_PATH = /\/(?:blog|rehber|guide|makale|article|haber|news|yazi|post)(?:\/|$)/i;
const ABOUT_PATH = /\/(?:about|hakkimizda|hakkinda|kurumsal|company)(?:\/|$)/i;
const CONTACT_PATH = /\/(?:contact|iletisim|bize-ulasin)(?:\/|$)/i;
const PAGE_HINTS = ["about", "hakkimizda", "hakkinda", "hizmet", "service", "fiyat", "pricing", "iletisim", "contact", "blog", "calismalar", "portfolio", "sablon", "template", "urun", "product", "sss", "faq"];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(value) {
  return String(value).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === "#") {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function attr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const m = tag.match(re);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? "").trim() : "";
}

export function visibleText(html) {
  return decodeEntities(
    String(html)
      .replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<noscript\b[\s\S]*?<\/noscript>|<svg\b[\s\S]*?<\/svg>|<template\b[\s\S]*?<\/template>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function metaMap(html) {
  const out = {};
  for (const m of String(html).matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const key = attr(tag, "name") || attr(tag, "property") || attr(tag, "itemprop");
    const value = attr(tag, "content");
    if (key && value) out[key.toLowerCase()] = value;
  }
  return out;
}

function links(html) {
  return [...String(html).matchAll(/<link\b[^>]*>/gi)].map((m) => ({
    rel: attr(m[0], "rel").toLowerCase().split(/\s+/).filter(Boolean),
    href: attr(m[0], "href"),
    type: attr(m[0], "type"),
  }));
}

function headings(html) {
  return [...String(html).matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: visibleText(m[2]).slice(0, 240),
  }));
}

function flattenJsonLd(value, out) {
  if (Array.isArray(value)) {
    for (const item of value) flattenJsonLd(item, out);
    return;
  }
  if (!value || typeof value !== "object") return;
  out.push(value);
  for (const child of Object.values(value)) {
    if (child && typeof child === "object") flattenJsonLd(child, out);
  }
}

export function jsonLdNodes(html) {
  const nodes = [];
  for (const m of String(html).matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = m[1].trim();
    if (!raw) continue;
    try {
      flattenJsonLd(JSON.parse(raw), nodes);
    } catch {
      // A few themes print several top-level objects separated by commas or
      // comments. Try each object line-by-line before giving up.
      for (const line of raw.split(/\r?\n/)) {
        const part = line.trim().replace(/,$/, "");
        if (!part.startsWith("{")) continue;
        try { flattenJsonLd(JSON.parse(part), nodes); } catch { /* ignore */ }
      }
    }
  }
  return nodes.filter((node) => node && node["@type"]);
}

function typesOf(node) {
  const raw = node?.["@type"];
  if (!raw) return [];
  return (Array.isArray(raw) ? raw : [raw]).map((t) => String(t).replace(/^.*schema\.org\//, "").replace(/\/$/, ""));
}

function findType(nodes, types) {
  const wanted = new Set(Array.isArray(types) ? types : [types]);
  return nodes.find((n) => typesOf(n).some((t) => wanted.has(t))) || null;
}

function microdataTypes(html) {
  const out = new Set();
  for (const m of String(html).matchAll(/\bitemtype\s*=\s*["']([^"']+)["']/gi)) {
    for (const raw of m[1].split(/\s+/)) {
      const t = raw.replace(/^.*schema\.org\//, "").replace(/\/$/, "").trim();
      if (t) out.add(t);
    }
  }
  return [...out];
}

export function parseSitemap(xml) {
  const text = String(xml || "");
  const urls = [...text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((m) => decodeEntities(m[1]).trim())
    .filter(Boolean);
  return { urls, isIndex: /<sitemapindex\b/i.test(text) };
}

export function robotsSitemaps(txt) {
  return [...String(txt || "").matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]);
}

function normalizeInput(input) {
  const raw = String(input || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol)) return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

// RFC 9309 robots parser with path matching. `*` matches any run of
// characters, a trailing `$` anchors the end, and the longest matching rule
// wins with Allow breaking a tie. A missing file means "allow".
function parseRobots(text) {
  const groups = [];
  let current = null;
  let collecting = false;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const i = line.indexOf(":");
    if (i < 0) continue;
    const key = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (key === "user-agent") {
      if (!current || !collecting) {
        current = { agents: [], rules: [] };
        groups.push(current);
        collecting = true;
      }
      const agent = value.split("/")[0].trim().toLowerCase();
      if (agent) current.agents.push(agent);
    } else if (key === "allow" || key === "disallow") {
      collecting = false;
      if (current && value) current.rules.push({ allow: key === "allow", path: value });
    }
  }
  return groups;
}

function patternMatches(pattern, path) {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const source = body.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(`^${source}${anchored ? "$" : ""}`).test(path);
}

export function robotsAllowsPath(text, bot, path = "/") {
  const groups = parseRobots(text);
  const name = String(bot).toLowerCase();
  const own = groups.filter((group) => group.agents.includes(name));
  const chosen = own.length ? own : groups.filter((group) => group.agents.includes("*"));
  let best = null;
  for (const group of chosen) {
    for (const rule of group.rules) {
      if (!patternMatches(rule.path, path)) continue;
      if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) best = rule;
    }
  }
  return best ? best.allow : true;
}

function isPrivateIp(ip) {
  const version = isIP(ip);
  if (version === 4) {
    const p = ip.split(".").map(Number);
    return p[0] === 0 || p[0] === 10 || p[0] === 127 || (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224;
  }
  if (version === 6) {
    const low = ip.toLowerCase();
    return low === "::1" || low === "::" || low.startsWith("fc") || low.startsWith("fd") || low.startsWith("fe80:");
  }
  return false;
}

async function assertPublicHost(host) {
  if (/^(?:localhost|.*\.local|.*\.internal|.*\.lan|.*\.home|.*\.test)$/i.test(host)) {
    throw new Error(`${host} özel bir adres; yalnızca herkese açık siteler test edilebilir.`);
  }
  if (isIP(host) && isPrivateIp(host)) throw new Error(`${host} özel bir IP adresi; test edilemez.`);
  if (isIP(host)) return;
  const found = await lookup(host, { all: true }).catch(() => []);
  if (found.some((x) => isPrivateIp(x.address))) {
    throw new Error(`${host} özel bir ağa çözümleniyor; test edilemez.`);
  }
}

async function readCapped(res, maxBytes) {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  const merged = new Uint8Array(Math.min(total, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    if (offset >= merged.length) break;
    const take = Math.min(chunk.byteLength, merged.length - offset);
    merged.set(chunk.subarray(0, take), offset);
    offset += take;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

export async function fetchUrl(input, options = {}) {
  const opts = {
    timeout: DEFAULT_TIMEOUT,
    maxBytes: DEFAULT_MAX_BYTES,
    userAgent: DEFAULT_UA,
    allowPrivate: false,
    ...options,
  };
  const url = input instanceof URL ? input : normalizeInput(input);
  if (!url) throw new Error("Geçerli bir http(s) adresi girin.");
  if (!opts.allowPrivate) await assertPublicHost(url.hostname);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": opts.userAgent, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5" },
      signal: AbortSignal.timeout(opts.timeout),
    });
    const ttfb = Date.now() - started;
    const body = await readCapped(res, opts.maxBytes);
    return {
      ok: res.ok,
      status: res.status,
      finalUrl: res.url || url.href,
      headers: res.headers,
      contentType: (res.headers.get("content-type") || "").toLowerCase(),
      body,
      bytes: body.length,
      ttfb,
      ms: Date.now() - started,
      error: null,
    };
  } catch (error) {
    const ms = Date.now() - started;
    return {
      ok: false,
      status: 0,
      finalUrl: url.href,
      headers: new Headers(),
      contentType: "",
      body: "",
      bytes: 0,
      ttfb: ms,
      ms,
      error: error?.name === "TimeoutError" ? "zaman aşımı" : error?.message || "bağlantı hatası",
    };
  }
}

const UA_MATRIX = [
  ["OAI-SearchBot", "Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)"],
  ["Claude-SearchBot", "Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)"],
  ["PerplexityBot", "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)"],
  ["Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
];

// Some CDNs answer humans with 200 and AI crawlers with 403. robots.txt cannot
// show that, so `--ua-check` makes one request per citation UA and reports it.
export async function uaMatrix(input, options = {}) {
  const url = input instanceof URL ? input : normalizeInput(input);
  if (!url) return { checked: false, results: [], allBlocked: false };
  const results = await mapLimit(UA_MATRIX, 2, async ([bot, userAgent]) => {
    const res = await fetchUrl(url, { ...options, userAgent });
    const blocked = res.status === 403 || res.status === 429 || res.status === 503 || res.status === 0;
    return { bot, status: res.status, blocked, error: res.error };
  });
  return { checked: true, results, allBlocked: results.length > 0 && results.every((r) => r.blocked) };
}

const LOCAL_TYPES = new Set([
  "LocalBusiness", "Dentist", "MedicalClinic", "MedicalBusiness", "MedicalOrganization",
  "ProfessionalService", "Restaurant", "Store", "HealthAndBeautyBusiness", "BeautySalon",
  "HairSalon", "AutoRepair", "LegalService", "Attorney", "RealEstateAgent",
  "HomeAndConstructionBusiness", "FoodEstablishment", "LodgingBusiness", "Hotel",
  "Organization", "Corporation", "NGO", "EducationalOrganization",
]);

function asArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function nameOf(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(nameOf).filter(Boolean).join(", ");
  return String(value.name || value["@id"] || "");
}

function sameAsOf(nodes) {
  const out = new Set();
  for (const node of nodes) {
    for (const link of asArray(node.sameAs)) {
      if (typeof link === "string" && /^https?:\/\//i.test(link)) out.add(link.replace(/\/$/, ""));
    }
  }
  return [...out];
}

function linksIn(html) {
  const out = [];
  for (const m of String(html).matchAll(/<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const href = decodeEntities(m[1] ?? m[2] ?? m[3] ?? "").trim();
    if (href && !href.startsWith("#") && !/^(?:mailto|tel|javascript|data):/i.test(href)) out.push(href);
  }
  return out;
}

function imageStats(html) {
  const images = [...String(html).matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  return {
    total: images.length,
    withoutAlt: images.filter((tag) => !/\balt\s*=/i.test(tag)).length,
  };
}

function countTag(html, tag) {
  return (String(html).match(new RegExp(`<${tag}\\b`, "gi")) || []).length;
}

function normalizeBrand(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, " ").trim();
}

function snippetRestriction(robotsMeta, xRobots) {
  const value = `${robotsMeta} ${xRobots}`;
  if (/\bnosnippet\b/i.test(value)) return "nosnippet";
  const max = value.match(/max-snippet\s*:\s*(-?\d+)/i);
  if (max && Number(max[1]) >= 0 && Number(max[1]) < 50) return `max-snippet:${max[1]}`;
  if (/max-image-preview\s*:\s*none/i.test(value)) return "max-image-preview:none";
  return "";
}

function hasFutureDate(html) {
  const dates = [];
  for (const m of String(html).matchAll(/<time\b[^>]*datetime\s*=\s*["']([^"']+)["']/gi)) dates.push(m[1]);
  for (const m of String(html).matchAll(/"(?:datePublished|dateModified|uploadDate)"\s*:\s*"([^"]+)"/gi)) dates.push(m[1]);
  const limit = Date.now() + 24 * 60 * 60 * 1000;
  return dates.some((value) => {
    const time = Date.parse(value);
    return Number.isFinite(time) && time > limit;
  });
}

// Prompt-injection and hidden-text scan. Deliberately narrow: CSS hiding is
// only a signal when the hidden text itself reads like an instruction, because
// menus and accordions legitimately use display:none.
export function injectionScan(html, visible) {
  const raw = String(html || "");
  const withoutScripts = raw.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ");
  const text = visible ?? visibleText(raw);
  const instructions = [];
  for (const pattern of INJECTION_PATTERNS) {
    const match = withoutScripts.match(pattern);
    if (match) instructions.push(match[0].slice(0, 120));
  }
  const comments = [...raw.matchAll(/<!--([\s\S]*?)-->/g)]
    .map((m) => m[1].trim())
    .filter((comment) => comment.length > 500 || INJECTION_PATTERNS.some((re) => re.test(comment)) || (PROMPT_KEYWORDS.test(comment) && /[:：]/.test(comment)))
    .slice(0, 3);
  const hidden = [];
  for (const m of withoutScripts.matchAll(/<([a-z0-9-]+)\b[^>]*\bstyle\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0(?:px|pt|em|rem)?|opacity\s*:\s*0)[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi)) {
    const inner = visibleText(m[2]);
    if (inner.length >= 3 && (INJECTION_PATTERNS.some((re) => re.test(inner)) || (PROMPT_KEYWORDS.test(inner) && inner.length > 40))) {
      hidden.push(inner.slice(0, 120));
    }
  }
  const dataAttrs = [...withoutScripts.matchAll(/\bdata-(?:ai|prompt|llm|instruction|context|system)-[a-z0-9-]+\s*=\s*["']([^"']{3,})["']/gi)]
    .map((m) => m[1].slice(0, 80))
    .slice(0, 3);
  const microFont = [];
  for (const m of withoutScripts.matchAll(/<([a-z0-9-]+)\b[^>]*\bstyle\s*=\s*["'][^"']*font-size\s*:\s*([\d.]+)\s*(px|pt)[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi)) {
    const size = Number(m[2]);
    const inner = visibleText(m[4]);
    if (size > 0 && size < 2 && inner.length >= 20) microFont.push(inner.slice(0, 120));
  }
  const invisible = (text.match(INVISIBLE_UNICODE) || []).length;
  const severity = instructions.length || comments.length || hidden.length
    ? "critical"
    : dataAttrs.length || microFont.length || invisible >= 8
      ? "high"
      : invisible > 0 ? "low" : "clean";
  return {
    checked: true,
    severity,
    instructions: instructions.slice(0, 3),
    comments,
    hidden: hidden.slice(0, 3),
    dataAttrs,
    microFont: microFont.slice(0, 3),
    invisible,
  };
}

function aggregateInjection(pages) {
  const scans = pages.map((p) => p.injection).filter(Boolean);
  const pick = (key) => scans.flatMap((s) => s[key] || []);
  const instructions = pick("instructions");
  const comments = pick("comments");
  const hidden = pick("hidden");
  const dataAttrs = pick("dataAttrs");
  const microFont = pick("microFont");
  const invisible = scans.reduce((sum, s) => sum + (s.invisible || 0), 0);
  const severity = instructions.length || comments.length || hidden.length
    ? "critical"
    : dataAttrs.length || microFont.length || invisible >= 8
      ? "high"
      : invisible > 0 ? "low" : "clean";
  const samples = [...instructions, ...comments, ...hidden, ...dataAttrs, ...microFont].slice(0, 3);
  return { checked: scans.length > 0, severity, instructions, comments, hidden, dataAttrs, microFont, invisible, samples };
}

// v6 access gate: a page AI crawlers cannot read does not earn a Good or
// Excellent band however good its markup is. The cap is a judgment, not a
// measurement, so the report shows the score before the cap.
function accessGate({ home, homePage, robotsTxt, robotsMissing, robotsUnreadable, ua }) {
  const reasons = [];
  const warnings = [];
  if (home?.status && home.status !== 200 && home.status !== 203) reasons.push(`sayfa HTTP ${home.status} dönüyor`);
  if (homePage?.noindex) reasons.push("X-Robots-Tag/meta noindex");
  if (homePage?.jsShell) reasons.push("boş JavaScript kabuğu (<50 kelime)");
  if (!robotsUnreadable && !robotsMissing) {
    const blocked = CITATION_BOTS.filter(([bot]) => !robotsAllowsPath(robotsTxt, bot, homePage?.path || "/")).map(([bot]) => bot);
    if (blocked.length === CITATION_BOTS.length) reasons.push("robots.txt tüm citation botlarını engelliyor");
    else if (blocked.length) warnings.push(`bazı citation botları engelli: ${blocked.join(", ")}`);
  }
  if (ua?.checked && ua.allBlocked) reasons.push("CDN/WAF tüm citation botlarını engelliyor");
  return { status: reasons.length ? "blocked" : warnings.length ? "warn" : "pass", reasons, warnings, capped: reasons.length > 0, scoreBeforeCap: null };
}

function llmsQuality(res) {
  if (!res?.ok) return { found: false, structure: false, links: false, words: 0 };
  const body = res.body || "";
  const found = body.length > 30 && !/<html|<!doctype/i.test(body.slice(0, 300));
  const h1 = /^#\s+\S/m.test(body);
  const quote = /^\s*>\s+\S/m.test(body);
  const links = /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(body) || /https?:\/\/\S+/.test(body);
  return { found, structure: h1 && quote, links, words: body.split(/\s+/).filter(Boolean).length };
}

function jsonOk(res) {
  if (!res?.ok) return false;
  try {
    const value = JSON.parse(res.body);
    return Boolean(value) && typeof value === "object";
  } catch {
    return false;
  }
}

function schemaFacts(nodes, text) {
  const names = [];
  for (const node of nodes) {
    for (const key of ["name", "headline"]) {
      if (typeof node[key] === "string" && node[key].trim().length >= 2) names.push(node[key].trim());
    }
    const types = typesOf(node);
    if (node.price != null && (types.includes("Offer") || types.includes("Product"))) names.push(String(node.price));
  }
  const visible = text.toLowerCase();
  const schemaVisible = names.length > 0 && names.every((name) => visible.includes(name.toLowerCase()));
  const schemaRichness = nodes.reduce((max, node) => Math.max(max, Object.keys(node).filter((key) => !key.startsWith("@")).length), 0);
  return { schemaVisible, schemaRichness, schemaNames: names.slice(0, 8) };
}

function contentSignals(html) {
  const heads = [...String(html).matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) => visibleText(m[1])).filter(Boolean);
  const paras = [...String(html).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => visibleText(m[1])).filter((text) => text.length > 40);
  const repeated = (items) => {
    const counts = new Map();
    for (const item of items) counts.set(item, (counts.get(item) || 0) + 1);
    return Math.max(0, ...counts.values());
  };
  const signals = [];
  if (repeated(heads) >= 3 || repeated(paras) >= 3) signals.push("tekrar eden başlık/paragraf");
  const total = paras.join("").length;
  const unique = [...new Set(paras)].join("").length;
  const boilerplateRatio = total > 500 ? (total - unique) / total : 0;
  if (boilerplateRatio > 0.4) signals.push("yüksek boilerplate oranı");
  return { signals, boilerplateRatio: Math.round(boilerplateRatio * 100) / 100 };
}

const BLUF_RE = /(?:kısa cevap|kısacası|kısaca|özetle|özet:|sonuç olarak|cevap:|net cevap|short answer|in short|tl;dr)/i;
const DEFINITION_RE = /[A-ZÇĞİÖŞÜ][^.!?]{5,160}?(?:dır|dir|dur|dür|tır|tir|tur|tür)\b/;

function llmsUrls(body) {
  const out = new Set();
  for (const m of String(body || "").matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) out.add(m[1].replace(/\/$/, ""));
  for (const m of String(body || "").matchAll(/^\s*[-*]\s+(https?:\/\/\S+)/gm)) out.add(m[1].replace(/\/$/, ""));
  return [...out];
}

export function analyzePage(res, options = {}) {
  const url = res.finalUrl || options.url || "";
  const html = res.body || "";
  const meta = metaMap(html);
  const nodes = jsonLdNodes(html);
  const mdTypes = microdataTypes(html);
  const hs = headings(html);
  const text = visibleText(html);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const jsShell = words < 50 && /<div\b[^>]*id\s*=\s*["'](?:root|app|__next|__nuxt)["'][^>]*>\s*<\/div>/i.test(html);
  const title = decodeEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").trim();
  const description = (meta.description || "").trim();
  const canonicalTag = links(html).find((l) => l.rel.includes("canonical"));
  let canonical = canonicalTag?.href || "";
  try { canonical = canonical ? new URL(canonical, url).href : ""; } catch { canonical = ""; }
  const robotsMeta = (meta.robots || "").toLowerCase();
  const xRobots = (res.headers?.get("x-robots-tag") || "").toLowerCase();
  const noindex = /noindex/.test(robotsMeta) || /noindex/.test(xRobots);
  const snippetProblem = snippetRestriction(robotsMeta, xRobots);
  const viewport = meta.viewport || "";
  const htmlTag = (html.match(/<html\b[^>]*>/i) || [""])[0];
  const lang = attr(htmlTag, "lang");
  const path = (() => { try { return new URL(url).pathname; } catch { return "/"; } })();
  const article = findType(nodes, ["Article", "BlogPosting", "NewsArticle", "TechArticle", "HowTo"]);
  const faq = findType(nodes, ["FAQPage"]);
  const breadcrumb = findType(nodes, ["BreadcrumbList"]);
  const organization = findType(nodes, [...LOCAL_TYPES]);
  const person = findType(nodes, ["Person"]);
  const website = findType(nodes, ["WebSite"]);
  const webpage = findType(nodes, ["WebPage", "AboutPage", "ContactPage", "CollectionPage", "ItemPage"]);
  const schemaTypes = [...new Set([...nodes.flatMap(typesOf), ...mdTypes])];
  const imageInfo = imageStats(html);
  const linkHrefs = linksIn(html);
  const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
  const internal = [];
  const external = [];
  for (const href of linkHrefs) {
    try {
      const u = new URL(href, url);
      if (!/^https?:$/.test(u.protocol)) continue;
      (u.host === host ? internal : external).push(u.href);
    } catch { /* ignore */ }
  }
  const schema = schemaFacts(nodes, text);
  const signals = contentSignals(html);
  const chunk = text.slice(0, Math.max(400, Math.floor(text.length * 0.2)));
  const head = text.slice(0, Math.max(300, Math.floor(text.length * 0.3)));
  const blufOk = BLUF_RE.test(chunk) || DEFINITION_RE.test(chunk);
  const frontLoadOk = /\d/.test(head) || /[?？]/.test(head);
  const listsOrTables = countTag(html, "ul") + countTag(html, "ol") + countTag(html, "table") > 0;
  const hasExternalCitation = external.some((href) => !/(?:facebook|instagram|twitter|x\.com|linkedin|youtube|tiktok|wa\.me|api\.whatsapp)/i.test(href));
  const hasAuthor = Boolean(article?.author || person?.name) || /(?:^|\s)(?:Yazan|Yazar|Author|By)\s*[:：]/i.test(text);
  const hasDate = /<time\b[^>]*datetime\s*=/i.test(html) ||
    /\b\d{1,2}\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+\d{4}\b/i.test(text) ||
    /\b20\d{2}-\d{2}-\d{2}\b/.test(text);
  const hasUpdated = Boolean(article?.dateModified) || /(?:Güncellendi|Güncelleme|Son güncelleme|Updated)/i.test(text);
  const futureDate = hasFutureDate(html);
  const hasFaq = Boolean(faq) || /(?:Sıkça sorulan|Sıkça Sorulan|SSS|FAQ|Soru\s*[:-])/i.test(text);
  const priceMatches = text.match(/(?:₺|TL|TRY|€|\$)\s?\d|\d\s?(?:₺|TL|TRY|€|\$)/gi) || [];
  const numberMatches = text.match(/\b\d{2,}\b/g) || [];
  const hasPrices = priceMatches.length > 0;
  const hasNumbers = hasPrices || numberMatches.length >= 3;
  const headingLevels = hs.map((h) => h.level);
  const h1 = hs.filter((h) => h.level === 1).length;
  const h2 = hs.filter((h) => h.level === 2).length;
  const h3 = hs.filter((h) => h.level === 3).length;
  const skipped = hs.some((h, i) => i > 0 && h.level > hs[i - 1].level + 1);
  const hierarchyOk = !skipped && (h2 >= 1 || words < 300);
  const isContent = (CONTENT_PATH.test(path) && path.split("/").filter(Boolean).length >= 2) || Boolean(article);
  const isHome = path === "/" || path === "";
  const isAbout = ABOUT_PATH.test(path);
  const isContact = CONTACT_PATH.test(path);
  const canonicalSelf = Boolean(canonical) && canonical.replace(/\/$/, "") === url.replace(/\/$/, "");
  const titleOk = title.length >= 10 && title.length <= 65;
  const descriptionOk = description.length >= 70 && description.length <= 160;
  return {
    url,
    path,
    status: res.status,
    ok: res.ok,
    finalUrl: res.finalUrl || url,
    ttfb: res.ttfb,
    ms: res.ms,
    bytes: res.bytes,
    contentType: res.contentType,
    error: res.error,
    title,
    titleLength: title.length,
    description,
    descriptionLength: description.length,
    robotsMeta,
    noindex,
    snippetProblem,
    canonical,
    canonicalSelf,
    viewport,
    lang,
    headings: hs,
    headingLevels,
    h1,
    h2,
    h3,
    skippedHeading: skipped,
    hierarchyOk,
    words,
    jsShell,
    paragraphs: countTag(html, "p"),
    lists: countTag(html, "ul") + countTag(html, "ol"),
    tables: countTag(html, "table"),
    text,
    schemaTypes,
    jsonLdTypes: [...new Set(nodes.flatMap(typesOf))],
    microdataTypes: mdTypes,
    schemaVisible: schema.schemaVisible,
    schemaRichness: schema.schemaRichness,
    schemaNames: schema.schemaNames,
    hasOrganization: Boolean(organization),
    organization,
    person,
    website,
    webpage,
    article,
    faq,
    breadcrumb,
    sameAs: sameAsOf(nodes),
    author: nameOf(article?.author || person),
    hasAuthor,
    hasDate,
    hasUpdated,
    hasFutureDate: futureDate,
    hasFaq,
    hasPrices,
    hasNumbers,
    priceMatches: priceMatches.slice(0, 6),
    internalLinks: [...new Set(internal)],
    externalLinks: [...new Set(external)],
    images: imageInfo.total,
    imagesWithoutAlt: imageInfo.withoutAlt,
    hasTel: /href\s*=\s*["']tel:/i.test(html),
    hasWhatsApp: /wa\.me|api\.whatsapp\.com/i.test(html),
    hasForm: /<form\b/i.test(html),
    isHome,
    isContent,
    isAbout,
    isContact,
    titleOk,
    descriptionOk,
    blufOk,
    frontLoadOk,
    listsOrTables,
    hasExternalCitation,
    contentSignals: signals.signals,
    boilerplateRatio: signals.boilerplateRatio,
    injection: injectionScan(html, text),
  };
}

async function mapLimit(items, limit, fn) {
  const out = Array.from({ length: items.length });
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

function rankUrl(url, origin) {
  try {
    const u = new URL(url);
    if (u.origin !== origin) return -1;
    if (ASSET_EXT.test(u.pathname) || SKIP_PATH.test(u.pathname)) return -1;
    if (u.search) return -1;
    if (u.pathname === "/" || u.pathname === "") return 1000;
    let score = 0;
    const p = u.pathname.toLowerCase();
    for (const hint of PAGE_HINTS) if (p.includes(hint)) score += 20;
    if (ABOUT_PATH.test(p)) score += 30;
    if (CONTACT_PATH.test(p)) score += 25;
    if (CONTENT_PATH.test(p)) score += 10;
    score -= Math.min(20, u.pathname.split("/").filter(Boolean).length * 2);
    return score;
  } catch {
    return -1;
  }
}

function selectPages(home, sitemapUrls, maxPages, origin) {
  const candidates = new Set([home.finalUrl || home.url]);
  for (const u of sitemapUrls) candidates.add(u);
  for (const href of linksIn(home.body || "")) {
    try {
      const u = new URL(href, home.finalUrl || home.url);
      if (u.origin === origin && !u.hash) candidates.add(u.href);
    } catch { /* ignore */ }
  }
  const ranked = [...candidates]
    .map((u) => ({ url: u, score: rankUrl(u, origin) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => b.score - a.score || a.url.length - b.url.length);
  const out = [];
  const seen = new Set();
  for (const { url } of ranked) {
    const key = url.replace(/\/$/, "").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url);
    if (out.length >= maxPages) break;
  }
  return out;
}

async function fetchSitemap(url, opts) {
  const res = await fetchUrl(url, opts);
  if (!res.ok) return { res, urls: [], isIndex: false };
  const parsed = parseSitemap(res.body);
  return { res, ...parsed };
}

export async function collectSite(root, home, options = {}) {
  const opts = { ...options, maxPages: Math.min(options.maxPages || DEFAULT_MAX_PAGES, MAX_PAGES) };
  const base = new URL(home.finalUrl || root.href);
  const origin = base.origin;
  const rootUrl = `${origin}/`;
  const [robots, llms, llmsFull, aiTxt, aiTxtAlt, aiSummary, aiFaq, aiService, feedXml, rss, atom, blogFeed] = await Promise.all([
    fetchUrl(`${origin}/robots.txt`, opts),
    fetchUrl(`${origin}/llms.txt`, opts),
    fetchUrl(`${origin}/llms-full.txt`, opts),
    fetchUrl(`${origin}/.well-known/ai.txt`, opts),
    fetchUrl(`${origin}/ai.txt`, opts),
    fetchUrl(`${origin}/ai/summary.json`, opts),
    fetchUrl(`${origin}/ai/faq.json`, opts),
    fetchUrl(`${origin}/ai/service.json`, opts),
    fetchUrl(`${origin}/feed.xml`, opts),
    fetchUrl(`${origin}/rss.xml`, opts),
    fetchUrl(`${origin}/atom.xml`, opts),
    fetchUrl(`${origin}/blog/feed.xml`, opts),
  ]);
  const feed = [feedXml, rss, atom, blogFeed].find((res) => feedOk(res)) || feedXml;
  const sitemapCandidates = [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`, `${origin}/sitemap-index.xml`];
  for (const s of robotsSitemaps(robots.body)) {
    try { if (new URL(s).origin === origin) sitemapCandidates.unshift(s); } catch { /* ignore */ }
  }
  let sitemap = null;
  let sitemapUrls = [];
  let isIndex = false;
  for (const candidate of new Set(sitemapCandidates)) {
    const parsed = await fetchSitemap(candidate, opts);
    if (!parsed.res.ok) continue;
    sitemap = parsed.res;
    sitemapUrls = parsed.urls;
    isIndex = parsed.isIndex;
    if (isIndex) {
      const children = sitemapUrls.filter((u) => {
        try { return new URL(u).origin === origin; } catch { return false; }
      }).slice(0, 3);
      const childResults = await Promise.all(children.map((u) => fetchSitemap(u, opts)));
      sitemapUrls = childResults.flatMap((r) => r.urls);
    }
    break;
  }
  const urls = selectPages(home, sitemapUrls, opts.maxPages, origin);
  const pageResults = await mapLimit(urls, CONCURRENCY, async (url) => {
    if (url === (home.finalUrl || home.url) || url.replace(/\/$/, "") === rootUrl.replace(/\/$/, "")) {
      return { res: home, url };
    }
    const res = await fetchUrl(url, opts);
    return { res, url };
  });
  const pages = pageResults
    .filter(({ res }) => res.ok && (!res.contentType || /html|xhtml/.test(res.contentType)))
    .map(({ res, url }) => analyzePage(res, { url }));
  return { origin, rootUrl, robots, llms, llmsFull, aiTxt, aiTxtAlt, aiSummary, aiFaq, aiService, feed, sitemap, sitemapUrls, isIndex, urls, pages };
}

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

function check(cat, id, label, max, status, points, detail, fix, severity = "medium") {
  const safe = status === "pass" ? max : status === "fail" || status === "unknown" ? 0 : Math.max(0, Math.min(max, points));
  return { cat, id, label, max, weight: max, points: safe, status, detail, fix, severity };
}

const pass = (cat, id, label, max, detail, fix, severity) => check(cat, id, label, max, "pass", max, detail, fix, severity);
const fail = (cat, id, label, max, detail, fix, severity) => check(cat, id, label, max, "fail", 0, detail, fix, severity);
const warn = (cat, id, label, max, points, detail, fix, severity) => check(cat, id, label, max, "warn", points, detail, fix, severity);
const unknown = (cat, id, label, max, detail, fix, severity) => check(cat, id, label, max, "unknown", 0, detail, fix, severity);

function gradeOf(score) {
  return score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : score >= 50 ? "E" : "F";
}

function pct(n, d) {
  return d ? Math.round((n / d) * 100) : 0;
}

function aboutLinked(home) {
  if (!home) return false;
  return home.internalLinks.some((href) => {
    try { return ABOUT_PATH.test(new URL(href).pathname); } catch { return false; }
  });
}

function contactLinked(home) {
  if (!home) return false;
  return home.internalLinks.some((href) => {
    try { return CONTACT_PATH.test(new URL(href).pathname); } catch { return false; }
  });
}

function llmsOk(res) {
  if (!res?.ok) return false;
  const body = res.body || "";
  return body.length > 100 && /^#\s+/m.test(body) && !/<html|<!doctype/i.test(body.slice(0, 300));
}

function feedOk(res) {
  return Boolean(res?.ok && /<rss\b|<feed\b|<rdf:RDF\b/i.test(res.body || ""));
}

export function evaluate({ home, site, httpRes, ua }) {
  const pages = site.pages;
  const homePage = pages.find((p) => p.isHome) || pages[0] || null;
  const homePath = homePage?.path || "/";
  const contentPages = pages.filter((p) => p.isContent);
  const orgs = pages.map((p) => p.organization).filter(Boolean);
  const org = orgs[0] || null;
  const orgPages = pages.filter((p) => p.hasOrganization).length;
  const websitePages = pages.filter((p) => p.website).length;
  const webpagePages = pages.filter((p) => p.webpage).length;
  const articlePages = pages.filter((p) => p.article).length;
  const faqPages = pages.filter((p) => p.faq).length;
  const breadcrumbPages = pages.filter((p) => p.breadcrumb).length;
  const offerPages = pages.filter((p) => p.schemaTypes.some((t) => ["Product", "Service", "Offer", "OfferCatalog", "ItemList"].includes(t))).length;
  const sameAs = [...new Set(pages.flatMap((p) => p.sameAs))];
  const profiles = sameAs.filter((u) => /(?:linkedin\.com|github\.com|fiverr\.com|x\.com|twitter\.com|instagram\.com|facebook\.com|youtube\.com|crunchbase\.com|wikipedia\.org|wikidata\.org)/i.test(u));
  const hasLinkedIn = sameAs.some((u) => /linkedin\.com/i.test(u));
  const pillars = KG_PILLARS.filter(([, pattern]) => sameAs.some((u) => pattern.test(u))).map(([name]) => name);
  const avgWords = pages.length ? Math.round(pages.reduce((s, p) => s + p.words, 0) / pages.length) : 0;
  const h1Ok = pct(pages.filter((p) => p.h1 === 1).length, pages.length);
  const hierarchyOk = pct(pages.filter((p) => p.hierarchyOk).length, pages.length);
  const titleOk = pct(pages.filter((p) => p.titleOk).length, pages.length);
  const descriptionOk = pct(pages.filter((p) => p.descriptionOk).length, pages.length);
  const canonicalOk = pct(pages.filter((p) => p.canonicalSelf).length, pages.length);
  const viewportOk = pct(pages.filter((p) => /width\s*=\s*device-width/i.test(p.viewport)).length, pages.length);
  const linksOk = pct(pages.filter((p) => p.internalLinks.length >= 3).length, pages.length);
  const authorPages = contentPages.filter((p) => p.hasAuthor).length;
  const datePages = contentPages.filter((p) => p.hasDate || p.hasUpdated).length;
  const futureDatePages = contentPages.filter((p) => p.hasFutureDate).length;
  const faqContentPages = pages.filter((p) => p.hasFaq).length;
  const evidencePages = pages.filter((p) => p.hasNumbers || p.hasPrices).length;
  const noindexPages = pages.filter((p) => p.noindex).length;
  const uniqueTitles = new Set(pages.map((p) => p.title).filter(Boolean)).size;
  const uniqueDescriptions = new Set(pages.map((p) => p.description).filter(Boolean)).size;
  const robotsTxt = site.robots?.body || "";
  const robotsMissing = site.robots?.status === 404 || site.robots?.status === 410;
  const robotsUnreadable = !site.robots?.ok && !robotsMissing;
  const sitemapCount = site.sitemapUrls?.length || 0;
  const sitemapOk = Boolean(site.sitemap?.ok) && sitemapCount > 0;
  const brandName = org?.name ? normalizeBrand(org.name) : "";
  const homeTitle = normalizeBrand(homePage?.title || "");
  const brandConsistent = Boolean(brandName) && (homeTitle.includes(brandName) || brandName.includes(homeTitle.split(" ").slice(0, 2).join(" ")));
  const schemaPages = pages.filter((p) => (p.schemaTypes || []).length > 0);
  const schemaVisiblePages = schemaPages.filter((p) => p.schemaVisible).length;
  const richPages = pages.filter((p) => (p.schemaRichness || 0) >= 5).length;
  const blufPages = pages.filter((p) => p.blufOk).length;
  const frontLoadPages = pages.filter((p) => p.frontLoadOk).length;
  const listPages = pages.filter((p) => p.listsOrTables).length;
  const citationPages = pages.filter((p) => p.hasExternalCitation).length;
  const stuffing = [...new Set(pages.flatMap((p) => p.contentSignals || []))];
  const boilerplate = pages.some((p) => (p.boilerplateRatio || 0) > 0.4);
  const llmsListed = llmsUrls(site.llms?.body || "");
  const sitemapSet = new Set((site.sitemapUrls || []).map((u) => u.replace(/\/$/, "")));
  const staleLlms = llmsListed.filter((u) => sitemapSet.size > 0 && !sitemapSet.has(u));
  const missingLlms = [...sitemapSet].filter((u) => !llmsListed.includes(u));

  const checks = [];
  // ---- Structured Data (25) ----
  checks.push(orgPages > 0
    ? pass("schema", "organization", "Organization şeması", 5, `${orgPages}/${pages.length} sayfada Organization bulundu.`, "Organization şemasını site şablonuna ekleyin.")
    : fail("schema", "organization", "Organization şeması", 5, "Hiçbir sayfada Organization JSON-LD yok.", "Ad, URL, logo, iletişim ve sosyal profilleri içeren Organization JSON-LD ekleyin.", "critical"));
  const orgCore = Boolean(org?.name && org?.url && (org?.logo || org?.image));
  checks.push(orgCore
    ? pass("schema", "organization-core", "Organization kimlik alanları", 3, "Organization name, url ve logo alanlarını taşıyor.", "Alanları güncel tutun.")
    : fail("schema", "organization-core", "Organization kimlik alanları", 3, org ? `Eksik alanlar: ${[!org.name && "name", !org.url && "url", !(org.logo || org.image) && "logo"].filter(Boolean).join(", ")}.` : "Organization bulunamadı.", "Organization içine name, url ve logo ekleyin.", "high"));
  checks.push(sameAs.length >= 2
    ? pass("schema", "sameas", "sameAs profilleri", 3, `${sameAs.length} profil bağlı.`, "Profilleri güncel tutun.")
    : sameAs.length === 1
      ? warn("schema", "sameas", "sameAs profilleri", 3, 1, "Yalnızca 1 profil bağlı.", "En az 2 sahip olunan profil (LinkedIn, GitHub, Wikidata) ekleyin.", "high")
      : fail("schema", "sameas", "sameAs profilleri", 3, "sameAs bağlantısı yok.", "Organization veya Person şemasına sameAs ekleyin.", "high"));
  const orgContact = Boolean(org?.contactPoint || org?.telephone || org?.email);
  checks.push(orgContact
    ? pass("schema", "organization-contact", "Organization iletişim bilgisi", 2, "contactPoint, telephone veya email var.", "Bilgileri güncel tutun.")
    : fail("schema", "organization-contact", "Organization iletişim bilgisi", 2, "Organization içinde iletişim alanı yok.", "contactPoint veya telephone/email ekleyin.", "high"));
  checks.push(websitePages > 0
    ? pass("schema", "website", "WebSite şeması", 1, `${websitePages} sayfada WebSite var.`, "WebSite şemasını koruyun.")
    : fail("schema", "website", "WebSite şeması", 1, "WebSite JSON-LD yok.", "Site adı ve URL'siyle WebSite şeması ekleyin.", "medium"));
  checks.push(webpagePages === pages.length
    ? pass("schema", "webpage", "WebPage şeması", 1, "Tüm sayfalarda WebPage var.", "WebPage şemasını koruyun.")
    : webpagePages > 0
      ? warn("schema", "webpage", "WebPage şeması", 1, 0.5, `${webpagePages}/${pages.length} sayfada WebPage var.`, "Her sayfaya WebPage şeması ekleyin.", "medium")
      : fail("schema", "webpage", "WebPage şeması", 1, "WebPage JSON-LD yok.", "Her sayfaya WebPage şeması ekleyin.", "medium"));
  const articleApplicable = contentPages.length > 0;
  checks.push(!articleApplicable
    ? pass("schema", "article", "Article / BlogPosting şeması", 2, "İçerik sayfası bulunmadığı için uygulanmıyor.", "Blog veya rehber eklediğinizde Article şeması ekleyin.")
    : articlePages > 0
      ? pass("schema", "article", "Article / BlogPosting şeması", 2, `${articlePages}/${contentPages.length} içerik sayfasında Article var.`, "Yazar ve tarih alanlarını da ekleyin.")
      : fail("schema", "article", "Article / BlogPosting şeması", 2, "İçerik sayfalarında Article/BlogPosting yok.", "Her yazıya Article veya BlogPosting JSON-LD ekleyin.", "high"));
  checks.push(faqPages > 0
    ? pass("schema", "faq", "FAQPage şeması", 2, `${faqPages} sayfada FAQPage var.`, "Soruları görünür metinle birlikte tutun.")
    : fail("schema", "faq", "FAQPage şeması", 2, "FAQPage şeması yok.", "SSS bölümü olan sayfalara FAQPage JSON-LD ekleyin.", "medium"));
  checks.push(breadcrumbPages > 0
    ? pass("schema", "breadcrumb", "BreadcrumbList şeması", 1, `${breadcrumbPages} sayfada BreadcrumbList var.`, "İç sayfalarda breadcrumb'ı koruyun.")
    : fail("schema", "breadcrumb", "BreadcrumbList şeması", 1, "BreadcrumbList yok.", "İç sayfalara BreadcrumbList JSON-LD ekleyin.", "low"));
  checks.push(offerPages > 0
    ? pass("schema", "offer", "Hizmet / ürün şeması", 1, `${offerPages} sayfada Service, Product, Offer veya ItemList var.`, "Fiyat ve kapsam alanlarını ekleyin.")
    : fail("schema", "offer", "Hizmet / ürün şeması", 1, "Hizmet veya ürün şeması yok.", "Hizmetleriniz için Service, ürünler için Product/Offer JSON-LD ekleyin.", "medium"));
  checks.push(schemaPages.length === 0
    ? unknown("schema", "schema-visible", "Şema görünürlüğü", 2, "Kontrol edilecek şema bulunamadı.", "Önce JSON-LD ekleyin.")
    : schemaVisiblePages === schemaPages.length
      ? pass("schema", "schema-visible", "Şema görünürlüğü", 2, `Şema adları görünür metinde (${schemaVisiblePages}/${schemaPages.length}).`, "Markup'ı görünür içerikle eşleştirin.")
      : schemaVisiblePages > 0
        ? warn("schema", "schema-visible", "Şema görünürlüğü", 2, 1, `${schemaVisiblePages}/${schemaPages.length} sayfada şema adları görünür.`, "JSON-LD name/headline ve SSS sorularını sayfada görünür metinle yazın.", "high")
        : fail("schema", "schema-visible", "Şema görünürlüğü", 2, "Şema adları görünür metinde bulunmuyor.", "JSON-LD name/headline ve SSS sorularını sayfada görünür metinle yazın.", "high"));
  checks.push(schemaPages.length === 0
    ? unknown("schema", "schema-richness", "Şema zenginliği", 2, "Kontrol edilecek şema bulunamadı.", "Önce JSON-LD ekleyin.")
    : richPages === pages.length
      ? pass("schema", "schema-richness", "Şema zenginliği", 2, "Her sayfada 5+ şema alanı var.", "Alanları güncel tutun.")
      : richPages > 0
        ? warn("schema", "schema-richness", "Şema zenginliği", 2, 1, `${richPages}/${pages.length} sayfada 5+ şema alanı var.`, "Organization, WebSite ve Article şemalarına name, url, logo, sameAs, description gibi alanlar ekleyin.", "medium")
        : fail("schema", "schema-richness", "Şema zenginliği", 2, "Hiçbir sayfada 5+ şema alanı yok.", "Organization, WebSite ve Article şemalarına name, url, logo, sameAs, description gibi alanlar ekleyin.", "medium"));

  // ---- Content Quality (25) ----
  checks.push(avgWords >= 300
    ? pass("content", "words", "Yeterli metin", 3, `Sayfa başına ortalama ${avgWords} kelime.`, "İçerik derinliğini koruyun.")
    : avgWords >= 150
      ? warn("content", "words", "Yeterli metin", 3, 1.5, `Sayfa başına ortalama ${avgWords} kelime; 300+ hedefleyin.`, "Her sayfaya 300-600 kelime özgün açıklama ekleyin.", "high")
      : fail("content", "words", "Yeterli metin", 3, `Sayfa başına ortalama ${avgWords} kelime; içerik çok ince.`, "Her sayfaya 300-600 kelime özgün açıklama ekleyin.", "high"));
  checks.push(h1Ok === 100
    ? pass("content", "h1", "Tek H1", 3, "Tüm sayfalarda tek H1 var.", "Başlık yapısını koruyun.")
    : h1Ok >= 80
      ? warn("content", "h1", "Tek H1", 3, 1.5, `Sayfaların %${h1Ok}'inde tek H1 var.`, "Her sayfada yalnızca bir H1 kullanın.", "high")
      : fail("content", "h1", "Tek H1", 3, `Sayfaların yalnızca %${h1Ok}'inde tek H1 var.`, "Her sayfada yalnızca bir H1 kullanın.", "high"));
  checks.push(hierarchyOk === 100
    ? pass("content", "hierarchy", "Başlık hiyerarşisi", 2, "H2/H3 sırası tutarlı.", "Başlık yapısını koruyun.")
    : hierarchyOk >= 80
      ? warn("content", "hierarchy", "Başlık hiyerarşisi", 2, 1, `Sayfaların %${hierarchyOk}'inde hiyerarşi düzgün.`, "H1 → H2 → H3 sırasını atlamayın.", "medium")
      : fail("content", "hierarchy", "Başlık hiyerarşisi", 2, `Sayfaların yalnızca %${hierarchyOk}'inde hiyerarşi düzgün.`, "H1 → H2 → H3 sırasını atlamayın.", "medium"));
  checks.push(titleOk === 100
    ? pass("content", "title", "Sayfa başlığı", 2, "Tüm başlıklar 10-65 karakter arasında.", "Başlıkları koruyun.")
    : titleOk >= 80
      ? warn("content", "title", "Sayfa başlığı", 2, 1, `Başlıkların %${titleOk}'i ideal uzunlukta.`, "Başlıkları 10-65 karakterde tutun.", "medium")
      : fail("content", "title", "Sayfa başlığı", 2, `Başlıkların yalnızca %${titleOk}'i ideal uzunlukta.`, "Her sayfaya 10-65 karakterlik benzersiz bir title yazın.", "high"));
  checks.push(descriptionOk === 100
    ? pass("content", "description", "Meta açıklama", 2, "Tüm açıklamalar 70-160 karakter arasında.", "Açıklamaları koruyun.")
    : descriptionOk >= 80
      ? warn("content", "description", "Meta açıklama", 2, 1, `Açıklamaların %${descriptionOk}'i ideal uzunlukta.`, "Açıklamaları 70-160 karakterde tutun.", "medium")
      : fail("content", "description", "Meta açıklama", 2, `Açıklamaların yalnızca %${descriptionOk}'i ideal uzunlukta.`, "Her sayfaya 70-160 karakterlik benzersiz bir meta description yazın.", "high"));
  checks.push(!contentPages.length
    ? pass("content", "author", "Görünür yazar", 2, "İçerik sayfası bulunmadığı için uygulanmıyor.", "Blog eklediğinizde yazar adı gösterin.")
    : authorPages === contentPages.length
      ? pass("content", "author", "Görünür yazar", 2, "Tüm içerik sayfalarında yazar var.", "Yazar bilgisini koruyun.")
      : authorPages > 0
        ? warn("content", "author", "Görünür yazar", 2, 1, `${authorPages}/${contentPages.length} içerik sayfasında yazar var.`, "Her yazıya görünür yazar adı ve Person bağlantısı ekleyin.", "high")
        : fail("content", "author", "Görünür yazar", 2, "İçerik sayfalarında yazar adı yok.", "Her yazıya görünür yazar adı ve Person bağlantısı ekleyin.", "high"));
  checks.push(!contentPages.length
    ? pass("content", "date", "Görünür tarih", 2, "İçerik sayfası bulunmadığı için uygulanmıyor.", "Blog eklediğinizde <time> ile yayın/güncelleme tarihi gösterin.")
    : futureDatePages > 0
      ? fail("content", "date", "Görünür tarih", 2, `${futureDatePages} sayfada gelecekte bir tarih var.`, "Tarihleri gerçek yayın veya güncelleme tarihine çekin.", "high")
      : datePages === contentPages.length
        ? pass("content", "date", "Görünür tarih", 2, "Tüm içerik sayfalarında geçerli tarih var.", "Tarihleri koruyun.")
        : datePages > 0
          ? warn("content", "date", "Görünür tarih", 2, 1, `${datePages}/${contentPages.length} içerik sayfasında tarih var.`, "Her yazıya <time> ile görünür yayın ve güncelleme tarihi ekleyin.", "medium")
          : fail("content", "date", "Görünür tarih", 2, "İçerik sayfalarında yayın veya güncelleme tarihi görünmüyor.", "Her yazıya <time> ile görünür yayın ve güncelleme tarihi ekleyin.", "medium"));
  checks.push(faqContentPages > 0
    ? pass("content", "faq-content", "SSS / soru-cevap", 1, `${faqContentPages} sayfada SSS veya soru başlığı var.`, "Soruları güncel tutun.")
    : fail("content", "faq-content", "SSS / soru-cevap", 1, "SSS veya soru-cevap bölümü yok.", "Her hizmet sayfasına 3-5 soruluk SSS ekleyin.", "medium"));
  checks.push(evidencePages > 0
    ? pass("content", "evidence", "Somut veri / fiyat", 2, `${evidencePages} sayfada sayı, fiyat veya ölçülebilir örnek var.`, "Rakamları kaynaklandırın.")
    : fail("content", "evidence", "Somut veri / fiyat", 2, "Sayfalarda somut sayı, fiyat veya örnek yok.", "Fiyat aralığı, süre veya ölçülebilir sonuç ekleyin.", "medium"));
  checks.push(linksOk === 100
    ? pass("content", "links", "İç bağlantılar", 1, "Her sayfada en az 3 iç bağlantı var.", "Bağlantıları koruyun.")
    : fail("content", "links", "İç bağlantılar", 1, `Sayfaların %${linksOk}'inde en az 3 iç bağlantı var.`, "Her sayfaya ilgili hizmet ve içerik bağlantıları ekleyin.", "low"));
  checks.push(blufPages === pages.length
    ? pass("content", "bluf", "BLUF / doğrudan cevap", 2, "Tüm sayfalar ilk bölümde doğrudan cevap veriyor.", "Cevabı ilk paragrafta koruyun.")
    : blufPages >= Math.ceil(pages.length / 2)
      ? warn("content", "bluf", "BLUF / doğrudan cevap", 2, 1, `${blufPages}/${pages.length} sayfa doğrudan cevap veriyor.`, "İlk 150 karakterde cevabı verin (Kısaca:, Cevap:).", "medium")
      : fail("content", "bluf", "BLUF / doğrudan cevap", 2, `Yalnızca ${blufPages}/${pages.length} sayfa doğrudan cevap veriyor.`, "İlk 150 karakterde cevabı verin (Kısaca:, Cevap:).", "medium"));
  checks.push(frontLoadPages === pages.length
    ? pass("content", "front-load", "Önemli bilgi başta", 1, "Tüm sayfalarda sayı veya soru ilk bölümde.", "Bilgiyi üstte tutun.")
    : frontLoadPages >= Math.ceil(pages.length * 0.8)
      ? warn("content", "front-load", "Önemli bilgi başta", 1, 0.5, `${frontLoadPages}/${pages.length} sayfada önemli bilgi başta.`, "Fiyat, süre veya sayıyı ilk paragrafa taşıyın.", "medium")
      : fail("content", "front-load", "Önemli bilgi başta", 1, "Önemli bilgi sayfanın başında değil.", "Fiyat, süre veya sayıyı ilk paragrafa taşıyın.", "medium"));
  checks.push(listPages >= Math.ceil(pages.length / 2)
    ? pass("content", "lists-tables", "Liste / tablo", 1, `${listPages}/${pages.length} sayfada liste veya tablo var.`, "Yapıyı koruyun.")
    : fail("content", "lists-tables", "Liste / tablo", 1, "Sayfalarda liste veya tablo yok.", "Adımları, paketleri veya karşılaştırmaları liste/tablo ile verin.", "low"));
  checks.push(citationPages > 0
    ? pass("content", "citations", "Dış kaynak / alıntı", 1, `${citationPages} sayfada dış kaynak bağlantısı var.`, "Kaynakları güncel tutun.")
    : fail("content", "citations", "Dış kaynak / alıntı", 1, "Dış kaynak bağlantısı yok.", "İddiaları resmi kaynaklara (`.gov`, `.edu`, Wikipedia, standartlar) bağlayın.", "low"));


  // ---- Technical SEO (20) ----
  const httpsOk = Boolean(home?.ok) && String(home.finalUrl || "").startsWith("https://");
  checks.push(httpsOk
    ? pass("technical", "https", "HTTPS", 3, "Site HTTPS üzerinden açılıyor.", "Sertifikayı yenilemeyi unutmayın.")
    : fail("technical", "https", "HTTPS", 3, home?.ok ? "Site HTTPS'e yönlenmiyor." : `Site açılmadı: ${home?.error || `HTTP ${home?.status}`}.`, "Geçerli bir TLS sertifikası kurun ve HTTP'yi HTTPS'e yönlendirin.", "critical"));
  const httpFinal = String(httpRes?.finalUrl || "");
  const httpRedirectOk = !httpRes?.ok || httpFinal.startsWith("https://") || [301, 302, 307, 308].includes(httpRes.status);
  checks.push(httpRedirectOk
    ? pass("technical", "http-redirect", "HTTP → HTTPS", 2, httpRes?.ok && httpFinal.startsWith("https://") ? "HTTP, HTTPS'e yönleniyor." : "HTTP ya kapalı ya da HTTPS'e yönleniyor.", "Kalıcı 301 yönlendirmesi kullanın.")
    : fail("technical", "http-redirect", "HTTP → HTTPS", 2, "HTTP adresi HTTPS'e yönlenmiyor.", "Sunucuda kalıcı (301) HTTP → HTTPS yönlendirmesi açın.", "high"));
  checks.push(noindexPages === 0
    ? pass("technical", "indexable", "Dizine açık", 2, "Hiçbir sayfada noindex yok.", "noindex'i yalnızca özel sayfalarda kullanın.")
    : fail("technical", "indexable", "Dizine açık", 2, `${noindexPages}/${pages.length} sayfada noindex var.`, "Herkese açık sayfalardan noindex'i kaldırın.", "critical"));
  checks.push(!homePage?.snippetProblem
    ? pass("technical", "snippet", "AI snippet izinleri", 1, "nosnippet veya max-snippet kısıtı yok.", "Kısıtları kaldırmayın.")
    : fail("technical", "snippet", "AI snippet izinleri", 1, `Ana sayfa snippet'i kısıtlıyor: ${homePage.snippetProblem}.`, "meta robots'tan nosnippet, max-snippet:0 ve max-image-preview:none değerlerini kaldırın.", "high"));
  checks.push(canonicalOk === 100
    ? pass("technical", "canonical", "Canonical", 2, "Tüm sayfalarda kendine canonical var.", "Canonical'ı koruyun.")
    : canonicalOk >= 80
      ? warn("technical", "canonical", "Canonical", 2, 1, `Sayfaların %${canonicalOk}'inde kendine canonical var.`, "Her sayfaya kendi URL'sini gösteren canonical ekleyin.", "medium")
      : fail("technical", "canonical", "Canonical", 2, `Sayfaların yalnızca %${canonicalOk}'inde kendine canonical var.`, "Her sayfaya kendi URL'sini gösteren canonical ekleyin.", "high"));
  checks.push(viewportOk === 100
    ? pass("technical", "viewport", "Mobil viewport", 2, "Tüm sayfalarda width=device-width var.", "Viewport'u koruyun.")
    : fail("technical", "viewport", "Mobil viewport", 2, `Sayfaların %${viewportOk}'inde width=device-width var.`, 'Her sayfaya <meta name="viewport" content="width=device-width, initial-scale=1"> ekleyin.', "high"));
  checks.push(sitemapOk
    ? pass("technical", "sitemap", "Site haritası", 3, `sitemap.xml bulundu (${sitemapCount} URL${site.isIndex ? ", index" : ""}).`, "Yeni sayfaları sitemap'e ekleyin.")
    : fail("technical", "sitemap", "Site haritası", 3, "Geçerli sitemap.xml bulunamadı.", "sitemap.xml oluşturup robots.txt'e ekleyin.", "critical"));
  checks.push(robotsSitemaps(robotsTxt).length > 0
    ? pass("technical", "sitemap-robots", "robots.txt → sitemap", 1, "robots.txt sitemap'i gösteriyor.", "Yolu koruyun.")
    : fail("technical", "sitemap-robots", "robots.txt → sitemap", 1, "robots.txt'te Sitemap satırı yok.", "robots.txt'e Sitemap: https://.../sitemap.xml ekleyin.", "medium"));
  const uniqueMetaOk = uniqueTitles === pages.length && uniqueDescriptions === pages.length;
  const uniqueMetaPartial = uniqueTitles === pages.length || uniqueDescriptions === pages.length;
  checks.push(uniqueMetaOk
    ? pass("technical", "unique-meta", "Benzersiz başlık/açıklama", 2, "Tüm sayfaların title ve description'ı benzersiz.", "Benzersizliği koruyun.")
    : uniqueMetaPartial
      ? warn("technical", "unique-meta", "Benzersiz başlık/açıklama", 2, 1, "Title veya description'lardan biri tekrar ediyor.", "Her sayfaya benzersiz title ve description yazın.", "medium")
      : fail("technical", "unique-meta", "Benzersiz başlık/açıklama", 2, "Title ve description'lar tekrar ediyor.", "Her sayfaya benzersiz title ve description yazın.", "high"));
  checks.push(Number.isFinite(home?.ttfb) && home.ttfb < 1500
    ? pass("technical", "speed", "İlk yanıt süresi", 2, `İlk bayt ${(home.ttfb / 1000).toFixed(2)} sn.`, "CDN ve önbellek kullanın.")
    : home?.ttfb < 3000
      ? warn("technical", "speed", "İlk yanıt süresi", 2, 1, `İlk bayt ${(home?.ttfb / 1000).toFixed(2)} sn; 1.5 sn altı hedefleyin.`, "CDN ve önbellek kullanın.", "medium")
      : fail("technical", "speed", "İlk yanıt süresi", 2, `İlk bayt ${(home?.ttfb / 1000).toFixed(2)} sn; çok yavaş.`, "CDN, önbellek ve daha hızlı bir sunucu kullanın.", "medium"));

  // ---- AI Access (20) ----
  for (const [bot, label, points] of CITATION_BOTS) {
    if (robotsUnreadable) {
      checks.push(unknown("ai", `bot-${bot}`, `${bot} erişimi`, points, "robots.txt okunamadı.", "robots.txt'nin erişilebilir olduğunu kontrol edin.", "medium"));
      continue;
    }
    const allowed = robotsAllowsPath(robotsTxt, bot, homePath);
    checks.push(allowed
      ? pass("ai", `bot-${bot}`, `${bot} erişimi`, points, robotsMissing ? "robots.txt yok; varsayılan olarak izinli." : "robots.txt izin veriyor.", "Engeli kaldırmayın.")
      : fail("ai", `bot-${bot}`, `${bot} erişimi`, points, `robots.txt ${bot} tarayıcısını engelliyor (${label}).`, `robots.txt'te ${bot} için "Allow: /" tanımlayın.`, "critical"));
  }
  const allowedCount = (bots) => robotsMissing ? bots.length : bots.filter((bot) => robotsAllowsPath(robotsTxt, bot, homePath)).length;
  const trainingAllowed = allowedCount(TRAINING_BOTS);
  checks.push(robotsUnreadable
    ? unknown("ai", "training-bots", "Eğitim tarayıcıları", 2, "robots.txt okunamadı.", "robots.txt'nin erişilebilir olduğunu kontrol edin.")
    : trainingAllowed === TRAINING_BOTS.length
      ? pass("ai", "training-bots", "Eğitim tarayıcıları", 2, `${trainingAllowed}/${TRAINING_BOTS.length} eğitim tarayıcısı izinli; bu bir politika tercihi.`, "Engeli bilinçli yönetin.")
      : trainingAllowed === 0
        ? fail("ai", "training-bots", "Eğitim tarayıcıları", 2, "Tüm eğitim tarayıcıları engelli; model eğitimi için içerik kullanılamaz.", "Engeli yalnızca bilinçli bir politikayla kullanın.", "low")
        : warn("ai", "training-bots", "Eğitim tarayıcıları", 2, 1, `${trainingAllowed}/${TRAINING_BOTS.length} eğitim tarayıcısı izinli.`, "Politikayı tarayıcı bazında belgeleyin.", "low"));
  const userAllowed = allowedCount(USER_FETCH_BOTS);
  checks.push(robotsUnreadable
    ? unknown("ai", "user-fetch-bots", "Kullanıcı isteğiyle gelen botlar", 1, "robots.txt okunamadı.", "robots.txt'nin erişilebilir olduğunu kontrol edin.")
    : userAllowed === USER_FETCH_BOTS.length
      ? pass("ai", "user-fetch-bots", "Kullanıcı isteğiyle gelen botlar", 1, `${userAllowed}/${USER_FETCH_BOTS.length} bot izinli.`, "Engeli kaldırmayın.")
      : userAllowed > 0
        ? warn("ai", "user-fetch-bots", "Kullanıcı isteğiyle gelen botlar", 1, 0.5, `${userAllowed}/${USER_FETCH_BOTS.length} bot izinli.`, "ChatGPT-User, Claude-User ve Perplexity-User'ı engellemeyin.", "medium")
        : fail("ai", "user-fetch-bots", "Kullanıcı isteğiyle gelen botlar", 1, "Kullanıcı isteğiyle gelen botlar engelli.", "ChatGPT-User, Claude-User ve Perplexity-User'ı engellemeyin.", "medium"));
  const lq = llmsQuality(site.llms);
  const llmsPoints = (lq.found ? 1 : 0) + (lq.structure ? 1 : 0) + (lq.links ? 1 : 0);
  const llmsMissing = [!lq.found && "dosya", lq.found && !lq.structure && "H1 + blockquote", lq.found && !lq.links && "bağlantı"].filter(Boolean);
  checks.push(llmsPoints === 3
    ? pass("ai", "llms", "llms.txt", 3, `llms.txt spec'e uygun${lq.words ? ` (~${lq.words} kelime)` : ""}${site.llmsFull?.ok ? ", llms-full.txt var" : ""}${staleLlms.length ? `; ${staleLlms.length} eski URL` : ""}.`, "Yeni sayfaları llms.txt'ye ekleyin.")
    : llmsPoints > 0
      ? warn("ai", "llms", "llms.txt", 3, llmsPoints, `llms.txt eksik: ${llmsMissing.join(", ")}${staleLlms.length ? `; ${staleLlms.length} eski URL` : ""}.`, "H1, blockquote özet, H2 bölümler ve bağlantılar ekleyin.", "medium")
      : fail("ai", "llms", "llms.txt", 3, "llms.txt bulunamadı.", "Kök dizine H1, kısa özet ve ana sayfa bağlantıları içeren llms.txt ekleyin.", "high"));
  const aiTxtOk = (site.aiTxt?.ok && (site.aiTxt.body || "").length > 20) || (site.aiTxtAlt?.ok && (site.aiTxtAlt.body || "").length > 20);
  const structuredDiscovery = ["aiSummary", "aiFaq", "aiService"].filter((key) => jsonOk(site[key]));
  const discoveryPoints = (aiTxtOk ? 1 : 0) + (structuredDiscovery.length ? 1 : 0);
  checks.push(discoveryPoints === 2
    ? pass("ai", "ai-discovery", "AI keşif uç noktaları", 2, `ai.txt ve ${structuredDiscovery.length} yapılandırılmış uç nokta var.`, "Uç noktaları güncel tutun.")
    : discoveryPoints === 1
      ? warn("ai", "ai-discovery", "AI keşif uç noktaları", 2, 1, aiTxtOk ? "ai.txt var; /ai/*.json yok." : "/ai/*.json var; ai.txt yok.", "ai.txt ve /ai/summary.json ekleyin.", "low")
      : fail("ai", "ai-discovery", "AI keşif uç noktaları", 2, "ai.txt ve /ai/*.json bulunamadı.", "/.well-known/ai.txt ve /ai/summary.json ekleyin.", "low"));
  checks.push(feedOk(site.feed)
    ? pass("ai", "feed", "RSS / Atom akışı", 1, "feed.xml bulundu.", "Yeni yazıları akışa ekleyin.")
    : fail("ai", "feed", "RSS / Atom akışı", 1, "RSS/Atom akışı bulunamadı.", "Blog için /feed.xml üretin ve <link rel=\"alternate\"> ile duyurun.", "low"));
  checks.push(homePage?.words >= 300
    ? pass("ai", "ssr", "JavaScript'siz okunabilir içerik", 1, `Ana sayfada ${homePage.words} kelime sunucudan geliyor.`, "İçeriği HTML'de tutun.")
    : homePage?.words >= 100
      ? warn("ai", "ssr", "JavaScript'siz okunabilir içerik", 1, 0.5, `Ana sayfada ${homePage?.words || 0} kelime var; içerik JavaScript'e bağımlı olabilir.`, "Ana metni SSR/statik HTML ile sunun.", "high")
      : fail("ai", "ssr", "JavaScript'siz okunabilir içerik", 1, `Ana sayfada yalnızca ${homePage?.words || 0} kelime var.`, "Ana metni SSR/statik HTML ile sunun.", "critical"));

  // ---- Brand & Entity (10) ----
  checks.push(hasLinkedIn
    ? pass("brand", "linkedin", "LinkedIn profili", 2, "Organization/Person sameAs içinde LinkedIn var.", "Profili güncel tutun.")
    : fail("brand", "linkedin", "LinkedIn profili", 2, "sameAs içinde LinkedIn yok.", "Organization veya Person şemasına LinkedIn profilini ekleyin.", "medium"));
  checks.push(profiles.length >= 2
    ? pass("brand", "profiles", "Sahip olunan profiller", 2, `${profiles.length} profil bağlı.`, "Profilleri güncel tutun.")
    : fail("brand", "profiles", "Sahip olunan profiller", 2, `Yalnızca ${profiles.length} profil bağlı.`, "En az 2 sahip olunan profil ekleyin (LinkedIn, GitHub, Wikidata).", "medium"));
  checks.push(pillars.length >= 2
    ? pass("brand", "kg", "Bilgi grafiği kaydı", 2, `${pillars.join(", ")} bağlı (${pillars.length}/4 sütun).`, "Kaydı güncel tutun.")
    : pillars.length === 1
      ? warn("brand", "kg", "Bilgi grafiği kaydı", 2, 1, `Yalnızca ${pillars[0]} bağlı.`, "En az 2 bilgi grafiği sütunu (Wikipedia, Wikidata, LinkedIn, Crunchbase) ekleyin.", "low")
      : fail("brand", "kg", "Bilgi grafiği kaydı", 2, "sameAs alanında Wikipedia, Wikidata veya Crunchbase bağlantısı yok.", "Mevcut bir Wikidata veya Crunchbase kaydınız varsa bağlantısını sameAs listesine ekleyin.", "low"));
  const aboutPage = pages.some((p) => p.isAbout) || aboutLinked(homePage);
  checks.push(aboutPage
    ? pass("brand", "about", "Hakkında sayfası", 2, "Hakkında sayfası var ve bağlantılı.", "İçeriği güncel tutun.")
    : fail("brand", "about", "Hakkında sayfası", 2, "Hakkında sayfası bulunamadı.", "Kimin yazdığını anlatan bir /hakkimizda/ sayfası ekleyip menüye koyun.", "high"));
  const contactPage = pages.some((p) => p.isContact) || contactLinked(homePage) || Boolean(homePage?.hasTel || homePage?.hasForm || homePage?.hasWhatsApp);
  checks.push(contactPage
    ? pass("brand", "contact", "İletişim bilgisi", 1, "İletişim sayfası veya doğrudan iletişim bağlantısı var.", "Bilgileri güncel tutun.")
    : fail("brand", "contact", "İletişim bilgisi", 1, "İletişim sayfası veya tel/form bağlantısı yok.", "İletişim sayfası, tel: bağlantısı veya form ekleyin.", "medium"));
  checks.push(brandConsistent
    ? pass("brand", "brand", "Marka adı tutarlılığı", 1, "Organization adı sayfa başlığıyla uyumlu.", "Tutarlılığı koruyun.")
    : fail("brand", "brand", "Marka adı tutarlılığı", 1, "Organization adı ile sayfa başlığı eşleşmiyor.", "Organization name, title ve og:site_name aynı marka adını kullansın.", "low"));

  const categories = CATEGORIES.map(([id, label]) => {
    const cs = checks.filter((c) => c.cat === id);
    const max = cs.reduce((s, c) => s + c.weight, 0);
    const points = cs.reduce((s, c) => s + c.points, 0);
    return { id, label, points, max, score: max ? Math.round((points / max) * 100) : 0 };
  });
  const nominal = checks.reduce((s, c) => s + c.weight, 0);
  const got = checks.reduce((s, c) => s + c.points, 0);
  const skipped = checks.filter((c) => c.status === "unknown").reduce((s, c) => s + c.weight, 0);
  const scoreBeforePenalty = nominal ? Math.round((got / nominal) * 100) : 0;
  const trust = aggregateInjection(pages);
  const negativeSignals = [];
  if (trust.severity === "critical") {
    negativeSignals.push({
      id: "prompt-injection",
      label: "İstem enjeksiyonu / gizli metin",
      severity: "critical",
      detail: trust.samples.join(" · ") || "Sayfa, yapay zekâ okuyucusunu yönlendiren metin içeriyor.",
      fix: "Gizli metni, HTML yorumlarındaki talimatları ve modele yönelik ifadeleri kaldırın.",
    });
  } else if (trust.severity === "high") {
    negativeSignals.push({
      id: "hidden-signals",
      label: "Gizli sinyal / görünmez metin",
      severity: "high",
      detail: `Görünmez Unicode: ${trust.invisible}, veri özniteliği: ${trust.dataAttrs.length}, mikro font: ${trust.microFont.length}.`,
      fix: "Görünmez karakterleri, data-ai/prompt özniteliklerini ve 2px altı metni kaldırın.",
    });
  }
  if (stuffing.length) {
    negativeSignals.push({
      id: "repeated-content",
      label: "Tekrar eden içerik",
      severity: "medium",
      detail: stuffing.slice(0, 3).join(" · "),
      fix: "Tekrar eden başlık ve paragrafları özgün metinle değiştirin.",
    });
  }
  if (boilerplate) {
    negativeSignals.push({
      id: "boilerplate",
      label: "Yüksek boilerplate oranı",
      severity: "medium",
      detail: "Paragrafların %40'ından fazlası tekrar ediyor.",
      fix: "Şablon metnini azaltıp her sayfaya özgün içerik ekleyin.",
    });
  }
  const signalCount = (trust.severity === "critical" ? 4 : trust.severity === "high" ? 2 : trust.severity === "low" ? 1 : 0) +
    (stuffing.length ? 1 : 0) + (boilerplate ? 1 : 0);
  const penalty = signalCount >= 4 ? 5 : signalCount >= 2 ? 3 : signalCount >= 1 ? 1 : 0;
  const scoreBeforeCap = Math.max(0, scoreBeforePenalty - penalty);
  const gate = accessGate({ home, homePage, robotsTxt, robotsMissing, robotsUnreadable, ua });
  gate.scoreBeforeCap = scoreBeforeCap;
  const score = gate.capped ? Math.min(scoreBeforeCap, 67) : scoreBeforeCap;
  const coverage = nominal ? Math.round(((nominal - skipped) / nominal) * 100) : 0;
  const signalShare = negativeSignals.length ? Math.round((penalty / negativeSignals.length) * 10) / 10 : 0;
  const recommendations = [
    ...negativeSignals.map((s) => ({ severity: s.severity, category: "Trust & Safety", title: s.label, lost: signalShare, evidence: s.detail, fix: s.fix })),
    ...(gate.capped ? [{ severity: "critical", category: "AI Access", title: "Erişim kapısı", lost: scoreBeforeCap - score, evidence: gate.reasons.join(" · "), fix: "Citation botlarına ve ziyaretçilere aynı 200 yanıtını verin; noindex ve boş JS kabuğunu kaldırın." }] : []),
    ...checks
      .filter((c) => c.status !== "pass" && c.points < c.weight)
      .map((c) => ({
        severity: c.severity,
        category: CATEGORIES.find(([id]) => id === c.cat)?.[1] || c.cat,
        title: c.label,
        lost: c.weight - c.points,
        evidence: c.detail,
        fix: c.fix,
      })),
  ].sort((a, b) => (SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]) || (b.lost - a.lost));
  return {
    score,
    scoreBeforePenalty,
    scoreBeforeCap,
    penalty,
    accessGate: gate,
    grade: gradeOf(score),
    coverage,
    categories,
    checks,
    recommendations,
    penalties: negativeSignals,
    negativeSignals,
    trust,
    llmsDrift: { stale: staleLlms.length, missing: missingLlms.length },
    stats: { pages: pages.length, avgWords, sameAs: sameAs.length, sitemapUrls: sitemapCount, uniqueTitles, uniqueDescriptions },
  };
}

export async function audit(input, options = {}) {
  const opts = {
    maxPages: DEFAULT_MAX_PAGES,
    timeout: DEFAULT_TIMEOUT,
    maxBytes: DEFAULT_MAX_BYTES,
    allowPrivate: false,
    userAgent: DEFAULT_UA,
    ...options,
  };
  const root = normalizeInput(input);
  if (!root) throw new Error("Geçerli bir http(s) adresi girin (örnek: https://example.com).");
  const home = await fetchUrl(root, opts);
  if (!home.ok) {
    const detail = home.error || `HTTP ${home.status}`;
    return {
      url: root.href,
      host: root.host,
      generatedAt: new Date().toISOString(),
      score: 0,
      grade: "F",
      coverage: 0,
      categories: CATEGORIES.map(([id, label]) => ({ id, label, points: 0, max: 0, score: 0 })),
      checks: [fail("technical", "reachable", "Site açılıyor", 100, `Site açılmadı: ${detail}`, "Alan adı, DNS ve sunucu ayarlarını kontrol edin.", "critical")],
      recommendations: [{ severity: "critical", category: "Technical SEO", title: "Site açılmıyor", lost: 100, evidence: detail, fix: "Alan adı, DNS ve sunucu ayarlarını kontrol edin." }],
      pages: [],
      site: {},
    };
  }
  const site = await collectSite(root, home, opts);
  const httpUrl = new URL(home.finalUrl || root.href);
  httpUrl.protocol = "http:";
  const httpRes = await fetchUrl(httpUrl, opts);
  const ua = opts.uaCheck ? await uaMatrix(home.finalUrl || root.href, opts) : { checked: false, results: [], allBlocked: false };
  const result = evaluate({ home, site, httpRes, ua });
  const host = new URL(home.finalUrl || root.href).host;
  const homePage = site.pages.find((p) => p.isHome) || site.pages[0] || null;
  return {
    url: root.href,
    host,
    generatedAt: new Date().toISOString(),
    ...result,
    uaMatrix: ua,
    pages: site.pages.map((p) => ({
      url: p.url,
      status: p.status,
      title: p.title,
      words: p.words,
      h1: p.h1,
      noindex: p.noindex,
      snippetProblem: p.snippetProblem,
      schemaTypes: p.schemaTypes,
      hasAuthor: p.hasAuthor,
      hasDate: p.hasDate,
      hasUpdated: p.hasUpdated,
      hasFutureDate: p.hasFutureDate,
      hasFaq: p.hasFaq,
    })),
    site: {
      name: homePage?.organization?.name || homePage?.title || host,
      description: homePage?.description || "",
      robots: { ok: Boolean(site.robots?.ok), status: site.robots?.status, sitemaps: robotsSitemaps(site.robots?.body || "") },
      llms: { ok: llmsOk(site.llms), status: site.llms?.status, bytes: site.llms?.body?.length || 0, quality: llmsQuality(site.llms) },
      llmsFull: { ok: Boolean(site.llmsFull?.ok), status: site.llmsFull?.status },
      aiTxt: { ok: Boolean((site.aiTxt?.ok && site.aiTxt.body.length > 20) || (site.aiTxtAlt?.ok && site.aiTxtAlt.body.length > 20)), status: site.aiTxt?.status },
      aiDiscovery: { summary: jsonOk(site.aiSummary), faq: jsonOk(site.aiFaq), service: jsonOk(site.aiService) },
      feed: { ok: feedOk(site.feed), status: site.feed?.status },
      sitemap: { ok: Boolean(site.sitemap?.ok), status: site.sitemap?.status, urls: site.sitemapUrls?.length || 0, isIndex: Boolean(site.isIndex) },
      crawled: site.urls,
    },
  };
}


export function generateLlmsTxt(result) {
  const pages = result.pages || [];
  const name = result.site?.name || result.host;
  const description = result.site?.description || `${result.host} sitesinin ana sayfaları ve içerikleri.`;
  const groups = new Map();
  for (const page of pages) {
    let path = "/";
    try { path = new URL(page.url).pathname; } catch { /* keep root */ }
    const section = CONTENT_PATH.test(path)
      ? "İçerik"
      : /\/(?:hizmet|service|urun|product|fiyat|pricing)(?:\/|$)/i.test(path)
        ? "Hizmetler"
        : "Sayfalar";
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(page);
  }
  const lines = [`# ${name}`, "", `> ${description}`, ""];
  for (const [section, items] of groups) {
    lines.push(`## ${section}`, "");
    for (const page of items) lines.push(`- [${page.title || page.url}](${page.url})`);
    lines.push("");
  }
  return `${lines.join("\n").trim()}\n`;
}

export function generateRobotsTxt(result) {
  const origin = (() => { try { return new URL(result.url).origin; } catch { return `https://${result.host}`; } })();
  const lines = ["# AI crawlers — citation, training and user-fetch agents", ""];
  for (const bot of AI_CRAWLERS) lines.push(`User-agent: ${bot}`, "Allow: /", "");
  lines.push("User-agent: *", "Allow: /", "", `Sitemap: ${origin}/sitemap.xml`, "");
  return lines.join("\n");
}

export function generateAiSummary(result) {
  const payload = {
    name: result.site?.name || result.host,
    url: result.url,
    description: result.site?.description || "",
    pages: (result.pages || []).map((page) => ({ title: page.title, url: page.url })),
    generatedAt: result.generatedAt,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function generateFixPlan(result) {
  const lines = [`# GEO Fix Plan — ${result.host}`, "", `Puan: ${result.score}/100 (${result.grade})`, ""];
  for (const item of result.recommendations) {
    lines.push(`## ${item.title}`, "", `- Önem: ${item.severity}`, `- Kanıt: ${item.evidence}`, `- Düzeltme: ${item.fix}`, "");
  }
  return lines.join("\n");
}

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const STATUS_LABEL = { pass: "Geçti", warn: "Kısmi", fail: "Kaldı", unknown: "Ölçülemedi" };
const STATUS_CLASS = { pass: "ok", warn: "warn", fail: "bad", unknown: "skip" };
const SEVERITY_LABEL = { critical: "KRİTİK", high: "YÜKSEK", medium: "ORTA", low: "DÜŞÜK" };

function bar(value, max) {
  const width = max ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return `<span class="bar"><span style="width:${width}%"></span></span>`;
}

export function renderHtml(result) {
  const categories = result.categories.map((c) => `
    <div class="card cat">
      <div class="cat-head"><span>${esc(c.label)}</span><strong>${c.points}/${c.max}</strong></div>
      ${bar(c.points, c.max)}
      <div class="cat-score">${c.score}/100</div>
    </div>`).join("");

  const recommendations = result.recommendations.length
    ? result.recommendations.slice(0, 15).map((r) => `
      <li class="rec ${esc(r.severity)}">
        <div class="rec-head">
          <span class="sev">${esc(SEVERITY_LABEL[r.severity] || r.severity)}</span>
          <strong>${esc(r.title)}</strong>
          <span class="lost">-${r.lost} puan</span>
        </div>
        <p class="muted">${esc(r.category)} · ${esc(r.evidence)}</p>
        <p><span class="label">Düzeltme:</span> ${esc(r.fix)}</p>
      </li>`).join("")
    : `<li class="rec pass"><strong>Öneri yok.</strong><p class="muted">Tüm ölçülebilir kontroller geçti.</p></li>`;

  const checks = CATEGORIES.map(([id, label]) => {
    const rows = result.checks.filter((c) => c.cat === id).map((c) => `
      <tr class="${STATUS_CLASS[c.status]}">
        <td><span class="dot"></span>${esc(c.label)}</td>
        <td>${c.points}/${c.weight}</td>
        <td>${esc(STATUS_LABEL[c.status])}</td>
        <td>${esc(c.detail)}</td>
      </tr>`).join("");
    return `<section class="checks"><h3>${esc(label)}</h3><table><thead><tr><th>Kontrol</th><th>Puan</th><th>Durum</th><th>Kanıt</th></tr></thead><tbody>${rows}</tbody></table></section>`;
  }).join("");

  const pages = (result.pages || []).length ? result.pages.map((p) => `
    <tr>
      <td><a href="${esc(p.url)}" rel="noopener">${esc(p.url.replace(/^https?:\/\//, ""))}</a></td>
      <td>${p.status}</td>
      <td>${p.words}</td>
      <td>${p.h1}</td>
      <td>${p.noindex ? "noindex" : "index"}</td>
      <td>${esc((p.schemaTypes || []).slice(0, 6).join(", ") || "—")}</td>
    </tr>`).join("") : `<tr><td colspan="6">Sayfa analiz edilemedi.</td></tr>`;

  const scoreClass = result.score >= 80 ? "good" : result.score >= 60 ? "mid" : "bad";
  const generated = result.generatedAt ? new Date(result.generatedAt) : new Date();
  const trust = result.trust || {};
  const trustSamples = [...(trust.instructions || []), ...(trust.comments || []), ...(trust.hidden || []), ...(trust.dataAttrs || []), ...(trust.microFont || [])];
  const negativeSignals = result.negativeSignals || [];
  const gate = result.accessGate || {};
  const gateSection = gate.status && gate.status !== "pass"
    ? `<h2>Erişim kapısı</h2>
<section class="checks">
  <p><strong>${esc(gate.status)}</strong></p>
  ${gate.reasons?.length ? `<ul>${gate.reasons.map((reason) => `<li>${esc(reason)}</li>`).join("")}</ul>` : ""}
  ${gate.warnings?.length ? `<p class="muted">${gate.warnings.map(esc).join(" · ")}</p>` : ""}
</section>`
    : "";
  const trustSection = negativeSignals.length || trustSamples.length || trust.invisible
    ? `<h2>Güvenlik sinyalleri</h2>
<section class="checks">
  ${negativeSignals.length ? `<ul>${negativeSignals.map((signal) => `<li><strong>${esc(signal.label)}</strong> · ${esc(signal.detail)}</li>`).join("")}</ul>` : ""}
  ${trustSamples.length ? `<ul>${trustSamples.map((sample) => `<li><code>${esc(sample)}</code></li>`).join("")}</ul>` : ""}
  <p class="muted">${esc(result.penalties?.length ? `Ceza uygulandı: -${result.penalty} puan.` : "Ceza yok; yine de aşağıdaki sinyaller izlenmeli.")} Görünmez Unicode: ${trust.invisible || 0}.</p>
</section>`
    : "";
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GEO Audit — ${esc(result.host)}</title>
<style>
:root{--bg:#0b0c0e;--panel:#14161a;--line:#2a2d33;--bone:#f3eee4;--soft:#a9a49a;--amber:#e0b36a;--ok:#6fbf8b;--warn:#e0b36a;--bad:#e07a6a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--bone);font:16px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:1080px;margin:0 auto;padding:48px 24px 80px}
header{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:24px;border-bottom:1px solid var(--line);padding-bottom:28px;margin-bottom:32px}
h1{font:400 2.2rem/1.1 Georgia,"Times New Roman",serif;margin:0 0 8px}h1 em{color:var(--amber);font-style:italic}
h2{font:400 1.5rem/1.2 Georgia,serif;margin:40px 0 16px}h3{font:600 1rem/1.3 inherit;margin:0 0 10px}
p{margin:.4rem 0}.muted{color:var(--soft)}.label{color:var(--amber)}
.score{display:flex;align-items:center;gap:18px}.ring{width:112px;height:112px;border-radius:50%;display:grid;place-items:center;font:400 2.8rem/1 Georgia,serif;border:2px solid var(--amber)}
.ring.good{border-color:var(--ok);color:var(--ok)}.ring.mid{border-color:var(--warn);color:var(--warn)}.ring.bad{border-color:var(--bad);color:var(--bad)}
.grade{font-size:.85rem;color:var(--soft);letter-spacing:.14em;text-transform:uppercase}
.cats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px}
.cat-head{display:flex;justify-content:space-between;gap:8px;font-size:.92rem;margin-bottom:10px}
.bar{display:block;height:8px;border-radius:99px;background:#24272d;overflow:hidden}.bar>span{display:block;height:100%;background:var(--amber)}
.cat-score{margin-top:8px;color:var(--soft);font-size:.85rem}
ul.recs{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.rec{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--soft);border-radius:12px;padding:14px 16px}
.rec.critical{border-left-color:var(--bad)}.rec.high{border-left-color:#e09a6a}.rec.medium{border-left-color:var(--amber)}.rec.low{border-left-color:var(--ok)}.rec.pass{border-left-color:var(--ok)}
.rec-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:10px;margin-bottom:4px}
.sev{font-size:.7rem;letter-spacing:.12em;color:var(--soft)}.lost{margin-left:auto;color:var(--soft);font-size:.82rem}
.checks{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px;margin:14px 0}
table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--soft);font-weight:500;font-size:.78rem;letter-spacing:.06em;text-transform:uppercase}
tr:last-child td{border-bottom:0}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:var(--soft)}
tr.ok .dot{background:var(--ok)}tr.warn .dot{background:var(--warn)}tr.bad .dot{background:var(--bad)}tr.skip .dot{background:#666}
tr.ok td:nth-child(3){color:var(--ok)}tr.warn td:nth-child(3){color:var(--warn)}tr.bad td:nth-child(3){color:var(--bad)}
a{color:var(--amber);text-decoration:none}a:hover{text-decoration:underline}
footer{margin-top:48px;border-top:1px solid var(--line);padding-top:20px;color:var(--soft);font-size:.82rem}
@media(max-width:640px){.wrap{padding:28px 16px 60px}h1{font-size:1.7rem}.ring{width:88px;height:88px;font-size:2.1rem}table{font-size:.8rem}th:nth-child(4),td:nth-child(4){display:none}}
</style>
</head>
<body>
<div class="wrap">
<header>
  <div>
    <div class="grade">GEO Audit · ${esc(generated.toLocaleDateString("tr-TR"))}</div>
    <h1>${esc(result.host)} <em>AI görünürlük raporu</em></h1>
    <p class="muted">${result.stats?.pages || 0} sayfa incelendi · ${result.coverage}% kapsam · ${esc(result.url)}</p>
    ${result.penalty ? `<p class="muted">Güvenlik cezası: -${result.penalty} puan (ceza öncesi ${result.scoreBeforePenalty})</p>` : ""}
    ${result.accessGate?.capped ? `<p class="muted">Erişim kapısı: skor 67'ye sınırlandı (önce ${result.scoreBeforeCap})</p>` : ""}
  </div>
  <div class="score">
    <div class="ring ${scoreClass}">${result.score}</div>
    <div><div class="grade">Genel puan</div><div class="muted">${result.grade} · 100 üzerinden</div></div>
  </div>
</header>
${gateSection}
<h2>Kategori skorları</h2>
<div class="cats">${categories}</div>
<h2>Öncelikli düzeltmeler</h2>
<ul class="recs">${recommendations}</ul>
${trustSection}
<h2>Kontroller</h2>
${checks}
<h2>İncelenen sayfalar</h2>
<section class="checks"><table><thead><tr><th>Sayfa</th><th>HTTP</th><th>Kelime</th><th>H1</th><th>Dizin</th><th>Şema türleri</th></tr></thead><tbody>${pages}</tbody></table></section>
<footer>
  <p><strong>Yöntem:</strong> Herkese açık HTML, robots.txt, sitemap.xml, llms.txt, ai.txt ve RSS üzerinden on-page kontroller. Ödeme, reklam veya arama motoru API'si kullanılmaz. Marka bahsi ölçülmez; yalnızca sahip olunan profiller ve bilgi grafiği bağlantıları kontrol edilir.</p>
  <p>ai-ulu GEO Audit ${VERSION} · ${esc(generated.toISOString())}</p>
</footer>
</div>
</body>
</html>`;
}

function printSummary(result) {
  console.log(`\nGEO Audit — ${result.host}`);
  console.log(`Puan: ${result.score}/100 (${result.grade}) · Kapsam: ${result.coverage}% · ${result.stats?.pages || 0} sayfa`);
  if (result.penalty) console.log(`Güvenlik cezası: -${result.penalty} puan (ceza öncesi ${result.scoreBeforePenalty})`);
  if (result.trust?.severity && result.trust.severity !== "clean") console.log(`Güven sinyalleri: ${result.trust.severity}${result.trust.samples?.length ? ` · ${result.trust.samples[0]}` : ""}`);
  if (result.accessGate?.status && result.accessGate.status !== "pass") console.log(`Erişim kapısı: ${result.accessGate.status}${result.accessGate.reasons?.length ? ` · ${result.accessGate.reasons.join(" · ")}` : ""}`);
  if (result.llmsDrift?.stale) console.log(`llms.txt: ${result.llmsDrift.stale} eski URL, ${result.llmsDrift.missing} eksik URL`);
  console.log(result.categories.map((c) => `${c.label}: ${c.points}/${c.max}`).join(" | "));
  if (result.recommendations.length) {
    console.log("\nÖncelikli düzeltmeler:");
    for (const r of result.recommendations.slice(0, 8)) {
      console.log(`  [${(SEVERITY_LABEL[r.severity] || r.severity).padEnd(7)}] ${r.title} (-${r.lost})`);
      console.log(`            ${r.evidence}`);
    }
  } else {
    console.log("\nÖneri yok: ölçülebilir kontrollerin tamamı geçti.");
  }
}

function usage() {
  return `GEO Audit ${VERSION} — bir sitenin yapay zekâ aramalarındaki teknik görünürlüğünü ölçer.

Kullanım:
  node scripts/geo-audit.mjs <url> [seçenekler]

Seçenekler:
  --max-pages N     İncelenecek en fazla sayfa (varsayılan ${DEFAULT_MAX_PAGES}, en fazla ${MAX_PAGES})
  --out FILE        Kendi kendine yeten HTML rapor yaz
  --json            JSON çıktısı ver (konsol özeti yerine)
  --llms-out FILE   Sitemap'ten llms.txt üret ve dosyaya yaz
  --fix-dir DIR     robots.txt, llms.txt, ai/summary.json ve fix-plan.md üret
  --ua-check        Citation bot UA'larıyla gerçek erişimi dene (4 ek istek)
  --timeout MS      İstek zaman aşımı (varsayılan ${DEFAULT_TIMEOUT})
  --allow-private   Özel/localhost adreslere izin ver (yalnızca test için)
  -h, --help        Bu yardımı göster

Örnek:
  node scripts/geo-audit.mjs ai-ulu.com --max-pages 8 --out geo-report.html
  node scripts/geo-audit.mjs ai-ulu.com --llms-out public/llms.txt --fix-dir .geo-fixes
`;
}

function parseArgs(argv) {
  const out = { url: "", maxPages: DEFAULT_MAX_PAGES, json: false, out: "", llmsOut: "", fixDir: "", allowPrivate: false, uaCheck: false, timeout: DEFAULT_TIMEOUT, help: false, error: "" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") out.json = true;
    else if (arg === "--allow-private") out.allowPrivate = true;
    else if (arg === "--ua-check") out.uaCheck = true;
    else if (arg === "-h" || arg === "--help") out.help = true;
    else if (arg === "--max-pages") out.maxPages = Number(argv[++i]);
    else if (arg === "--out") out.out = argv[++i] || "";
    else if (arg === "--llms-out") out.llmsOut = argv[++i] || "";
    else if (arg === "--fix-dir") out.fixDir = argv[++i] || "";
    else if (arg === "--timeout") out.timeout = Number(argv[++i]);
    else if (arg.startsWith("-")) out.error = `Bilinmeyen seçenek: ${arg}`;
    else if (!out.url) out.url = arg;
    else out.error = `Fazladan argüman: ${arg}`;
  }
  if (!Number.isFinite(out.maxPages) || out.maxPages < 1) out.maxPages = DEFAULT_MAX_PAGES;
  out.maxPages = Math.min(MAX_PAGES, Math.round(out.maxPages));
  if (!Number.isFinite(out.timeout) || out.timeout < 1000) out.timeout = DEFAULT_TIMEOUT;
  out.timeout = Math.min(60_000, Math.round(out.timeout));
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.url) {
    console.log(usage());
    process.exit(args.help ? 0 : 1);
  }
  if (args.error) {
    console.error(args.error);
    console.error(usage());
    process.exit(1);
  }
  try {
    const result = await audit(args.url, args);
    if (args.out) await writeFile(args.out, renderHtml(result), "utf8");
    if (args.llmsOut) await writeFile(args.llmsOut, generateLlmsTxt(result), "utf8");
    if (args.fixDir) {
      await mkdir(join(args.fixDir, "ai"), { recursive: true });
      await writeFile(join(args.fixDir, "robots.txt"), generateRobotsTxt(result), "utf8");
      await writeFile(join(args.fixDir, "llms.txt"), generateLlmsTxt(result), "utf8");
      await writeFile(join(args.fixDir, "ai", "summary.json"), generateAiSummary(result), "utf8");
      await writeFile(join(args.fixDir, "fix-plan.md"), generateFixPlan(result), "utf8");
    }
    if (args.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else {
      printSummary(result);
      if (args.out) console.log(`\nHTML rapor: ${args.out}`);
      if (args.llmsOut) console.log(`llms.txt: ${args.llmsOut}`);
      if (args.fixDir) console.log(`Düzeltme dosyaları: ${args.fixDir}`);
    }
    process.exit(result.score > 0 ? 0 : 1);
  } catch (error) {
    console.error(`Hata: ${error.message}`);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main();

