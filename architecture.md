# Spotify Offline Clone — Architecture

**Generated from:** `replica/recon.md` + `replica/features.csv`  
**Date:** 2026-12-02  
**Scope:** Personal-use local music player (iOS + Android) with Spotify-inspired offline UX

---

## 1. Stack Decisions

| Layer | Choice | Why |
|-------|--------|-----|
| **Mobile Framework** | **Expo (React Native) + TypeScript** | Single codebase iOS/Android, managed workflow, OTA updates, great audio libs (`expo-av`, `expo-audio`), FileSystem API, background tasks via `expo-task-manager` + `expo-background-fetch`, zero native config for v1 |
| **Local Database** | **WatermelonDB** (on SQLite via `expo-sqlite`) | Reactive, offline-first, lazy loading, performant for large lists (10k+ tracks), sync-ready if cloud later, TypeScript types from schema |
| **Audio Engine** | **expo-av** (AVPlayer / MediaPlayer) | Native iOS/Android playback, background audio, lock screen controls, speed control (podcasts), queue management, audio session handling |
| **File Storage** | **Expo FileSystem** (app sandbox: `FileSystem.documentDirectory`) | Local-only, no cloud, full control over copy/move/delete, progress callbacks for "download" simulation |
| **State Management** | **Zustand** (lightweight, no provider hell) | Simple global stores: `downloadStore`, `playerStore`, `settingsStore`, `libraryStore` |
| **Navigation** | **Expo Router (v4, file-based)** | Native stack/tabs, deep linking, type-safe routes, matches screen inventory (S01–S12) |
| **UI Components** | **NativeWind (Tailwind for RN)** + **Reanimated 3** | Design tokens from `replica-design`, 60fps animations (download ring, player expand), dark mode |
| **Background Tasks** | **expo-task-manager** + **expo-background-fetch** | License renewal check (30d), download completion, storage cleanup — runs headless |
| **Local Notifications** | **expo-notifications** | Download complete, license expiring soon, storage warning |
| **Build / Deploy** | **EAS Build** → TestFlight / Play Console Internal | Managed credentials, auto-updates via `expo-updates`, no Mac needed for Android, cloud builds |
| **Analytics (opt-in)** | **PostHog (self-hosted)** or none | Personal use → skip entirely. Zero tracking by default. |

**One-liner:** Expo + WatermelonDB + expo-av, fully local, no backend, no auth, no cloud.

---

## 2. Database Schema (SQLite via WatermelonDB)

```sql
-- ============================================================
-- WATERMELONDB SCHEMA (declarative, generates SQLite + TS types)
-- ============================================================

-- DOWNLOAD SETS: playlists, albums, podcast shows
CREATE TABLE download_sets (
  id TEXT PRIMARY KEY,                    -- UUID v4
  type TEXT NOT NULL CHECK (type IN ('playlist','album','show')),
  name TEXT NOT NULL,
  art_uri TEXT,                           -- local file:// or remote (cached)
  track_count INTEGER NOT NULL DEFAULT 0,
  downloaded_count INTEGER NOT NULL DEFAULT 0,
  total_size_bytes INTEGER NOT NULL DEFAULT 0,
  quality TEXT NOT NULL DEFAULT 'high' CHECK (quality IN ('normal','high','very_high')),
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle','downloading','completed','partial','error')),
  last_synced_at INTEGER,                 -- unix ms
  created_at INTEGER NOT NULL,            -- unix ms
  updated_at INTEGER NOT NULL             -- unix ms
);
CREATE INDEX idx_download_sets_type ON download_sets(type);
CREATE INDEX idx_download_sets_status ON download_sets(status);
CREATE INDEX idx_download_sets_updated ON download_sets(updated_at DESC);

-- TRACKS: music tracks + podcast episodes (unified)
CREATE TABLE tracks (
  id TEXT PRIMARY KEY,                    -- UUID v4
  download_set_id TEXT NOT NULL REFERENCES download_sets(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,              -- order in set
  title TEXT NOT NULL,
  artist TEXT,                            -- null for podcast episodes
  album TEXT,                             -- show name for podcasts
  duration_ms INTEGER NOT NULL,
  art_uri TEXT,
  file_path TEXT,                         -- local file:// when downloaded
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','downloading','downloaded','failed')),
  error_code TEXT,                        -- 'storage_full' | 'network' | 'corrupt' | 'license'
  quality TEXT NOT NULL DEFAULT 'high' CHECK (quality IN ('normal','high','very_high')),
  -- Podcast-specific
  episode_number INTEGER,
  release_date INTEGER,                   -- unix ms
  played_position_ms INTEGER NOT NULL DEFAULT 0,
  is_played INTEGER NOT NULL DEFAULT 0,   -- boolean 0/1
  chapters_json TEXT,                     -- JSON string
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_tracks_set ON tracks(download_set_id, position);
CREATE INDEX idx_tracks_status ON tracks(status);
CREATE INDEX idx_tracks_played ON tracks(is_played, played_position_ms);
CREATE INDEX idx_tracks_file ON tracks(file_path) WHERE file_path IS NOT NULL;

-- DOWNLOAD SETTINGS (single row, key-value)
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
-- Keys:
-- 'download_quality'        -> 'normal'|'high'|'very_high'
-- 'wifi_only'               -> 'true'|'false'
-- 'cache_limit_mb'          -> integer (null = unlimited)
-- 'auto_remove_played'      -> 'true'|'false' (podcasts)
-- 'last_license_check'      -> unix ms
-- 'license_expires_at'      -> unix ms
-- 'device_id'               -> UUID (stable per install)

-- LICENSE STATE (simulates Spotify's 30-day offline license)
CREATE TABLE license_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),  -- singleton
  last_verified_at INTEGER NOT NULL,      -- unix ms
  expires_at INTEGER NOT NULL,            -- unix ms (last_verified + 30 days)
  device_id TEXT NOT NULL,
  account_id TEXT,                        -- optional, for display only
  status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','expiring','expired')),
  updated_at INTEGER NOT NULL
);

-- STORAGE SNAPSHOTS (history for breakdown chart)
CREATE TABLE storage_snapshots (
  id TEXT PRIMARY KEY,                    -- UUID
  timestamp INTEGER NOT NULL,             -- unix ms
  downloads_bytes INTEGER NOT NULL,
  cache_bytes INTEGER NOT NULL,
  other_bytes INTEGER NOT NULL,
  free_bytes INTEGER NOT NULL
);
CREATE INDEX idx_storage_snapshots_time ON storage_snapshots(timestamp DESC);

-- PLAY QUEUE (ephemeral, rebuilt on launch)
CREATE TABLE play_queue (
  id TEXT PRIMARY KEY,                    -- UUID
  track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'offline', -- 'offline' | 'manual'
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_play_queue_pos ON play_queue(position);
```

**WatermelonDB Models** (`replica/models/`):
- `DownloadSetModel` — `download_sets`
- `TrackModel` — `tracks`
- `SettingsModel` — `settings`
- `LicenseStateModel` — `license_state`
- `StorageSnapshotModel` — `storage_snapshots`
- `PlayQueueModel` — `play_queue`

---

## 3. API / Actions (Local-First, No Network)

Since there's **no server**, "API" = **Repository layer** (WatermelonDB collections + custom actions).

| Action | Input | Output | Flow | Screen(s) |
|--------|-------|--------|------|-----------|
| **Library** | | | | |
| `importMedia(files: FileSystemAsset[])` | picked files (audio + optional art) | `DownloadSet[]` created | F01 | S01, S03 |
| `getLibrary(filters?)` | `{type?, query?, status?}` | `DownloadSet[]` | F01, F07 | S01, S02 |
| `searchLibrary(query)` | string | `Track[]` + `DownloadSet[]` | F07 | S02 |
| **Downloads** | | | | |
| `startDownload(setId)` | `setId` | `void` (updates status → downloading) | F01 | S03, S04 |
| `cancelDownload(setId)` | `setId` | `void` | F01 | S04 |
| `retryFailed(setId)` | `setId` | `void` | F01 | S03, S10 |
| `removeDownload(setId)` | `setId` | `void` (deletes files + DB) | F03 | S03, S08 |
| `removeAllDownloads()` | — | `void` | F03 | S07, S08 |
| `getDownloadProgress(setId)` | `setId` | `{total, completed, currentTrack}` | F01 | S04 |
| **Playback** | | | | |
| `playTrack(trackId, queueContext?)` | `trackId`, optional `DownloadSet` | `void` (loads audio) | F02, F06 | S05 |
| `getPlayerState()` | — | `{track, position, duration, speed, queue, repeat, shuffle}` | F02, F06 | S05, S06 |
| `setPlaybackSpeed(speed)` | `0.5–3.5` | `void` | F06 | S05, S12 |
| `setSleepTimer(ms)` | milliseconds | `void` | F06 | S05, S12 |
| `reorderQueue(from, to)` | indices | `void` | F02 | S06 |
| **Settings** | | | | |
| `getSettings()` | — | `Settings` | F04 | S07 |
| `updateSetting(key, value)` | key, value | `void` | F04 | S07 |
| `getStorageBreakdown()` | — | `{downloads, cache, other, free, bySet[]}` | F03 | S08 |
| **System / License** | | | | |
| `checkLicense()` | — | `{valid, expiresAt, daysLeft}` | F05 | S11 (launch) |
| `renewLicense()` | — | `{valid, expiresAt}` | F05 | S11 |
| `scheduleBackgroundTasks()` | — | `void` | F05 | App init |

---

## 4. Background Jobs (expo-task-manager)

| Job | Trigger | Action |
|-----|---------|--------|
| `license-renewal` | `BackgroundFetch` (min 15min) + App launch | If offline > 25 days → notify; if > 30 days → block playback, show S11 |
| `download-completion` | TaskManager (when copy finishes) | Update `Track.status = 'downloaded'`, `DownloadSet.downloaded_count++`, notify |
| `storage-cleanup` | Daily + on `cache_limit_mb` exceeded | If `auto_remove_played` + podcast played → delete file + update DB |
| `storage-snapshot` | Daily | Insert row in `storage_snapshots` for S08 chart |

---

## 5. The Parts That Bite (Risks)

| Risk | Mitigation |
|------|------------|
| **Audio background playback** | `expo-av` + `UIBackgroundModes: audio` (iOS) / `foregroundServiceType: mediaPlayback` (Android). Configure `AudioSession` category `.playback` + `mixWithOthers: false`. Test lock screen controls, Bluetooth, CarPlay/Android Auto. |
| **Large library performance (10k+ tracks)** | WatermelonDB lazy loading + `sync` primitive. Index on `download_set_id, position`. Virtualized `FlatList` (FlashList) for S02/S03. |
| **FileSystem sandbox limits** | iOS: `FileSystem.documentDirectory` persists across updates. Android: `FileSystem.documentDirectory` = app-specific (survives updates). Use `FileSystem.getInfoAsync` before copy. |
| **30-day license simulation** | Store `last_verified_at` + `expires_at` in `license_state`. On app launch: if `Date.now() > expires_at` → `status = 'expired'`, block playback, show S11. "Renew" = user opens app online → update timestamps. |
| **Storage pressure** | `FileSystem.getFreeDiskStorageAsync()` before "download". Respect `cache_limit_mb`. Show S10 (storage full) with actionable CTA. |
| **Cross-platform parity** | Test on both iOS Simulator + Android Emulator every PR. Use `Platform.select` for native differences (notification channels, background audio config). |
| **No iCloud/Drive backup by default** | User's music files are in app sandbox. Document: "Export library" feature (zip + share) for backup. |
| **Audio format support** | `expo-av` supports MP3, M4A, AAC, WAV, FLAC (iOS 11+ / Android 5+). Test FLAC on both. |
| **Podcast chapters / speed** | `expo-av` supports `rate` (0.5–2.0 natively, up to 3.5 via `setRate`). Chapters: parse ID3/MP4 chapters → store in `tracks.chapters_json` → render in S05/S12. |

---

## 6. Build Order (Vertical Slices)

### Milestone 0 — Foundation (Week 1)
- Expo init + TypeScript + NativeWind + WatermelonDB setup
- Schema migrations + models
- Navigation scaffold (tabs: Library, Downloads, Settings)
- Settings store + persistence (AsyncStorage backup for `settings` table)
- **Deliverable:** App launches, tabs work, DB ready

### Milestone 1 — Core Loop: Import → "Download" → Play (Week 2)
- **S01 Library** — document picker (`expo-document-picker`), import audio files → create `DownloadSet` + `Track` rows, copy files to sandbox
- **S03 Detail** — show set, "Download" toggle (simulated: copy to `downloads/` subdir, update status)
- **S04 Progress** — progress ring per track (animated with Reanimated)
- **S05 Player** — `expo-av` full player: play/pause, scrubber, next/prev, queue, lock screen controls
- **S06 Queue** — drag reorder (FlashList + Reanimated), clear
- **F01, F02** working end-to-end
- **Deliverable:** Pick MP3s → "download" → play offline with full controls

### Milestone 2 — Downloads Hub + Management (Week 3)
- **S02 Downloads Hub** — filter chips (Playlists/Albums/Podcasts), search, sort
- **S07 Settings** — quality picker, Wi-Fi only, cache limit, remove all
- **S08 Storage** — breakdown chart (React Native Gifted Charts or custom SVG), per-item remove
- **S09 Empty**, **S10 Error** states
- **F03, F04, F07** complete
- **Deliverable:** Full download management UI

### Milestone 3 — Podcast Features + License (Week 4)
- **S12 Podcast Episode Detail** — episode metadata, played position, chapters
- **S05 Player** — speed selector (0.5–3.5x), sleep timer presets
- **S11 License Renewal** — background fetch job, launch check, 30-day expiry UI
- **F05, F06** complete
- **Deliverable:** Podcast parity + license gate

### Milestone 4 — Polish & Personal Use Hardening (Week 5)
- Dark mode + design tokens (from `/replica-design`)
- Animations: player expand/collapse, download ring, tab transitions
- Export/Import library (zip + JSON manifest) for backup
- EAS Build profiles → TestFlight + Play Internal
- **Deliverable:** Daily-driver ready

---

## 7. Summary

| Metric | Value |
|--------|-------|
| **Stack** | Expo (React Native) + WatermelonDB + expo-av + NativeWind |
| **Tables** | 6 (`download_sets`, `tracks`, `settings`, `license_state`, `storage_snapshots`, `play_queue`) |
| **Actions** | 18 repository methods |
| **Background Jobs** | 4 |
| **Riskiest Parts** | 1) Background audio + lock screen controls parity, 2) 30-day license simulation + background fetch reliability, 3) Large library performance (virtualization + WatermelonDB sync) |
| **Next Step** | `/replica-design` — design tokens (colors, type, spacing), component specs for the 10 reusable components |

---

## 8. File Outputs

- `replica/architecture.md` ← this file
- `replica/schema.sql` ← SQL above (for reference / manual migration)
- `replica/models/` ← WatermelonDB model definitions (next: create in code)