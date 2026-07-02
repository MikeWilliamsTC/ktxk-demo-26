# How to Update the KTXK Program Schedule

The entire weekly schedule lives in **one file: [`js/schedule-data.js`](js/schedule-data.js)**.
Editing that file updates everything at once:

- the "Now: …" program in the site header
- the On-Air tuner card and "Today on KTXK" list on the home page
- the full Program Guide & Schedule page
- the "Hear it on air" times on every show detail page

No other file needs to change for a schedule update.

## The format

Each day is a list of `["start time", "Show Name"]` lines:

```js
Monday: [
  ["12:00 am", "Beethoven Network"],
  ["5:00 am",  "Morning Edition"],
  ["6:30 pm",  "The Daily"],
  ...
],
```

Rules:

1. **Times are Central Time**, written like `"5:00 am"`, `"6:30 pm"`,
   `"12:00 am"` (midnight), `"12:00 pm"` (noon).
2. **Only start times are listed.** A show runs until the next show starts;
   the last show of the day runs to midnight.
3. **Order doesn't matter** — entries are sorted automatically, so you can
   just add/change a line.
4. **Show names must match exactly** the names the site already knows
   (capitalization and punctuation included). The easiest way to get a name
   right is to copy it from another day.

## Making a change

1. Open `js/schedule-data.js` in any text editor (Notepad works).
2. Edit, add, or delete the `["time", "Show"]` lines for the days that
   changed. Keep the commas at the end of each line.
3. Save the file.
4. Double-click `serve.cmd` and check http://localhost:8090/schedule —
   flip through the day tabs and confirm the grid looks right.
5. Run `powershell -ExecutionPolicy Bypass -File bump-assets.ps1` so
   visitors' browsers fetch the new schedule instead of a cached copy.
6. Upload the changed `js/schedule-data.js` and the five HTML pages to the
   web host (or commit and deploy, depending on hosting).

## If something looks wrong

Open the browser's developer console (F12 → Console) on any page.
The site validates the schedule on load and prints plain-English messages:

- `SCHEDULE ERROR: bad time "630 pm" …` — a time isn't in `h:mm am/pm`
  form. Fix the quoted time.
- `SCHEDULE WARNING: "Mornng Edition" … is not a known show name` — a
  show name has a typo (or it's a genuinely new show; see below). The slot
  still displays, but it won't be color-coded by genre or matched to a
  show page.
- A day tab showing nothing usually means a missing comma or bracket broke
  the file — the console will show a red JavaScript syntax error with the
  line number.

## Adding a brand-new show

A new name in the schedule will display as-is (with a console warning).
To fully wire it up, two lists in `js/site.js` also need the show:

1. **`GENRE`** — add `"New Show Name":"news"` (or `classical`, `jazz`,
   `lifestyle`, `oldtime`) so the program guide color-codes it.
2. **`SHOWS`** — add an entry (slug, title, genre, artwork in
   `images/shows/`, description, `sched` array listing the exact name(s)
   used in the schedule, optional `links`) so it appears on the Shows page
   with a detail view.

That's a small code edit — ask Claude Code to do it, or copy an existing
entry as a template.

## Known accuracy caveat

The current grid was transcribed from a screenshot of the old
program-guide plugin, and some evening/weekend slots were ambiguous.
Corrections against the station's real clock are expected — that's exactly
what this file is for.
