# Lessons from real builds

Written down after the first brand deck. Each item cost time once.

- **Embedded fonts must be force-loaded.** `@font-face` fonts load lazily, so text was laid out with fallback metrics and words collapsed together ("TheWorldNever..."). Fixed in `template/src/engine/deck.js`: it loads every embedded face before any scene is created. Decks scaffolded from this version have the fix. If you have an older copy, replace the `document.fonts.ready` wait with `await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})))` followed by `await document.fonts.ready`.
- **Headless check without Playwright's own Chromium:** `CHECK_CHANNEL=chrome python3 scripts/check.py dist/index.html --out shots` drives the installed Google Chrome. Use it on machines where `playwright install` has not been run.
- **Free fonts as `.woff2`:** `npm i @fontsource/<family>`, copy `files/<name>-latin-<weight>-<style>.woff2` to `assets/fonts/<Family_Name>-<weight>[-italic].woff2`. Most families are SIL OFL, which allows embedding.
- **A logo as SVG:** add `'.svg': 'dataurl'` to the `loader` in `build.mjs`, import the file, and draw it in an `ink` callback once it has loaded.
- **A headline orphan:** a last word dropping to a second line is a width problem. Widen the text box instead of shrinking the size.
- **Dense swarms:** 2,000 plain 2D dots in an `ink` callback are cheap. Make every particle a pure function of the scene state `s` and a seeded RNG so that seeking and going back stay correct.
- **Keep a dimmed layer dim enough.** When a new element lands on top of an old one (a dot field over a timeline), fade the old one to about 5 percent, not 20, or the two read as one tangle.
- **Check the data before the picture.** A scene that implied "thousands of items become a handful of alerts" would have been false: in the real system the alerts did not come from those items. Query both ends first, see `brand-integration.md` section 4.
