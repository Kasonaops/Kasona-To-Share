# Scene API and runtime reference

Engine source: `template/src/engine/`. Read the files when in doubt: they are
small and commented.

## Project layout

```
src/deck.config.js   title, fonts, post defaults, extra transitions, scene order
src/scenes/*.js      one file per scene (copy _blank.js)
src/engine/*         runtime (do not fork per talk unless needed)
src/index.html       page shell (HUD, notes, gate, loader)
assets/fonts/        Family_Name-700.woff2 → embedded by build.mjs
build.mjs            → dist/index.html (single self-contained file)
```

## Scene definition

```js
export default {
  id: 'growth',                 // unique, URL-safe (#growth/2)
  title: 'Compounding',         // notes + presenter
  enterWith: 'iris',            // transition INTO this scene; reversed when going back
  ambient: { drone, air, pulse, pitch },   // 0..1 each (pitch ~0.8..1.3); set on enter
  post: { ... } | (s) => ({ ... }),        // finishing, see "Post"
  hud: { color: 'css' | (s) => 'css', hidden: false },
  beats: [
    { note: 'what to say', sfx: 'chime' | ['chime', {gain, pitch, pan, delay}] | [[...],[...]],
      ambient: { pulse: .5 }, auto: 6 /* seconds → auto-advance */ },
  ],
  notes: 'fallback note for beat 1',
  create(i) { ...; return instance; },
};
```

### Instance (all optional)

| method | called |
|---|---|
| `async init()` | once at load (preload, build geometry) |
| `enter(s)` | each time the scene becomes active (reset JS-side state here) |
| `beat(b, s)` | when beat `b` starts (forward only) |
| `update(s)` | every frame while visible (also during transitions) |
| `render(rt, s)` | draw the HDR frame into `rt` (MSAA, depth). Default: clear |
| `resize(view)` | on window resize; update camera aspect here |
| `pointer(type, mouse, s)` | 'move' / 'down' / 'up'; return `true` on 'up' to stop click-to-advance |
| `anchor(s)` | `{x, y}` in virtual px: where transitions out of this scene originate |
| `exit()` | after the scene has fully left |

## Context `i` (passed to `create`)

| key | what |
|---|---|
| `THREE` | three.js namespace |
| `gfx` | render targets and passes (below) |
| `view` | frame geometry (below) |
| `renderer` | the WebGLRenderer (shadows: `i.renderer.shadowMap.enabled = true`) |
| `text(str, opt)` | create a Text item in this scene's type layer |
| `ink(fn)` | register `fn(ctx, s, view)` 2D drawing in virtual px; return `false` if nothing drawn |
| `two` | 2D helpers: `strokePath`, `bezier`, `ring`, `callout` |
| `project(vec3, camera)` | world → `{x, y, behind}` virtual px (labels on 3D objects) |
| `sfx(name, opt)` / `ambient(p, tau)` | sound (no-ops headless) |
| `ease`, `math` | easing set; `clamp lerp remap smooth damp track rng noise1 bump` |
| `glsl` | GLSL chunks: `hash noise sdf march color light base` |
| `rng(seed)` | seeded RNG with `.range .int .pick .gauss` |
| `mouse` | `{x, y}` virtual px, `{nx, ny}` −1..1, `{sx, sy}` smoothed (use for parallax) |
| `headless`, `cfg`, `def` | flags/config |

## State `s` (update/render/ink)

| key | meaning |
|---|---|
| `t`, `dt`, `time` | scene seconds, frame delta, global seconds |
| `beat`, `beats` | current beat index, count |
| `since(b)` | seconds since beat `b` started, `-1` if not reached |
| `k(b, t0, t1, ease=io3)` | **the workhorse**: eased 0..1 of a move that runs from `t0` to `t1` seconds after beat `b` started |
| `at(b)` | 1 if beat `b` reached else 0 |
| `enter`, `exit` | 0..1 transition progress (incoming / outgoing) |
| `dir` | +1 entered forward, −1 entered backward |

Going **back** a beat jumps to the settled state of the previous beat (all
`k` values = 1). That is why visuals must be functions of `s`, not
accumulated in `update`.

## Text

```js
const h = i.text('Week 28 looks like *everything.*', {
  x: 160, y: 250, size: 84,          // virtual px; y = top of caps (valign 'top')
  font: 'display'|'text'|'mono'|'serif'|'<css family>', weight: 650, italic: false,
  color: '#f2f2f0', accent: '#ffc98a', alpha: 1,
  align: 'left'|'center'|'right', valign: 'top'|'middle'|'bottom'|'baseline',
  width: 1100, leading: 1.08, tracking: -0.02, upper: false, shadow: 0,
});
h.show(p, { style, by, stagger, ease });  // call every frame with a progress
h.set('new string'); h.opt({ color: '#fff' }); h.bounds(); h.dx/h.dy offsets
```

Styles: `fade`, `rise`, `drop`, `track`, `blur`, `mask` (slides up from behind
its baseline), `type` (typewriter with cursor), `scramble` (decoding glyphs).
`by`: `line` | `word` | `char`. Hide with `show(1 - s.k(...))`.

## gfx

```js
const rt = i.gfx.target({ scale: .5, depth, samples, type, filter, wrap, mips, w, h, count });
const fx = i.gfx.pass(fragSource, { uFoo: 0, uTex: null }, { blend: 'none'|'alpha'|'add'|'premul' });
fx.u.uFoo.value = 1; fx.render(rt);   // frag gets vUv, uRes, uTime; writes `o`
i.gfx.draw(scene, camera, rt, { clear: true, color: 0x000000 });
i.gfx.copy(srcRT, dstRT); i.gfx.clear(rt, color);
```

Passes are GLSL ES 3.0 (`texture()`, `out o`). Work in **linear HDR**: values
above 1 bloom. Render expensive passes into a `scale: .5–.7` target and
`copy` up.

## Post (per scene)

`exposure 1, bloom 0, threshold 1, radius 1, tone 'aces'|'soft'|'none',
contrast 1, saturation 1, tint [1,1,1], lift 0, vignette .25, grain .04,
aberration 0`. Deck-wide defaults in `config.post`. Text is stamped after post,
so it is never bloomed or tone-mapped.

## Sound

`sfx` names: `tick click type pluck chime glass whoosh swell thump drop shimmer
paper rise`. Options `{gain, pitch, pan, delay, wet}`.
Ambient bed: `drone`, `air`, `pulse` (soft heartbeat, tempo × `pitch`).
All procedural WebAudio. Starts after the gate click; **M** mutes.

## Transitions

Built in: `fade iris blinds burn push tiles ink zoom cut`. Add more in
`config.transitions` as `{dur, ease, sfx: ['name', opt], frag}`. See
`transitions.md`.

## Keys and URL

| key | action |
|---|---|
| → Space PgDn Enter ↓ / click | next beat (finishes a running transition first) |
| ← PgUp Backspace ↑ / right-click | previous beat (settled) |
| Home / End | first / last scene |
| F | fullscreen · **N** notes overlay · **P** presenter window · **H** HUD |
| M | mute · **B** or **.** blackout · **R** restart scene |

URL: `#sceneId/beat` or `#3` deep-link (skips gate), `?q=0.75` render scale,
`?nohud`, `?headless&w=1280&h=720` (test API), `?presenter`.

## Headless API (`window.deck`)

`scenes()`, `seek(k, beat, after)`, `seekTransition(k, p)`, `frame(dt)`,
`next()`, `prev()`, `goTo(k, dir)`. Used by `scripts/check.py`.
