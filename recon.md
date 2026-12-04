# Spotify — Recon Map: Offline/Download Slice (iOS + Android)

**App:** Spotify  
**Platforms:** iOS, Android  
**Slice:** Download management + offline playback only  
**Audience:** Personal use (not for sale)  
**Date:** 2026-12-02  
**Source:** Public help center, App Store screenshots, user account walkthrough, general UX patterns

---

## 1. Sources Table

| Source | URL / Reference | What it gives |
|--------|-----------------|---------------|
| Spotify Help — "Listen offline" | https://support.spotify.com/listen-offline/ | Feature list, limits, steps, troubleshooting |
| Spotify Help — "Manage downloads" | https://support.spotify.com/manage-downloads/ | Cache settings, remove downloads, storage |
| App Store (iOS) screenshots | App Store listing | Visual reference for S01–S12 |
| Google Play (Android) screenshots | Play Store listing | Visual reference for S01–S12 |
| User's own account (walkthrough) | — | Real states: empty, downloading, downloaded, error, syncing |
| Changelog / Blog | https://newsroom.spotify.com/ | Recent changes to offline (e.g., "Downloads" tab rename) |

---

## 2. Screen Inventory (S01–S12)

| ID | Screen | Route / Trigger | Purpose | Key Components | States Seen |
|----|--------|-----------------|---------|----------------|-------------|
| S01 | **Home / Your Library** | Bottom nav → Library | Entry point to downloads | Bottom nav, Library header, "Downloads" filter chip | Default, empty (no downloads) |
| S02 | **Downloads Hub** | Library → filter "Downloads" | List all downloaded content | Sectioned list (Playlists, Albums, Podcasts), search, sort, filter chips | Empty, loaded, loading, error |
| S03 | **Playlist/Album Detail (with download)** | Tap item in S02 or search | View content + download toggle | Header (art, title, meta), track list, **Download toggle**, overflow menu | Not downloaded, downloading, downloaded, error |
| S04 | **Download Progress Overlay** | Tap download toggle on S03 | Show progress per track | Modal/sheet, progress bars per track, cancel button, track status icons | Downloading (per track), paused, completed, failed |
| S05 | **Offline Player (Now Playing)** | Play from S02/S03 | Playback controls offline | Mini-player → full player, art, title, artist, **play/pause, next/prev, scrubber, speed (podcasts), queue, repeat, shuffle**, lyrics (cached) | Playing, paused, buffering (local), end of queue |
| S06 | **Queue (Offline)** | From S05 → queue icon | View/edit play queue | List with drag reorder, remove, "Clear queue", source badge (offline) | Empty, populated |
| S07 | **Downloads Settings** | Profile → Settings → Storage / Downloads | Configure download behavior | **Download quality** (Normal/High/Very High), **Download on Wi-Fi only**, **Cache limit** (auto-clear), **Remove all downloads** button | Default, customized |
| S08 | **Storage Breakdown** | S07 → "View storage details" | Show space used by downloads | Bar chart: Downloads / Cache / Other, list by playlist/album with size, "Remove" per item | Loaded, calculating |
| S09 | **Empty State — No Downloads** | S02 when empty | Onboard / guide user | Illustration, "Start downloading", CTA to browse, link to help | First launch, after "Remove all" |
| S10 | **Error State — Download Failed** | S04 / S03 when track fails | Show retry / diagnose | Inline banner or toast: "Download failed", **Retry**, "Go to settings", error code (optional) | Network error, storage full, DRM error, license expired |
| S11 | **Sync / License Renewal** | App open after 30d offline | Background license check | Spinner overlay "Refreshing licenses", progress, can dismiss | Checking, success, failed (needs online) |
| S12 | **Podcast Episode Detail (Offline)** | S02 → Podcasts section | Episode-specific controls | Episode art, title, show, **download toggle**, played marker, speed, sleep timer, chapters | Not downloaded, downloaded, partially played |

---

## 3. User Flows (F01–F07)

| ID | Flow | Screens | Happy Path Clicks | Edge Cases |
|----|------|---------|-------------------|------------|
| F01 | **Download a playlist/album** | S01 → S02 → S03 → toggle → S04 → done | 4 taps | No Wi-Fi (if setting on), storage full, one track fails, app backgrounded |
| F02 | **Play downloaded content offline** | S01 → S02 → S03 → play → S05 | 4 taps | Airplane mode, license expired (30d), corrupted file, queue end |
| F03 | **Manage storage / remove downloads** | S01 → S07 → S08 → remove item | 4 taps | Remove all, partial remove, recalc space |
| F04 | **Change download quality** | S01 → S07 → quality picker → confirm | 3 taps | Re-downnect existing at new quality? (Spotify: no, only new) |
| F05 | **Background license renewal** | App launch (offline >30d) → S11 → online → success | 0 (auto) | No internet for weeks, account expired, region change |
| F06 | **Podcast offline: speed + sleep timer** | S02 → S12 → play → S05 → speed/timer | 5 taps | Episode not fully downloaded, chapters navigation |
| F07 | **Search within downloads** | S02 → search → filter results → play | 3 taps | No results, typo, only show downloaded |

---

## 4. Components (Reusable UI Parts)

| Component | Variants | States | Used In |
|-----------|----------|--------|---------|
| **Download Toggle** | Playlist, Album, Episode | Idle, Downloading (progress ring), Downloaded (check), Error (exclamation) | S03, S12 |
| **Progress Bar/Ring** | Per-track, aggregate | Indeterminate, determinate (0–100%), paused, error | S04, S11 |
| **Track Row** | Music, Podcast | Default, playing (green bar), downloaded (icon), queued, explicit | S03, S05, S06, S12 |
| **Empty State** | Illustration + CTA | First use, after clear, search no results | S09, S02 (search) |
| **Error Banner/Toast** | Inline, snackbar, modal | Retry action, dismiss, learn more | S10, S04, S11 |
| **Quality Picker** | Radio group (Normal/High/Very High) | Selected, disabled (if offline) | S07 |
| **Storage Bar Chart** | Stacked horizontal | Loading, loaded, warning (>90%) | S08 |
| **Offline Badge** | Pill, icon-only | Green (fully offline), yellow (partial) | S02, S03, S05, S06 |
| **Speed Selector** | 0.5x–3.5x stepper | Active value highlighted | S05, S12 (podcasts) |
| **Sleep Timer** | Presets (15/30/45/60/end of episode) + custom | Active countdown, cancelled | S05, S12 |

---

## 5. Inferred Data Model

| Entity | Fields | Evidence | Confidence |
|--------|--------|----------|------------|
| **DownloadSet** (playlist/album/show) | `id`, `type` (playlist\|album\|show), `name`, `art_url`, `track_count`, `downloaded_count`, `total_size_bytes`, `quality`, `status` (idle\|downloading\|completed\|partial\|error), `last_synced_at` | S02 list, S03 detail, S08 breakdown | High |
| **Track** | `id`, `download_set_id`, `position`, `title`, `artist`, `duration_ms`, `art_url`, `file_path` (local), `status` (pending\|downloading\|downloaded\|failed), `error_code`, `quality` | S04 progress, S05 player, S06 queue | High |
| **PodcastEpisode** (extends Track) | `show_id`, `episode_number`, `release_date`, `played_position_ms`, `is_played`, `chapters` (json), `sleep_timer_end_at` | S12 detail, S05 speed/timer | High |
| **DownloadSettings** | `quality` (normal\|high\|very_high), `wifi_only` (bool), `cache_limit_mb` (int|null), `auto_remove_watched` (bool, podcasts) | S07 settings | High |
| **LicenseState** | `last_verified_at`, `expires_at`, `device_id`, `account_id`, `status` (valid\|expiring\|expired) | S11 sync, help center "30 days" | High |
| **StorageSnapshot** | `timestamp`, `downloads_bytes`, `cache_bytes`, `other_bytes`, `free_bytes` | S08 breakdown | Medium |

---

## 6. Feature Matrix (`replica/features.csv`)

```csv
feature,area,priority,original,clone,notes
"Download playlist/album",download,must,yes,yes,"Core loop"
"Download podcast episode",download,must,yes,yes,"Per-episode toggle"
"Download toggle with progress",download,must,yes,yes,"Ring + per-track"
"Offline playback (music)",playback,must,yes,yes,"Local file player"
"Offline playback (podcasts)",playback,must,yes,yes,"Speed, sleep timer, chapters"
"Queue management offline",playback,should,yes,yes,"Drag reorder, clear"
"Lyrics (cached)",playback,could,yes,no,"Requires licensed lyrics — skip"
"Downloads hub (filter/sort)",library,must,yes,yes,"By type, recently added"
"Search within downloads",library,should,yes,yes,"Client-side filter"
"Download quality picker",settings,must,yes,yes,"3 tiers"
"Wi-Fi only toggle",settings,must,yes,yes,"Respect on metered"
"Storage breakdown view",settings,should,yes,yes,"Chart + per-item remove"
"Remove all downloads",settings,must,yes,yes,"One tap + confirm"
"Auto cache limit",settings,could,yes,no,"Complex — skip v1"
"License renewal (30d)",system,must,yes,yes,"Background check on launch"
"Download error handling",system,must,yes,yes,"Retry, codes, storage full"
"Background download completion",system,should,yes,no,"OS background task — platform specific"
"Smart downloads (auto-download liked)",download,could,yes,no,"Spotify Premium feature — skip"
"Canvas/Video playback offline",playback,could,yes,no,"Heavy — skip"
"Cross-device sync status",system,could,yes,no,"Requires account/cloud — skip"
```

---

## 7. What Cannot Be Cloned (Out of Scope)

| Item | Reason |
|------|--------|
| **Music catalog / streaming** | Licensed content, DRM, proprietary APIs |
| **Spotify account authentication** | ToS forbids using account to build competitor |
| **Private APIs (download endpoints, license keys)** | Not public, reverse-engineering prohibited |
| **Recommendation algorithms (Discover Weekly, Daily Mix)** | Proprietary, server-side |
| **Social features (Blend, Friend Activity, Follow)** | Requires Spotify network/users |
| **Spotify Connect / Cast** | Proprietary protocol |
| **Lyrics (synced)** | Licensed from Musixmatch/others |
| **Canvas (looping videos)** | Proprietary format + licensed content |
| **Ad-supported tier logic** | Business logic, not a feature |
| **Family/Duo plan management** | Account/billing, not offline UX |

---

## 8. Size Estimate

| Metric | Count |
|--------|-------|
| Screens | 12 |
| Flows | 7 |
| Entities | 6 |
| Components | 10 |
| Hard parts | **Local file playback (audio engine), Background license renewal (30d), Storage management, Cross-platform (iOS/Android) parity** |

**Size: M (a few weeks)** for a personal-use local music player with Spotify-inspired offline UX.  
**Not XL** because: no streaming, no auth, no catalog, no server, no recommendations.

---

## 9. Five-Line Summary

- **Core loop:** Browse local files → mark for "download" (copy to app sandbox) → play offline with full player controls.
- **12 screens, 7 flows, 6 entities, 10 reusable components.**
- **Three hardest parts:** (1) Cross-platform audio engine with background playback, (2) 30-day license renewal simulation (local timestamp check), (3) Storage UI with accurate size calc + per-item removal.
- **Out of scope:** All Spotify-owned content, streaming, auth, recommendations, social, lyrics, Connect.
- **Next step:** `/replica-architect` — pick stack (React Native/Expo? Flutter? Native Swift+Kotlin?), local DB (SQLite/Realm), audio player library, background task strategy.