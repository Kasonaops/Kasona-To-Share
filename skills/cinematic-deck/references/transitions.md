# Transitions

A transition composites two **finished** scene images (post-processed, text
included). Both scenes keep updating while it runs, so motion continues
through the cut.

## Built-in set

| name | look | dur | use for |
|---|---|---|---|
| `fade` | cross-dissolve | 0.9 | neutral, mood shifts; use rarely |
| `iris` | lens opens from the anchor, refractive rim | 1.5 | zoom into a detail of the previous image |
| `zoom` | radial blur dolly through the anchor | 1.4 | "go inside"; energetic |
| `push` | page push with motion blur | 1.1 | next step in a sequence |
| `blinds` | louvre slats flip top→bottom | 1.6 | contrast, "on the other hand" |
| `tiles` | grid flips in a wave from the anchor | 1.7 | many parts, recombination |
| `burn` | noise burn with ember edge | 2.0 | the old idea is destroyed or replaced |
| `ink` | domain-warped flood from the anchor | 2.2 | slow, emotional, the close |
| `cut` | hard cut with a flash | 0.25 | punchlines |

Going back plays the *outgoing* scene's `enterWith` in reverse. With
`uDir = -1`, `push` and `blinds` mirror automatically.

## The anchor

`anchor(s)` on the **outgoing** scene returns `{x, y}` in virtual pixels. The
runtime converts it to `uAnchor` (uv). Point it at the object the next idea
grows out of: the highlighted agent, the marker on a chart, the end of a path.

## Writing your own

```js
// deck.config.js
transitions: {
  shutter: {
    dur: 1.2,
    ease: ease.io3,                 // import { ease } from './engine/math.js'
    sfx: ['click', { gain: .6 }],
    frag: /* glsl */ `
      void main(){
        float bands = step(fract(vUv.x*8.0), uP);
        o = mix(A(vUv), B(vUv), bands);
      }`,
  },
}
```

Available in `frag`: `A(uv)`, `B(uv)`, `uP` (eased 0..1), `uAnchor`, `uAsp`
(width/height), `uDir` (±1), `uTime`, `uRes`, `vUv`. Prepend `hash + noise`
from `glsl.js` for noise.

Rules:
1. At `uP = 0` the output must equal `A(vUv)`, and at `uP = 1` exactly
   `B(vUv)`. Otherwise the cut pops. Check `seekTransition(k, 0.01)` and
   `seekTransition(k, 0.99)`.
2. Correct aspect for anything round: `(vUv - uAnchor) * vec2(uAsp, 1.0)`.
3. Keep the duration at 2.2 s or less. A transition is punctuation, not content.
4. Distort with purpose: one idea per transition (a lens, a page, a burn).
