/* ============================== share card (canvas, 1080x1920) ==============================
   Safe to post: no prompt text, no project folder names, only totals and what story.json says publicly. */
const Card = (() => {
  const THEMES = [
    { name: 'orange', bg: C.orange, fg: C.ink, panel: C.ink, pfg: C.cream, ac: C.cream },
    { name: 'ink',    bg: C.ink,    fg: C.cream, panel: C.orange, pfg: C.ink, ac: C.lime },
    { name: 'sky',    bg: C.sky,    fg: C.ink, panel: C.ink, pfg: C.sky, ac: C.orange },
    { name: 'forest', bg: C.forest, fg: C.mint, panel: C.sun, pfg: C.ink, ac: C.sun },
  ];
  let theme = 0, blob = null;
  const imgs = {}; const load = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const slug = (NAME === 'My' ? 'my' : NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  async function draw() {
    const th = THEMES[theme]; const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
    try { await document.fonts.load('800 100px "Bricolage Grotesque"'); await document.fonts.load('700 30px "JetBrains Mono"'); } catch {}
    for (const [i, p] of PRODUCTS.slice(0, 2).entries()) imgs[i] ||= await load(p.logo);
    const F = (w, s, fam = 'Bricolage Grotesque') => `${w} ${s}px "${fam}", Arial, sans-serif`;
    const M = (w, s) => F(w, s, 'JetBrains Mono');
    const fit = (txt, w, max, min, weight = 800) => { let s = max; x.font = F(weight, s); while (s > min && x.measureText(txt).width > w) { s -= 2; x.font = F(weight, s); } return s; };
    const ell = (txt, w) => { if (x.measureText(txt).width <= w) return txt; while (txt.length > 1 && x.measureText(txt + '...').width > w) txt = txt.slice(0, -1); return txt + '...'; };
    x.fillStyle = th.bg; x.fillRect(0, 0, 1080, 1920);
    x.fillStyle = th.panel; x.globalAlpha = .9; x.beginPath(); x.arc(980, 170, 230, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
    x.fillStyle = th.ac; x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = 70 + 16 * Math.sin(a * 6); x.lineTo(980 + r * Math.cos(a), 170 + r * Math.sin(a)); } x.fill();
    // header
    x.fillStyle = th.fg; x.font = M(700, 30); x.fillText(`AI WORK WRAPPED ${YEAR}`, 80, 120);
    const hs = fit('with Claude Code', 640, 96, 60); x.font = F(800, hs); x.fillText(NAME === 'My' ? 'My year' : `${NAME}'s year`, 80, 230);
    x.font = F(800, hs); x.fillText('with Claude Code', 80, 322);
    // personality panel
    const p = D.personality || {};
    x.fillStyle = th.panel; roundRect(x, 70, 380, 940, 330, 44); x.fill();
    x.fillStyle = th.pfg; x.font = M(700, 26); x.fillText('MY CLAUDE PERSONALITY', 120, 450);
    const ps = fit(p.name || 'The Builder', 840, 120, 60); x.font = F(800, ps); x.fillText(p.name || 'The Builder', 120, 450 + ps + 10);
    { const lg = (p.legend || []).map(l => `${l.letter} ${l.word}`).join('  ·  '); let fs = 34; x.font = M(700, fs); while (fs > 18 && x.measureText(lg).width > 840) { fs -= 1; x.font = M(700, fs); } x.fillText(lg, 120, 668); }
    // two columns
    const colY = 790; const col = (title, items, cx) => { x.fillStyle = th.fg; x.font = M(700, 26); x.fillText(title, cx, colY);
      items.slice(0, 3).forEach((it, i) => { x.font = F(800, 46); x.fillText(`${i + 1}`, cx, colY + 80 + i * 74); x.font = F(700, 44); x.fillText(ell(it, 400), cx + 46, colY + 80 + i * 74); }); };
    col('TOP MODELS', (D.models || []).map(m => m.name), 80);
    col('TOP TOOLS', (D.tools || []).map(t => t.name === 'MCP' ? 'Connectors (MCP)' : t.name), 560);
    // stats grid
    const stats = [[fmt(streakN), 'day streak'], [fmt(activeDays.length), `days active since ${dateLong(FIRST)}`],
      [fmt(hours), 'hours in Claude Code'], COMMITS ? [fmt(COMMITS), 'commits of my own'] : [short(T.prompts || 0), 'prompts']];
    stats.forEach(([v, l], i) => { const sx = 80 + (i % 2) * 480, sy = 1090 + Math.floor(i / 2) * 215;
      x.fillStyle = th.fg; x.globalAlpha = .12; roundRect(x, sx - 10, sy - 10, 450, 195, 30); x.fill(); x.globalAlpha = 1;
      const vs = fit(v, 400, 92, 44); x.fillStyle = th.fg; x.font = F(800, vs); x.fillText(v, sx + 24, sy + 90); x.font = M(700, 22); x.fillText(ell(l.toUpperCase(), 410), sx + 24, sy + 145); });
    // what I build: logos or names
    if (PRODUCTS.length) {
      x.fillStyle = th.fg; x.font = M(700, 26); x.fillText('WHAT I BUILD', 80, 1572);
      x.fillStyle = '#FFFFFF'; roundRect(x, 70, 1596, 940, 190, 36); x.fill();
      const two = PRODUCTS.slice(0, 2), cw = 940 / two.length;
      two.forEach((pr, i) => { const cx = 70 + cw * i + cw / 2, im = imgs[i];
        if (im) { let w = Math.min(cw - 80, 400), h = im.height * w / im.width; if (h > 140) { h = 140; w = im.width * h / im.height; } x.drawImage(im, cx - w / 2, 1691 - h / 2, w, h); }
        else { x.fillStyle = C.ink; const s = fit(pr.name, cw - 80, 64, 30); x.font = F(800, s); x.textAlign = 'center'; x.fillText(pr.name, cx, 1691 + s / 3); x.textAlign = 'left'; }
        if (i) { x.fillStyle = C.ink; x.globalAlpha = .15; x.fillRect(70 + cw * i - 1, 1626, 3, 130); x.globalAlpha = 1; } });
    }
    // footer
    x.fillStyle = th.fg; x.globalAlpha = .25; x.fillRect(80, 1816, 920, 3); x.globalAlpha = 1;
    const foot = ST.card?.footer || PRODUCTS.map(p => (p.url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')).filter(Boolean).join('  ·  ').toUpperCase();
    x.font = M(700, 24); x.fillText(ell(foot, 640), 80, 1868);
    x.textAlign = 'right'; x.font = M(700, 22); x.fillText(`since ${dateLong(FIRST)}, ${FIRST.slice(0, 4)}`, 1000, 1868); x.textAlign = 'left';
    return c;
  }
  function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  async function render(el) { const c = await draw(); blob = await new Promise(r => c.toBlob(r, 'image/png')); const img = el.querySelector('#cardImg'); if (img.src) URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob); }
  return {
    async exportAll() { const out = []; const keep = theme; for (let i = 0; i < THEMES.length; i++) { theme = i; const c = await draw(); out.push([THEMES[i].name, c.toDataURL('image/png')]); } theme = keep; return out; },
    mount(el) {
      const sw = el.querySelector('#swatches');
      sw.innerHTML = THEMES.map((t, i) => `<button style="background:${t.bg}" class="${i === theme ? 'on' : ''}" data-i="${i}" aria-label="${t.name} theme"></button>`).join('');
      sw.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); theme = +b.dataset.i; sw.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)); render(el); Music.tap(); });
      el.querySelector('#saveBtn').onclick = e => { e.stopPropagation(); if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${slug}-ai-work-wrapped-${YEAR}.png`; a.click(); };
      el.querySelector('#shareBtn').onclick = async e => { e.stopPropagation(); if (!blob) return; const file = new File([blob], `${slug}-ai-work-wrapped-${YEAR}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: `${POSS} ${YEAR} AI Work Wrapped` }); } catch {} }
        else { el.querySelector('#saveBtn').click(); } };
      el.querySelector('#replayBtn').onclick = e => { e.stopPropagation(); Player.go(1); };
      render(el);
    },
  };
})();
if (params.has('export')) document.fonts.ready.then(() => Card.exportAll()).then(list => { const pre = document.createElement('pre'); pre.id = 'exp'; pre.textContent = JSON.stringify(list); document.body.appendChild(pre); });
