// Presenter view: open the same file with ?presenter (or press P in the deck).
// Shows the current note large, the next note small, a timer and the outline.
// Talks to the deck over BroadcastChannel, so both windows must share an origin
// (same file:// path or same server).

export function presenter(cfg, channelName) {
  document.body.innerHTML = `
  <div id="pv">
    <header><span class="title"></span><span class="clock"></span><span class="timer" title="click to reset">00:00</span></header>
    <main>
      <section class="now"><h3></h3><p></p></section>
      <section class="next"><h5>Next</h5><p></p></section>
    </main>
    <nav></nav>
    <footer><button data-c="prev">← Prev</button><button data-c="black">Blackout (B)</button><button data-c="next">Next →</button></footer>
  </div>`;
  const css = document.createElement('style');
  css.textContent = `
  html,body{background:#111;color:#ddd;margin:0;font:16px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;overflow:auto!important}
  #pv{display:grid;grid-template-rows:auto 1fr auto auto;height:100vh;padding:20px 28px;box-sizing:border-box;gap:16px}
  header{display:flex;gap:24px;align-items:baseline;color:#888;font-variant-numeric:tabular-nums}
  header .title{flex:1;color:#bbb} header .timer{font-size:28px;color:#fff;cursor:pointer}
  main{display:grid;grid-template-columns:2fr 1fr;gap:28px;min-height:0}
  .now h3{margin:0 0 10px;color:#888;font-weight:500;font-size:14px;letter-spacing:.06em;text-transform:uppercase}
  .now p{font-size:30px;line-height:1.35;color:#fff;margin:0}
  .next{border-left:1px solid #333;padding-left:24px;color:#999} .next h5{margin:0 0 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase}
  .next p{font-size:19px;margin:0}
  nav{display:flex;flex-wrap:wrap;gap:6px} nav button{background:#1c1c1c;color:#888;border:1px solid #2a2a2a;border-radius:6px;padding:6px 10px;cursor:pointer;font:inherit;font-size:13px}
  nav button.on{background:#fff;color:#000}
  footer{display:flex;gap:10px} footer button{flex:1;padding:16px;font:inherit;font-size:18px;background:#222;color:#fff;border:1px solid #333;border-radius:8px;cursor:pointer}`;
  document.head.appendChild(css);
  document.title = 'Presenter — ' + (cfg.title || '');

  const bc = new BroadcastChannel(channelName);
  let outline = [], k = 0, beat = 0, t0 = null;
  const $ = (s) => document.querySelector(s);
  const post = (msg) => {
    msg.id = Math.random().toString(36).slice(2);
    bc.postMessage(msg);
    window.opener?.postMessage({ __cine: 1, ...msg }, '*');
  };
  const send = (cmd, arg) => {
    if (t0 === null) t0 = performance.now();
    post({ type: 'cmd', cmd, arg });
  };

  function render() {
    if (!outline.length) return;
    const sc = outline[k];
    $('.title').textContent = cfg.title || '';
    $('.now h3').textContent = `${String(k + 1).padStart(2, '0')} · ${sc.title} · beat ${beat + 1}/${sc.beats.length}`;
    $('.now p').textContent = sc.beats[beat] || '—';
    let nk = k, nb = beat + 1;
    if (nb >= sc.beats.length) { nk = k + 1; nb = 0; }
    const ns = outline[nk];
    $('.next p').textContent = ns ? `${ns.title}${nb ? '' : ' (new scene)'} — ${ns.beats[nb] || '—'}` : 'End of talk';
    $('nav').innerHTML = outline.map((o, i) => `<button data-k="${i}" class="${i === k ? 'on' : ''}">${i + 1}. ${o.title}</button>`).join('');
  }

  const onMsg = (m) => {
    if (!m) return;
    if (m.type === 'outline') { outline = m.outline; k = m.k; beat = m.beat; render(); }
    if (m.type === 'state') { k = m.k; beat = m.beat; render(); }
  };
  bc.onmessage = (e) => onMsg(e.data);
  window.addEventListener('message', (e) => e.data?.__cine && onMsg(e.data));
  post({ type: 'hello' });
  if (!window.opener) setTimeout(() => !outline.length && ($('.now p').textContent =
    'Waiting for the deck… Open this view with P from the deck window (needed when running from file://).'), 1500);

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.c) send(b.dataset.c);
    if (b.dataset.k) send('goto', +b.dataset.k);
  });
  $('.timer').addEventListener('click', () => (t0 = performance.now()));
  window.addEventListener('keydown', (e) => {
    if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); send('next'); }
    if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); send('prev'); }
    if (e.key === 'b' || e.key === '.') send('black');
  });
  setInterval(() => {
    const d = new Date();
    $('.clock').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (t0 !== null) {
      const s = Math.floor((performance.now() - t0) / 1000);
      $('.timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }
  }, 500);
  return null;
}
