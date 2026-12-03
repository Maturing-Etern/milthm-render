# Milthm Web Suite

A browser-based toolset for playing and previewing [Milthm](https://milthm.com/) rhythm game charts. The landing page links to the MilLune Player only. The legacy Rain Player (Unity WebGL) and the score calculator have been retired from the landing page.

---

## Contents

Only MilLune Player is linked from the landing page; the legacy Rain Player and score calculator are no longer listed.

```
.
├── index.html              # Landing page — select a tool to open
├── style.css               # Shared stylesheet (design tokens, layout)
├── MilLune Player/
│   ├── index.html          # Player UI + format routing
│   ├── src/
│   │   ├── h5bind.js       # Native engine binding
│   │   ├── rem-engine.js   # REM math port (1:1 with mil_rem.hpp)
│   │   └── rem-player.js   # REM Canvas renderer
│   └── build/              # WASM engine
├── calculator/             # [Retired] Score calculator, kept for reference
└── rain player/            # [Retired] Legacy Unity WebGL player, kept for reference
```

---

## Players

### MilLune Player

A chart player with two rendering channels. Formats are detected automatically on load:

| Format | Detection | Renderer |
|--------|-----------|----------|
| Milthm native | `meta.json` / `info.json` ZIP, or native JSON | Native MilLune engine (WebAssembly + Canvas 2D) |
| REM | JSON with `chartStructure.tracks` + numeric `bpm` | `src/rem-player.js` (Canvas 2D, math from `src/rem-engine.js`) |

**Features**

- Drag-and-drop import (`.zip` / `.json`) plus the file picker
- Automatic format detection and channel routing
- REM charts: track position / rotation / scale / alpha events and note placement driven by the `mil_rem` math port (28 easings, BPM changes, speed integration)
- Loads charts packaged as `.zip` (with `meta.json`) or raw `.json` files
- Supports two ZIP formats: `meta.json` style and `info.json` style (with difficulty selection)
- Storyboard image loading from within the ZIP archive
- Real-time result panel with score, accuracy, grade, and judgment breakdown
- Grading system: R / Purple S / Cyan S / S / A / B / C / F
- Completion status: Rhythm of Rain / All Perfect / Full Combo / Complete / Crash
- Adjustable aspect ratio (presets + custom input)
- Theater mode (F11 or button)
- Auto-play mode

**Chart ZIP requirements**

| File | Description |
|------|-------------|
| `meta.json` | Chart metadata (title, artist, charter, difficulty) |
| `<audio>.ogg` / `.mp3` | Music file referenced in `meta.json` |
| `<chart>.json` | Chart event data referenced in `meta.json` |
| `<image>` (optional) | Cover illustration referenced in `meta.json` |

---

### Rain Player (retired)

> **Deprecated since 2026-11-30.** No longer linked from the landing page. The files remain for reference only; use MilLune Player instead.

A chart player built on the Rain engine, which renders via a Unity WebGL build embedded in an `<iframe>`.

**Features**

- Loads `.zip` charts conforming to the Milthm standard format
- Configurable gameplay parameters via a settings panel:
  - Note size, note speed, fall speed
  - Judgment offset, perfect/good windows, judgment line position
  - Master / music / SFX volume, audio offset
  - Visual toggles: particles, hit effects, judgment text, combo counter
  - Lane spacing and lane count
- Adjustable aspect ratio (presets + custom input)
- Theater mode (F11 or button)

**Chart ZIP requirements**

| File | Description |
|------|-------------|
| `meta.json` | Chart metadata |
| `music.ogg` / `music.mp3` | Music file |
| `chart/*.json` | Chart event data |

---

## Usage

### Option 1 — Open directly in a browser

> **Note:** Due to browser security restrictions on local files, opening `index.html` directly with `file://` may fail. Use a local HTTP server instead.

### Option 2 — Local HTTP server (recommended)

A minimal static file server is included:

```bash
node __serve.js
```

Then open `http://localhost:7788` in your browser.

Any standard static server works as well:

```bash
# Python
python -m http.server 7788

# Node (npx)
npx serve .
```

---

## File Formats

### `meta.json` (MilLune / Rain Player)

```json
{
  "name": "Song Title",
  "music_artist": "Artist Name",
  "charter": "Charter Name",
  "difficulty_name": "Master",
  "difficulty": 12,
  "audio_file": "music.ogg",
  "image_file": "cover.png",
  "chart_file": "chart/master.json"
}
```

### `info.json` (MilLune Player — multi-difficulty)

```json
{
  "Title": "Song Title",
  "Levels": [
    {
      "Difficulty": "Master",
      "DifficultyValue": 12.0,
      "Beatmapper": "Charter Name",
      "FileMap": {
        "beatmap": "/chart/master.json",
        "song": [{ "file": "/music.ogg" }],
        "illu": "/cover.png"
      }
    }
  ]
}
```

### `chart.json` (REM)

Detected by the presence of `chartStructure.tracks` and a numeric top-level `bpm`. Can be loaded directly as a `.json` file, or inside a ZIP (audio / cover are picked up automatically when present).

```json
{
  "bpm": 149,
  "chartStructure": {
    "subBeats": 48,
    "bpmChanges": [],
    "tracks": [
      {
        "id": 1,
        "name": "Track 1",
        "bindNoteSize": true,
        "notes": [
          { "type": 0, "startTime": [3, 4759, 10000], "endTime": [3, 4759, 10000], "speed": 1 }
        ],
        "events": {
          "x": [{ "startTime": [1, 0, 1], "endTime": [3, 4759, 10000], "startValue": 1050, "endValue": 450, "easing": 12 }]
        }
      }
    ]
  }
}
```

Beat triples are `[beat, numerator, denominator]`. Note types: `0` tap, `1` drag, `2` hold. Textures referenced by REM charts are not bundled; the renderer draws the lines and notes procedurally.

---

## Grading Reference (MilLune Player)

| Grade | Condition |
|-------|-----------|
| R | All Perfect (large only) and score ≥ 1,010,000 |
| Purple S | All Perfect and 1,000,000 ≤ score ≤ 1,009,999 |
| Cyan S | Full Combo (no Bad / Miss) |
| S | Score ≥ 950,000 |
| A | Score ≥ 900,000 |
| B | Score ≥ 850,000 |
| C | Score ≥ 800,000 |
| F | Score < 800,000 |

---

## Browser Compatibility

Requires a modern browser with support for:

- WebAssembly
- Canvas 2D API
- ES Modules (`import` / `export`)
- File API and `URL.createObjectURL`

Tested on Chrome 120+ and Edge 120+. Firefox and Safari should work but are not regularly tested.

---

## License

This project is for personal and educational use. The Milthm game and its assets are the property of their respective owners.
