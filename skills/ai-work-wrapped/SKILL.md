---
name: ai-work-wrapped
description: Use when someone wants a "Spotify Wrapped for work", "AI Work Wrapped", "my year with Claude Code at work", or a shareable story of how AI changed the way they work and build. Measures what the local Claude Code logs and git history can prove, then interviews the person to fill the gaps the logs cannot see (the switch date, milestones, products, internal agents, what Claude builds versus what runs the product), and builds a Wrapped-style story page, a share card, an optional narrated 9:16 reel and a post caption. Every number has a source, nothing private is shown, nothing is uploaded. Needs Claude Code.
argument-hint: [project folder, default ~/ai-work-wrapped]
---

# AI Work Wrapped

Spotify Wrapped, but for work. It tells the story of how someone works with AI: how often, how much, what they built around it, and what it is for. The logs give the numbers. The interview gives the meaning. The output is a page people tap through, a share card, and if they want it, a narrated vertical video and a post.

Built on [claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk (MIT), which scans Claude Code history into a personal Wrapped. This skill adds the work layer on top: commits, agents, products, the team, and the interview that finds what is missing. Pin and licence: [UPSTREAM.md](UPSTREAM.md).

## The three rules that make it worth posting

1. **Every number has a source.** Measured numbers come from the scripts. Typed-in numbers come from the person, with where they read them and the date, written into `story.json` under `sources`. If a number cannot be checked, round it down and say so ("60+" instead of an unverified 92), or leave it out. Never fill a gap with a guess. Details: [references/honesty-and-privacy.md](references/honesty-and-privacy.md).
2. **Nothing private.** No prompt text, no project folder names, no client names, no internal URLs. The build drops the first prompt and the project list on purpose. Before anything is shared, run the checklist in the same file.
3. **Built with is not run on.** If the person builds products with Claude Code, the story must say what actually runs inside the product. Otherwise readers take the API value slide as the product's AI cost. The interview asks this (Q10).

## Workflow

Work in a project folder, by default `~/ai-work-wrapped/`. Copy [example/story.json](example/story.json) there as a starting point only for its shape; every value in it is fictional and must be replaced.

### 1. Measure

```bash
bash <skill>/scripts/scan.sh ~/ai-work-wrapped            # claude-wrapped scan: hours, prompts, models, tools, personality
python3 <skill>/scripts/extra_stats.py --project ~/ai-work-wrapped --since <start date> \
  --repos <code folders> --author <commit email> --author "<commit name>" --skills ~/.claude/skills <code folders>
```

- The scan needs git and Node 18+, takes a minute or two on a big history, and reads only `~/.claude`.
- Ask for the start date (Q2) and commit identities (Q3) before running `extra_stats.py`. If they have no git history, skip it; the slides fall back to prompts.
- Claude Code deletes sessions older than 30 days by default. If the scan's `coverage.partial` is true, tell them in one line where the history starts.

### 2. Show what the logs say, then find the gaps

Give a short read-back first, in plain words: active days, hours, top model, agents started, commits, the biggest day, anything surprising. Ask whether it matches how the period felt. Mismatches are the best questions ("Your commits peak in September but your prompts peak in July. What happened?").

Then run `python3 <skill>/scripts/gaps.py --project ~/ai-work-wrapped`. It lists every slide as READY, ASK or OFF and points each ASK to a question in [references/interview.md](references/interview.md).

Interview rules:
- At most three questions per round. Say which ones are optional. One round per topic, in the order of the story.
- Offer what you already know as the default ("The logs say you started on March 2. Is that the day you switched, or just the oldest session left?").
- Ask for the source with every typed-in number ("Where can you read that? A screenshot of the stats page is perfect.").
- Optional slides the person skips stay off. A shorter honest story beats a long padded one.
- Write each answer into `story.json` right away, and its source into `sources`.

### 3. Build and check

```bash
python3 <skill>/scripts/build.py --project ~/ai-work-wrapped     # dist/<name>-ai-work-wrapped-<year>.html
python3 <skill>/scripts/export_cards.py --project ~/ai-work-wrapped   # dist/share-cards/*.png (Chrome + Playwright)
```

Open the page and tap through it yourself before handing it over. Check every slide for text that overflows, empty slides, and wording that reads oddly in the first person. `?mute=1` starts muted, `?reel=1` plays the short cut. Slide order follows `story.order` if set.

### 4. Optional: narration and reel

Only if they want a video. Write `narration.json` (one line per reel slide, spoken by a narrator persona) following [references/narration-and-post.md](references/narration-and-post.md), get their approval on the script, then:

```bash
python <skill>/scripts/render_voice.py --project ~/ai-work-wrapped     # open-weight TTS, see the script header for setup and timing
python3 <skill>/scripts/build.py --project ~/ai-work-wrapped && python3 <skill>/scripts/render_reel.py --project ~/ai-work-wrapped
```

Render the reference voice first and let them listen before rendering every line. Transcribe the finished lines back (any speech-to-text model) and compare with the script; names and numbers are where text-to-speech fails.

### 5. Caption and final check

Draft the post with the structure in [references/narration-and-post.md](references/narration-and-post.md). Then run the pre-post checklist in [references/honesty-and-privacy.md](references/honesty-and-privacy.md) on the page, the card, the video and the caption, and tell the person what you checked. Publishing is their call: never post for them.

## Files

| Path | What it does |
| --- | --- |
| `scripts/scan.sh` | Clones the pinned claude-wrapped once and runs its scan into `data/` |
| `scripts/extra_stats.py` | Commits by your own identities, parallel sessions started, tool calls per MCP server, SKILL.md files |
| `scripts/gaps.py` | Slide-by-slide list of what is ready and which interview question fills the rest |
| `scripts/build.py` | Assembles one offline HTML file from the upstream player, `template/` and the project |
| `scripts/export_cards.py` | Saves the four share-card colourways as PNG |
| `scripts/render_voice.py`, `scripts/render_reel.py` | Narration with Qwen3-TTS, then a 1080x1920 MP4 with the voice mixed in |
| `template/slides.js`, `template/card.js`, `template/extra.css` | The work slides and the share card |
| `example/` | A complete fictional project (person and products are made up) to see every slide |
