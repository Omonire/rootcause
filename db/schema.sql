-- Rootcause schema for Neon Postgres.
-- The API creates this table on first use, and this file keeps the schema
-- visible for reviewers and for manual setup in the Neon console.

CREATE TABLE IF NOT EXISTS diagnostic_results (
  id UUID PRIMARY KEY,
  topic_id TEXT NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS diagnostic_results_topic_idx ON diagnostic_results (topic_id, created_at DESC);
