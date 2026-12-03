# Techniques cookbook

Patterns that make scenes look expensive while staying fast and seekable.
Each one points to an example in `template/src/scenes/`.

## Ground rules

1. **Motion is a function of `s`.** Compute positions from `s.k(...)`,
   `s.since(b)` and `s.t`. Do not integrate state frame-by-frame (`x += v*dt`)
   unless it is pure decoration (drift, flicker). Seeking, going back and
   screenshots then all just work.
2. **Linear HDR in, post out.** Lights, emissives and highlights above 1.0 are
   what bloom feeds on. Keep backgrounds dark-but-not-black (0.004–0.03 linear),
   so the vignette and grain have something to shape.
3. **Budget:** aim for 60 fps on the presenting laptop at 1080p. Rough costs:
   instanced meshes are cheap up to ~50k, points up to ~200k, full-screen
   raymarch at 0.6 scale with ≤128 steps, one shadow-casting light.
   Use `?q=0.75` as the emergency lever on weak machines.
4. **One hero per scene.** One object or effect carries the image; the rest is
   atmosphere.

## Raymarched SDF hero — `opening.js`

- Define `float map(vec3 p)` and include `glsl.march` *after* it
  (`calcNormal`, `raymarch`, `softShadow`, `ambientOcc`, `camRay`).
- Blend primitives with `smin(a, b, k)`; animate `k` and positions by uniforms
  driven from `s.k()`.
- Glossy look without an HDRI: `studioEnv(reflect(rd,n), key, fill)` ×
  `fresnel()`, plus a "thickness" glow: sample `map(p - n*0.35)` to fake
  subsurface light in thin parts.
- Render into `i.gfx.target({scale: .6})`, then `i.gfx.copy(low, rt)`.
- Frame the hero off-centre (shift the camera target) to leave room for type.

## Instanced crowd — `crowd.js`

- One `InstancedMesh`, `setMatrixAt` + `setColorAt` per frame (fine up to
  ~20k on the CPU; move to a vertex shader beyond that).
- Two layouts (scatter, grid) and a per-instance `delay` (distance from a point
  plus a bit of noise). Then `q = ease(clamp((since - delay) / dur))` gives a
  wave-like regroup.
- The "special one": hide its instance and draw a separate HDR mesh
  (`MeshBasicMaterial` with colour × 6) so it blooms on its own.
- Label it in 2D: `const p = i.project(worldPos, cam)` in `update`, then
  `two.ring()` / `two.callout()` in an `ink` callback. Return it from
  `anchor()` so the next transition grows out of it.

## Data as architecture — `growth.js`

- Bars as real boxes on a floor with one shadow-casting directional light.
  `box.translate(0, .5, 0)` once, then animate `scale.y`.
- The **camera move is the argument**: `track([[0, eye0], [1, eye1]], pull)`.
  Close and low, the curve looks flat; pulled back, it is a wall.
- A counter text bound to the same progress (`counter.set(...)` every frame).
- The marker: emissive on one bar plus a projected callout.

## Self-drawing diagram — `fork.js`

- Background: a cheap full-screen `warp()` field in dark tones. It stops the
  screen from feeling like a slide.
- Geometry in virtual px: `two.bezier(p0, p1, p2, p3)` → points →
  `two.strokePath(ctx, pts, progress, {width, color, dash})`.
- Labels with `style: 'type'`, a travelling dot with `shadowBlur` as a cheap
  2D glow.
- Use this pattern for timelines, flows, org changes, before/after. Anything
  where 3D would be decoration.

## GPU particles — `question.js`

- `THREE.Points` with a per-point `seed` attribute and **all motion in the
  vertex shader** from `uTime` and one progress uniform (`uGather`). That is
  free on the CPU and seekable.
- Morph between two shapes (`mix(cloud, halo, g)`), with each point's `g`
  offset by its seed for an organic gather.
- Additive blending, `depthWrite: false`, colour > 1 for bloom.
- Keep text legible: shape the particles around the text (ring), not behind it,
  and give the text `shadow: 30`.

## More recipes (not in the examples)

- **Planet / sky:** sphere SDF + `fbm3` surface + rim `pow(1-dot(n,v), 3)`
  atmosphere. Sky: gradient by `rd.y`, sun disc `pow(max(dot(rd,sun),0), 800)`.
- **Water / floor reflection:** render the scene mirrored (`camera` with
  `scale.y = -1` around the plane) into a half-res target, then sample it in
  the floor shader with an `fbm` offset.
- **Depth of field:** render a three.js scene with a `depthTexture`
  (`target({depth: true})` and attach `new THREE.DepthTexture()`), compute
  CoC in a pass, and blur with a 12–16 tap disc.
- **Paper / poster scenes:** draw entirely in `ink` (`ctx` shapes and text)
  over a flat `pass` with grain. That is legit and often the strongest scene.
- **Text as object:** render text into a `CanvasTexture` and map it onto 3D
  planes (signs, cards, screens) for in-world type.
- **Chain reaction:** dominoes or tiles; rotation angle per instance from
  `delay = index * gap`. The wave front is `since - delay`.
- **Volumetric light:** a radial blur pass from the light's projected
  position over a thresholded copy of the frame ("god rays").

## Debugging

- A shader compile error shows in the console with the line number. The
  check script fails on console errors.
- Black scene: `render` didn't draw into `rt`, a camera is missing
  `resize`, or the HDR values are tiny. Raise `exposure` to test.
- Text not visible: `show()` not called every frame, or the beat index is
  wrong (`s.k(1, ...)` stays 0 on beat 0).
- Run `scripts/check.py --scene <id> --after 0.5 --after 3` to see a beat
  mid-animation and settled.
