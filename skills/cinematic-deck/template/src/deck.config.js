// The talk: title, defaults and the ordered list of scenes.
import opening from './scenes/opening.js';
import crowd from './scenes/crowd.js';
import growth from './scenes/growth.js';
import fork from './scenes/fork.js';
import question from './scenes/question.js';

export default {
  title: 'Small Things, Compounded',
  // CSS font families for the type layer. Ship custom fonts via assets/fonts.
  fonts: {
    display: '"Inter Tight", "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif',
    text: '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif',
    mono: '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace',
  },
  background: 0x000000,
  msaa: 4,
  // Deck-wide post defaults; each scene can override with `post`.
  post: { grain: 0.035, vignette: 0.3 },
  // Extra transitions: { name: {dur, ease, sfx, frag} }
  transitions: {},
  scenes: [opening, crowd, growth, fork, question],
};
