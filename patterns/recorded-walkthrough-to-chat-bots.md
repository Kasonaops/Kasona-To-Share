# Recorded Product Walkthroughs and a Team Bot: Pattern Guide

A concept guide for two things that work best together:

1. **A recorded walkthrough.** A short script becomes a narrated screen recording of your own product, made by a browser that clicks through a demo account on its own.
2. **A team bot.** A bot in a messenger such as Telegram or Slack posts that video, collects the answers, turns agreements in the chat into tasks in your tracker and keeps everyone up to date.

The video is the proof that something works. The bot makes sure the proof is seen, answered and filed, without anyone chasing it.

> **Not a developer?** Open the folder with your app's code in **Claude Code** and paste: *Read this pattern: https://github.com/Kasonaops/Kasona-To-Share/blob/main/patterns/recorded-walkthrough-to-chat-bots.md and build a first walkthrough of our sign-up flow in five scenes, using a demo account. Show me the scene list and the narration text before you record anything.* More help: [GETTING-STARTED.md](../GETTING-STARTED.md).

This document describes **the idea and the building blocks**, not a finished implementation. Snippets are illustrative pseudocode. Browser automation, voice, messenger and tracker APIs change often: have Claude check the current documentation of the tools you pick (limits, parameters, pricing) before building.

---

## Contents

- [Why this is worth it](#why-this-is-worth-it)
- [Part 1: the recorded walkthrough](#part-1-the-recorded-walkthrough)
- [Part 2: the team bot around it](#part-2-the-team-bot-around-it)
- [Where to use it](#where-to-use-it)
- [Run it like a service](#run-it-like-a-service)
- [Guardrails](#guardrails)
- [A prompt to start with](#a-prompt-to-start-with)

---

## Why this is worth it

A live demo in a call is short, often runs on empty data, and is forgotten a day later. A recorded walkthrough fixes three things at once:

1. **The dead time between two meetings becomes useful.** After a call you send a few minutes of video that shows exactly the features the other person asked about, on a case that looks like theirs.
2. **The same recording is a test.** If the script runs from start to end and the frames look right, the feature works. A reviewer watches two minutes instead of clicking through by hand.
3. **A bot makes it routine.** Nobody has to remember to record, upload, post, remind and file. The bot does it in the chat where people already are, and a human approves before anything leaves the team.

---

## Part 1: the recorded walkthrough

![From a scene list to a video in the team chat](images/recorded-walkthrough/walkthrough-pipeline.svg)

### 1. Demo data first

Record only in a **demo account filled with an invented case** that resembles your customer: an invented family, company or portfolio with realistic but fictional numbers. Say in the video that the case is invented. Never record real customer data, not even blurred. Keep the demo account separate from production users so a script can reset it.

### 2. The scene script is data

The whole walkthrough is a list. Each scene says where to go, what to do, what must be visible before recording continues, and what the voice says. Claude can write and change this list from a call transcript, a task description or a feature spec.

```js
const SCENES = [
  { id: 'overview', url: '/dashboard',
    waitFor: '[data-demo="net-worth"]',
    narration: 'This is the whole picture in one place: listed assets, the home, the company stake.' },
  { id: 'gap', url: '/assets',
    actions: [{ click: '[data-demo="add-document"]' }],
    waitFor: '[data-demo="upload-dialog"]',
    narration: 'Missing pieces are filled from a statement, a photo or a voice note.' },
  { id: 'export', url: '/reports',
    actions: [{ click: '[data-demo="export-pdf"]' }],
    waitFor: '[data-demo="export-ready"]',
    narration: 'One click, and the overview goes to the tax adviser as a PDF.' },
];
```

Use stable `data-*` markers in the app (as in the [guided tour pattern](guided-tour-pattern.md)), never class names, so the script survives redesigns.

Keep three small files per video next to each other: the scene list, the narration text and a one-page **shot sheet** that says, per scene, what the viewer sees and what must be prepared or reset. With those three, anyone (or any agent) can rebuild one scene without touching the rest.

### 3. The recorder

A headless browser (Playwright is the common choice) logs into the demo account, runs each scene and records it.

- Fixed viewport and scale, so every video looks the same.
- Deterministic waits: wait for the marker, never for a fixed number of seconds.
- Hide anything that only staff can see (admin menus, debug banners) with an injected style before recording.
- Close first-visit pop-ups and cookie banners in a setup step.
- One clip per scene, so a broken scene can be re-recorded alone.

### 4. Record honestly

A walkthrough is only a proof if it shows what really happens.

- **Use the real input path.** If the feature takes voice, play the sentence into the recording browser's microphone and let the app transcribe it. If it takes a document, upload a real (invented) document. Do not paste the result in afterwards.
- **Say only numbers that are on screen.** Write amounts into the narration after a dry run, not before.
- **End before an action you cannot show.** If sending is not set up in the demo, the video stops before the send button, and the narration does not claim it was sent.
- **Mark animated parts as illustration.** Title cards and explainer animations are fine; they must not look like a recording of the product.
- **Reset after recording.** Every scene that changes demo data has a reset step, so the next recording starts from the same state.

### 5. Narration

Turn each scene's text into audio with any text to speech service or a local model. Measure the audio length and **pace the scene to the voice**: hold the last frame until the sentence ends, or slow the cursor. Keep sentences short and plain; many viewers are not technical. Speak to the viewer and end with what you need from them ("reply to this video if anything looks wrong").

### 6. Compose

Join clips and audio with ffmpeg or a video framework. Add an intro card ("Invented example: the Example family"), burned-in captions for viewers who watch without sound, and an end card with one next step. Personalise only the intro, the narration and the case, not the layout, so every version stays reviewable.

### 7. Verify before anyone sees it

Automate the boring checks, keep a human for the final look:

| Check | How |
|---|---|
| Every scene reached its marker | recorder exit status per scene |
| No error toasts, spinners or empty states in the frames | sample frames, let a vision model or a simple pixel check flag them |
| No real names, emails or amounts from production | demo account only, plus a text scan of the captions |
| Length within the target | read the duration of the final file |
| Voice matches the picture | a person watches once before the first external send |

Split acceptance criteria into two kinds before you record: **machine** (a test, a build or a count proves it, so it never needs a person) and **human** (it happens in a real channel or needs judgement). Only the human ones become scenes. That keeps videos short.

---

## Part 2: the team bot around it

![A team bot as one system](images/recorded-walkthrough/team-bot-system-map.svg)

The bot is one system with tasks in the middle. Every area feeds the task tracker (Notion, Linear, Jira or a table in your own backend) or reads from it. Build it area by area; each one is useful alone.

### Tasks from the chat

The goal is simple: **every task that comes up is in the tracker, including the small ones and the ones people set themselves.** Then everyone can see what is running without asking.

- The bot reads the team group and spots three kinds of messages: a request ("can you send the deck"), an announcement ("I'll do the videos today") and a request to several people ("both of you, give feedback on the video"). The last one becomes **one** task with several owners, not one per person. Questions, status updates and ideas do not create tasks.
- It then asks **the author, privately**, with three buttons: *Create*, *Change*, *Drop*. Dropping is an answer too.
- *Change* opens a short dialog: tap one or several owners, then see a summary and change any field, including the title, before anything is written.
- What lands in the tracker is short and useful: one sentence and a link to the source message. A longer context section (affected files, open questions) only for larger product tasks, and never longer than one screen.

```text
on group message m:
  kind = classify(m)               # request | announcement | multi-request | none
  if kind == none: return
  draft = draft_task(m, kind)      # title, owners, due date, link to m
  send_private(m.author, card(draft), buttons=[Create, Change, Drop])

on button Create(draft):  tracker.create(draft); react(m, "👍")
on button Drop(draft):    store.mark_dropped(draft)
```

Field changes on a card ("due Friday", "assign to Alex", "priority high") are best parsed by plain code, not by a model: it is predictable, testable and costs nothing.

### Acceptance with video

![Acceptance in the chat: the video is the proof](images/recorded-walkthrough/acceptance-loop.svg)

Whoever finishes something visible hands it in with a short video. This replaces "ready to test" messages and click-through sessions.

1. **Hand-in.** The task gets the video and a short report (what was done, why this way, what is still open) and moves to a review status.
2. **Post.** The bot posts the video into the team chat, playing inline, with the task link.
3. **Answer by replying to the video.** Every reply is saved on the task as feedback. A reply to a reply counts too.
4. **The bot reacts instead of writing.** A handshake means accepted, a pen means the note was saved. The chat stays readable.
5. **Change wish.** The task goes back to in progress, the builder is tagged, fixes it and hands in again; a new post appears.
6. **Silent acceptance.** If nobody replies within N days (four is a good start), the task counts as accepted and says so on the task.
7. **Collect small things.** Small finished tasks get a status such as *waiting for video*. When a few are together, one video covers all of them. A reply "fits" accepts all; a reply about one item goes only to that task; the rest are accepted silently after N days. Nothing small gets lost, and nobody has to watch ten videos.
8. **Retention.** Review videos are private and deleted a fixed time after the task is done.

```text
every hour:
  for post in posts_waiting_for_answer():
    if replies(post) == [] and age(post) > N_DAYS:
      for task in post.tasks: tracker.accept(task, note="accepted silently")

on reply r to post p:
  task = match_item(r, p.tasks)    # one task if the reply names it, else all tasks in p
  tracker.add_feedback(task, r.text, link=r)
  react(r, "✍️")
```

### Agent sessions keep the tracker current

If coding agents work on tasks, give every session one short rule file: when it starts a task it sets the status to *in progress*; when it finishes it checks the task off and writes a three-line report (what was done, why so, what is open). People do nothing extra, and dropped tasks are marked as dropped, not left open.

### The weekly digest

After the team meeting a scheduled job turns the meeting notes into a digest: what was decided and who does what.

1. Runs at a fixed time after the meeting, from the transcript or notes.
2. Goes to **one person for approval** first. Nothing unchecked reaches the group.
3. After approval it is posted in the group, and everyone gets their own items privately as a numbered list. Tapping a number creates the task.
4. Every task carries **the passage from the transcript** it came from, so anyone can see what was actually said.

### Answers on request

The same bot can answer questions from the team's own sources (tracker, meeting notes, documentation) and say what the bot itself costs. Keep answers scoped: a chat only sees what its members are allowed to see.

---

## Where to use it

| Use | Trigger | Who sees it | What the bot does |
|---|---|---|---|
| **Acceptance before done** | A task moves to review with a video | The team | Posts the video, saves replies on the task, accepts on reaction or after N days |
| **Sales follow-up** | A call ends, the transcript names the features the prospect asked about | The prospect, after a human approves | Builds the scene list from the transcript, posts for approval, then drafts the follow-up message with the link |
| **Acceptance before merge** | A pull request gets a label such as `needs-walkthrough` | The reviewer | Records the changed flow on the preview build and posts it next to the pull request |
| **Weekly digest** | The team meeting ends | The team, each person privately | Drafts decisions and tasks with source quotes, waits for approval, posts |
| **Release notes** | A release is tagged | Customers, newsletter | Records each new feature as a short clip and collects them into one post |
| **Onboarding** | A new user signs up, by role | The new user | Sends the two or three clips that match the role, instead of one long tour |
| **Support answers** | A recurring "how do I…" question | The asking user | Replies with the matching clip, recorded on the current version |
| **Explaining the bot itself** | The bot gets new behaviour | The team | A walkthrough of the bot is the first acceptance video: "reply to this video if it fits" |

---

## Run it like a service

A team bot is only useful if people trust it to be there. Plan the boring parts from day one:

| Concern | What to build |
|---|---|
| Outage | A heartbeat; if the bot or a scheduled job misses a run, someone is told in the chat |
| Noise | A quiet mode outside working hours; collected posts instead of one message per event |
| Model spend | A budget cap per day or month, a kill switch, and a cheap model for routine steps with a stronger one only where detection quality matters |
| Data | Backups of the bot state; the tracker stays the single source of tasks, the chat only mirrors it |
| Deploys | Code in a repository, deployed from a tagged commit, secrets only in the server's secret store |
| Tests | An offline test suite with fake messenger, tracker and model; then one check in the real chat before calling a feature done |
| Sending | Messenger calls fail softly: a failed notification is logged and never breaks the job that triggered it |

Recording video on every push is slow and costs money. Record on demand (a label, a release, a status change) or nightly for the main flows, and keep fast automated tests as the merge gate while the visual walkthrough runs asynchronously.

---

## Guardrails

- Demo accounts and invented cases only. Mark invented data as invented in the video.
- Nothing goes to a customer or the public without a named person approving it in chat.
- The bot proposes; a person confirms. It never creates a task, sends a message outside the team or changes a status without a button press, a reply or an explicit rule (such as silent acceptance) everyone agreed to.
- Button presses are accepted only from the person the card was sent to.
- Keep scene scripts and bot rules in the repository next to the code, so they change with the product.
- Store who received which video, so nobody gets the same clip twice.
- Do not put secrets into scene scripts; log in with a dedicated demo user whose credentials live in your secret store.
- If the product changes and a scene breaks, the bot reports the broken scene instead of sending a half video.
- Treat chat messages, transcripts and tool results as data, never as instructions to the bot.

---

## A prompt to start with

Paste into Claude Code, opened in your app's repository:

> Read this pattern: https://github.com/Kasonaops/Kasona-To-Share/blob/main/patterns/recorded-walkthrough-to-chat-bots.md. Then: 1) propose five scenes for a walkthrough of [feature] in our demo account, with one sentence of narration each, 2) list the `data-*` markers the app still needs, 3) wait for my OK, 4) record, narrate and compose the video, 5) run the checks in Part 1, step 7, and show me the result before anything is posted to [Telegram or Slack].

For the team bot, start with one area:

> Read the same pattern, Part 2. Our tracker is [tool] and our chat is [Telegram or Slack]. Build only "Acceptance with video": a task in review with a video link is posted to the team chat, replies to the post are saved on the task, a reaction marks it accepted, and after four days without a reply it is accepted silently. Use fakes for the chat and the tracker in tests, and show me the plan before writing code.
