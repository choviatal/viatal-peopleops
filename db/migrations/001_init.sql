-- People Ops v0.11: testers, runs, sign-in limits. Safe to run more than once.
CREATE TABLE IF NOT EXISTS po_testers (
  id          uuid PRIMARY KEY,
  code        char(6) NOT NULL UNIQUE,
  note        text NOT NULL DEFAULT '',
  modes       text[] NOT NULL DEFAULT ARRAY['q'],
  assess_min  int NOT NULL DEFAULT 20,
  name        text,
  claimed_at  timestamptz,
  active      boolean NOT NULL DEFAULT true,
  allow_new   boolean NOT NULL DEFAULT false,
  device_id   text,
  device_seen timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
-- every code ever issued, so a code is never issued twice (even after its tester is deleted)
CREATE TABLE IF NOT EXISTS po_codes (code char(6) PRIMARY KEY, issued_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS po_runs (
  id          uuid PRIMARY KEY,
  tester_id   uuid NOT NULL REFERENCES po_testers(id) ON DELETE CASCADE,
  n           int NOT NULL,
  mode        text NOT NULL,
  assess_min  int NOT NULL DEFAULT 20,
  status      text NOT NULL DEFAULT 'playing',
  rev         int NOT NULL DEFAULT 0,
  state       text,
  summary     jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at  timestamptz NOT NULL DEFAULT now(),
  saved_at    timestamptz,
  finished_at timestamptz,
  UNIQUE (tester_id, n)
);
CREATE INDEX IF NOT EXISTS po_runs_tester ON po_runs (tester_id);
CREATE TABLE IF NOT EXISTS po_attempts (
  id   bigserial PRIMARY KEY,
  kind text NOT NULL,
  ip   text NOT NULL,
  at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS po_attempts_k ON po_attempts (kind, ip, at);
CREATE TABLE IF NOT EXISTS po_migrations (name text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now());
