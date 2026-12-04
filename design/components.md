# Component Specs — Spotify Offline Clone

**Source:** `replica/recon.md` (10 reusable components)  
**Tokens:** `replica/design/tokens.json` + `tokens.css` + `tailwind.config.ts`  
**Icon Set:** Lucide (MIT) — stroke width 2px, sizes: xs(14) sm(18) md(20) lg(24) xl(28) 2xl(32)  
**Primitives:** Build once in isolation → `/design` route or Storybook → screenshot for review

---

## 1. DownloadToggle

**Used on:** S03 (Playlist/Album Detail), S12 (Podcast Episode)

### Variants
| Variant | Description |
|---------|-------------|
| `playlist` | Large, shows "Download" label + icon |
| `album` | Same as playlist |
| `episode` | Compact, icon-only with tooltip |

### Sizes
| Size | Height | Icon | Label |
|------|--------|------|-------|
| `lg` | 48px | 20px | "Download" / "Downloaded" |
| `md` | 40px | 18px | "Download" |
| `sm` | 36px | 16px | icon only |

### States
| State | Visual | Tokens |
|-------|--------|--------|
| `idle` | Outline button, accent border, accent text, download icon | `border-accent`, `text-accent`, `bg-transparent` |
| `downloading` | Filled accent, spinner ring (animated), progress % | `bg-accent`, `text-onAccent`, `animate-spin` |
| `downloaded` | Filled success, check icon, "Downloaded" label | `bg-success`, `text-onPrimary` |
| `error` | Outline danger, exclamation icon, "Failed" label | `border-danger`, `text-danger` |
| `disabled` | Muted, no interaction | `opacity-50`, `cursor-not-allowed` |
| `focus-visible` | 2px ring, accent | `shadow-focus` |

### Tokens
```
bg: transparent | accent | success | danger
border: accent | success | danger
text: accent | onAccent | onPrimary | danger
radius: button (100px)
font: title-md (14px/600)
icon: download / check / alert-circle / loader (20px)
```

### Accessibility
- Real `<button>` (Pressable with `accessibilityRole="button"`)
- `aria-pressed` for toggle state
- `aria-label`: "Download [playlist name]" / "Remove download [playlist name]"
- Loading state keeps label for screen readers
- Visible focus ring (2px accent)

---

## 2. ProgressRing / ProgressBar

**Used on:** S04 (Download Progress Overlay), S11 (License Sync)

### Variants
| Variant | Description |
|---------|-------------|
| `ring` | Circular, shows % or indeterminate |
| `bar` | Horizontal, per-track in list |
| `aggregate` | Top bar in overlay, overall progress |

### Sizes
| Size | Ring Diameter | Bar Height | Stroke |
|------|---------------|------------|--------|
| `lg` | 64px | 6px | 4px |
| `md` | 48px | 4px | 3px |
| `sm` | 32px | 3px | 2px |

### States
| State | Visual |
|-------|--------|
| `indeterminate` | Animated rotating arc (ring) / shimmer (bar) |
| `determinate` | Filled to % (0–100%) |
| `paused` | Static at current %, muted color |
| `completed` | Full, success color, check icon (ring) |
| `error` | Partial, danger color, retry action |

### Tokens
```
track: border-secondary (ring) / surface-tertiary (bar)
fill: accent (downloading) | success (completed) | danger (error)
strokeWidth: progress (4px) | 3px | 2px
radius: full (ring) | progress (4px) (bar)
animation: downloadRing (500ms linear) for indeterminate
```

### Accessibility
- `role="progressbar"` + `aria-valuenow` / `aria-valuemin` / `aria-valuemax`
- `aria-label`: "Downloading [name], 45% complete"
- Text alternative for screen readers: "Download progress: 45%"

---

## 3. TrackRow

**Used on:** S03 (Playlist Detail), S05 (Player Queue), S06 (Queue), S12 (Podcast Episode)

### Variants
| Variant | Description |
|---------|-------------|
| `music` | Title + artist, duration right, download status icon |
| `podcast` | Title + show, played position, duration, chapter dots |
| `queue` | Number + title + artist, drag handle, remove action |
| `compact` | Title only, for dense lists |

### States
| State | Visual |
|-------|--------|
| `default` | Surface-primary bg, text-primary title, text-secondary meta |
| `playing` | Accent left border (3px), text-accent title, pulsing equalizer icon |
| `downloaded` | Green check icon (status.downloaded) |
| `downloading` | Progress ring inline (sm), status.downloading |
| `queued` | Queue number badge, drag handle visible |
| `explicit` | "E" badge (caption, danger-subtle bg, danger text) |
| `selected` | Surface-hover bg (for multi-select) |
| `disabled` | Opacity 50%, no actions |

### Tokens
```
container: flex row, items-center, gap-inline-md (12px), py-sm (8px), px-md (16px)
bg: surface-primary | surface-hover | transparent
text-title: headline-sm (18px/600) | body-md (14px/400) compact
text-meta: body-sm (12px/400), text-tertiary
icon: md (20px), icon-secondary
accent-bar: 3px left, accent-primary
divider: border-divider, last-child: none
```

### Accessibility
- `role="listitem"` in `role="list"`
- `aria-selected` for queue selection
- `aria-current="true"` for playing track
- Keyboard: Enter/Space to play, Delete to remove (queue), arrows to navigate
- Drag: `aria-grabbed`, `aria-dropeffect`

---

## 4. EmptyState

**Used on:** S02 (Downloads Hub empty), S09 (No Downloads), Search no results

### Variants
| Variant | Description |
|---------|-------------|
| `first-launch` | Illustration + "Start downloading" CTA |
| `after-clear` | Same as first-launch |
| `search-empty` | Magnifier icon + "No results" + "Try different terms" |
| `offline-empty` | Cloud-off icon + "Go online to download" |

### Structure
```
Container: flex col, items-center, justify-center, min-h-[300px], px-lg (24px)
Illustration: 120x120, icon-tertiary (or custom SVG)
Title: display-sm (32px/700), text-primary
Description: body-lg (16px/400), text-secondary, text-center, max-w-[280px]
Action: Button primary (lg), mt-lg (24px)
Secondary: Text link, mt-md (16px)
```

### Tokens
```
bg: bg-primary
illustration: icon-tertiary (or custom empty-state SVG)
title: display-sm, text-primary
desc: body-lg, text-secondary
cta: Button primary lg
link: text-link, body-md
```

### Accessibility
- Illustration: `aria-hidden="true"` (decorative)
- Title: `<h2>` or `accessibilityRole="header"`
- CTA: Real button, descriptive label

---

## 5. ErrorBanner / Toast

**Used on:** S10 (Download Failed), S04 (Track error), S11 (License failed)

### Variants
| Variant | Description |
|---------|-------------|
| `inline` | In-card banner, dismissible, retry action |
| `snackbar` | Bottom toast, auto-dismiss 5s, action button |
| `modal` | Full-screen blocker, primary action required |

### States
| State | Visual |
|-------|--------|
| `visible` | Slide in (snackbar) / fade in (inline/modal) |
| `dismissing` | Slide out / fade out |
| `action-loading` | Spinner in action button |

### Tokens
```
inline:
  bg: danger-subtle
  border: border-danger (left 4px)
  text: danger-primary
  icon: alert-circle (20px), danger-primary
  action: Button ghost sm, text-danger
  radius: md (12px)
  p: md (16px)

snackbar:
  bg: surface-tertiary
  border: border-danger (bottom 2px)
  text: text-primary
  action: Button ghost sm, text-accent
  shadow: toast
  radius: md (12px)
  p: md (16px)
  max-w: 90vw

modal:
  bg: bg-modal
  border: border-danger (top 4px)
  shadow: modal
  radius: modal (16px)
  p: xl (32px)
```

### Accessibility
- `role="alert"` (snackbar/inline) / `role="alertdialog"` (modal)
- `aria-live="polite"` (snackbar) / `aria-live="assertive"` (modal)
- Focus trap in modal
- Action button: descriptive label "Retry download"

---

## 6. QualityPicker

**Used on:** S07 (Downloads Settings)

### Variants
| Variant | Description |
|---------|-------------|
| `radio` | Radio group, 3 options |
| `segmented` | Segmented control (iOS style) |

### Options
| Value | Label | Description |
|-------|-------|-------------|
| `normal` | Normal (~96 kbps) | Lowest quality, smallest files |
| `high` | High (~160 kbps) | Balanced (default) |
| `very_high` | Very High (~320 kbps) | Best quality, largest files |

### States
| State | Visual |
|-------|--------|
| `selected` | Accent bg, onAccent text, check icon |
| `unselected` | Surface-secondary bg, text-secondary |
| `hover` | Surface-hover bg |
| `disabled` | Opacity 50%, no selection change |
| `focus-visible` | 2px accent ring |

### Tokens
```
container: flex row, gap-sm (8px), flex-wrap
option: flex-1, min-w-[100px], py-sm (8px), px-md (16px)
radius: lg (16px)
font: title-md (14px/600)
selected: bg-accent, text-onAccent
unselected: bg-surface-secondary, text-secondary
icon: check (16px), onAccent (selected only)
description: body-sm (12px/400), text-tertiary, mt-xs (4px)
```

### Accessibility
- `role="radiogroup"`, `aria-label="Download quality"`
- Each option: `role="radio"`, `aria-checked`
- Keyboard: arrows to navigate, Space to select
- Legend: "Download quality" (screen reader only)

---

## 7. StorageChart

**Used on:** S08 (Storage Breakdown)

### Variants
| Variant | Description |
|---------|-------------|
| `bar` | Horizontal stacked bar (primary) |
| `donut` | Donut chart (alternative) |

### Segments (Stacked Bar)
| Segment | Color | Label |
|---------|-------|-------|
| Downloads | accent-primary | "Downloads: 2.4 GB" |
| Cache | warning-primary | "Cache: 312 MB" |
| Other | neutral-600 | "Other: 145 MB" |
| Free | success-primary | "Free: 12.8 GB" |

### States
| State | Visual |
|-------|--------|
| `loading` | Skeleton bars (motion-skeleton) |
| `loaded` | Animated fill (motion-transition) |
| `warning` | Free segment < 10% → warning color, pulse |
| `error` | Failed to calculate → error banner |

### Tokens
```
container: w-full, h-16 (bar) / h-48 (donut), radius-lg (16px)
bar-segment: h-full, transition-width (300ms ease-out)
legend: flex wrap, gap-sm (8px), mt-md (16px)
legend-item: flex items-center, gap-xs (4px)
legend-dot: w-3 h-3 (12px), rounded-full
legend-label: body-sm (12px/400), text-secondary
legend-value: body-sm (12px/600), text-primary
tooltip: bg-tooltip, text-inverse, p-sm (8px), radius-tooltip (8px), shadow-tooltip
```

### Accessibility
- `role="img"`, `aria-label="Storage breakdown: Downloads 2.4 GB, Cache 312 MB, Other 145 MB, Free 12.8 GB"`
- Table fallback for screen readers (hidden visually)
- Color-blind safe: patterns + labels, not color alone

---

## 8. OfflineBadge

**Used on:** S02 (Downloads Hub), S03 (Detail), S05 (Player), S06 (Queue)

### Variants
| Variant | Description |
|---------|-------------|
| `full` | Green pill, "Offline" + check icon |
| `partial` | Amber pill, "Partial" + warning icon |
| `icon-only` | Green check circle (20px) |
| `status` | Inline with track row |

### States
| State | Visual |
|-------|--------|
| `downloaded` | success-subtle bg, success-primary text, check icon |
| `partial` | warning-subtle bg, warning-primary text, alert-triangle icon |
| `downloading` | accent-subtle bg, accent-primary text, loader icon |
| `error` | danger-subtle bg, danger-primary text, alert-circle icon |

### Tokens
```
pill: flex items-center, gap-xs (4px), px-sm (8px), py-xs (4px)
radius: chip (100px)
font: caption (11px/500, uppercase)
icon: sm (14px)
full: bg-success-subtle, text-success-primary
partial: bg-warning-subtle, text-warning-primary
downloading: bg-accent-subtle, text-accent-primary
icon-only: w-5 h-5 (20px), rounded-full, bg-success-subtle, text-success-primary
```

### Accessibility
- `aria-label`: "Fully downloaded" / "Partially downloaded" / "Downloading"
- Icon-only: `aria-hidden="true"` + parent has label

---

## 9. SpeedSelector

**Used on:** S05 (Player), S12 (Podcast Episode)

### Variants
| Variant | Description |
|---------|-------------|
| `menu` | Popover menu with preset buttons |
| `stepper` | +/- buttons with current value display |
| `slider` | Horizontal slider (0.5x–3.5x) |

### Presets
`0.5x`, `0.75x`, `1x` (default), `1.25x`, `1.5x`, `1.75x`, `2x`, `2.5x`, `3x`, `3.5x`

### States
| State | Visual |
|-------|--------|
| `closed` | Button: "1x" + chevron-down, title-md |
| `open` | Menu: list of presets, active highlighted |
| `active` | Preset: accent bg, onAccent text |
| `custom` | Slider thumb at custom value |

### Tokens
```
button: flex items-center, gap-xs (4px), px-sm (8px), py-xs (4px)
radius: chip (100px)
font: title-md (14px/600)
bg: surface-secondary
text: text-primary
menu: bg-surface-primary, border-border-primary, shadow-modal, radius-md (12px), p-sm (8px)
menu-item: px-md (16px), py-sm (8px), radius-sm (8px)
menu-item-active: bg-accent, text-onAccent
slider: h-4 (16px), track-bg: border-primary, thumb: accent, thumb-size: 20px
```

### Accessibility
- Button: `aria-haspopup="listbox"`, `aria-expanded`
- Menu: `role="listbox"`, `aria-label="Playback speed"`
- Items: `role="option"`, `aria-selected`
- Slider: `role="slider"`, `aria-valuemin="0.5"`, `aria-valuemax="3.5"`, `aria-valuenow`, `aria-label="Playback speed"`
- Keyboard: arrows to change, Enter to confirm, Escape to close

---

## 10. SleepTimer

**Used on:** S05 (Player), S12 (Podcast Episode)

### Variants
| Variant | Description |
|---------|-------------|
| `presets` | Grid of preset buttons + custom |
| `countdown` | Active timer display with cancel |

### Presets
| Preset | Duration | Label |
|--------|----------|-------|
| `15m` | 15 min | "15 minutes" |
| `30m` | 30 min | "30 minutes" |
| `45m` | 45 min | "45 minutes" |
| `60m` | 60 min | "1 hour" |
| `end` | — | "End of episode" |
| `custom` | User input | "Custom..." |

### States
| State | Visual |
|-------|--------|
| `inactive` | Button: moon icon + "Sleep timer", title-md |
| `active` | Button: moon.fill + remaining time, accent text |
| `presets-open` | Modal sheet with grid |
| `countdown` | Top banner: "Sleep timer: 23:45 remaining" + cancel |

### Tokens
```
button: flex items-center, gap-xs (4px), px-sm (8px), py-xs (4px)
radius: chip (100px)
font: title-md (14px/600)
inactive: bg-surface-secondary, text-secondary
active: bg-accent-subtle, text-accent-primary
icon: moon (20px) / moon-fill (20px)
sheet: bg-surface-primary, radius-sheet (16px), p-lg (24px)
preset-grid: grid cols-2, gap-md (16px)
preset-btn: aspect-square, p-lg (24px), radius-lg (16px), border-border-primary
preset-btn-active: bg-accent, border-accent
preset-label: body-md (14px/400), text-center
custom-input: w-full, px-md (16px), py-sm (8px), radius-input (8px), border-input
countdown-banner: bg-accent-subtle, border-accent, p-md (16px), radius-md (12px)
countdown-text: body-md (14px/600), text-accent-primary
cancel-btn: Button ghost sm, text-accent
```

### Accessibility
- Button: `aria-haspopup="dialog"`, `aria-expanded`
- Sheet: `role="dialog"`, `aria-label="Sleep timer"`, focus trap
- Presets: `role="radio"`, `aria-checked`
- Custom: `role="spinbutton"`, `aria-label="Custom minutes"`, `aria-valuemin="1"`, `aria-valuemax="480"`
- Countdown: `aria-live="polite"`, `aria-atomic="true"`
- Cancel: descriptive label "Cancel sleep timer"

---

## Build Checklist (Primitives First)

| Component | Status | Route | Screenshot |
|-----------|--------|-------|------------|
| DownloadToggle | ⬜ | `/design/download-toggle` | ⬜ |
| ProgressRing / Bar | ⬜ | `/design/progress` | ⬜ |
| TrackRow | ⬜ | `/design/track-row` | ⬜ |
| EmptyState | ⬜ | `/design/empty-state` | ⬜ |
| ErrorBanner / Toast | ⬜ | `/design/error` | ⬜ |
| QualityPicker | ⬜ | `/design/quality-picker` | ⬜ |
| StorageChart | ⬜ | `/design/storage-chart` | ⬜ |
| OfflineBadge | ⬜ | `/design/offline-badge` | ⬜ |
| SpeedSelector | ⬜ | `/design/speed-selector` | ⬜ |
| SleepTimer | ⬜ | `/design/sleep-timer` | ⬜ |

---

## Next Step

Run contrast check:
```bash
python3 replica-skill/replica-design/contrast.py replica/design/tokens.json
```

Then build primitives in isolation → `/replica-build`.