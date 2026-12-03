# Dramaturgy: turning a talk into scenes and beats

A cinematic deck is not slides with effects. It is a sequence of **images that
argue**. The engine does the cinema. This file covers what makes it a talk.

## 1. From storyline to scenes

1. Write the talk as **one sentence per idea** before any visual work. Five to
   fifteen sentences make a 10–25 minute talk.
2. Each sentence becomes **one scene**. If a sentence needs two images, it is
   two ideas: split it.
3. For each scene, find a **visual metaphor that makes the claim without the
   text**. Test: mute the headline. Does the image still say it?

| Claim type | Metaphors that work | Engine technique |
|---|---|---|
| Scale / "one of many" | crowd → grid → one lights up | InstancedMesh, per-instance colour |
| Compounding / exponential | rising columns, camera pulls back | track() camera, emissive marker |
| Fragility / misalignment | an arrow drifting 1° off target over distance | line ink + long camera dolly |
| Choice / divergence | a path that forks, one branch lit | ink strokePath + bezier |
| Convergence / focus | particles gather into a ring or a shape | vertex-shader particles |
| Origin / emergence | separate blobs merge into one form | SDF smooth-min raymarch |
| Time / deadlines | a calendar, a clock, a horizon line | text grid in ink + shader light |
| Hidden structure | x-ray / wireframe reveal of an object | two materials, mask transition |
| Chain reaction | dominoes, falling tiles, a wave crossing a grid | delay = distance, eased per instance |
| Uncertainty | fog, depth of field, cones of possible futures | fbm haze, fan of strokes |
| Being early | "you are here" marker on a curve | project() callout |

Avoid metaphors that are only decoration (spinning logos, generic "tech" grids,
floating cubes). If the image would fit any talk, it fits none.

## 2. Beats

A beat is **one press of the clicker**. Every scene has 2–4 beats:

- **Beat 1 — the image.** Visual only, or a small kicker label. Give the
  audience 2–4 seconds to look before you speak.
- **Beat 2 — the turn.** The headline lands; the image changes meaning
  (grid forms, camera pulls back, the path forks).
- **Beat 3 — the proof or the twist** (optional). A marker, a number, a caption
  with the source.
- **Beat 4 — the hold** (optional, for the end of a section). Everything
  settles; the room reads.

Rules:
- One new thing per beat. If a beat brings both text and a camera move, stagger
  them (`s.k(b, 0, 1.2)` for the move, `s.k(b, 1.0, 2.2)` for the text).
- The scene must look finished at every beat, not only at the last one.
  Someone may stop there for questions.
- Beats are where sound lands (`beats[].sfx`). Small, rare, meaningful: one
  sound for the turn of the scene, not one per beat.

## 3. Text on screen

- **Headline:** one sentence, at most ~9 words, 80–130 px on the 1920×1080
  frame. It is the claim, not a topic label ("Week 28 looks like everything",
  not "Growth").
- **Accent:** at most one phrase per headline in `*asterisks*` (accent colour).
- **Kicker:** small mono label top-left ("03 — Compounding"). It helps people
  find their place again.
- **Caption:** 18–22 px mono, low contrast. Sources go here. Anything that is
  invented, modelled or a scenario says so: *"Illustration: …, not real
  data."* The audience is moved by the images. Honest captions keep that fair.
- **Never** paragraphs on screen. The speaker notes carry the paragraphs.
- Keep text in the left or lower third and the image focus elsewhere. Check
  readability at every beat in the contact sheet.

## 4. Speaker notes

Every beat has a `note`: **what to say and what to do** (pause, point, wait).
Write it in the speaker's voice, short enough to glance at. Stage directions
are fine: "Pause two seconds." The presenter window (press **P**) shows the
current and next note.

## 5. Transitions carry meaning

Choose the transition by the **relationship between two ideas**, not by taste:

| Relationship | Transition |
|---|---|
| zoom into a detail of the previous image | `iris` or `zoom` with `anchor()` on that detail |
| same topic, next step | `push` |
| contrast / "but" | `cut` or `blinds` |
| the old idea is destroyed | `burn` |
| a mood shift, slowing down | `ink` or `fade` |
| many small parts recombine | `tiles` |

Use 3–5 different transitions in a talk, not all of them. `anchor()` is the
most important tool here. If the next scene grows out of a specific object,
let the transition start at that object.

## 6. Pacing and sound

- Opening: silence plus one moving object. No title card needed; the gate shows
  the title.
- Middle: alternate **dense** scenes (3D, camera moves) with **quiet** ones
  (ink diagrams on a calm background). Constant spectacle numbs.
- Ambient bed (`ambient` per scene, per beat): drone for weight, air for space,
  pulse for tension. Move it slowly, and change it at turns only.
- Close: one question or one call to action, then a long hold. Leave it on
  screen during Q&A.

## 7. Anti-patterns

- Effects that do not serve the claim (bloom on everything, random particles).
- Text that repeats what the speaker says word for word.
- More than one idea per scene; more than ~4 beats per scene.
- Unsourced numbers presented as facts.
- Scenes that only work while animating (frozen frame is unreadable).
- A transition on every beat. Transitions belong between scenes only.
