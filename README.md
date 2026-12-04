# SŌLEA — landing page

Static HTML / CSS / vanilla JS recreation of the SŌLEA Figma design
(desktop ≥ 1200px, tablet 768–1199px, mobile < 768px).

## Run locally

```bash
npm install          # dev tools only: http-server, sharp, playwright-core
npm run serve        # http://localhost:8080
```

Opening `index.html` directly from disk also works. No build step is needed.

## Project structure

```
index.html              all markup (semantic sections, two <dialog>s)
css/tokens.css          @font-face, colors, type scale, breakpoints
css/base.css            reset, typography helpers, layout helpers
css/components.css      logo, buttons, fields, custom select, dialogs
css/sections.css        per-section layout (desktop → tablet → mobile)
js/config.js            contact placeholders + booking options  ← edit me
js/main.js              all interactions
assets/fonts/           Fixel Display 400/500 (MacPaw, SIL OFL)
assets/images/          original Figma images + .webp copies
assets/icons/           original Figma SVGs
scripts/                image optimisation + screenshot tooling
```

## Things to replace before going live

All in `js/config.js`. Any value starting with `TODO` counts as "not set":

| Key | While it is a placeholder |
| --- | --- |
| `contacts.phone` | "Contacts us" scrolls to the footer instead of dialling |
| `contacts.instagram` / `whatsapp` / `telegram` | the icons show but are disabled ("Link coming soon") |
| `booking.times` | assumed 10:00–18:00; confirm the real opening hours |

## Not connected (by design)

- **Booking form**: validates on the client, then shows a demo confirmation.
  Nothing is sent. Hook up a backend in `initBooking()` → `form` submit handler.
- **Newsletter form** (footer): same, see `initSubscribe()`.
- **"Feel the atmosphere"** play badge is decorative: there is no video yet.

## Images

Original PNG/JPG exports are kept unchanged. `npm run optimize-images`
regenerates the `.webp` copies next to them (served via `<picture>`).

## Screenshots

`node scripts/screenshots.mjs <outDir>` takes full-page shots at 1920, 1440,
1200, 1024, 768, 375 and 320px with the locally installed Google Chrome
(server must be running).
