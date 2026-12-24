# GateLight

An offline-first, dark-mode **GATE syllabus tracker and study studio** built for Windows. Designed around a calm matte obsidian workspace with editable exam years (`GATE 2028`, `GATE 2029`, or any custom date), expandable topic checklists for **Lectures**, **PYQs**, and **Revision**, a built-in **Pomodoro focus timer**, draggable **desktop mini widget**, and **detailed study analytics**.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Platform: Windows x64](https://img.shields.io/badge/Platform-Windows%20x64-0078D4.svg)
![Offline First](https://img.shields.io/badge/Storage-Local%20Offline-28B47E.svg)

---

## Key Features

- **Official GATE Syllabi (Preloaded & Fully Editable)**
  - Includes **CS & IT**, **DS & AI**, **ECE**, **Electrical (EE)**, and **Mechanical (ME)**.
  - Edit your **exam label, year (2028 / 2029 / 2030), target date, branch, and daily study goal** anytime from the header or Settings.
  - Add, rename, reorder weights, or delete subjects, topics, and subtopics directly in place.
- **Topic Dropdown Checklists**
  - Expand any topic to track **Lectures** (done + watched/total stepper), **PYQs** (done + solved/total with `+5` quick log), and **Revision** (spaced cycles `R1`–`R4`).
  - Manage official subtopics, set priority and confidence (`1–5`), and keep per-topic formula notes.
- **Built-in Pomodoro Timer & Floating Widget**
  - Switch between `25/5`, `50/10`, `90/20`, or custom focus/break durations.
  - Link any study block directly to a subject and topic so completed sessions log automatically into Analytics.
  - Offline Web Audio completion chime (no external audio downloads required).
  - Toggle the draggable **in-app floating widget** or pop out an **always-on-top mini window** on Edge/Chrome desktop.
- **Detailed Study Analytics**
  - Weighted vs. unweighted syllabus completion, countdown days, daily goal ring, and consecutive study streak.
  - Interactive `14d` / `30d` daily trend chart with goal reference line, time-by-subject donut chart, subject mastery breakdown (Lectures vs. PYQs vs. Revision), 12-week consistency heatmap, and manual session logger.
- **100% Local Offline Storage & Backups**
  - Zero accounts, zero cloud databases, zero tracking.
  - Export/import `.json` backups, export `.csv` syllabus spreadsheets, or download a standalone offline `.html` snapshot anytime.
- **Configurable Dark & Light Workspace**
  - Four selectable accent themes (**Arctic Blue**, **Emerald Sage**, **Amber Brass**, **Soft Iris**), comfortable/compact density, customizable progress formula weights, and toggleable Overview widgets.

---

## Getting the Windows `.exe`

### Option 1 — Automatic build via GitHub Actions (Recommended)

1. Push this repository to GitHub (`main` branch).
2. Open the **Actions** tab → **Build Windows Executable** → click **Run workflow** (or wait for the automatic build triggered on push).
3. Download **`GateLight-Windows-x64`** from the workflow run artifacts to get both:
   - `GateLight-Setup-1.0.0.exe` (Windows NSIS installer with Start Menu & desktop shortcuts)
   - `GateLight-Portable-1.0.0.exe` (single-file portable app — no install required)

To publish a versioned GitHub Release automatically, push a tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

### Option 2 — Build the `.exe` locally on Windows

```bash
git clone https://github.com/<your-username>/gatelight.git
cd gatelight
npm install
npm install --no-save electron electron-builder
npm run build:electron
npx electron-builder --win nsis portable --x64 --publish never
```

Your executables will be generated inside the `release/` folder.

### Option 3 — Install as an offline Windows PWA

When running the web version in Microsoft Edge or Google Chrome, click the **Install app** button in the sidebar (or the install icon in the address bar) to launch GateLight in its own standalone offline desktop window.

---

## Local Development

```bash
# Install dependencies
npm install

# Run unit tests
npm test

# Type-check with TypeScript
npm run lint

# Start dev server on http://localhost:3000
npm run dev

# Build production web bundle
npm run build
```

---

## Project Structure

```text
├── .github/workflows/
│   └── build-windows.yml      # GitHub Actions CI for Windows .exe & Releases
├── build/
│   ├── icon.ico               # Multi-resolution Windows app icon
│   └── icon.png               # Cross-platform app icon
├── electron/
│   ├── main.cjs               # Context-isolated Electron main process
│   └── preload.cjs            # Minimal safe preload bridge
├── public/
│   ├── icon.svg               # Vector app mark
│   ├── manifest.webmanifest   # PWA manifest for Edge/Chrome install
│   └── sw.js                  # Offline-first service worker
├── src/
│   ├── components/            # Overview, Syllabus, Focus, Analytics, Settings, Widget
│   ├── data/                  # Official GATE syllabus presets & seed data
│   ├── hooks/                 # PWA install & connectivity hooks
│   ├── types/                 # Shared TypeScript domain models
│   └── utils/                 # Pure tracker math, unit tests, sound & exports
├── electron-builder.yml       # NSIS Setup + Portable Windows packaging config
└── README.md
```

---

## Data Privacy

All syllabus edits, topic checklists, notes, preferences, and Pomodoro session logs stay strictly on your local machine in browser/Electron local storage. Use **Settings → Export JSON** periodically if you want to back up or transfer your progress between PCs.

---

## License

Released under the [MIT License](./LICENSE).
