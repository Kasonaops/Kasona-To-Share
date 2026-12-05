# Upstream pin

| | |
|---|---|
| Source | [nateherkai/claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk |
| Licence | MIT, copy in [LICENSE-upstream](LICENSE-upstream). The AIS logo in upstream `assets/` is a trademark and is not used here |
| Pin | `83ac1a55bb032adff4013f70aed72f4f346928f4` ("README: even screenshot grid") |
| How it is used | `scripts/scan.sh` and `scripts/build.py` clone the pinned commit into `.upstream/` (git-ignored) on first use. The scan (`scripts/wrapped.mjs`) runs unchanged. `build.py` takes the stylesheet, music engine, shapes, helpers and player from `assets/template.html` by line number, and replaces the slides and share card with `template/` |

## Our changes on top of upstream

- `template/slides.js`: new work slides (switch date, commit curve with milestones, hours note, built-with, dictation, delegator with MCP groups, builder, team, framed value slide, product slides in brand colours, pattern, finale with calls to action). The days, words, biggest day, top model, clock and personality slides are adapted from upstream's.
- `template/card.js`: share card with commits, products and the person's name; adapted from upstream's card.
- `build.py` drops the first prompt and the project list, and adds a reel mode (`?reel=1`) that waits for narration.
- No AIS branding. The credit line to claude-wrapped stays on the summary slide.

## Updating the pin

The build reads the template by line number. After moving the pin, build `example/` and tap through every slide; `build.py` stops with an error if the player section moved.
