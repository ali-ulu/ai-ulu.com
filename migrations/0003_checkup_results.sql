-- Saved /checkup results, so a shared /checkup/?site= link opens at once instead
-- of running the test again. One row per host; a new measurement replaces it.
-- Business site data only: the visitor's IP, the business name and Google Maps
-- data are never stored here. Rows older than 14 days are deleted by the cron.
-- Run once on the existing D1 database:
--   npx wrangler d1 execute ai-ulu-leads --remote --file=migrations/0003_checkup_results.sql

CREATE TABLE IF NOT EXISTS checkup_results (
  host        TEXT PRIMARY KEY,
  result_json TEXT NOT NULL,
  site_score  INTEGER,
  geo_score   INTEGER,
  measured_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_checkup_results_measured_at
  ON checkup_results(measured_at);
