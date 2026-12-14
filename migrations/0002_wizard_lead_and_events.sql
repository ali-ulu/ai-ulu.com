-- Backward-compatible migration for the 6-step quote wizard leads and anonymous
-- funnel event counters. Run once on existing D1 databases:
--   npx wrangler d1 execute ai-ulu-leads --remote --file=migrations/0002_wizard_lead_and_events.sql

ALTER TABLE leads ADD COLUMN service TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN answers_json TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN scope_summary TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN utm_medium TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN utm_term TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN utm_content TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN checkup_json TEXT NOT NULL DEFAULT '';

-- Anonymous aggregate funnel counters (no cookie, no IP, no user identifier,
-- no free-text answers). Retained on the same schedule as page-view hits.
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
