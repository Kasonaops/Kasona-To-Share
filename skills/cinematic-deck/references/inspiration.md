# Inspiration and where the ideas came from

This skill was built after a talk deck that looked like a film ("The Last Boring Slide", a keynote made as one WebGL page). Take the ideas, never the code or the assets. Everything in `examples/` and `template/` was written from scratch.

## Reference 1: the original keynote

- Public link: https://claude.ai/artifact/Cy2d8Vn63CnzCtonA1LSah (a section is addressable with `#swarm`). The page needs a sign-in to render, so it could not be inspected frame by frame while writing this. What is known from the skill's own description: real-time scenes, click-driven beats, shader transitions, procedural sound, speaker notes.

## Reference 2: a business keynote built the same way

A screen recording of a pitch deck for a retail-marketing company, made with the same approach and shared with us as a screen recording. It is not reproduced here (third-party work, and it shows a brand that is not ours). The technique notes, which are what is worth taking:

| Beat | What it does | Why it works | Where it lives here |
|---|---|---|---|
| Opening object | One physical object, a receipt coming out of a printer, carries the first claim | The audience grasps the subject before reading a word | `template/src/scenes/opening.js` (raymarched object as the opening image) |
| Count-up on a swarm | A huge number runs up while a cloud of particles fills the screen | The size is felt before it is read | `examples/signal-filter.js`, `template/src/scenes/growth.js` (live counter) |
| Grid filter | A grid of cells sweeps over the cloud, most particles drop out, a small share remains with two figures | Filtering becomes visible, not described | `examples/signal-filter.js` |
| Particles resolve into clusters | Noise gathers into three shapes | Segments appear out of nothing | `template/src/scenes/question.js` (GPU particles, loose cloud to ring), `crowd.js` (instanced swarm, one lit) |
| Cycle diagram | A closed loop that draws itself, nodes lighting in turn | An automated process reads as one machine | `template/src/scenes/fork.js` (a diagram that draws itself) |
| Bars and a timeline | Two or three bars grow, a timeline draws left to right | Results and journey in one glance | `template/src/scenes/growth.js` |
| Closing ring | A glowing ring around the final question | The talk ends on the audience's decision | `question.js` (final hold) |

## What was changed on purpose

- **A caption for every number**, and "Illustration" for every schematic. The reference showed large figures without sources.
- **No causal funnel without data behind it.** The sieve stage carries no number.
- **Figures in one constant** so they can be refreshed before each use.
- **Offline fonts and a single file**, so a deck opens in a meeting room without network.

## Using the references yourself

Show Claude the reference (a screen recording works), then ask: "list the beats and the technique behind each one, then rebuild the idea from scratch in this skill's engine, with our own claims and our own numbers." Do not ask it to reproduce a deck.
