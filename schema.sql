-- ============================================================
-- SPOTIFY OFFLINE CLONE — SQLITE SCHEMA (Reference)
-- Generated from replica/architecture.md
-- Use WatermelonDB migrations in code; this is for review only.
-- ============================================================

-- DOWNLOAD SETS: playlists, albums, podcast shows
CREATE TABLE download_sets (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('playlist','album','show')),
  name TEXT NOT NULL,
  art_uri TEXT,
  track_count INTEGER NOT NULL DEFAULT 0,
  downloaded_count INTEGER NOT NULL DEFAULT 0,
  total_size_bytes INTEGER NOT NULL DEFAULT 0,
  quality TEXT NOT NULL DEFAULT 'high' CHECK (quality IN ('normal','high','very_high')),
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle','downloading','completed','partial','error')),
  last_synced_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_download_sets_type ON download_sets(type);
CREATE INDEX idx_download_sets_status ON download_sets(status);
CREATE INDEX idx_download_sets_updated ON download_sets(updated_at DESC);

-- TRACKS: music tracks + podcast episodes (unified)
CREATE TABLE tracks (
  id TEXT PRIMARY KEY,
  download_set_id TEXT NOT NULL REFERENCES download_sets(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  artist TEXT,
  album TEXT,
  duration_ms INTEGER NOT NULL,
  art_uri TEXT,
  file_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','downloading','downloaded','failed')),
  error_code TEXT,
  quality TEXT NOT NULL DEFAULT 'high' CHECK (quality IN ('normal','high','very_high')),
  episode_number INTEGER,
  release_date INTEGER,
  played_position_ms INTEGER NOT NULL DEFAULT 0,
  is_played INTEGER NOT NULL DEFAULT 0,
  chapters_json TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_tracks_set ON tracks(download_set_id, position);
CREATE INDEX idx_tracks_status ON tracks(status);
CREATE INDEX idx_tracks_played ON tracks(is_played, played_position_ms);
CREATE INDEX idx_tracks_file ON tracks(file_path) WHERE file_path IS NOT NULL;

-- SETTINGS (single row per key)
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- LICENSE STATE (singleton, simulates Spotify 30-day offline license)
CREATE TABLE license_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_verified_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  device_id TEXT NOT NULL,
  account_id TEXT,
  status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','expiring','expired')),
  updated_at INTEGER NOT NULL
);

-- STORAGE SNAPSHOTS (history for breakdown chart)
CREATE TABLE storage_snapshots (
  id TEXT PRIMARY KEY,
  timestamp INTEGER NOT NULL,
  downloads_bytes INTEGER NOT NULL,
  cache_bytes INTEGER NOT NULL,
  other_bytes INTEGER NOT NULL,
  free_bytes INTEGER NOT NULL
);
CREATE INDEX idx_storage_snapshots_time ON storage_snapshots(timestamp DESC);

-- PLAY QUEUE (ephemeral, rebuilt on launch)
CREATE TABLE play_queue (
  id TEXT PRIMARY KEY,
  track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'offline',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_play_queue_pos ON play_queue(position);

-- ============================================================
-- INITIAL DATA (run once on first launch)
-- ============================================================

INSERT INTO settings (key, value, updated_at) VALUES
  ('download_quality', 'high', strftime('%s','now') * 1000),
  ('wifi_only', 'true', strftime('%s','now') * 1000),
  ('cache_limit_mb', '', strftime('%s','now') * 1000),
  ('auto_remove_played', 'false', strftime('%s','now') * 1000),
  ('last_license_check', '', strftime('%s','now') * 1000),
  ('license_expires_at', '', strftime('%s','now') * 1000),
  ('device_id', lower(hex(randomblob(16))), strftime('%s','now') * 1000);

INSERT INTO license_state (id, last_verified_at, expires_at, device_id, status, updated_at) VALUES
  (1, strftime('%s','now') * 1000, (strftime('%s','now') + 2592000) * 1000, (SELECT value FROM settings WHERE key = 'device_id'), 'valid', strftime('%s','now') * 1000);