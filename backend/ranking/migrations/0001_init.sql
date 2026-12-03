PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  consent INTEGER NOT NULL DEFAULT 0,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS progress_snapshots (
  participant_id TEXT PRIMARY KEY REFERENCES participants(id) ON DELETE CASCADE,
  workouts INTEGER NOT NULL DEFAULT 0,
  planned_workouts INTEGER NOT NULL DEFAULT 0,
  completed_controls INTEGER NOT NULL DEFAULT 0,
  step_days INTEGER NOT NULL DEFAULT 0,
  strength_score REAL NOT NULL DEFAULT 0,
  measure_review_score REAL NOT NULL DEFAULT 0,
  compliance_score REAL NOT NULL DEFAULT 0,
  total_score REAL NOT NULL DEFAULT 0,
  eligible INTEGER NOT NULL DEFAULT 0,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS leaderboard_daily (
  group_id TEXT NOT NULL,
  participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL,
  score REAL NOT NULL,
  eligible INTEGER NOT NULL,
  snapshot_date TEXT NOT NULL,
  PRIMARY KEY(group_id, participant_id, snapshot_date)
);
CREATE INDEX IF NOT EXISTS idx_participants_group ON participants(group_id);
CREATE INDEX IF NOT EXISTS idx_daily_group_date ON leaderboard_daily(group_id, snapshot_date, rank);
