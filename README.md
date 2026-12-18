# Sushhh! Records website

Static one-page site for Sushhh! Records, the independent label by Sushin Shyam. No build step.

> Unofficial concept design for Sushhh! Records. Not affiliated with or endorsed by the label. Names, music and artwork belong to their owners.

The design is a product-style UI (rounded panels, real artwork, a record shelf, a fader, a player dock), not an editorial layout.

## Run it

YouTube embeds refuse `file://` pages, so serve the folder:

```
python -m http.server 5180
```

Then open http://127.0.0.1:5180

If you edit the CSS or JS and the browser seems to show old code, bump the `?v=` number on the two links at the top and bottom of `index.html`.

## Files

- `index.html`: page markup, plus the S mark and wordmark as an inline SVG sprite
- `css/style.css`: all styles (tokens at the top)
- `js/main.js`: hush-tile waveform, optional generative sound, records shelf, player, dock
- `assets/favicon.svg`

## Editing the records

Releases live in the `RELEASES` array at the top of `js/main.js`. Each entry sets its credits, YouTube video IDs and an accent colour (`c`), which repaints the page while that record is hovered or playing. Credits and dates were taken from the label's YouTube uploads (December 2026). The `no` field only orders the shelf and is never shown.

## Before going live

- **The "Untitled / Test pressing" card is a placeholder** for a first Originals release. Remove it or replace it when there is one.
- **The quiet list form only works in the browser.** Connect it to a mailing-list provider (see `quietForm` in `main.js`).
- **Copy needs the label's sign-off.** The label description, the three strands and the founder bio are drafts. The founder bio and "Selected scores" came from general knowledge, not from the label's own pages.
- The sound toggle generates its drone in the browser (Web Audio). It does not stream the label's music.
