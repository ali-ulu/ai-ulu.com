-- D1 schema for ai-ulu.com contact leads.
-- Apply once:
--   npx wrangler d1 execute ai-ulu-leads --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS leads (
  id                  TEXT PRIMARY KEY,
  name                TEXT NOT NULL,
  reach               TEXT NOT NULL,
  project_type        TEXT NOT NULL DEFAULT 'unsure',
  service             TEXT NOT NULL DEFAULT '',
  budget              TEXT NOT NULL DEFAULT '',
  msg                 TEXT NOT NULL DEFAULT '',
  scope_summary       TEXT NOT NULL DEFAULT '',
  answers_json        TEXT NOT NULL DEFAULT '',
  utm_source          TEXT NOT NULL DEFAULT '',
  utm_medium          TEXT NOT NULL DEFAULT '',
  utm_campaign        TEXT NOT NULL DEFAULT '',
  utm_term            TEXT NOT NULL DEFAULT '',
  utm_content         TEXT NOT NULL DEFAULT '',
  checkup_json        TEXT NOT NULL DEFAULT '',
  ip                  TEXT NOT NULL,
  user_agent          TEXT NOT NULL DEFAULT '',
  page                TEXT NOT NULL DEFAULT '',
  notification_status TEXT NOT NULL DEFAULT 'pending',
  created_at          TEXT NOT NULL
);

-- Existing databases predate budget/utm_*. CREATE TABLE IF NOT EXISTS will not
-- add them, so run these once against an already-created database:
--   ALTER TABLE leads ADD COLUMN budget TEXT NOT NULL DEFAULT '';
--   ALTER TABLE leads ADD COLUMN utm_source TEXT NOT NULL DEFAULT '';
--   ALTER TABLE leads ADD COLUMN utm_campaign TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_leads_created_at
  ON leads(created_at DESC);

-- One row per IP; the Worker uses an atomic UPSERT so concurrent
-- submissions cannot bypass the per-IP window counter.
CREATE TABLE IF NOT EXISTS rate_limits (
  ip                TEXT PRIMARY KEY,
  window_started_at INTEGER NOT NULL,
  submissions       INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_updated_at
  ON rate_limits(updated_at);

-- Page views. No cookie and no identifier: a row is (day, path, referrer host,
-- country). That is enough to answer "how many people come and where from"
-- without tracking anyone across requests.
CREATE TABLE IF NOT EXISTS hits (
  day           TEXT NOT NULL,
  path          TEXT NOT NULL,
  referrer_host TEXT NOT NULL DEFAULT '',
  country       TEXT NOT NULL DEFAULT '',
  views         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, referrer_host, country)
);

CREATE INDEX IF NOT EXISTS idx_hits_day
  ON hits(day DESC);

-- AI crawler hits. The page-view beacon above only fires in a browser, so a
-- crawler leaves no trace unless the Worker records the request itself. One row
-- per (day, bot, path); no IP and no identifier. The bot name is what the
-- User-Agent claimed — Cloudflare's verified-bot signal or the crawler's
-- published IP ranges are what prove it.
CREATE TABLE IF NOT EXISTS bot_hits (
  day   TEXT NOT NULL,
  bot   TEXT NOT NULL,
  path  TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, bot, path)
);

CREATE INDEX IF NOT EXISTS idx_bot_hits_day
  ON bot_hits(day DESC);

-- Anonymous aggregate funnel counters (no cookie, no IP, no user identifier,
-- no step answers). One row per (day, event, path, meta).
CREATE TABLE IF NOT EXISTS events (
  day   TEXT NOT NULL,
  event TEXT NOT NULL,
  path  TEXT NOT NULL,
  meta  TEXT NOT NULL DEFAULT '',
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, path, meta)
);

CREATE INDEX IF NOT EXISTS idx_events_day
  ON events(day DESC);

-- Saved /checkup results (see migrations/0003_checkup_results.sql). One row
-- per host, business site data only, deleted after 14 days by the cron.
CREATE TABLE IF NOT EXISTS checkup_results (
  host        TEXT PRIMARY KEY,
  result_json TEXT NOT NULL,
  site_score  INTEGER,
  geo_score   INTEGER,
  measured_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_checkup_results_measured_at
  ON checkup_results(measured_at);
