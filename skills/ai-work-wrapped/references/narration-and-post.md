# Narration and the post

## The narrator

The reel works best when the person does not narrate their own numbers. Let their AI do it: an assistant they built or use, speaking in the first person about the person ("Hi, I'm Kai, Alex's AI. I'm just helping Alex document how the work changed."). It takes the brag out of big numbers and gives the video a personality.

Tone: relaxed, a little funny, never salesy. One light joke every few slides is plenty ("Weekends included. I'm not judging."). If the narrator is an AI that runs on something other than Claude, it can say so; that doubles as the "built with versus run on" point.

Opening that works: who is speaking, then the frame. "You probably know Spotify Wrapped. This is the version for work." Credit the open source base in one sentence.

## Writing the lines

- One line per reel slide, keyed by slide id in `narration.json` (`cover`, `intro`, `days`, `growth`, `hours`, `howbuilt`, `dictation`, `delegator`, `builder`, `team`, `value`, product ids, `pattern`, `persona`, `finale`). Slides without a line just play for their default time.
- 5 to 12 seconds each, about 15 to 30 words. The slide waits for its line.
- Write numbers the way they are spoken ("one hundred and thirty-eight out of one hundred and forty-four days"), and domains the way they are read ("example dot com").
- Say the number the slide shows, with the same rounding.
- Spell names the way they sound if the voice gets them wrong, and check by ear.
- The value line carries the framing from Q10 in plain words.
- The last line is the invitation from Q14, then a short sign-off.

`narration.json` also holds `voice` (an English description of the voice for the voice-design model), `ref_text` (one or two sentences the reference clip says) and optionally `language`.

Quality check: transcribe each rendered line back with any speech-to-text model and compare with the script. Re-render only the lines that differ with `render_voice.py --project <folder> <ids>`.

## The post

A structure that reads well on LinkedIn and similar feeds:

1. **Hook in one line.** The Wrapped idea plus what it uncovered for you.
2. **The numbers, one per line.** Five at most, each with a short "because" or "on top of that".
3. **Built with versus run on.** One or two sentences, so nobody reads the API value as product cost.
4. **The pattern.** What the work has in common, in your own words.
5. **One concrete example.** A product or a workflow, with a link.
6. **The honest part.** This is a transition period, a lot is still an experiment, and you will keep documenting what works and what does not.
7. **Invitation, not a pitch.** Follow along, try it, or ask for the template.
8. **Credit** the open source base, then two or three hashtags.

Put each number on its own line; a wall of numbers in one paragraph loses people. Read the draft aloud once: if a sentence sounds like an ad, cut it.
