// Cloudflare Worker: handles /api/* and redirects www to the apex host. Every
// other request is passed to the static assets binding (wrangler.jsonc sets
// run_worker_first so the www redirect also covers page requests).

import { parseHost, collect, evaluate, evaluateGeo } from "./checkup.js";
import { aiCrawlerFromUserAgent } from "./site/robots.mjs";

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function sanitize(value, max = 2000) {
  return String(value ?? "")
    .slice(0, max)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();
}

// Reads at most `max` bytes of the request body and stops there. Trusting the
// Content-Length header is not enough: a chunked request omits it, so without a
// streaming cap the whole body would be buffered into the isolate first.
async function readCappedBody(request, max) {
  if (!request.body) return { tooLarge: false, text: "" };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) {
        await reader.cancel();
        return { tooLarge: true, text: "" };
      }
      chunks.push(value);
    }
  } catch {
    return { tooLarge: true, text: "" };
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { tooLarge: false, text: new TextDecoder().decode(bytes) };
}

// Same-origin guard: a cross-site page must not be able to post leads or burn
// the rate limit. Requests without an Origin header (curl, same-origin form
// fallback) are allowed; browsers always send Origin on cross-origin POSTs.
function crossOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

// Validates an e-mail OR a phone-ish reach string. Kept permissive on purpose:
// users type either one and we only need a way to reply. Punctuation alone
// ("+++...") used to pass as a phone, so at least seven digits are required.
function validReach(value) {
  const v = value.trim();
  if (v.length < 5 || v.length > 160) return false;
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phone = /^[+()\d\s.-]{7,}$/;
  return email.test(v) || (phone.test(v) && v.replace(/\D/g, "").length >= 7);
}

// Cloudflare Turnstile check. Skipped entirely when TURNSTILE_SECRET is not set,
// so the form keeps working (honeypot + rate limit) until the secret is added —
// but that silent downgrade is logged once per isolate, so a deploy that forgets
// the secret shows up in Workers Logs instead of quietly losing the CAPTCHA.
// Fails closed: a verification error is treated as a failed challenge.
let turnstileMissingLogged = false;
async function turnstileOk(env, request, token) {
  if (!env.TURNSTILE_SECRET) {
    if (!turnstileMissingLogged) {
      turnstileMissingLogged = true;
      console.warn("TURNSTILE_SECRET is not set: lead submissions run without a CAPTCHA (honeypot and rate limit only).");
    }
    return true;
  }
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: clientIp(request) }),
    });
    const data = await res.json();
    return Boolean(data.success);
  } catch (err) {
    console.error("turnstile verify failed", err);
    return false;
  }
}

function clientIp(request) {
  // Cloudflare always sets cf-connecting-ip and overwrites any client-supplied
  // value, so it is trustworthy at the edge. x-forwarded-for is attacker
  // controlled and must never be used as a fallback.
  return request.headers.get("cf-connecting-ip") || "unknown";
}

// One row per budget key in the shared rate_limits table. Every caller passes
// its own key prefix, so a visitor browsing many pages cannot exhaust the lead
// budget and a checkup cannot exhaust the page-view one.
async function overBudget(env, key, windowMs, max) {
  const now = Date.now();
  const windowStart = now - windowMs;
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (ip, window_started_at, submissions, updated_at)
     VALUES (?1, ?2, 1, ?2)
     ON CONFLICT(ip) DO UPDATE SET
       window_started_at = CASE WHEN rate_limits.window_started_at < ?3 THEN ?2 ELSE rate_limits.window_started_at END,
       submissions = CASE WHEN rate_limits.window_started_at < ?3 THEN 1 ELSE rate_limits.submissions + 1 END,
       updated_at = ?2
     RETURNING submissions`
  ).bind(key, now, windowStart).first();
  return Boolean(row && row.submissions > max);
}

const HOUR_MS = 60 * 60 * 1000;

function rateLimited(env, ip) {
  const windowMinutes = Number(env.RATE_LIMIT_WINDOW_MINUTES || 15);
  const max = Number(env.RATE_LIMIT_MAX_SUBMISSIONS || 5);
  return overBudget(env, ip, windowMinutes * 60 * 1000, max);
}

// Page-view counter, kept apart from the lead-submission budget.
const HIT_MAX_PER_HOUR = 200;
const hitRateLimited = (env, ip) => overBudget(env, `hit:${ip}`, HOUR_MS, HIT_MAX_PER_HOUR);

// Client-error reports. handleError swallows a thrown error, so a limiter outage
// still lets the report through.
const ERROR_MAX_PER_HOUR = 60;
const errorRateLimited = (env, ip) => overBudget(env, `err:${ip}`, HOUR_MS, ERROR_MAX_PER_HOUR);

// Each checkup makes eight outbound requests, so it keeps its own per-IP budget,
// separate from the lead form. Ten was too tight for the tool's own audience: a
// single office trying three domains locks itself out, and someone comparing
// their site with a competitor's hits the wall on the third try. Thirty still
// bounds the outbound fan-out at 240 requests per IP per hour.
const CHECKUP_MAX_PER_HOUR = 30;
const checkupRateLimited = (env, ip) => overBudget(env, `chk:${ip}`, HOUR_MS, CHECKUP_MAX_PER_HOUR);

// Token-guarded endpoints. The constant-time compare is what protects them; the
// budget only slows a brute-force attempt down. 120/hour leaves room for the
// report builder polling the queue every 30 seconds.
const TOKEN_MAX_PER_HOUR = 120;
const tokenRateLimited = (env, ip) => overBudget(env, `tok:${ip}`, HOUR_MS, TOKEN_MAX_PER_HOUR);

// A shared /checkup/?site= link opens the saved result instead of running the
// eight-request test again, so a business owner opening the link sees the report
// at once. 14 days covers the time between sending an outreach message and the
// reply; past that the site may have changed, so the link measures again. The
// page always shows when the result was measured and offers a fresh run.
const CHECKUP_MAX_AGE_DAYS = 14;
const CHECKUP_MAX_AGE_MS = CHECKUP_MAX_AGE_DAYS * 24 * HOUR_MS;
// A saved result costs one D1 read and no outbound request, so reading it has
// its own budget and does not use up the 30 live tests above.
const CHECKUP_READ_MAX_PER_HOUR = 120;
const checkupReadRateLimited = (env, ip) => overBudget(env, `ckr:${ip}`, HOUR_MS, CHECKUP_READ_MAX_PER_HOUR);

async function loadCheckup(env, host) {
  const row = await env.DB.prepare(
    "SELECT result_json, measured_at FROM checkup_results WHERE host = ?1"
  ).bind(host).first();
  if (!row || !row.result_json || !row.measured_at) return null;
  const age = Date.now() - Date.parse(row.measured_at);
  if (!(age >= 0 && age < CHECKUP_MAX_AGE_MS)) return null;
  return { ...JSON.parse(row.result_json), measured_at: row.measured_at, cached: true };
}

async function saveCheckup(env, result, measuredAt) {
  await env.DB.prepare(
    `INSERT INTO checkup_results (host, result_json, site_score, geo_score, measured_at)
     VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(host) DO UPDATE SET
       result_json = excluded.result_json,
       site_score = excluded.site_score,
       geo_score = excluded.geo_score,
       measured_at = excluded.measured_at`
  ).bind(result.host, JSON.stringify(result), result.score, result.geo?.score ?? null, measuredAt).run();
}

async function handleCheckup(request, env) {
  if (request.method !== "GET") return json({ error: "Yöntem desteklenmiyor." }, 405);
  const params = new URL(request.url).searchParams;
  const host = parseHost(params.get("site"));
  if (!host) return json({ error: "Geçerli bir site adresi yazın (örnek: siteniz.com)." }, 422);
  const name = sanitize(params.get("name"), 120);
  // Only results without a business name are saved: the name adds a Google Maps
  // lookup, and Places data may not be stored. fresh=1 always measures again.
  const reusable = !name;
  if (reusable && params.get("fresh") !== "1") {
    try {
      if (!(await checkupReadRateLimited(env, clientIp(request)))) {
        const saved = await loadCheckup(env, host);
        if (saved) return json(saved);
      }
    } catch (err) {
      // No table yet (migration not run) or D1 down: measure live as before.
      console.warn("saved checkup unavailable", err);
    }
  }
  let limited;
  try {
    limited = await checkupRateLimited(env, clientIp(request));
  } catch (err) {
    console.error("checkup rate limit failed", err);
    return json({ error: "Şu anda test yapılamıyor. Lütfen biraz sonra tekrar deneyin." }, 503);
  }
  if (limited) return json({ error: `Bir saatte en fazla ${CHECKUP_MAX_PER_HOUR} test yapılabilir. Lütfen sonra tekrar deneyin.` }, 429);
  const data = await collect(host, env, name);
  // Cloudflare answers 530 when the hostname does not resolve: almost always a typo.
  if (!data.page.ok && data.https.status === 530 && data.http.status === 530) {
    return json({ error: `${host} adresi bulunamadı. Yazımı kontrol edin (örnek: siteniz.com).` }, 422);
  }
  const base = evaluate(data);
  const result = { host, ...base, geo: base.reachable ? evaluateGeo(data) : null };
  const measuredAt = new Date().toISOString();
  // A site that could not be read (timeout, firewall) is not kept: the next
  // open should try again rather than show "ölçülemedi" for two weeks.
  if (reusable && base.reachable && typeof base.score === "number") {
    try {
      await saveCheckup(env, result, measuredAt);
    } catch (err) {
      console.warn("checkup result not saved", err);
    }
  }
  return json({ ...result, measured_at: measuredAt, cached: false });
}

const MAX_BODY_BYTES = 16 * 1024;
// The page-view and error beacons carry a few short fields; 2 KB is generous.
const MAX_HIT_BODY_BYTES = 2 * 1024;
const MAX_ERROR_BODY_BYTES = 4 * 1024;
const LEAD_RETENTION_DAYS = 365;

async function handleLead(request, env) {
  if (request.method !== "POST") return json({ error: "Yöntem desteklenmiyor." }, 405);

  if (crossOrigin(request)) return json({ error: "Geçersiz istek." }, 403);

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Geçersiz istek." }, 415);
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "İstek çok büyük." }, 413);

  const body = await readCappedBody(request, MAX_BODY_BYTES);
  if (body.tooLarge) return json({ error: "İstek çok büyük." }, 413);

  let payload;
  try {
    payload = JSON.parse(body.text);
  } catch {
    return json({ error: "Geçersiz istek." }, 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return json({ error: "Geçersiz istek." }, 400);
  }

  // Honeypot: bots fill hidden fields.
  if (sanitize(payload.company)) return json({ ok: true });

  // CAPTCHA (only when configured): a human must have solved the widget.
  if (!(await turnstileOk(env, request, payload["cf-turnstile-response"]))) {
    return json({ error: "Güvenlik doğrulaması başarısız. Lütfen tekrar deneyin." }, 403);
  }

  const name = sanitize(payload.name, 120);
  const reach = sanitize(payload.reach, 160);
  const type = sanitize(payload.type, 40) || "unsure";
  const service = sanitize(payload.service, 40);
  const msg = sanitize(payload.msg, 2000);
  const scopeSummary = sanitize(payload.scope_summary, 1200);
  const budget = sanitize(payload.budget, 40);
  const utmSource = sanitize(payload.utm_source, 120);
  const utmMedium = sanitize(payload.utm_medium, 120);
  const utmCampaign = sanitize(payload.utm_campaign, 120);
  const utmTerm = sanitize(payload.utm_term, 120);
  const utmContent = sanitize(payload.utm_content, 120);
  const consent = payload.consent === true;

  let answersJson = "";
  if (payload.answers && typeof payload.answers === "object" && !Array.isArray(payload.answers)) {
    const cleanAnswers = {};
    for (const [k, v] of Object.entries(payload.answers).slice(0, 20)) {
      const key = sanitize(k, 40);
      if (!key) continue;
      if (Array.isArray(v)) {
        cleanAnswers[key] = v.slice(0, 10).map((item) => sanitize(item, 80)).filter(Boolean);
      } else {
        cleanAnswers[key] = sanitize(v, 253);
      }
    }
    answersJson = JSON.stringify(cleanAnswers).slice(0, 4000);
  }

  let checkupJson = "";
  let checkupLine = "";
  if (payload.checkup && typeof payload.checkup === "object" && !Array.isArray(payload.checkup)) {
    const url = sanitize(payload.checkup.url, 253);
    const siteScore = Number.isFinite(Number(payload.checkup.site_score)) ? Number(payload.checkup.site_score) : null;
    const geoScore = Number.isFinite(Number(payload.checkup.geo_score)) ? Number(payload.checkup.geo_score) : null;
    const findings = Array.isArray(payload.checkup.findings)
      ? payload.checkup.findings.slice(0, 6).map((f) => sanitize(f, 120)).filter(Boolean)
      : [];
    if (url) {
      const cleanCheckup = { url, site_score: siteScore, geo_score: geoScore, findings };
      checkupJson = JSON.stringify(cleanCheckup).slice(0, 2000);
      const scoreParts = [
        siteScore !== null ? `Site ${siteScore}/100` : "",
        geoScore !== null ? `GEO ${geoScore}/100` : "",
      ].filter(Boolean).join(", ");
      checkupLine = `${url}${scoreParts ? ` (${scoreParts})` : ""}`;
    }
  }

  if (name.length < 2) return json({ error: "Lütfen adınızı yazın." }, 422);
  if (!validReach(reach)) return json({ error: "Geçerli bir e-posta veya telefon girin." }, 422);
  // A checkup lead is a request for a report by e-mail: without consent there is
  // no lawful basis to send it, so reject instead of storing an unusable row.
  if (type === "checkup" && !consent) {
    return json({ error: "Raporu gönderebilmem için onay kutusunu işaretleyin." }, 422);
  }

  const ip = clientIp(request);
  let limited;
  try {
    limited = await rateLimited(env, ip);
  } catch (err) {
    // Fail closed: if the limiter itself is unavailable, do not accept an
    // unbounded stream of submissions.
    console.error("rate limit check failed", err);
    return json({ error: "Şu anda kayıt alınamıyor. Lütfen biraz sonra tekrar deneyin." }, 503);
  }
  if (limited) {
    return json({ error: "Çok fazla deneme. Lütfen biraz sonra tekrar deneyin." }, 429);
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const ua = sanitize(request.headers.get("user-agent"), 400);
  const page = sanitize(payload.page || request.headers.get("referer"), 300);
  const isCheckup = type === "checkup";
  // The inbox line decides whether the reply happens today or never.
  const subject = isCheckup ? `Checkup raporu istendi: ${name}` : `Yeni teklif isteği: ${name}`;

  try {
    await env.DB.prepare(
      `INSERT INTO leads (
         id, name, reach, project_type, service, budget, msg, scope_summary, answers_json,
         utm_source, utm_medium, utm_campaign, utm_term, utm_content, checkup_json,
         ip, user_agent, page, created_at
       )
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)`
    ).bind(
      id, name, reach, type, service, budget, msg, scopeSummary, answersJson,
      utmSource, utmMedium, utmCampaign, utmTerm, utmContent, checkupJson,
      ip, ua, page, createdAt,
    ).run();
  } catch (err) {
    console.error("lead insert failed", err);
    return json({ error: "Kayıt oluşturulamadı. Lütfen e-posta ile ulaşın." }, 500);
  }

  const utmLine = [utmSource, utmMedium, utmCampaign, utmTerm, utmContent].filter(Boolean).join(" / ") || "-";

  // Notify by e-mail (best effort — never fail the request over this).
  let mail = "sent";
  try {
    await env.EMAIL.send({
      to: env.TO_EMAIL,
      from: env.FROM_EMAIL,
      ...(reach.includes("@") ? { replyTo: reach } : {}),
      subject,
      text: [
        `Ad: ${name}`,
        `İletişim: ${reach}`,
        `Tür: ${type}`,
        ...(service ? [`Hizmet: ${service}`] : []),
        `Bütçe: ${budget || "-"}`,
        ...(scopeSummary ? [`Kapsam: ${scopeSummary}`] : []),
        ...(checkupLine ? [`Checkup: ${checkupLine}`] : []),
        `Mesaj: ${msg || "-"}`,
        `Kaynak: ${utmLine}`,
        `IP: ${ip}`,
        `Sayfa: ${page}`,
        `Zaman: ${createdAt}`,
      ].join("\n"),
    });
  } catch (err) {
    mail = "failed";
    console.error("email send failed", err?.code || "", err?.message || err);
  }

  // Also ping Telegram, so a lead is seen within minutes even when e-mail is
  // slow. Best effort: skipped entirely when the secrets are not set.
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: [
            isCheckup ? "🔔 Checkup raporu istendi" : "🔔 Yeni teklif isteği",
            `Ad: ${name}`,
            `İletişim: ${reach}`,
            `Tür: ${type}`,
            ...(service ? [`Hizmet: ${service}`] : []),
            `Bütçe: ${budget || "-"}`,
            ...(scopeSummary ? [`Kapsam: ${scopeSummary}`] : []),
            ...(checkupLine ? [`Checkup: ${checkupLine}`] : []),
            `Mesaj: ${msg || "-"}`,
            `Kaynak: ${utmLine}`,
          ].join("\n"),
          disable_web_page_preview: true,
        }),
      });
    } catch (err) {
      console.error("telegram send failed", err);
    }
  }

  return json({ ok: true, mail });
}

// The client sends the page path and the previous page's hostname. The beacon
// request's Referer points to the current page in browsers, so it is only a
// fallback for older clients. The worker adds the day and country.
// Allowed anonymous funnel events accepted by /api/hit. Free-text answers and
// personal data are never allowed in analytics events.
const ALLOWED_EVENTS = new Set([
  "wizard_start",
  "wizard_step",
  "wizard_complete",
  "wa_click",
  "call_click",
  "lead_submit",
  "checkup_to_wizard",
  "checkup_to_paket",
]);
const SAFE_EVENT_META = /^[a-z0-9_=,-]{0,60}$/;

async function handleHit(request, env) {
  if (request.method !== "POST") return json({ error: "Yöntem desteklenmiyor." }, 405);
  if (crossOrigin(request)) return json({ error: "Geçersiz istek." }, 403);

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_HIT_BODY_BYTES) return json({ ok: true });

  const body = await readCappedBody(request, MAX_HIT_BODY_BYTES);
  if (body.tooLarge) return json({ ok: true });

  let payload = {};
  try {
    payload = JSON.parse(body.text) || {};
  } catch {
    return json({ ok: true });
  }

  const path = sanitize(payload.path, 300) || "/";
  if (!path.startsWith("/")) return json({ ok: true });

  const ip = clientIp(request);
  const day = new Date().toISOString().slice(0, 10);
  const eventName = sanitize(payload.event, 40);

  if (eventName) {
    if (!ALLOWED_EVENTS.has(eventName)) return json({ ok: true });
    const rawMeta = sanitize(payload.meta, 60).toLowerCase();
    const meta = SAFE_EVENT_META.test(rawMeta) ? rawMeta : "";
    try {
      if (await hitRateLimited(env, ip)) return json({ ok: true });
      await env.DB.prepare(
        `INSERT INTO events (day, event, path, meta, count)
         VALUES (?1, ?2, ?3, ?4, 1)
         ON CONFLICT(day, event, path, meta) DO UPDATE SET count = count + 1`
      ).bind(day, eventName, path, meta).run();
    } catch (err) {
      console.error("event insert failed", err);
    }
    return json({ ok: true });
  }

  const country = sanitize(request.headers.get("cf-ipcountry"), 8);
  const reportedHost = typeof payload.referrerHost === "string" ? payload.referrerHost.toLowerCase() : "";
  let referrerHost = "";
  try {
    const source = new URL(reportedHost
      ? `https://${reportedHost}`
      : request.headers.get("referer") || request.url);
    const host = source.hostname;
    const siteHost = new URL(request.url).hostname;
    if (
      (source.protocol === "https:" || source.protocol === "http:") &&
      (!reportedHost || reportedHost === host) &&
      host.length <= 253 &&
      host.replace(/\.$/, "").replace(/^www\./, "") !== siteHost.replace(/\.$/, "").replace(/^www\./, "")
    ) referrerHost = host;
  } catch {
    /* ignore malformed referrers */
  }

  try {
    if (await hitRateLimited(env, ip)) return json({ ok: true });
    await env.DB.prepare(
      `INSERT INTO hits (day, path, referrer_host, country, views)
       VALUES (?1, ?2, ?3, ?4, 1)
       ON CONFLICT(day, path, referrer_host, country) DO UPDATE SET views = views + 1`
    ).bind(day, path, referrerHost, country).run();
  } catch (err) {
    console.error("hit insert failed", err);
  }
  return json({ ok: true });
}

// Client-side error sink. Browsers post uncaught errors and rejections here and
// they land in Cloudflare Workers Logs (Workers → Logs), so a broken deploy is
// visible without a third-party SDK. Nothing is stored in D1: the log line is
// the record, bounded by a per-IP hourly budget and a small body cap so a noisy
// client cannot flood the log.
async function handleError(request, env) {
  if (request.method !== "POST") return json({ error: "Yöntem desteklenmiyor." }, 405);
  if (crossOrigin(request)) return json({ error: "Geçersiz istek." }, 403);

  // Without a per-IP budget one client can write unbounded log volume into
  // Workers Logs, so this path gets the same fail-open-on-error treatment as
  // the page-view counter: a limiter outage must not drop error reports.
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_ERROR_BODY_BYTES) return json({ ok: true });

  const ip = clientIp(request);
  try {
    if (await errorRateLimited(env, ip)) return json({ ok: true });
  } catch {
    /* never let the limiter block error reporting */
  }

  const body = await readCappedBody(request, MAX_ERROR_BODY_BYTES);
  if (body.tooLarge) return json({ ok: true });

  let payload = {};
  try {
    payload = JSON.parse(body.text) || {};
  } catch {
    return json({ ok: true });
  }

  const message = sanitize(payload.message, 300);
  if (!message) return json({ ok: true });

  console.error("client error", {
    message,
    source: sanitize(payload.source, 200),
    line: sanitize(payload.line, 20),
    col: sanitize(payload.col, 20),
    stack: sanitize(payload.stack, 800),
    path: sanitize(payload.path, 300),
    ua: sanitize(request.headers.get("user-agent"), 300),
  });
  return json({ ok: true });
}

// AI crawlers do not run the page-view beacon, so their own request is the only
// trace that they reached the site. A row is (day, bot, path) and a counter: no
// IP, no cookie, nothing that identifies a person.
function isPagePath(pathname) {
  if (!pathname.startsWith("/") || pathname.length > 120) return false;
  // A stylesheet or an image fetch says nothing about whether an answer engine
  // can read the page, so only extension-less paths are counted.
  return !pathname.split("/").pop().includes(".");
}

async function recordBotHit(env, bot, path) {
  const day = new Date().toISOString().slice(0, 10);
  try {
    await env.DB.prepare(
      `INSERT INTO bot_hits (day, bot, path, views)
       VALUES (?1, ?2, ?3, 1)
       ON CONFLICT(day, bot, path) DO UPDATE SET views = views + 1`
    ).bind(day, bot, path).run();
  } catch (err) {
    console.error("bot hit insert failed", err);
  }
}

// Checkup leads wait here for the report builder that runs on Ali's machine.
// The rows carry personal contact data, so the endpoint is token-guarded and
// returns 404 until REPORT_QUEUE_TOKEN exists — a deploy without the secret
// exposes nothing.
const CHECKUP_TAG = /\[checkup\]\s+site=(\S+)\s+site_score=(\d*)\s+geo=(\d*)/;

function sameToken(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Guessing the token is the only way into the two owner endpoints, so the
// attempt itself is budgeted. A limiter outage must not open the door: it
// answers 503 instead of skipping the check.
async function tokenGuard(request, env) {
  let limited;
  try {
    limited = await tokenRateLimited(env, clientIp(request));
  } catch (err) {
    console.error("token rate limit failed", err);
    return json({ error: "Şu anda yanıt verilemiyor. Lütfen biraz sonra tekrar deneyin." }, 503);
  }
  return limited ? json({ error: "Çok fazla deneme." }, 429) : null;
}

async function handleReportQueue(request, env) {
  if (request.method !== "GET") return json({ error: "Yöntem desteklenmiyor." }, 405);
  const token = env.REPORT_QUEUE_TOKEN;
  if (!token) return json({ error: "Kuyruk kapalı." }, 404);

  const limited = await tokenGuard(request, env);
  if (limited) return limited;

  const auth = request.headers.get("authorization") || "";
  if (!sameToken(auth.replace(/^Bearer\s+/i, ""), token)) return json({ error: "Yetkisiz." }, 401);

  const url = new URL(request.url);
  const since = sanitize(url.searchParams.get("since"), 40) || new Date(Date.now() - 7 * 86400000).toISOString();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 50);

  let rows;
  try {
    ({ results: rows } = await env.DB.prepare(
      `SELECT id, name, reach, msg, created_at FROM leads
       WHERE project_type = 'checkup' AND created_at > ?1
       ORDER BY created_at ASC LIMIT ?2`
    ).bind(since, limit).all());
  } catch (err) {
    console.error("report queue query failed", err);
    return json({ error: "Kuyruk okunamadı." }, 503);
  }

  const leads = [];
  for (const row of rows || []) {
    const m = CHECKUP_TAG.exec(row.msg || "");
    if (!m) continue;
    leads.push({
      id: row.id,
      name: row.name,
      reach: row.reach,
      site: m[1],
      site_score: m[2] ? Number(m[2]) : null,
      geo: m[3] ? Number(m[3]) : null,
      created_at: row.created_at,
    });
  }
  return json({ since, leads });
}

// Owner-only view of the bot log: which AI crawlers fetched which pages, and
// when they were last seen. Token-guarded like the report queue and 404 until a
// token exists, so a deploy without the secret exposes nothing.
async function handleBotHits(request, env) {
  if (request.method !== "GET") return json({ error: "Yöntem desteklenmiyor." }, 405);
  const token = env.BOT_LOG_TOKEN || env.REPORT_QUEUE_TOKEN;
  if (!token) return json({ error: "Kayıt kapalı." }, 404);

  const limited = await tokenGuard(request, env);
  if (limited) return limited;

  const auth = request.headers.get("authorization") || "";
  if (!sameToken(auth.replace(/^Bearer\s+/i, ""), token)) return json({ error: "Yetkisiz." }, 401);

  const url = new URL(request.url);
  const days = Math.min(Math.max(Number(url.searchParams.get("days")) || 30, 1), 400);
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  try {
    const { results: bots } = await env.DB.prepare(
      `SELECT bot, SUM(views) AS views, COUNT(DISTINCT day) AS days, MAX(day) AS last_seen
       FROM bot_hits WHERE day >= ?1 GROUP BY bot ORDER BY views DESC`
    ).bind(since).all();
    const { results: pages } = await env.DB.prepare(
      `SELECT bot, path, SUM(views) AS views
       FROM bot_hits WHERE day >= ?1 GROUP BY bot, path ORDER BY views DESC LIMIT 20`
    ).bind(since).all();
    return json({ since, bots: bots ?? [], pages: pages ?? [] });
  } catch (err) {
    console.error("bot hit query failed", err);
    return json({ error: "Kayıt okunamadı." }, 503);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Single canonical host: www is a duplicate of the apex for search engines.
    if (url.hostname === "www.ai-ulu.com") {
      url.hostname = "ai-ulu.com";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/api/lead") {
      return handleLead(request, env);
    }
    if (url.pathname === "/api/checkup") {
      return handleCheckup(request, env);
    }
    if (url.pathname === "/api/hit") {
      return handleHit(request, env);
    }
    if (url.pathname === "/api/error") {
      return handleError(request, env);
    }
    if (url.pathname === "/api/rapor-kuyrugu") {
      return handleReportQueue(request, env);
    }
    if (url.pathname === "/api/bot-hits") {
      return handleBotHits(request, env);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    // Logged before the asset fetch so a page that the origin answers with 404
    // still shows up: a crawler that asks for a dead URL is worth seeing.
    if (request.method === "GET" && isPagePath(url.pathname)) {
      const bot = aiCrawlerFromUserAgent(request.headers.get("user-agent"));
      if (bot) {
        const task = recordBotHit(env, bot, url.pathname);
        if (ctx && ctx.waitUntil) ctx.waitUntil(task);
      }
    }
    return env.ASSETS.fetch(request);
  },

  // Cron: drop stale rate-limit rows and leads past the retention window so the
  // database cannot grow without bound and personal data is not kept forever.
  async scheduled(_event, env) {
    const now = Date.now();
    const leadCutoff = new Date(now - LEAD_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const windowMs = Number(env.RATE_LIMIT_WINDOW_MINUTES || 15) * 60 * 1000;
    const rateCutoff = now - windowMs;
    // Page views are anonymous, but they still do not need to live forever.
    const hitCutoff = new Date(now - 400 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    try {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM leads WHERE created_at < ?1").bind(leadCutoff),
        env.DB.prepare("DELETE FROM rate_limits WHERE window_started_at < ?1").bind(rateCutoff),
        env.DB.prepare("DELETE FROM hits WHERE day < ?1").bind(hitCutoff),
        env.DB.prepare("DELETE FROM bot_hits WHERE day < ?1").bind(hitCutoff),
        env.DB.prepare("DELETE FROM events WHERE day < ?1").bind(hitCutoff),
      ]);
    } catch (err) {
      console.error("retention cleanup failed", err);
    }
    // Separate from the batch above: until the 0003 migration runs, this table
    // does not exist, and its failure must not roll back the other deletes.
    try {
      const checkupCutoff = new Date(now - CHECKUP_MAX_AGE_MS).toISOString();
      await env.DB.prepare("DELETE FROM checkup_results WHERE measured_at < ?1").bind(checkupCutoff).run();
    } catch (err) {
      console.warn("checkup result cleanup failed", err);
    }
  },
};
