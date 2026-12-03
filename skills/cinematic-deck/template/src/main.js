import { createDeck } from './engine/deck.js';
import config from './deck.config.js';

createDeck(config).catch((err) => {
  console.error(err);
  window.__deckError = String(err);
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;inset:20px;color:#f66;font:13px/1.4 monospace;white-space:pre-wrap;z-index:9';
  el.textContent = String(err && err.stack ? err.stack : err);
  document.body.appendChild(el);
});
