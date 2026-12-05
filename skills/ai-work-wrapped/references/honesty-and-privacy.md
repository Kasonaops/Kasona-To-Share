# Honesty and privacy

A Wrapped is shared to be believed. One inflated number makes every other number look made up, and one leaked folder name can expose a client.

## Numbers

- **Measured** numbers come from `scan.sh` and `extra_stats.py`. Use them as they are.
- **Typed-in** numbers come from the person, with a source and a date in `story.sources`.
- **Not checkable**: round down and mark ("60+", "at least"), or leave out. Never fill a gap with an estimate that looks like a measurement.
- **Value at API prices** is token counts times list prices. It is not what anyone paid and not what the product's AI costs. The slide says the first part; `value.framing` must say the second when products are involved.
- **Totals versus the start date**: the build trims the calendar, prompts and active days to `start.date`. Hours, tokens and value come from the whole scan. If the start date cuts off a lot of history, say so in the caption or move the start date.
- **Rankings** ("top 5%") only when the source itself states them. The upstream top-percent estimate is not shown on any work slide.
- **Milestones and team inventories** are the person's own statements. Keep the inventory date in `sources`, and count only what runs today.

## What never appears

- Prompt text, including the first prompt of the year (the build sets it to null).
- Project folder names (the build drops the project list).
- Client, customer or deal names, internal URLs, database or workspace ids, server names that reveal infrastructure.
- Screenshots with customer data. Use public examples or demo accounts.
- Personal data of anyone other than the person, including teammates, unless they agreed.

The scan's own HTML in `data/` shows the first prompt and folder names. It stays on the computer. Never share `data/`.

## Pre-post checklist

Run this on the page, every share card, the video and the caption. Tell the person what you checked.

- [ ] Every number on screen is either measured or in `sources` with a date.
- [ ] Numbers match across page, card, narration and caption (for example the count of MCP servers).
- [ ] The value slide is framed: built with Claude versus what runs the product.
- [ ] No prompt text, folder names, client names, internal URLs or ids anywhere, including image files and `story.json` comments.
- [ ] Screenshots hold no customer data.
- [ ] Brand logos are the person's own or used with permission.
- [ ] The credit line to claude-wrapped (MIT) is on the summary slide, and "unofficial, not affiliated with Anthropic or Spotify" stays.
- [ ] Product claims describe what the product does today.

Publishing is the person's decision. Hand over the files and the checklist result; never post for them.
