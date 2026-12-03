---
name: cinematic-deck
description: Build cinematic, WebGL-rendered keynote presentations as one self-contained HTML file. Each idea is a real-time 3D/shader scene with click-driven beats, animated type, scene transitions, procedural sound, speaker notes and a presenter view. Use when someone wants a talk or keynote that looks like a film or motion-design piece rather than slides ("cinematic presentation", "WebGL deck", "talk like a movie", "presentation with 3D scenes", "rebuild something like The Last Boring Slide"). Not for ordinary business decks, which belong in a slides tool.
---

> **Using it for a brand or a business pitch?** Read [references/brand-integration.md](references/brand-integration.md) first: it adds a claims check, an honesty layer for numbers and a delivery checklist on top of the generic workflow. Lessons from real builds: [references/lessons.md](references/lessons.md). Where the ideas came from: [references/inspiration.md](references/inspiration.md).

# Cinematic deck

A talk becomes a sequence of **scenes**: small real-time programs (three.js
and GLSL) that each turn one claim into one moving image. A press of the
clicker advances a **beat** inside the scene. After the last beat, a
**transition** shader blends into the next scene. The runtime in `template/`
handles time, navigation, type, post-processing, sound, HUD, notes, the
presenter window and a headless test API. Per talk, you write only scenes.

## When to use / not

Use for keynotes, conference talks, launches and internal "big moment"
presentations where the visuals should carry the argument. Do **not** use it
for content-heavy decks with tables and dense text, decks other people must
edit, or anything that must open in PowerPoint or Google Slides. Say so and
suggest a normal slides output instead.

## Workflow (details: references/workflow.md)

1. **Intake.** Ask once: audience, length, the one-sentence takeaway, source
   material, look direction (the engine is style-neutral), presenting machine
   and sound. If the user already said how to proceed, follow that.
2. **Outline first.** Make a table: claim → metaphor → beats → transition →
   source. Get approval before writing code. Use
   `references/dramaturgy.md` for the metaphor table, the beat pattern and the
   text rules.
3. **Scaffold:** `bash scripts/new_deck.sh <dir>` (copies `template/`,
   installs three and esbuild, builds once).
4. **Build scene by scene** from `src/scenes/_blank.js`; register each in
   `src/deck.config.js`. API: `references/scene-api.md`. Visual recipes:
   `references/techniques.md`. Transitions: `references/transitions.md`.
5. **Check every scene visually:** `node build.mjs` then
   `python3 scripts/check.py dist/index.html --scene <id> --after 0.6 --after 3`.
   Read the PNGs and fix what you see. Then run the full check and review
   `shots/contact.png` as a storyboard.
6. **Deliver** `dist/index.html` (single file, works offline). Send it, and
   publish it as an artifact if the user wants a link. Give the presenter
   keys (F, P, N, B, M) and say plainly that fps must be tested on the
   presenting machine.

## Non-negotiables

- **One claim per scene, one metaphor per claim, 2–4 beats.** Every beat must
  read as a finished still.
- **Motion is a pure function of the state `s`** (`s.k(beat, t0, t1, ease)`,
  `s.since(b)`, `s.t`). That keeps seek, back-navigation and screenshots
  correct.
- **Headlines are claims**, at most ~9 words, with at most one `*accent*`. No
  paragraphs on screen; paragraphs go into `beats[].note`.
- **Honesty:** every number has a source caption, and every scenario or model
  is labelled "Illustration: …". Cinematic persuasion raises the bar for
  this, it does not lower it.
- **Original work:** write your own shaders and scenes. Do not copy code,
  assets or distinctive designs from existing decks or demos the user shows
  as inspiration. Take the *ideas* (structure, pacing, techniques) and build
  them freshly.
- Never claim it runs at 60 fps unless it was measured on real hardware.
  Headless SwiftShader proves correctness only.

## Files

- `template/`: the project copied per talk. `src/engine/` is the runtime
  (deck, gfx and post, type and ink, audio, transitions, glsl chunks,
  presenter). `src/scenes/` has five worked examples (SDF hero, instanced
  crowd, data-as-architecture with camera keyframes, self-drawing diagram,
  GPU particles) plus `_blank.js`.
- `scripts/new_deck.sh`: scaffold. `scripts/check.py`: headless render check
  (screenshots per beat and transition, console errors, blank-frame
  detection, contact sheet).
- `references/`: `dramaturgy.md`, `scene-api.md`, `techniques.md`,
  `transitions.md`, `workflow.md`, `brand-integration.md` (brands and pitches),
  `lessons.md` (what broke and how it was fixed), `inspiration.md` (reference
  keynotes and the techniques taken from them).
- `examples/signal-filter.js`: a worked scene that is not in the original
  template: a counter runs up, a swarm of dots meets a sieve, almost all stop,
  one gets through. For "we filter the noise for you" claims.
