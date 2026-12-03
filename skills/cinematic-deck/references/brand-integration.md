# Brand and pitch integration

Use this when a cinematic deck is not just a talk but carries a brand, a product claim or a pitch. The generic workflow stays as it is. This file adds a chain to run **before the outline is approved** and a delivery checklist.

## 1. What a deck is, and what it is not

A cinematic deck is a **live presentation**: one self-contained `index.html` that a person clicks through on stage or in a call. It is not an MP4. If it must also exist as a video, record the finished deck with a screen recorder. Do not port the scenes to a video framework.

| Job | Use |
|---|---|
| Keynote, investor or partner pitch, launch, an opener where the image carries the argument | this skill |
| A rendered video that is posted, mailed or embedded | a video tool (for example the Remotion pattern in this repository) |
| Dense slides that other people maintain or that must open in PowerPoint or Google Slides | a normal slides tool |

## 2. The chain before the outline

1. **Check what already exists.** Is there a deck, video or page that already makes this claim with an image that works? Start the scene from that image, not from a blank page.
2. **Take claims from a claims store, not from imagination.** Keep one file of approved claims and retired framings. Every headline is traced to a line in it. If you have no such file, write the three to five claims first and have the owner confirm them.
3. **Take wording from the brand's own word list.** Form of address (du or Sie), banned words, spellings.
4. **Take the look from brand files, never from taste.** The engine is style-neutral. Copy colours, fonts and logo into `src/deck.config.js` once, with the source file named in a comment.
5. **Run the honesty layer** (section 4).

## 3. Brand mapping

| Engine setting | What to put there |
|---|---|
| `background` | the brand's dark or light canvas. Never pure black for a brand deck |
| `fonts.display` | the headline face. Keep digits out of a decorative serif if the brand says so |
| `fonts.text` | the body and number face. Use tabular numerals for counters |
| accent in headlines (`*accent*`) | the brand accent. On light backgrounds use its darker, accessible variant |
| logo | the real logo file, drawn in an `ink` callback. A typeset name is not a logo |
| fonts offline | embed `.woff2` files via `assets/fonts` so the deck opens with the network off. Check the licence: SIL OFL fonts from Google Fonts allow embedding |

## 4. Honesty layer

Cinematic persuasion raises the bar for honesty. It does not lower it.

- **Every number has a caption** with source and date. Every scenario, schematic or density that is not a measurement is captioned "Illustration: ...".
- **Do not draw a funnel the data does not support.** Before you animate "N items become M results", check that the M really come from the N. If two counts live in different tables and nothing links them, show two separate true numbers and a schematic sieve with no figure between them. A funnel is a causal claim.
- **Put every figure in one constant** at the top of the scene, with a comment naming the source and the date, so it can be refreshed on the morning of the talk. Say in the speaker note that it must be refreshed.
- **Count what you mean.** If the number counts articles, call it articles, not signals.
- **Small real numbers can undercut a pitch.** If a true figure is small and proves nothing the audience cares about, leave it out and say why in the README. Do not replace it with a bigger number that means something else.
- Never claim a frame rate that was not measured on the presenting machine. Headless rendering proves correctness only.

## 5. Content rules to decide per brand

Write these down in the deck README before building:

- no prices or conditions in the picture
- no dash characters in on-screen text, if the brand voice forbids them
- for regulated topics: no buy, sell or hold recommendation, no price targets, no return promise. Scene notes count too
- no real customer data in a deck for a named person or firm. Use a labelled demo account
- no example companies from sectors the brand excludes

## 6. Output layout

```
output/<brand>/<yyyy-mm-dd>_cinematic-deck_<slug>/
  README.md         brief, audience, takeaway, claim sources, open points
  deck/             the scaffolded project (src/, build.mjs, package.json); no node_modules, no dist
  final/index.html  the single-file build
  shots/            check.py screenshots and contact.png
```

## 7. Delivery checklist (adds to workflow.md)

- [ ] Colours and fonts in the config match the brand source files.
- [ ] Every headline traces to a claim. Every number has a caption with source and date, or says "Illustration".
- [ ] Content rules from section 5 pass, in scenes and in speaker notes.
- [ ] Real logo, embedded fonts, the deck opens offline.
- [ ] `check.py` exits 0 and the contact sheet was read as a storyboard.
- [ ] Frame rate stated as "not measured" unless tested, with the `?q=0.75` fallback named.
- [ ] The owner approves the outline before code and the contact sheet before it is sent.
