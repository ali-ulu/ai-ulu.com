import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

// Minimal D1 + EMAIL fakes that exercise the real handler logic.

function makeDb() {
  const leads = [];
  const rates = new Map();
  const hits = [];
  const botHits = [];
  const events = [];
  const checkups = new Map();
  const deleted = { leads: 0, rates: 0, hits: 0, botHits: 0, events: 0, checkups: 0 };
  const db = {
    leads,
    checkups,
    rates,
    hits,
    botHits,
    events,
    deleted,
    prepare(sql) {
      const stmt = {
        _args: [],
        bind(...args) { this._args = args; return this; },
        async run() {
          if (sql.includes("INSERT INTO leads")) {
            const [
              id, name, reach, project_type, service, budget, msg, scope_summary, answers_json,
              utm_source, utm_medium, utm_campaign, utm_term, utm_content, checkup_json,
              ip, user_agent, page, created_at,
            ] = this._args;
            leads.push({
              id, name, reach, project_type, service, budget, msg, scope_summary, answers_json,
              utm_source, utm_medium, utm_campaign, utm_term, utm_content, checkup_json,
              ip, user_agent, page, created_at,
            });
          }
          if (sql.includes("INSERT INTO hits")) {
            const [day, path, referrer_host, country] = this._args;
            const existing = hits.find((h) => h.day === day && h.path === path && h.referrer_host === referrer_host && h.country === country);
            if (existing) existing.views += 1;
            else hits.push({ day, path, referrer_host, country, views: 1 });
          }
          if (sql.includes("INSERT INTO events")) {
            const [day, event, path, meta] = this._args;
            const existing = events.find((e) => e.day === day && e.event === event && e.path === path && e.meta === meta);
            if (existing) existing.count += 1;
            else events.push({ day, event, path, meta, count: 1 });
          }
          if (sql.includes("INSERT INTO bot_hits")) {
            const [day, bot, path] = this._args;
            const existing = botHits.find((h) => h.day === day && h.bot === bot && h.path === path);
            if (existing) existing.views += 1;
            else botHits.push({ day, bot, path, views: 1 });
          }
          if (sql.includes("INSERT INTO checkup_results")) {
            const [host, result_json, site_score, geo_score, measured_at] = this._args;
            checkups.set(host, { host, result_json, site_score, geo_score, measured_at });
          }
          if (sql.includes("DELETE FROM checkup_results")) {
            const [cutoff] = this._args;
            for (const [host, row] of checkups) {
              if (row.measured_at < cutoff) { checkups.delete(host); deleted.checkups++; }
            }
          }
          if (sql.includes("DELETE FROM leads")) {
            const [cutoff] = this._args;
            for (let i = leads.length - 1; i >= 0; i--) {
              if (leads[i].created_at < cutoff) { leads.splice(i, 1); deleted.leads++; }
            }
          }
          if (sql.includes("DELETE FROM rate_limits")) {
            const [cutoff] = this._args;
            for (const [ip, row] of rates) {
              if (row.window_started_at < cutoff) { rates.delete(ip); deleted.rates++; }
            }
          }
          if (sql.includes("DELETE FROM hits")) {
            const [cutoff] = this._args;
            for (let i = hits.length - 1; i >= 0; i--) {
              if (hits[i].day < cutoff) { hits.splice(i, 1); deleted.hits++; }
            }
          }
          if (sql.includes("DELETE FROM bot_hits")) {
            const [cutoff] = this._args;
            for (let i = botHits.length - 1; i >= 0; i--) {
              if (botHits[i].day < cutoff) { botHits.splice(i, 1); deleted.botHits++; }
            }
          }
          if (sql.includes("DELETE FROM events")) {
            const [cutoff] = this._args;
            for (let i = events.length - 1; i >= 0; i--) {
              if (events[i].day < cutoff) { events.splice(i, 1); deleted.events++; }
            }
          }
          return { success: true };
        },
        async first() {
          if (sql.includes("FROM checkup_results")) {
            return checkups.get(this._args[0]) ?? null;
          }
          if (sql.includes("INSERT INTO rate_limits")) {
            const [ip, now, windowStart] = this._args;
            const cur = rates.get(ip);
            if (!cur || cur.window_started_at < windowStart) {
              const row = { ip, window_started_at: now, submissions: 1, updated_at: now };
              rates.set(ip, row);
              return { submissions: row.submissions, window_started_at: row.window_started_at };
            }
            cur.submissions += 1;
            cur.updated_at = now;
            return { submissions: cur.submissions, window_started_at: cur.window_started_at };
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM bot_hits")) {
            const [since] = this._args;
            const rows = botHits.filter((h) => h.day >= since);
            if (sql.includes("GROUP BY bot, path")) {
              const map = new Map();
              for (const r of rows) {
                const key = `${r.bot}\u0000${r.path}`;
                const cur = map.get(key);
                if (cur) cur.views += r.views;
                else map.set(key, { bot: r.bot, path: r.path, views: r.views });
              }
              return { results: [...map.values()].sort((a, b) => b.views - a.views).slice(0, 20) };
            }
            const map = new Map();
            for (const r of rows) {
              const cur = map.get(r.bot);
              if (cur) {
                cur.views += r.views;
                cur.days.add(r.day);
                if (r.day > cur.last_seen) cur.last_seen = r.day;
              } else map.set(r.bot, { bot: r.bot, views: r.views, days: new Set([r.day]), last_seen: r.day });
            }
            return {
              results: [...map.values()]
                .map((b) => ({ bot: b.bot, views: b.views, days: b.days.size, last_seen: b.last_seen }))
                .sort((a, b) => b.views - a.views),
            };
          }
          if (sql.includes("FROM leads") && sql.includes("checkup")) {
            const [since, limit] = this._args;
            return {
              results: leads
                .filter((l) => l.project_type === "checkup" && l.created_at > since)
                .sort((a, b) => a.created_at.localeCompare(b.created_at))
                .slice(0, limit),
            };
          }
          return { results: [] };
        },
      };
      return stmt;
    },
    async batch(statements) {
      for (const s of statements) await s.run();
      return [];
    },
  };
  return db;
}

function makeEnv(extra = {}) {
  return {
    DB: makeDb(),
    EMAIL: { sent: [], async send(m) { this.sent.push(m); return { ok: true }; } },
    TO_EMAIL: "aliulu@ai-ulu.com",
    FROM_EMAIL: "noreply@ai-ulu.com",
    RATE_LIMIT_WINDOW_MINUTES: "15",
    RATE_LIMIT_MAX_SUBMISSIONS: "5",
    ...extra,
  };
}

function post(body, headers = {}) {
  return new Request("https://ai-ulu.com/api/lead", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4", ...headers },
    body: JSON.stringify(body),
  });
}

test("valid submission stores a lead and sends email", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ayşe Yılmaz", reach: "ayse@example.com", type: "business", msg: "Klinik sitesi" }), env);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.mail, "sent");
  assert.equal(env.DB.leads.length, 1);
  assert.equal(env.DB.leads[0].name, "Ayşe Yılmaz");
  assert.equal(env.EMAIL.sent.length, 1);
  assert.equal(env.EMAIL.sent[0].replyTo, "ayse@example.com");
});

test("a failed email is reported but the lead is still stored", async () => {
  const env = makeEnv();
  env.EMAIL.send = async () => {
    throw Object.assign(new Error("sender domain not available"), { code: "E_SENDER_DOMAIN_NOT_AVAILABLE" });
  };
  const res = await worker.fetch(post({ name: "Ayşe Yılmaz", reach: "ayse@example.com", type: "business" }), env);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.mail, "failed");
  assert.equal(env.DB.leads.length, 1, "the lead must survive an email outage");
});

test("honeypot silently accepts but stores nothing", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Bot", reach: "bot@example.com", company: "spam inc" }), env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.leads.length, 0);
});

test("rejects missing name", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "", reach: "a@b.com" }), env);
  assert.equal(res.status, 422);
});

test("rejects invalid reach", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ali", reach: "xx" }), env);
  assert.equal(res.status, 422);
});

test("accepts phone number as reach", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ali Ulu", reach: "+90 500 000 00 00" }), env);
  assert.equal(res.status, 200);
});

// The phone pattern is permissive on purpose, but punctuation alone used to
// pass: "+++++++" satisfied the character class and stored an unusable lead.
test("rejects a reach that is punctuation without digits", async () => {
  const env = makeEnv();
  for (const reach of ["+++++++", ".......", "() () ()", "---------"]) {
    const res = await worker.fetch(post({ name: "Ali", reach }), env);
    assert.equal(res.status, 422, `${reach} must not pass as a phone number`);
  }
  assert.equal(env.DB.leads.length, 0, "nothing may be stored for an unusable reach");
});

test("rate limits after max submissions from one IP", async () => {
  const env = makeEnv();
  for (let i = 0; i < 5; i++) {
    const res = await worker.fetch(post({ name: `User ${i}`, reach: "a@b.com" }), env);
    assert.equal(res.status, 200);
  }
  const res = await worker.fetch(post({ name: "Sixth", reach: "a@b.com" }), env);
  assert.equal(res.status, 429);
});

test("rejects non-POST", async () => {
  const env = makeEnv();
  const res = await worker.fetch(new Request("https://ai-ulu.com/api/lead", { method: "GET" }), env);
  assert.equal(res.status, 405);
});

test("www host 301-redirects to apex keeping path and query", async () => {
  const env = makeEnv();
  const res = await worker.fetch(new Request("https://www.ai-ulu.com/blog/x/?a=1&b=2"), env);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://ai-ulu.com/blog/x/?a=1&b=2");
});

test("apex page request is passed to ASSETS", async () => {
  const env = { ...makeEnv(), ASSETS: { fetch: async () => new Response("page", { status: 200 }) } };
  const res = await worker.fetch(new Request("https://ai-ulu.com/hakkimizda/"), env);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "page");
});

test("unknown route returns 404", async () => {
  const env = makeEnv();
  const res = await worker.fetch(new Request("https://ai-ulu.com/api/other"), env);
  assert.equal(res.status, 404);
});

test("sanitizes control characters in message", async () => {
  const env = makeEnv();
  await worker.fetch(post({ name: "Ali", reach: "a@b.com", msg: "hello\u0000world" }), env);
  assert.ok(!env.DB.leads[0].msg.includes("\u0000"));
});

test("null JSON body returns 400, not 500", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post(null), env);
  assert.equal(res.status, 400);
});

test("array JSON body returns 400", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post([1, 2, 3]), env);
  assert.equal(res.status, 400);
});

test("cross-origin request is rejected", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }, { origin: "https://evil.example" }), env);
  assert.equal(res.status, 403);
  assert.equal(env.DB.leads.length, 0);
});

test("same-origin request is accepted", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }, { origin: "https://ai-ulu.com" }), env);
  assert.equal(res.status, 200);
});

test("non-JSON content type is rejected with 415", async () => {
  const env = makeEnv();
  const req = new Request("https://ai-ulu.com/api/lead", {
    method: "POST",
    headers: { "content-type": "text/plain", "cf-connecting-ip": "1.2.3.4" },
    body: JSON.stringify({ name: "Ali", reach: "a@b.com" }),
  });
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 415);
});

test("oversized body is rejected with 413", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com", msg: "A".repeat(20_000) }), env);
  assert.equal(res.status, 413);
  assert.equal(env.DB.leads.length, 0);
});

test("CRLF in name cannot inject email headers", async () => {
  const env = makeEnv();
  await worker.fetch(post({ name: "A".repeat(130) + "\r\nBcc: victim@evil.com", reach: "a@b.com" }), env);
  const stored = env.DB.leads[0].name;
  assert.ok(!/[\r\n]/.test(stored), "stored name must not contain CR or LF");
  const subject = env.EMAIL.sent[0].subject;
  assert.ok(!/[\r\n]/.test(subject), "email subject must not contain CR or LF");
});

test("rate limit fails closed when the database is unavailable", async () => {
  const env = makeEnv();
  env.DB.prepare = () => { throw new Error("d1 down"); };
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
  assert.equal(res.status, 503);
});

test("scheduled cleanup deletes leads and rate rows past retention", async () => {
  const env = makeEnv();
  const old = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString();
  env.DB.leads.push({ id: "old", name: "x", reach: "a@b.com", project_type: "unsure", msg: "", ip: "1.1.1.1", user_agent: "", page: "", created_at: old });
  env.DB.rates.set("9.9.9.9", { ip: "9.9.9.9", window_started_at: Date.now() - 60 * 60 * 1000, submissions: 3, updated_at: 0 });
  await worker.scheduled({}, env);
  assert.equal(env.DB.leads.length, 0);
  assert.equal(env.DB.rates.size, 0);
});

test("stores budget and campaign attribution when the form sends them", async () => {
  const env = makeEnv();
  const res = await worker.fetch(
    post({ name: "Ayşe Yılmaz", reach: "ayse@example.com", type: "both", budget: "25-50", msg: "Klinik", utm_source: "instagram", utm_campaign: "kasim" }),
    env
  );
  assert.equal(res.status, 200);
  const lead = env.DB.leads[0];
  assert.equal(lead.budget, "25-50");
  assert.equal(lead.utm_source, "instagram");
  assert.equal(lead.utm_campaign, "kasim");
  assert.match(env.EMAIL.sent[0].text, /Bütçe: 25-50/);
  assert.match(env.EMAIL.sent[0].text, /Kaynak: instagram \/ kasim/);
});

test("budget and attribution default to empty strings when absent", async () => {
  const env = makeEnv();
  await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
  assert.equal(env.DB.leads[0].budget, "");
  assert.equal(env.DB.leads[0].utm_source, "");
  assert.equal(env.DB.leads[0].utm_campaign, "");
});

test("telegram is notified when the secrets are configured", async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return { ok: true };
  };
  try {
    const env = makeEnv({ TELEGRAM_BOT_TOKEN: "bot-token", TELEGRAM_CHAT_ID: "42" });
    const res = await worker.fetch(post({ name: "Ayşe", reach: "ayse@example.com", budget: "100+" }), env);
    assert.equal(res.status, 200);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /api\.telegram\.org\/botbot-token\/sendMessage/);
    assert.equal(calls[0].body.chat_id, "42");
    assert.match(calls[0].body.text, /Bütçe: 100\+/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("telegram is skipped when the secrets are missing", async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (...args) => { calls.push(args); return { ok: true }; };
  try {
    const env = makeEnv();
    const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
    assert.equal(res.status, 200);
    assert.equal(calls.length, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});

// --- /api/hit: anonymous page-view counting -------------------------------

function hit(body, headers = {}) {
  return new Request("https://ai-ulu.com/api/hit", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4", ...headers },
    body: JSON.stringify(body),
  });
}

test("hit records an anonymous row with day, path, referrer host and country", async () => {
  const env = makeEnv();
  const res = await worker.fetch(hit({ path: "/blog/" }, { referer: "https://www.google.com/search", "cf-ipcountry": "TR" }), env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.hits.length, 1);
  const row = env.DB.hits[0];
  assert.equal(row.path, "/blog/");
  assert.equal(row.referrer_host, "www.google.com");
  assert.equal(row.country, "TR");
  assert.equal(row.views, 1);
  assert.match(row.day, /^\d{4}-\d{2}-\d{2}$/);
});

test("hit records the navigation referrer when the beacon refers to the current page", async () => {
  const env = makeEnv();
  const res = await worker.fetch(hit(
    { path: "/afyon-web-tasarim/", referrerHost: "www.google.com" },
    { origin: "https://ai-ulu.com", referer: "https://ai-ulu.com/afyon-web-tasarim/" },
  ), env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.hits[0].referrer_host, "www.google.com");
});

test("hit ignores internal hosts and refuses full URLs, paths and credentials as hostnames", async () => {
  const env = makeEnv();
  for (const referrerHost of ["ai-ulu.com", "www.ai-ulu.com", "ai-ulu.com.", "https://example.com/", "example.com/path", "user@example.com"]) {
    await worker.fetch(hit({ path: "/", referrerHost }, { referer: "https://ai-ulu.com/" }), env);
  }
  assert.deepEqual(env.DB.hits.map(({ referrer_host, views }) => [referrer_host, views]), [["", 6]]);
});

test("hits to the same path on the same day increment one row", async () => {
  const env = makeEnv();
  await worker.fetch(hit({ path: "/" }), env);
  await worker.fetch(hit({ path: "/" }), env);
  assert.equal(env.DB.hits.length, 1);
  assert.equal(env.DB.hits[0].views, 2);
});

test("same-site referrer is not recorded as an external source", async () => {
  const env = makeEnv();
  await worker.fetch(hit({ path: "/blog/" }, { referer: "https://ai-ulu.com/" }), env);
  assert.equal(env.DB.hits[0].referrer_host, "");
});

test("hit accepts GET-less junk without throwing and never stores a bad path", async () => {
  const env = makeEnv();
  const res = await worker.fetch(hit({ path: "not-a-path" }), env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.hits.length, 0);
});

test("hit rejects cross-origin requests", async () => {
  const env = makeEnv();
  const res = await worker.fetch(hit({ path: "/" }, { origin: "https://evil.example" }), env);
  assert.equal(res.status, 403);
  assert.equal(env.DB.hits.length, 0);
});

test("hit does not spend the lead rate-limit budget", async () => {
  const env = makeEnv();
  for (let i = 0; i < 8; i++) await worker.fetch(hit({ path: "/" }), env);
  // Eight page views must not block a real submission from the same IP.
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
  assert.equal(res.status, 200);
});

test("retention cleanup also prunes old hits", async () => {
  const env = makeEnv();
  env.DB.hits.push({ day: "2000-01-01", path: "/", referrer_host: "", country: "", views: 5 });
  await worker.scheduled({}, env);
  assert.equal(env.DB.deleted.hits, 1);
  assert.equal(env.DB.hits.length, 0);
});

test("a telegram failure never fails the request", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("network down"); };
  try {
    const env = makeEnv({ TELEGRAM_BOT_TOKEN: "bot-token", TELEGRAM_CHAT_ID: "42" });
    const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ok, true);
  } finally {
    globalThis.fetch = realFetch;
  }
});

// ---------------------------------------------------------------- Turnstile
test("turnstile is skipped when no secret is configured", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.leads.length, 1);
});

test("turnstile blocks a submission with no token when configured", async () => {
  const env = makeEnv({ TURNSTILE_SECRET: "s3cret" });
  const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com" }), env);
  assert.equal(res.status, 403);
  assert.equal(env.DB.leads.length, 0);
});

test("turnstile accepts a submission when the challenge passes", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /siteverify/);
    return new Response(JSON.stringify({ success: true }), { headers: { "content-type": "application/json" } });
  };
  try {
    const env = makeEnv({ TURNSTILE_SECRET: "s3cret" });
    const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com", "cf-turnstile-response": "token" }), env);
    assert.equal(res.status, 200);
    assert.equal(env.DB.leads.length, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("turnstile fails closed when verification errors", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("network down"); };
  try {
    const env = makeEnv({ TURNSTILE_SECRET: "s3cret" });
    const res = await worker.fetch(post({ name: "Ali", reach: "a@b.com", "cf-turnstile-response": "token" }), env);
    assert.equal(res.status, 403);
    assert.equal(env.DB.leads.length, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});

// ------------------------------------------------------------ error logging
test("client error endpoint logs and always returns ok", async () => {
  const logged = [];
  const realError = console.error;
  console.error = (...args) => logged.push(args);
  try {
    const env = makeEnv();
    const req = new Request("https://ai-ulu.com/api/error", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" },
      body: JSON.stringify({ message: "boom", source: "/app.js", line: 10, path: "/" }),
    });
    const res = await worker.fetch(req, env);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ok, true);
    assert.ok(logged.some((l) => l[0] === "client error" && l[1].message === "boom"), "error is logged");
  } finally {
    console.error = realError;
  }
});

test("client error endpoint ignores junk and cross-origin posts", async () => {
  const env = makeEnv();
  const junk = new Request("https://ai-ulu.com/api/error", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "not json",
  });
  assert.equal((await worker.fetch(junk, env)).status, 200);

  const cross = new Request("https://ai-ulu.com/api/error", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://evil.example" },
    body: JSON.stringify({ message: "x" }),
  });
  assert.equal((await worker.fetch(cross, env)).status, 403);
});

// --- request-body bounding (streaming, not header-trusting) ------------------

// A chunked request has no Content-Length, so the handler must cap what it
// reads. This body produces many small chunks and records how many were pulled,
// so a test can prove the handler stopped early instead of buffering it all.
function countingBody(size, chunk = 1024) {
  let pulled = 0;
  const state = { pulled: () => pulled };
  const stream = new ReadableStream({
    pull(controller) {
      if (pulled * chunk >= size) {
        controller.close();
        return;
      }
      pulled += 1;
      controller.enqueue(new Uint8Array(chunk).fill(0x41));
    },
  });
  return { stream, state };
}

function chunkedRequest(url, size) {
  const { stream, state } = countingBody(size);
  const req = new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" },
    body: stream,
    duplex: "half",
  });
  return { req, state };
}

test("a chunked lead body larger than the cap stops reading at the cap", async () => {
  const env = makeEnv();
  const { req, state } = chunkedRequest("https://ai-ulu.com/api/lead", 1024 * 1024);
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 413);
  assert.equal(env.DB.leads.length, 0);
  // 1 MB offered in 1 KB chunks; the 16 KB cap must cancel after ~17 pulls,
  // not buffer all 1024. Allow a little slack for buffering.
  assert.ok(state.pulled() <= 20, `handler pulled ${state.pulled()} chunks; expected it to stop near the cap`);
});

test("a chunked hit body larger than the cap stops reading at the cap", async () => {
  const env = makeEnv();
  const { req, state } = chunkedRequest("https://ai-ulu.com/api/hit", 1024 * 1024);
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.hits.length, 0);
  assert.ok(state.pulled() <= 6, `handler pulled ${state.pulled()} chunks; expected it to stop near the 2 KB cap`);
});

test("a chunked error body larger than the cap is dropped without logging", async () => {
  const logged = [];
  const realError = console.error;
  console.error = (...args) => logged.push(args);
  try {
    const env = makeEnv();
    const { req } = chunkedRequest("https://ai-ulu.com/api/error", 1024 * 1024);
    const res = await worker.fetch(req, env);
    assert.equal(res.status, 200);
    assert.equal(logged.length, 0);
  } finally {
    console.error = realError;
  }
});

test("a hit body just under the cap is still counted", async () => {
  const env = makeEnv();
  const body = JSON.stringify({ path: "/", pad: "x".repeat(1500) });
  const req = new Request("https://ai-ulu.com/api/hit", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" },
    body,
  });
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.hits.length, 1);
  assert.equal(env.DB.hits[0].path, "/");
});

test("an oversized declared content-length is dropped before the body is read", async () => {
  const env = makeEnv();
  const req = new Request("https://ai-ulu.com/api/hit", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4", "content-length": String(1024 * 1024) },
    body: JSON.stringify({ path: "/" }),
  });
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 200);
  assert.equal(env.DB.hits.length, 0);
});

// --- bounded referrer host ---------------------------------------------------

test("an overlong referrer host is capped before it reaches the hits key", async () => {
  const env = makeEnv();
  const longHost = "a".repeat(5000);
  await worker.fetch(hit({ path: "/" }, { referer: `https://${longHost}/x` }), env);
  assert.equal(env.DB.hits.length, 1);
  assert.ok(env.DB.hits[0].referrer_host.length <= 253, "stored referrer host must be capped");
});

// --- error-log budget --------------------------------------------------------

test("the client error log is rate limited per IP", async () => {
  const logged = [];
  const realError = console.error;
  console.error = (...args) => logged.push(args);
  try {
    const env = makeEnv();
    for (let i = 0; i < 80; i++) {
      const req = new Request("https://ai-ulu.com/api/error", {
        method: "POST",
        headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" },
        body: JSON.stringify({ message: `boom ${i}` }),
      });
      await worker.fetch(req, env);
    }
    assert.equal(logged.length, 60, "at most 60 error reports are logged per IP per hour");
  } finally {
    console.error = realError;
  }
});

test("an error-rate-limit database failure still logs the report", async () => {
  const logged = [];
  const realError = console.error;
  console.error = (...args) => logged.push(args);
  try {
    const env = makeEnv();
    env.DB.prepare = () => { throw new Error("d1 down"); };
    const req = new Request("https://ai-ulu.com/api/error", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" },
      body: JSON.stringify({ message: "boom" }),
    });
    const res = await worker.fetch(req, env);
    assert.equal(res.status, 200);
    assert.ok(logged.some((l) => l[0] === "client error"), "report is still logged when the limiter is down");
  } finally {
    console.error = realError;
  }
});

test("checkup reports an unresolvable host as a typo, not a broken site", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("", { status: 530 });
  try {
    const res = await worker.fetch(new Request("https://ai-ulu.com/api/checkup?site=ai.ulu.com"), makeEnv());
    assert.equal(res.status, 422);
    assert.match((await res.json()).error, /bulunamadı/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("checkup returns the GEO score alongside the site score", async () => {
  const realFetch = globalThis.fetch;
  const page = `<html><head><title>Example Klinik | Diş Tedavisi</title>
<meta name="description" content="Example Klinik'te implant, ortodonti ve estetik diş tedavileri. Randevu alın, gülüşünüzü birlikte planlayalım.">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="canonical" href="https://example.com/">
<script type="application/ld+json">{"@type":"Organization","name":"Example Klinik","url":"https://example.com/","logo":"https://example.com/logo.png"}</script>
</head><body><h1>Example Klinik</h1><p>${"Example Klinik implant ve ortodonti hizmeti sunar. ".repeat(40)}</p></body></html>`;
  globalThis.fetch = async (req) => {
    const u = new URL(req.url);
    if (u.protocol === "http:") return new Response("", { status: 301, headers: { location: "https://example.com/" } });
    if (u.pathname === "/") return new Response(page, { status: 200 });
    if (u.pathname === "/robots.txt") return new Response("User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml", { status: 200 });
    if (u.pathname === "/llms.txt") return new Response(`# Example Klinik\n\n${"Example Klinik implant ve ortodonti hizmeti sunar. ".repeat(4)}`, { status: 200 });
    if (u.pathname === "/.well-known/ai.txt") return new Response("User-agent: *\nAllow: /\n", { status: 200 });
    if (u.pathname === "/feed.xml") return new Response("<rss><channel><title>Example</title></channel></rss>", { status: 200 });
    if (u.pathname === "/sitemap.xml") return new Response("<urlset><url><loc>https://example.com/</loc></url></urlset>", { status: 200 });
    return new Response("", { status: 404 });
  };
  try {
    const res = await worker.fetch(new Request("https://ai-ulu.com/api/checkup?site=example.com"), makeEnv());
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(typeof data.score, "number");
    assert.equal(typeof data.geo.score, "number");
    assert.equal(data.geo.categories.length, 5);
    assert.ok(data.geo.checks.some((c) => c.id === "organization" && c.status === "pass"));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("checkup report request without consent is rejected and stores nothing", async () => {
  const env = makeEnv();
  const res = await worker.fetch(
    post({ name: "Dr. Ayşe", reach: "ayse@klinik.com", type: "checkup", msg: "[checkup] site=ornek.com" }),
    env
  );
  assert.equal(res.status, 422);
  assert.equal(env.DB.leads.length, 0);
  assert.equal(env.EMAIL.sent.length, 0);
});

test("checkup report request with consent is stored and flagged in the subject", async () => {
  const env = makeEnv();
  const res = await worker.fetch(
    post({
      name: "Dr. Ayşe",
      reach: "ayse@klinik.com",
      type: "checkup",
      consent: true,
      msg: "[checkup] site=ornek.com site_score=72 geo=58",
    }),
    env
  );
  assert.equal(res.status, 200);
  assert.equal(env.DB.leads.length, 1);
  assert.equal(env.DB.leads[0].project_type, "checkup");
  assert.match(env.DB.leads[0].msg, /\[checkup\] site=ornek\.com site_score=72 geo=58/);
  assert.equal(env.EMAIL.sent[0].subject, "Checkup raporu istendi: Dr. Ayşe");
});

test("a non-checkup lead still needs no consent checkbox", async () => {
  const env = makeEnv();
  const res = await worker.fetch(post({ name: "Ayşe", reach: "ayse@example.com", type: "business" }), env);
  assert.equal(res.status, 200);
});

function queueRequest(headers = {}) {
  return new Request("https://ai-ulu.com/api/rapor-kuyrugu", { headers });
}

test("report queue stays closed until the token is configured", async () => {
  const env = makeEnv();
  const res = await worker.fetch(queueRequest({ authorization: "Bearer herhangi" }), env);
  assert.equal(res.status, 404);
});

test("report queue rejects a missing or wrong token", async () => {
  const env = makeEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  assert.equal((await worker.fetch(queueRequest(), env)).status, 401);
  assert.equal((await worker.fetch(queueRequest({ authorization: "Bearer yanlis" }), env)).status, 401);
});

// A token is the only lock on the two owner endpoints, so guessing has to cost
// something. The budget is per IP and generous enough for the report builder.
test("token endpoints budget repeated guesses", async () => {
  const env = makeEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  let last;
  for (let i = 0; i < 121; i += 1) {
    last = await worker.fetch(queueRequest({ authorization: "Bearer yanlis" }), env);
  }
  assert.equal(last.status, 429, "the 121st guess within an hour must be refused");

  const ok = await worker.fetch(queueRequest({ authorization: "Bearer s3cret-token" }), env);
  assert.equal(ok.status, 429, "the same IP stays limited even with the right token");
});

test("report queue returns only checkup leads and parses the tag", async () => {
  const env = makeEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  await worker.fetch(post({ name: "Dr. Ayşe", reach: "ayse@klinik.com", type: "checkup", consent: true,
    msg: "[checkup] site=ornek.com site_score=72 geo=58\nCheckup: ornek.com — 72/100 (C)" }), env);
  await worker.fetch(post({ name: "Mehmet", reach: "mehmet@example.com", type: "business" }), env);

  const res = await worker.fetch(queueRequest({ authorization: "Bearer s3cret-token" }), env);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.leads.length, 1);
  assert.equal(body.leads[0].site, "ornek.com");
  assert.equal(body.leads[0].site_score, 72);
  assert.equal(body.leads[0].geo, 58);
  assert.equal(body.leads[0].name, "Dr. Ayşe");
  assert.equal(body.leads[0].reach, "ayse@klinik.com");
});

test("report queue skips checkup rows written before the tag existed", async () => {
  const env = makeEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  await worker.fetch(post({ name: "Eski Kayıt", reach: "eski@example.com", type: "checkup", consent: true,
    msg: "Checkup: eski.com — 60/100 (D)" }), env);
  const body = await (await worker.fetch(queueRequest({ authorization: "Bearer s3cret-token" }), env)).json();
  assert.equal(body.leads.length, 0);
});

test("report queue rejects non-GET", async () => {
  const env = makeEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  const res = await worker.fetch(new Request("https://ai-ulu.com/api/rapor-kuyrugu", {
    method: "POST", headers: { authorization: "Bearer s3cret-token" },
  }), env);
  assert.equal(res.status, 405);
});

// --- AI crawler log -------------------------------------------------------
// The page-view beacon only fires in a browser, so the Worker records the
// crawler's own request. These tests cover what is stored, what is ignored and
// who may read it back.

const GPTBOT = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)";
const CLAUDE_SEARCH = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; Claude-SearchBot/1.0; +claudebot@anthropic.com";
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function pageGet(path, ua) {
  return new Request(`https://ai-ulu.com${path}`, { headers: { "user-agent": ua } });
}

function makeCtx() {
  return { pending: [], waitUntil(p) { this.pending.push(p); } };
}

async function settle(ctx) {
  await Promise.all(ctx.pending);
}

function botEnv(extra = {}) {
  return { ...makeEnv(extra), ASSETS: { fetch: async () => new Response("page", { status: 200 }) } };
}

test("a crawler page request is recorded, a browser request is not", async () => {
  const env = botEnv();
  const ctx = makeCtx();
  await worker.fetch(pageGet("/blog/yerel-seo-nedir/", GPTBOT), env, ctx);
  await settle(ctx);
  await worker.fetch(pageGet("/blog/yerel-seo-nedir/", BROWSER), env, ctx);
  await settle(ctx);
  assert.equal(env.DB.botHits.length, 1);
  assert.equal(env.DB.botHits[0].bot, "GPTBot");
  assert.equal(env.DB.botHits[0].path, "/blog/yerel-seo-nedir/");
});

test("a second fetch of the same page on the same day increments one row", async () => {
  const env = botEnv();
  for (let i = 0; i < 3; i++) {
    const ctx = makeCtx();
    await worker.fetch(pageGet("/", GPTBOT), env, ctx);
    await settle(ctx);
  }
  assert.equal(env.DB.botHits.length, 1);
  assert.equal(env.DB.botHits[0].views, 3);
});

test("search and training crawlers are kept apart", async () => {
  const env = botEnv();
  const ctx = makeCtx();
  await worker.fetch(pageGet("/", GPTBOT), env, ctx);
  await worker.fetch(pageGet("/", CLAUDE_SEARCH), env, ctx);
  await settle(ctx);
  assert.deepEqual(env.DB.botHits.map((h) => h.bot).sort(), ["Claude-SearchBot", "GPTBot"]);
});

test("assets, api calls and non-GET requests are not logged as bot hits", async () => {
  const env = botEnv();
  const ctx = makeCtx();
  await worker.fetch(pageGet("/site.css", GPTBOT), env, ctx);
  await worker.fetch(pageGet("/sablonlar/stiller/interiia.webp", GPTBOT), env, ctx);
  await worker.fetch(new Request("https://ai-ulu.com/api/hit", { method: "POST", body: "{}" }), env, ctx);
  await settle(ctx);
  assert.equal(env.DB.botHits.length, 0);
});

test("bot log stays closed until a token is configured", async () => {
  const env = botEnv();
  const res = await worker.fetch(new Request("https://ai-ulu.com/api/bot-hits"), env);
  assert.equal(res.status, 404);
});

test("bot log rejects a wrong token and returns the summary for the right one", async () => {
  const env = botEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  const ctx = makeCtx();
  await worker.fetch(pageGet("/", GPTBOT), env, ctx);
  await settle(ctx);

  const denied = await worker.fetch(new Request("https://ai-ulu.com/api/bot-hits", {
    headers: { authorization: "Bearer yanlis" },
  }), env);
  assert.equal(denied.status, 401);

  const res = await worker.fetch(new Request("https://ai-ulu.com/api/bot-hits?days=7", {
    headers: { authorization: "Bearer s3cret-token" },
  }), env);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.bots.length, 1);
  assert.equal(body.bots[0].bot, "GPTBot");
  assert.equal(body.bots[0].views, 1);
  assert.equal(body.pages[0].path, "/");
});

test("bot log rejects non-GET", async () => {
  const env = botEnv({ REPORT_QUEUE_TOKEN: "s3cret-token" });
  const res = await worker.fetch(new Request("https://ai-ulu.com/api/bot-hits", {
    method: "POST", headers: { authorization: "Bearer s3cret-token" },
  }), env);
  assert.equal(res.status, 405);
});

test("retention cleanup also prunes old bot hits", async () => {
  const env = botEnv();
  env.DB.botHits.push({ day: "2000-01-01", bot: "GPTBot", path: "/", views: 5 });
  await worker.scheduled({}, env);
  assert.equal(env.DB.deleted.botHits, 1);
  assert.equal(env.DB.botHits.length, 0);
});

test("wizard lead stores structured answers, scope summary, full UTM and checkup payload", async () => {
  const sentTelegram = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sentTelegram.push({ url, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  try {
    const env = makeEnv({ TELEGRAM_BOT_TOKEN: "tok", TELEGRAM_CHAT_ID: "123" });
    const res = await worker.fetch(post({
      name: "Ayşe Demir",
      reach: "ayse@demir.example",
      type: "wizard",
      service: "seo",
      budget: "25-50",
      scope_summary: "Hizmet: SEO | Hedef: Yerel görünürlük",
      msg: "Yerel SEO desteği arıyoruz.",
      answers: { goal: "yerel-gorunurluk", seo_focus: ["teknik-seo", "yerel-seo"], cadence: "tek-seferlik" },
      checkup: { url: "demir.example", site_score: 68, geo_score: 52, findings: ["JSON-LD eksik", "H1 yok"] },
      page: "/teklif-hesapla/",
      utm_source: "google",
      utm_medium: "organic",
      utm_campaign: "seo-2026",
      utm_term: "afyon-seo",
      utm_content: "hero",
    }), env);

    assert.equal(res.status, 200);
    assert.equal(env.DB.leads.length, 1);
    const saved = env.DB.leads[0];
    assert.equal(saved.service, "seo");
    assert.equal(saved.scope_summary, "Hizmet: SEO | Hedef: Yerel görünürlük");
    assert.equal(saved.utm_medium, "organic");
    assert.equal(saved.utm_term, "afyon-seo");
    assert.equal(saved.utm_content, "hero");
    assert.deepEqual(JSON.parse(saved.answers_json).seo_focus, ["teknik-seo", "yerel-seo"]);
    assert.equal(JSON.parse(saved.checkup_json).site_score, 68);
    assert.match(env.EMAIL.sent[0].text, /Hizmet: seo/);
    assert.match(env.EMAIL.sent[0].text, /Checkup: demir\.example \(Site 68\/100, GEO 52\/100\)/);
    assert.equal(sentTelegram.length, 1);
    assert.match(sentTelegram[0].body.text, /Kapsam: Hizmet: SEO/);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("hit endpoint records allowed anonymous funnel events and strips unsafe meta", async () => {
  const env = makeEnv();
  const postHit = (body) => new Request("https://ai-ulu.com/api/hit", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "9.9.9.9" },
    body: JSON.stringify(body),
  });

  await worker.fetch(postHit({ event: "wizard_start", path: "/teklif-hesapla/", meta: "service=web-tasarim" }), env);
  await worker.fetch(postHit({ event: "wizard_start", path: "/teklif-hesapla/", meta: "service=web-tasarim" }), env);
  await worker.fetch(postHit({ event: "wizard_step", path: "/teklif-hesapla/", meta: "free text with email@x.com" }), env);
  await worker.fetch(postHit({ event: "unknown_event", path: "/teklif-hesapla/", meta: "x=1" }), env);

  assert.equal(env.DB.hits.length, 0, "funnel events must not pollute page-view hits");
  assert.equal(env.DB.events.length, 2);
  assert.equal(env.DB.events[0].event, "wizard_start");
  assert.equal(env.DB.events[0].count, 2);
  assert.equal(env.DB.events[0].meta, "service=web-tasarim");
  assert.equal(env.DB.events[1].event, "wizard_step");
  assert.equal(env.DB.events[1].meta, "", "unsafe meta containing free text/email must be stripped");
});

test("hit endpoint accepts call_click funnel events", async () => {
  const env = makeEnv();
  await worker.fetch(new Request("https://ai-ulu.com/api/hit", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "9.9.9.9" },
    body: JSON.stringify({ event: "call_click", path: "/iletisim/", meta: "source=link" }),
  }), env);
  assert.equal(env.DB.events.length, 1);
  assert.equal(env.DB.events[0].event, "call_click");
  assert.equal(env.DB.events[0].count, 1);
  assert.equal(env.DB.events[0].meta, "source=link");
});

test("retention cleanup also prunes old funnel events", async () => {
  const env = makeEnv();
  env.DB.events.push({ day: "2000-01-01", event: "wizard_start", path: "/teklif-hesapla/", meta: "", count: 3 });
  await worker.scheduled({}, env);
  assert.equal(env.DB.deleted.events, 1);
  assert.equal(env.DB.events.length, 0);
});

// ---- Saved checkup results ----

const EXAMPLE_PAGE = `<html><head><title>Example Klinik | Diş Tedavisi</title>
<meta name="description" content="Example Klinik'te implant, ortodonti ve estetik diş tedavileri. Randevu alın, gülüşünüzü birlikte planlayalım.">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="canonical" href="https://ornekklinik.com.tr/">
</head><body><h1>Example Klinik</h1><p>${"Example Klinik implant ve ortodonti hizmeti sunar. ".repeat(40)}</p></body></html>`;

// Serves a small reachable site and counts how many outbound requests the
// checkup made, so a test can tell a saved answer from a live run.
async function withSite(fn, { reachable = true } = {}) {
  const realFetch = globalThis.fetch;
  const calls = { n: 0 };
  globalThis.fetch = async (req) => {
    calls.n += 1;
    if (!reachable) throw new TypeError("fetch failed");
    const u = new URL(req.url);
    if (u.protocol === "http:") return new Response("", { status: 301, headers: { location: `https://${u.hostname}/` } });
    if (u.pathname === "/") return new Response(EXAMPLE_PAGE, { status: 200 });
    return new Response("", { status: 404 });
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = realFetch;
  }
}

const checkupGet = (query, ip = "5.5.5.5") =>
  new Request(`https://ai-ulu.com/api/checkup?${query}`, { headers: { "cf-connecting-ip": ip } });

test("a live checkup is saved and the shared link then opens the saved result", async () => {
  await withSite(async (calls) => {
    const env = makeEnv();
    const first = await worker.fetch(checkupGet("site=ornekklinik.com.tr&fresh=1"), env);
    assert.equal(first.status, 200);
    const live = await first.json();
    assert.equal(live.cached, false);
    assert.ok(!Number.isNaN(Date.parse(live.measured_at)));
    const row = env.DB.checkups.get("ornekklinik.com.tr");
    assert.ok(row, "a reachable result must be saved");
    assert.equal(row.site_score, live.score);
    assert.equal(row.geo_score, live.geo.score);
    assert.equal(row.measured_at, live.measured_at);

    const before = calls.n;
    const second = await worker.fetch(checkupGet("site=https://ornekklinik.com.tr/"), env);
    const saved = await second.json();
    assert.equal(calls.n, before, "the saved result needs no outbound request");
    assert.equal(saved.cached, true);
    assert.equal(saved.measured_at, live.measured_at);
    assert.equal(saved.score, live.score);
    assert.equal(saved.geo.score, live.geo.score);
    assert.deepEqual(saved.checks, live.checks);
  });
});

test("fresh=1 measures again even when a saved result exists", async () => {
  await withSite(async (calls) => {
    const env = makeEnv();
    env.DB.checkups.set("ornekklinik.com.tr", {
      host: "ornekklinik.com.tr", result_json: JSON.stringify({ host: "ornekklinik.com.tr", score: 1 }),
      site_score: 1, geo_score: 1, measured_at: new Date().toISOString(),
    });
    const res = await worker.fetch(checkupGet("site=ornekklinik.com.tr&fresh=1"), env);
    const data = await res.json();
    assert.ok(calls.n > 0);
    assert.equal(data.cached, false);
    assert.notEqual(data.score, 1);
    assert.equal(env.DB.checkups.get("ornekklinik.com.tr").site_score, data.score, "the new measurement replaces the old row");
  });
});

test("a saved result older than 14 days is measured again", async () => {
  await withSite(async (calls) => {
    const env = makeEnv();
    const old = new Date(Date.now() - 15 * 86400000).toISOString();
    env.DB.checkups.set("ornekklinik.com.tr", {
      host: "ornekklinik.com.tr", result_json: JSON.stringify({ host: "ornekklinik.com.tr", score: 1 }),
      site_score: 1, geo_score: 1, measured_at: old,
    });
    const data = await (await worker.fetch(checkupGet("site=ornekklinik.com.tr"), env)).json();
    assert.ok(calls.n > 0);
    assert.equal(data.cached, false);
    assert.ok(env.DB.checkups.get("ornekklinik.com.tr").measured_at > old);
  });
});

test("a checkup with a business name is neither read from nor written to the store", async () => {
  await withSite(async (calls) => {
    const env = makeEnv();
    env.DB.checkups.set("ornekklinik.com.tr", {
      host: "ornekklinik.com.tr", result_json: JSON.stringify({ host: "ornekklinik.com.tr", score: 1 }),
      site_score: 1, geo_score: 1, measured_at: new Date().toISOString(),
    });
    const data = await (await worker.fetch(checkupGet("site=ornekklinik.com.tr&name=Örnek%20Klinik"), env)).json();
    assert.ok(calls.n > 0, "a named checkup always runs live");
    assert.equal(data.cached, false);
    assert.equal(env.DB.checkups.get("ornekklinik.com.tr").site_score, 1, "the saved row is left as it was");
  });
});

test("an unreachable site is not saved, so the next open tries again", async () => {
  await withSite(async () => {
    const env = makeEnv();
    const res = await worker.fetch(checkupGet("site=ornekklinik.com.tr"), env);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.reachable, false);
    assert.equal(env.DB.checkups.size, 0);
  }, { reachable: false });
});

test("opening a saved result does not use up the live-test budget", async () => {
  await withSite(async () => {
    const env = makeEnv();
    await worker.fetch(checkupGet("site=ornekklinik.com.tr&fresh=1"), env);
    const liveCount = env.DB.rates.get("chk:5.5.5.5").submissions;
    for (let i = 0; i < 5; i += 1) await worker.fetch(checkupGet("site=ornekklinik.com.tr"), env);
    assert.equal(env.DB.rates.get("chk:5.5.5.5").submissions, liveCount);
    assert.equal(env.DB.rates.get("ckr:5.5.5.5").submissions, 5);
  });
});

test("past the saved-result read budget the request falls back to the live test", async () => {
  await withSite(async (calls) => {
    const env = makeEnv();
    await worker.fetch(checkupGet("site=ornekklinik.com.tr&fresh=1"), env);
    env.DB.rates.set("ckr:5.5.5.5", { ip: "ckr:5.5.5.5", window_started_at: Date.now(), submissions: 120, updated_at: Date.now() });
    const before = calls.n;
    const data = await (await worker.fetch(checkupGet("site=ornekklinik.com.tr"), env)).json();
    assert.ok(calls.n > before);
    assert.equal(data.cached, false);
  });
});

test("without the checkup_results table the checkup still works live", async () => {
  await withSite(async () => {
    const env = makeEnv();
    const realPrepare = env.DB.prepare.bind(env.DB);
    env.DB.prepare = (sql) => {
      if (sql.includes("checkup_results")) throw new Error("D1_ERROR: no such table: checkup_results");
      return realPrepare(sql);
    };
    const realWarn = console.warn;
    const warned = [];
    console.warn = (...a) => warned.push(a);
    try {
      const res = await worker.fetch(checkupGet("site=ornekklinik.com.tr"), env);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(typeof data.score, "number");
      assert.equal(data.cached, false);
      assert.equal(warned.length, 2, "both the read and the save are logged, neither breaks the answer");
    } finally {
      console.warn = realWarn;
    }
  });
});

test("cron deletes saved results older than 14 days and keeps the rest", async () => {
  const env = makeEnv();
  const now = Date.now();
  env.DB.checkups.set("eski.com", { host: "eski.com", result_json: "{}", site_score: 1, geo_score: 1, measured_at: new Date(now - 15 * 86400000).toISOString() });
  env.DB.checkups.set("yeni.com", { host: "yeni.com", result_json: "{}", site_score: 1, geo_score: 1, measured_at: new Date(now - 86400000).toISOString() });
  await worker.scheduled({}, env);
  assert.deepEqual([...env.DB.checkups.keys()], ["yeni.com"]);
});

test("cron still cleans the other tables when checkup_results does not exist yet", async () => {
  const env = makeEnv();
  const realPrepare = env.DB.prepare.bind(env.DB);
  env.DB.prepare = (sql) => {
    if (sql.includes("checkup_results")) throw new Error("D1_ERROR: no such table: checkup_results");
    return realPrepare(sql);
  };
  env.DB.leads.push({ id: "old", name: "x", reach: "a@b.com", project_type: "unsure", msg: "", ip: "1.1.1.1", user_agent: "", page: "", created_at: "2000-01-01T00:00:00.000Z" });
  const realWarn = console.warn;
  console.warn = () => {};
  try {
    await worker.scheduled({}, env);
  } finally {
    console.warn = realWarn;
  }
  assert.equal(env.DB.leads.length, 0);
});
