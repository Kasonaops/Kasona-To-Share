# The gap interview

The logs know when and how much. They do not know why, for what, or what it changed. These questions fill exactly that gap. `scripts/gaps.py` tells you which ones are still open; ask only those.

How to ask:
- Read back what the data already says before asking. People correct a wrong default faster than they answer an open question.
- At most three questions per round. Mark optional ones as optional.
- For every number they type in, ask where they read it and when. That goes into `story.sources`.
- If an answer sounds bigger than the data supports, ask how it was counted. Do not argue; agree on a smaller, provable version.
- Write the answer into `story.json` immediately, in the field named below.

## Q1. Who is this about? (cover)

"What name should the story use, and in one line, what were you building in this period?"

Fields: `name`, `fullName`, `cover.tagline`. The tagline should name the work, not the tool ("Nine months of building Acme Notes"), and stay under 15 words.

## Q2. When did it start? (intro, every count)

"The oldest session I can see is on <date>. Is that when you really switched to working this way, or just how far back the history goes? What did you work with before?"

Fields: `start.date`, `start.from`, optional `start.headline`. A meaningful start date (the switch, a new job, a launch) makes every number after it mean more. If the history is cut off (`coverage.partial`), say so on the cover line instead of pretending the year started there. Optional `window.since` sets the period the days slide counts ("since mid July"), useful when the first weeks were a trial.

## Q3. Whose commits are yours? (days, growth, card)

"Which email addresses and names do you commit with? And which folders hold your code?"

Used as `extra_stats.py --author ... --repos ...`. Bots, teammates and merge commits are left out. If they also commit from other machines, the local count is a floor; say "at least".

## Q4. What happened along the curve? (growth, optional)

Show them the monthly bars first. "Two or three moments that changed how you work in this period? A tool you dropped, a hire, a launch, a habit."

Field: `milestones` as `{month: "YYYY-MM", text}`. Their own milestones, marked as such in `sources`; the chart does not prove them.

## Q5. What is not in the hours? (hours, optional)

"These hours are only Claude Code. Do other systems work for you on top, like automations, other models, scheduled agents?"

Field: `hoursNote` with `title`, `text`, optional `logo`. This is where "and the automations run on top" lives. No number unless they can show one.

## Q6. Do you talk or type? (dictation, optional)

"Do you dictate to your computer? If yes, which app, and can you send a screenshot of its statistics page?"

Field: `dictation` with up to four `tiles` (`value`, `label`) and optional `image`. Copy numbers exactly from the screenshot, with its date in `sources`. Ranking claims ("top 5%") only if the app itself states them.

## Q7. How do you delegate? (delegator)

Show the top MCP servers from `extra.json`. "How should these be labelled for an outsider? Any you would rather not name? Do you start agents outside Claude Code that should count, like cloud agents or scheduled runs, and where can you see that number?"

Fields: `delegator.groups` (label to list of server names; unnamed servers drop out), `delegator.extraAgents` (`label`, `count`, plus a source). Server names can reveal internal systems: group them under neutral labels ("Database", "Data providers") when in doubt.

## Q8. What did you build around the AI? (builder)

"Beyond prompting: how many repositories, custom skills, your own MCP servers, databases or vector stores? Where can each number be counted?"

Fields: `builder.tiles` (up to four, `value` and `label`), optional `builder.table` (`title`, `cols`, `rows`) for a per-product comparison, `builder.foot`. `extra.json` has the skill-file count and repositories with commits. Round unverified counts down and add a plus ("60+").

## Q9. Who is on the team that is not a person? (team, optional)

"Do you run internal agents or bots? For each one: its job, which department, and is it live today or a draft?"

Fields: `team.count`, `team.label`, `team.departments` (up to six, `name` and one-line `text`), `team.note`, `team.closer`. Count only what runs today. Drafts and paused bots are left out, and the inventory date goes into `sources`.

## Q10. What does Claude build, and what runs the product? (value, built-with)

"The value slide shows what your Claude Code work would cost at API prices. Readers may think that is what your product's AI costs. What actually runs inside your product, and where do your real costs sit?"

Fields: `value.framing`, `builtWith.headline`, `builtWith.note`. This is the most misread number in the story. One plain sentence fixes it ("Claude helps build our products, it does not run them").

## Q11. What are the products? (built-with, product slides, finale)

For each product: "Name, link, and one line for what a user gets. Should it get its own slide? If yes: an eyebrow, a headline, and three steps of what it does, in your users' words. Logo file and brand colours?"

Fields per entry in `products`: `name`, `url`, `cta`, optional `logo` (path in `assets/`), `logoDark`, `logoChip`, `colors` (`bg`, `fg`, `ac`), and `slide` with `eyebrow`, `headline`, `steps` (`label`, `text`), `highlightLast`, `footer`. Brand colours come from their real design files, not guesses. Product claims must be things the product does today.

## Q12. What is the pattern? (pattern, optional)

"Looking at what you built, what do the products have in common in how they use AI? Two steps, in order."

Fields: `pattern.kicker`, `pattern.headline`, `pattern.steps` (`title`, `text`), optional `pattern.images` (`src`, `label`). Screenshots must hold no customer data: public examples or demo accounts only.

## Q13. What is your rule? (persona, optional)

"If you had to put how you use AI into one sentence, what is it?"

Field: `persona.rule`, optional `persona.desc` to replace the generated personality text.

## Q14. What should someone do after watching? (finale)

"One action per product, the way you would say it to a friend."

Field: `cta` on each product, `finale.headline` and `finale.headline2`. An invitation, not a sales line.

## Q15. Where does each typed-in number come from? (sources)

Before building, read back every number that did not come from the scripts and confirm its source and date. Field: `sources`, one entry per slide. This is what you check against when someone asks "how did you count that?".
