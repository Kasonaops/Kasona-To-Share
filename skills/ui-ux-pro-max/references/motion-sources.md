# Motion sources: which one for what

Local Kasona addition, not part of the upstream skill. Checked 2026-12-02. The longer version with reasoning is on the Notion page "Front-End UI" (julian-shares), section "Motion-Quellen". More sources (Remotion showcase, HyperFrames catalog, LottieFiles, charts, 3D) with access route and robots signals: [patterns/choosing-a-video-approach.md](../../../patterns/choosing-a-video-approach.md), section "Where to find visual inspiration".

> "AI can make the motion graphics now, but it still needs your taste." These sources supply taste and vocabulary. What we build always uses our own colours, fonts and data.

## By purpose

| Purpose | Source |
|---|---|
| Inspiration (what could it look like) | Eyecandy, Prompt Motion, Savee |
| Ready-made components (code we may use) | React Bits |
| Motion prompts (how to describe movement to an AI) | Prompt Motion, MotionSites |
| Reference for taste (what good looks like) | Motionographer, Savee |

## The six sources

| Source | What it is | Use it for | Access and rights (checked 2026-12-02) |
|---|---|---|---|
| [Prompt Motion](https://prompt-motion.com/) | Gallery of about 220+ motion videos made with Claude, each with its prompt and, where there is one, the skill; creators credited (sourced from X posts). Filters: Prompt, Skill, Popular | Learning motion prompts: how movement, timing and scene order are described. Look reference for code-built video scenes | **Browse by hand only.** robots.txt disallows ClaudeBot, anthropic-ai, Claude-Web, GPTBot; `ai-train=no`, `use=reference`. Videos and prompts belong to their authors: take the idea, write your own prompt. Linked skills only after checking the licence in their repo |
| [Eyecandy](https://eyecannndy.com/) | Library of film techniques, 5,000+ GIFs, one page per named technique (crash zoom, speed ramping, parallax, cut-ins, infinite zoom, conveyor) | Vocabulary: name the technique in the brief, the prompt or the edit request ("crash zoom onto the number"). Mood boards | No robots.txt found. Reading single pages is fine, no bulk access. GIFs come from other people's films, no licence stated: reference only, never in a video |
| [React Bits](https://reactbits.dev/) | Open-source animated React components: UI, animations, backgrounds, text animations, micro-interactions. Four variants each (JS/TS, CSS/Tailwind), install via shadcn or jsrepo CLI, `llms.txt` for agents | Ready-made components: text animations and backgrounds for landing pages and HTML video scenes. Check against this skill's animation rules first (`reduced-motion`, `duration-timing`, `transform-performance`) | robots allows all. Licence **MIT + Commons Clause**: fine inside apps, websites and products, also commercial; do not sell or redistribute the components themselves. Keep the copyright notice. React Bits Pro is paid (not bought) |
| [MotionSites](https://motionsites.ai/) | Paid library of 500+ prompts for animated hero sections and landing pages, meant for Lovable, Bolt, Cursor or Claude. Strongest at animated and 3D heroes, backgrounds | Motion prompts for landing pages. Their prompt structure (layout, fonts, animation, responsive behaviour, dependencies, content) as a template for our own | robots allows all. Third-party listings say 3 free prompts, then a yearly or one-off fee (not confirmed). Buying is Julian's call. Watch for look-alike domains (motionsite.ai) |
| [Savee](https://savee.com/) | Visual bookmarking for designers: save via browser extension and app, discover related images, boards, plus After Effects and Figma templates | Reference for taste and inspiration: one board per brand, curated by people. Before a new look, pick 3 to 5 images and describe them in words in the brief | robots allows public pages (settings and profiles disallowed). Images belong to their creators: reference only |
| [Motionographer](https://motionographer.com/) | Motion design magazine since 2006: studio work, studio stories, Motion Awards, Motion Plus Design conference | Reference for taste: quality bar for titles, transitions, kinetic type. Who made what (studios, credits), trends | robots allows all except admin. Work is copyrighted: watch, describe, do not copy |

## Rules

1. References only: no mirroring, no bulk access. Where an AI crawler is disallowed, a person browses.
2. Never copy videos, GIFs, images or prompts verbatim. Code only where the licence allows, with its notice.
3. Check every borrowed movement against this skill's rules: `references/quick-reference.md` §7 Animation (`duration-timing`, `easing`, `exit-faster-than-enter`, `motion-meaning`, `excessive-motion`) and §1 `reduced-motion`.
4. In rendered video (Remotion, HyperFrames) use only animation that can be played frame by frame. Components with their own clock (requestAnimationFrame, real-time GSAP) must be moved onto the timeline first.
