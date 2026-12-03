# Workflow: from brief to a rehearsable file

## 0. Intake (ask before building)

Ask, in one round, only what changes the build:
- **Talk:** audience, length (minutes), the one sentence they should leave
  with, and the source material (doc, outline, notes).
- **Look:** a direction (dark cinematic / light editorial / brand colours and
  fonts). The engine is neutral: pick palette and type per talk. If brand fonts
  are wanted, ask for the `.woff2` files (or use a free font with a licence that
  allows embedding).
- **Setting:** presenting from which machine (GPU?), projector or LED wall,
  clicker, sound in the room yes or no.

## 1. Outline (text only, get approval)

Produce a table: `# | claim (one sentence) | metaphor | beats (1-line each) |
transition | source/illustration`. This is the cheapest place to fix the story.
Push back on scenes without a metaphor or with two claims.

## 2. Scaffold

```bash
bash <skill>/scripts/new_deck.sh ./my-talk
```

That copies the template (engine + 5 example scenes), installs `three` and
`esbuild`, and builds once. Keep the examples open as reference. Remove them
from `deck.config.js` once your own scenes exist.

## 3. Build scene by scene

For each scene, in order:
1. Copy `src/scenes/_blank.js` → `src/scenes/<id>.js` and register it in
   `deck.config.js`.
2. Block the image first (geometry, camera, lighting) with no text.
3. Wire the beats: every change is `s.k(beat, t0, t1, ease)`.
4. Add text, notes, sfx, ambient, post.
5. `node build.mjs && python3 <skill>/scripts/check.py dist/index.html --scene <id>
   --after 0.6 --after 3` and **look at the screenshots** (the Read tool shows
   images). Fix framing, legibility and overlap at every beat.

Then run the full check (all scenes plus transition midpoints) and review
`shots/contact.png` as a storyboard: does the sequence alone tell the story?

## 4. Quality bar before delivery

- [ ] `check.py` exits 0 (no console errors, no blank frames).
- [ ] Every beat readable as a still; headline contrast is fine on every frame.
- [ ] Every number has a source in a caption, or is marked as illustration.
- [ ] Every beat has a speaker note.
- [ ] 3–5 different transitions, each chosen by meaning; anchors set.
- [ ] Sound present but sparse; deck works fully muted.
- [ ] Performance: say honestly that headless SwiftShader says nothing about
      fps. The user must test on the presenting machine (`?q=0.75` fallback).

## 5. Deliver

- `dist/index.html` is one self-contained file (no network needed). Send it,
  and/or publish it as an artifact page for sharing.
- Tell the presenter: open in Chrome, click once (audio), **F** fullscreen,
  **P** presenter window on the laptop screen, **N** notes, **B** blackout.
  Deep links: `index.html#<scene>/<beat>`.
- Rehearse once with the clicker: clickers send PageDown/PageUp, which work.

## Time estimates (honest)

A good scene takes real iteration: 30–90 minutes of build-and-look per scene
for Claude, more for shader-heavy heroes. Ten scenes at high quality is a
multi-session job. Ship a complete but simpler version first (ink and
instancing scenes), then upgrade the 2–3 key scenes to hero quality.
