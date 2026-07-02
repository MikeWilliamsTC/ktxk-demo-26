# KTXK 91.5 — Static Site

Static HTML/CSS/JS site for KTXK 91.5 FM, Texarkana College's public radio
station. Converted from Claude Design exports.

## Pages

| URL | File |
|---|---|
| `/` | `index.html` |
| `/schedule` | `schedule/index.html` |
| `/shows` | `shows/index.html` |
| `/about` | `about/index.html` |
| `/underwriting` | `underwriting/index.html` |

## Previewing locally

The site uses clean URLs (`/schedule`, not `schedule.html`) and root-absolute
asset paths (`/css/...`), so it **must be viewed over HTTP** — opening the
`.html` files directly (`file://`) will show unstyled pages with broken links.

Double-click `serve.cmd` (or run `python -m http.server 8090` from this
folder), then browse to http://localhost:8090/.

## Deploying

Upload everything except `_import/` to any static host, served from the
**domain root**. No rewrite rules are needed — the folder/`index.html`
structure gives clean URLs on GitHub Pages, Netlify, S3, nginx, Apache, etc.
If the site must live under a subpath (e.g. `example.edu/ktxk/`), the
root-absolute `/css/...`, `/js/...`, `/images/...` references and page links
would need that prefix added.

## After changing CSS or JS: bump the cache-buster

Asset links carry a version stamp (`/css/style.css?v=202607020708`) so
browsers pick up changes without a hard refresh. After editing anything in
`css/` or `js/` (including `js/schedule-data.js`), run:

```
powershell -ExecutionPolicy Bypass -File bump-assets.ps1
```

then upload the changed asset files **and** all five HTML pages.

## Editing the schedule and shows

- **Schedule updates**: edit `js/schedule-data.js` only — human-readable
  times, one line per slot. Full instructions in [SCHEDULE.md](SCHEDULE.md).
- App logic lives in `js/site.js`: the `SHOWS` directory (title, genre,
  artwork, description, external `links`), genre color mapping, and all
  page rendering. Each show's `sched` array lists the name(s) it appears
  under in the schedule.

`site.js` also implements pjax navigation: internal links swap page content
in place instead of reloading, so the live stream keeps playing while
visitors browse the site. Pages still work as normal full documents when
loaded directly.
