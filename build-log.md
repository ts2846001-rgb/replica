# Build Log — Spotify Offline Clone

**Started:** 2026-12-02  
**Scope:** Personal-use local music player (iOS + Android) with Spotify-inspired offline UX

---

## 2026-12-02 — Foundation & Core Screens

### Screens Built

| Screen | ID | Status | Notes |
|--------|-----|--------|-------|
| Library (Home) | S01 | ✅ Done | Import flow, list with avatars, filter/search skeleton |
| Downloads Hub | S02 | ✅ Done | Grouped by type, search, filter chips, sort options |
| Library Detail | S03 | ✅ Done | Artwork, track list, download toggle, progress, options sheets |
| Download Progress | S04 | ⏳ Partial | Progress ring/bar components ready, needs overlay integration |
| Player (Mini + Full) | S05 | ✅ Done | Full playback controls, queue, speed, sleep timer, repeat/shuffle |
| Queue | S06 | ✅ Done | Integrated in FullPlayer sheet, drag reorder TODO |
| Downloads Settings | S07 | ✅ Done | Quality picker, Wi-Fi only, auto-remove, cache limit |
| Storage Breakdown | S08 | ✅ Done | Visual bar, legend, by-set list, remove all |
| Empty States | S09 | ✅ Done | First launch, search empty, offline empty variants |
| Error States | S10 | ⏳ Partial | ErrorBanner/Toast components ready, needs integration |
| License Sync | S11 | ⏳ Partial | LicenseState model + background task, needs UI integration |
| Podcast Episode | S12 | ⏳ Partial | Track model supports episodes, needs dedicated screen |

### Components Built (Primitives)

| Component | Status | Notes |
|-----------|--------|-------|
| Button | ✅ Done | 5 variants × 3 sizes × loading/disabled |
| Input | ✅ Done | Label, error, disabled, types |
| Card | ✅ Done | 3 variants, sub-components |
| Badge | ✅ Done | 6 variants × 3 sizes |
| Progress (Ring/Bar) | ✅ Done | 4 variants, indeterminate, animated |
| Avatar | ✅ Done | 6 sizes, group with overlap |
| Icons | ✅ Done | 100+ Lucide icons mapped |
| Sheet | ✅ Done | Basic, Confirm, Action variants |
| Toast | ✅ Done | 4 types, actions, auto-dismiss |
| EmptyState | ✅ Done | 4 variants |
| Skeleton | ✅ Done | 4 variants + list |

### Stores & Models

| Store/Model | Status | Notes |
|-------------|--------|-------|
| WatermelonDB Schema | ✅ Done | 6 tables, indexes, constraints |
| DownloadSet Model | ✅ Done | Playlists/albums/shows with status tracking |
| Track Model | ✅ Done | Music + podcasts unified, chapters support |
| Settings Model | ✅ Done | Key-value with typed getters |
| LicenseState Model | ✅ Done | 30-day expiry simulation |
| StorageSnapshot Model | ✅ Done | History for charts |
| PlayQueue Model | ✅ Done | Ephemeral, rebuilt on launch |
| libraryStore | ✅ Done | Import, download, filter, search, sort |
| playerStore | ✅ Done | expo-av integration, queue, speed, sleep |
| settingsStore | ✅ Done | Persisted settings, license, storage calc |
| syncStore | ✅ Done | Background fetch tasks registered |

### Design System

| Item | Status | Notes |
|------|--------|-------|
| tokens.json | ✅ Done | 18 contrast pairs, all WCAG AA passing |
| tokens.css | ✅ Done | CSS custom properties + light mode |
| tailwind.config.ts | ✅ Done | NativeWind v4 mapping |
| components.md | ✅ Done | 10 component specs with states/a11y |

---

## Known Issues / TODO

### High Priority
- [ ] **Background audio on iOS**: Need to test `UIBackgroundModes: audio` + `AudioSession` config
- [ ] **Background audio on Android**: Need `foregroundServiceType: mediaPlayback` + notification
- [ ] **Lock screen controls**: Implement `MediaSession` (Android) / `MPNowPlayingInfoCenter` (iOS)
- [ ] **Real file import**: Currently simulates download; need actual file copy + metadata extraction
- [ ] **Audio metadata reading**: Extract duration, artwork, chapters from MP3/M4A/FLAC

### Medium Priority
- [ ] **Drag-to-reorder queue**: Implement with `react-native-gesture-handler` + `FlashList`
- [ ] **Podcast chapters UI**: Render chapter markers in progress bar
- [ ] **License renewal UI**: S11 screen with "Refreshing licenses" overlay
- [ ] **Error integration**: Connect ErrorBanner to download failures, license expiry
- [ ] **Storage cleanup**: Auto-remove played podcasts when `autoRemovePlayed` enabled

### Low Priority
- [ ] **Export/Import library**: Zip + JSON manifest for backup
- [ ] **Widget/Shortcuts**: iOS Lock Screen widget, Android MediaSession
- [ ] **CarPlay / Android Auto**: Extend MediaSession for car integration
- [ ] **Crossfade / Gapless**: Advanced audio features

---

## Feature Matrix Updates (features.csv)

| Feature | Area | Clone Status | Notes |
|---------|------|--------------|-------|
| Download playlist/album | download | ✅ yes | UI complete, file copy simulated |
| Download podcast episode | download | ✅ yes | Per-episode toggle in track list |
| Download toggle with progress | download | ✅ yes | Ring + per-track bar |
| Offline playback (music) | playback | ✅ yes | expo-av integration |
| Offline playback (podcasts) | playback | ✅ yes | Speed, sleep timer, chapters model |
| Queue management offline | playback | ✅ yes | FullPlayer sheet |
| Downloads hub (filter/sort) | library | ✅ done | Grouped, searchable |
| Search within downloads | library | ✅ done | Client-side filter |
| Download quality picker | settings | ✅ done | 3 tiers in sheet |
| Wi-Fi only toggle | settings | ✅ done | Switch in settings |
| Storage breakdown view | settings | ✅ done | Visual bar + by-set |
| Remove all downloads | settings | ✅ done | Confirm sheet |
| License renewal (30d) | system | ⏳ partial | Model + bg task, needs UI |
| Download error handling | system | ⏳ partial | Components ready, needs wiring |

---

## Next Steps

1. **Real file handling** — Implement `expo-document-picker` → copy to sandbox → extract metadata
2. **Background audio hardening** — Test on physical devices, configure native audio sessions
3. **Lock screen controls** — Add `MediaSession` / `MPNowPlayingInfoCenter`
4. **EAS Build** — Configure profiles, test TestFlight + Play Internal
5. **replica-test** — Write Playwright specs for F01–F07 flows