# Lanka Lore — Folklore, Ghosts & Fables Map of Sri Lanka

A dark, clean, interactive web map of **Sri Lanka** where anyone can explore and pin **Local Legends**, **Ghost Encounters**, **Folk Stories**, and **Fables** across the island.

Built as a zero-build static web app (`HTML` + `CSS` + `ES Modules` + `Leaflet`), so you can host it directly on **GitHub Pages** with zero dependencies or build steps.

---

## Features

- **Map-First Dark Interface**: Fullscreen obsidian dark map centered on Sri Lanka (dark-themed `OpenStreetMap` tiles + coastal GeoJSON silhouette, with an automatic offline SVG map fallback).
- **4 Distinct Categories with Custom Icons**:
  - **Local Legends** (Amber crest) — Ancient kings, sacred peaks, cursed shores, and mythic origins.
  - **Ghost Encounters** (Spectral cyan spirit) — Roadside apparitions, misty estates, and haunted ramparts.
  - **Folk Stories** (Emerald *pahana* oil lamp) — Village wit, court tales, and regional oral traditions.
  - **Fables** (Coral quill & moon) — Animal parables, Jataka wisdom, and river/forest morals.
- **Full Story Reader**: Click any icon on the map to smoothly pan to the pin and read the complete narrative, location, era, and contributor details, with next/previous navigation and `#story=<id>` deep links.
- **Anyone Can Mark New Pins**: Click **Pin a Story**, click anywhere on Sri Lanka, auto-detect the nearest town/province, choose a category, and publish directly to the map (`localStorage` persistence).
- **Share & Archive**: Search by title/place/text, filter by category, browse the Island Archive list, or **Export / Import `.json`** pin collections.

---

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Your map will be live at `https://<your-username>.github.io/<your-repo>/`.

### Optional: Enable Community GitHub Issue Submissions

Edit `js/config.js` and set `GITHUB_REPO` to your repository slug:

```js
export const APP_CONFIG = {
  appName: 'Lanka Lore',
  subtitle: 'Folklore, Ghosts & Fables of Sri Lanka',
  GITHUB_REPO: 'your-username/lanka-lore'
};
```

When configured, community-created pins show a **Submit to GitHub** button inside the story reader that pre-fills a GitHub Issue with the pin's JSON payload.

---

## Running Locally

Because the app uses native ES Modules (`type="module"`), serve the root folder with any static HTTP server:

```bash
# Python 3
python -m http.server 8080

# or Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.

---

## Project Structure

```text
lanka-lore/
├── index.html            # Main application shell & floating HUD
├── css/
│   └── styles.css        # Dark glassmorphic UI, custom pin icons & responsive drawers
├── js/
│   ├── app.js            # Map engine, marker rendering, reader, search & pin-drop flow
│   ├── categories.js     # Category colors, labels & custom SVG icon definitions
│   ├── config.js         # App title & optional GitHub repo configuration
│   ├── seed-stories.js   # Curated starter stories across Sri Lanka
│   ├── sri-lanka-geo.js  # Island bounds, coastline GeoJSON & nearest-place lookup
│   └── storage.js        # localStorage persistence, JSON import/export & GitHub URLs
├── .gitignore
└── README.md
```
