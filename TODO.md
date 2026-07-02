# TODO

## Schedule accuracy pass (needs Mike/Steve input)

The schedule *mechanism* is done — the grid lives in `js/schedule-data.js`
with instructions in `SCHEDULE.md` — but the *data* still needs checking
against the station's real clock. It was transcribed from a screenshot of
the old program-guide plugin, and some evening/weekend slots were
ambiguous. Known symptom: Old Time Radio Theatre was on the air one
Tuesday evening (~8:45 pm) while the site showed Performance Today, so the
weeknight 7–10 pm block is suspect.

Action: get the authoritative current grid from the station and correct
`js/schedule-data.js` day by day.

## Smaller open items

- Public-file document links on the About page are placeholders — need
  real PDF URLs (Editorial Statement, Ownership Report, EEO, Audited
  Financial, CPB FSR, Board of Trustees link).
- Confirm the station contact email (currently `steve@ktxk.org`, carried
  over from the underwriting prototype).
- Pledge Drive footer link is a placeholder (`#`).
- "Podcast apps" cell on the home page links to `#`.
