# Upstream pin

| | |
|---|---|
| Source | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), folder `.claude/skills/ui-ux-pro-max/` (data and scripts maintained in `src/ui-ux-pro-max/`) |
| Licence | MIT, copy in [LICENSE-upstream](LICENSE-upstream) |
| Current pin | `ec59711` on `main`, 2026-12-02 ("fix(design-system): pad terminal box lines by display width"). Latest tag is `v2.15.0` (2026-08-14); this pin is `v2.15.0-124-gec59711` |
| Previous pin | upstream `v2.2.1`, state of 2026-01-29 (`2ba6ca2`), taken over from the Antigravity setup in commit `facb1fd` (2026-09-08). 27 of 28 files were byte-identical to upstream; only `SKILL.md` had local edits |
| Scripts reviewed | 2026-12-02: standard library only, no network or subprocess calls; writes only with `--persist` / `--preview` into `design-system/` under `--output-dir`. Not yet executed here (Claude Code's classifier blocked running downloaded scripts); run the two test lines in [references/checking-for-updates.md](references/checking-for-updates.md) §5 once and note the date here |
| How to update | [references/checking-for-updates.md](references/checking-for-updates.md) |

## Our changes on top of upstream

Kept or added (all in the section "Kasona additions" at the end of `SKILL.md`, plus files):

- `references/motion-sources.md`: which motion source to use for what (new 2026-12-02).
- `references/checking-for-updates.md` and this file (new 2026-12-02).
- Inspiration link "20 Best AI Websites" (was a row `inspiration` in the domain table of the old SKILL.md; it is not a searchable domain, so it moved to the Kasona section).
- `antigravity-skills-creator.md` and `cloning_website.md`: unrelated protocols that were bundled into this folder in the Antigravity days. Kept unchanged; they are listed in `INDEX.md`.

Deliberately not carried over from the old local `SKILL.md`:

- Short description "UI/UX design intelligence with searchable database": upstream's long description is what makes the skill trigger.
- Script paths `.gemini/skills/ui-ux-pro-max/scripts/search.py`: Antigravity install path. Upstream now runs `scripts/search.py` from the skill folder, which works wherever the skill is installed.
- Hand-edited counts (67 styles, 96 palettes, 13 stacks): upstream's counts are current.
- English rewrite of the Vietnamese example and removal of the "context-aware retrieval prompt": upstream rewrote both sections (English example, retrieval steps under Step 2b).

`git show` of the commit "skills(ui-ux-pro-max): re-apply Kasona additions" shows exactly these changes; the commit before it is the pure upstream sync.
