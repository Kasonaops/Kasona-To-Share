/* ============================== slides (AI Work Wrapped) ==============================
   Every slide reads three sources: D (the claude-wrapped scan), G (data/extra.json from extra_stats.py)
   and ST (story.json, filled in the interview). A slide whose inputs are missing is skipped. */
const S = [];
const add = (o) => S.push(Object.assign({ dur: 7500, energy: 2 }, o));
const ST = D.story || {};
const NAME = ST.name || D.name || 'My';
const POSS = NAME === 'My' ? 'My' : `${NAME}'s`;
const topModel = (D.models || [])[0];
const hours = T.activeHours || 0;
const span = (a, b) => Math.round((dt(b) - dt(a)) / 864e5) + 1;
const addDays = (k, n) => { const d = dt(k); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const LAST = D.coverage.lastDay;
const FIRST = (ST.start && ST.start.date) || D.coverage.codeFirstDay || D.coverage.firstDay;
const sinceFirst = span(FIRST, LAST);
const HAS_G = !!(G && G.activity);
const ACT = HAS_G ? G.activity : (D.heat || {});
const activeDays = Object.keys(ACT).filter(k => k >= FIRST && k <= LAST && ACT[k] > 0);
const WIN = (ST.window && ST.window.since) || FIRST;
const winN = activeDays.filter(k => k >= WIN).length, winSpan = span(WIN, LAST), winPct = Math.round(winN / winSpan * 100);
const streakN = HAS_G ? G.streak[0] : (T.longestStreak || 0);
const COMMITS = HAS_G ? (G.commits || 0) : 0;
const PRODUCTS = ST.products || [];
const C = { orange:'#E2653A', ink:'#161412', cream:'#F3EEE3', lime:'#C8F43A', violet:'#6C4BFF', pink:'#FF7AB8', sky:'#55C6F5', sun:'#FFC53D', forest:'#0F3B2D', mint:'#A3F0C4', night:'#1A1240' };
const img = (src, alt = '', st = '') => src ? `<img src="${src}" alt="${esc(alt)}" style="width:100%;height:auto;display:block;${st}">` : '';
const pcard = p => `<div class="pcard">${p.logo ? img(p.logo, p.name) : `<b style="font-size:6cqw;color:${C.ink};text-align:center">${esc(p.name)}</b>`}</div>`;
const monthKeys = (() => { const out = []; let y = +FIRST.slice(0, 4), m = +FIRST.slice(5, 7); const ly = +LAST.slice(0, 4), lm = +LAST.slice(5, 7);
  while (y < ly || (y === ly && m <= lm)) { out.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { m = 1; y++; } } return out.slice(-12); })();
const mName = k => MONTHS[+k.slice(5, 7) - 1];
const tile = (d, bg, fg, value, label, count) => `<div class="tile pop" style="--d:${d}s;background:${bg};color:${fg};min-height:22cqw"><b ${count ? `data-count="${value}"` : ''} style="font-size:${String(value).length > 6 ? 8 : 10}cqw">${count ? 0 : esc(value)}</b><span>${esc(label)}</span></div>`;
const isNum = v => typeof v === 'number' && isFinite(v);

// cover
add({ id: 'cover', theme: 'cream', dur: 0, rd: 2600, energy: 0, html: () => `
  <svg class="ring" viewBox="0 0 200 200"><defs><path id="cp" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0"/></defs>
  <text fill="${C.orange}"><textPath href="#cp">ai work wrapped ${YEAR} &#183; ${esc(NAME.toLowerCase())} &#183; ai work wrapped ${YEAR} &#183; ${esc(NAME.toLowerCase())} &#183;</textPath></text></svg>
  ${shapes([{k:'flower',x:-18,y:68,w:56,c:C.orange,t:18},{k:'circle',x:72,y:3,w:32,c:C.sky,t:12}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${esc(ST.fullName || NAME)}</div>
    <div class="h1 a mt1" style="--d:.2s;font-size:17cqw">My ${YEAR}<br>AI Work<br>Wrapped</div>
    <div class="body a mt2" style="--d:.45s;max-width:74cqw">${esc(ST.cover?.tagline || `${sinceFirst} days of working with Claude Code.`)}</div>
    <div class="spacer"></div>
    <div class="a" style="--d:.7s"><button class="start" id="startBtn"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>Let's go</button></div>
    <div class="small a mt2" style="--d:.9s">${esc(ST.cover?.sources || 'Numbers from my Claude Code logs and my own commits.')}</div>
  </div>` });

// intro: the switch
if (ST.start && ST.start.date) add({ id: 'intro', theme: 'orange', dur: 6500, rd: 3800, energy: 1, html: () => `
  ${shapes([{k:'circle',x:58,y:-6,w:70,c:'#F08A5D',t:16},{k:'star',x:-10,y:70,w:46,c:C.ink,t:20,r:60},{k:'stripes',x:68,y:74,w:34,c:C.cream,o:.5}])}
  <div class="content" style="justify-content:center">
    <div class="kicker a" style="--d:.1s">${dateLong(FIRST)}</div>
    <div class="h1 a mt1" style="--d:.2s">${esc(ST.start.headline || (ST.start.from ? `I moved from ${ST.start.from} to Claude Code.` : 'I went all in on Claude Code.'))}</div>
    <div class="h3 a mt3" style="--d:1.3s">Here is what the ${sinceFirst} days since then looked like.</div>
  </div>` });

// days: one little calendar per month
if (activeDays.length) add({ id: 'days', theme: 'sky', dur: 9000, rd: 5200, energy: 2, html: () => {
  const vals = activeDays.map(k => ACT[k]).sort((a, b) => a - b); const q = p => vals[Math.floor(p * (vals.length - 1))] || 1;
  const q1 = q(.3), q2 = q(.55), q3 = q(.85);
  const col = v => !v ? 'rgba(22,20,18,.09)' : v <= q1 ? 'rgba(22,20,18,.28)' : v <= q2 ? 'rgba(22,20,18,.52)' : v <= q3 ? C.ink : C.orange;
  const cals = monthKeys.map((k, mi) => { const y = +k.slice(0, 4), m = +k.slice(5, 7) - 1; const first = new Date(y, m, 1), dn = new Date(y, m + 1, 0).getDate(); const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push('<i style="visibility:hidden"></i>');
    for (let d = 1; d <= dn; d++) { const dk = `${k}-${String(d).padStart(2, '0')}`; const off = dk > LAST || dk < FIRST;
      cells.push(`<i style="background:${off ? 'transparent' : col(ACT[dk] || 0)};${off ? 'outline:1px dashed rgba(22,20,18,.15);outline-offset:-1px;' : ''}--d:${(0.5 + mi*0.12 + d*0.006).toFixed(3)}s"></i>`); }
    return `<div class="mon"><div class="mn">${mName(k).slice(0, 3)}</div><div class="cal">${cells.join('')}</div></div>`; }).join('');
  return `<div class="content">
    <div class="kicker a" style="--d:.1s">Since ${dateLong(WIN)}</div>
    <div class="big a" style="--d:.25s;font-size:30cqw;line-height:.9;margin-top:1cqw" data-count="${winN}">0</div>
    <div class="h1 a" style="--d:.45s">of ${fmt(winSpan)} days.</div>
    <div class="h3 a mt1" style="--d:.8s">That's <span style="color:${C.orange}">${winPct}% of days</span>, weekends included.</div>
    <div class="months mt2" style="gap:5cqw;grid-template-columns:repeat(${monthKeys.length > 9 ? 4 : 3},1fr)">${cals}</div>
    <div class="spacer"></div>
    <div class="foot a" style="--d:2.2s">One square per day. Darker means a bigger day: ${HAS_G && COMMITS ? 'my Claude prompts plus my own commits' : 'my Claude prompts'}. Longest unbroken run: ${streakN} days.</div>
  </div>`; } });

// growth: commits (or prompts) per month, with the milestones from the interview
{
  const useC = HAS_G && COMMITS > 0;
  const mo = monthKeys.map(k => [k, useC ? (G.months[k]?.commits || 0) : Object.entries(D.heat || {}).filter(([d]) => d.startsWith(k) && d >= FIRST).reduce((a, [, v]) => a + v, 0),
    Object.entries(D.heat || {}).filter(([d]) => d.startsWith(k) && d >= FIRST).reduce((a, [, v]) => a + v, 0)]);
  const MARKS = Object.fromEntries((ST.milestones || []).map((m, i) => [m.month, [String(i + 1), m.text]]));
  if (mo.length >= 3) {
    const mx = Math.max(1, ...mo.map(r => r[1])); const peak = mo.reduce((a, b) => b[1] >= a[1] ? b : a);
    const step = 90 / mo.length, bw = step * .72, unit = useC ? 'commits' : 'prompts';
    const bars = mo.map(([k, v, pr], i) => { const h = Math.max(.8, v / mx * 40), x = 5 + i * step, y = 52 - h;
      return `<rect class="bar2" x="${x}" y="${y}" width="${bw}" height="${h}" rx="1.4" fill="${C.orange}" ${i === mo.length - 1 ? 'opacity=".75"' : ''} style="--d:${(.6 + i*.12).toFixed(2)}s"/>
        <text x="${x + bw/2}" y="${y - 1.8}" text-anchor="middle" fill="${C.cream}" class="fade" style="font:700 3px var(--mono);--d:${(1.2 + i*.12).toFixed(2)}s">${short(v)}</text>
        <text x="${x + bw/2}" y="57.5" text-anchor="middle" fill="${C.cream}" opacity=".7" style="font:700 3px var(--mono)">${mName(k).slice(0,3).toUpperCase()}</text>
        ${useC ? `<text x="${x + bw/2}" y="63" text-anchor="middle" fill="${C.orange}" style="font:700 2.8px var(--mono)">${pr ? short(pr) : ''}</text>` : ''}
        ${MARKS[k] ? `<g class="pop" style="--d:${(1.6 + i*.1).toFixed(2)}s;transform-origin:${x + bw/2}px ${y - 8}px"><circle cx="${x + bw/2}" cy="${y - 8}" r="3" fill="${C.sun}"/><text x="${x + bw/2}" y="${y - 6.9}" text-anchor="middle" fill="${C.ink}" style="font:800 3.2px var(--mono)">${MARKS[k][0]}</text></g>` : ''}`; }).join('');
    add({ id: 'growth', theme: 'night', dur: 9000, rd: 4500, energy: 3, html: () => `
      ${shapes([{k:'ring',x:60,y:-6,w:60,c:C.orange,o:.25,t:16}])}
      <div class="content">
        <div class="kicker a" style="--d:.1s">The curve</div>
        <div class="h2 a mt1" style="--d:.2s">From ${fmt(mo[0][1])} ${unit} in ${mName(mo[0][0])} to <span style="color:${C.orange}">${fmt(peak[1])}</span> in ${mName(peak[0])}.</div>
        <svg viewBox="0 0 100 70" class="mt3" style="width:100%;overflow:visible"><line x1="3" y1="52" x2="98" y2="52" stroke="${C.cream}" opacity=".3" stroke-width=".4"/>${bars}</svg>
        <div class="small mt1" style="opacity:.85">Bars: my ${useC ? 'own commits' : 'Claude prompts'} per month.${useC ? ' Orange numbers: my Claude prompts that month.' : ''}</div>
        <div class="mt2" style="display:grid;gap:2.2cqw">${Object.entries(MARKS).map(([k, [n, t]], i) => `<div class="a" style="--d:${(2 + i*.3).toFixed(1)}s;display:grid;grid-template-columns:7cqw 1fr;gap:3cqw;align-items:center"><span style="width:7cqw;height:7cqw;border-radius:50%;background:${C.sun};color:${C.ink};display:grid;place-items:center;font:800 3.6cqw var(--mono)">${n}</span><span style="font-size:4.2cqw;line-height:1.2"><b style="color:${C.sun}">${mName(k)}.</b> ${esc(t)}</span></div>`).join('')}</div>
        <div class="spacer"></div>
        <div class="h3 a" style="--d:2.8s">${esc(ST.growthCloser || 'It started slow. Then it did not stop.')}</div>
      </div>` });
  }
}

// hours, and what is not in the number
if (hours > 0) add({ id: 'hours', theme: 'sun', dur: 8000, rd: 4600, energy: 3, cue: 'impact', html: () => `
  ${shapes([{k:'circle',x:30,y:20,w:100,c:'#FFD36E',t:16},{k:'star',x:74,y:11,w:20,c:C.ink,r:90}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">Time well spent</div>
    <div class="spacer"></div>
    <div class="h2 a" style="--d:.2s">I spent</div>
    <div class="big a" style="--d:.35s;font-size:${bigSize(fmt(hours))}cqw" data-count="${hours}">0</div>
    <div class="h2 a" style="--d:.5s">hours in Claude Code.</div>
    <div class="h3 a mt2" style="--d:1.2s">That's ${fmt(Math.round(hours / 24))} full days.${T.claudeHours > hours ? ` Claude itself logged <b>${fmt(T.claudeHours)} hours</b> of work, since I run sessions side by side.` : ''}</div>
    <div class="spacer"></div>
    ${ST.hoursNote ? `<div class="a" style="--d:1.9s;display:grid;grid-template-columns:${ST.hoursNote.logo ? '17cqw 1fr' : '1fr'};gap:4cqw;align-items:center;background:#fff;border-radius:4cqw;padding:4cqw;box-shadow:0 1.2cqw 0 rgba(22,20,18,.12)">
      ${ST.hoursNote.logo ? `<div>${img(ST.hoursNote.logo)}</div>` : ''}
      <div><b style="font-size:4.4cqw;line-height:1.1;display:block">${esc(ST.hoursNote.title || 'Not in this number.')}</b><span style="font-size:3.4cqw;line-height:1.25;display:block;margin-top:1cqw">${esc(ST.hoursNote.text)}</span></div>
    </div>` : ''}
  </div>` });

// built with: Claude Code builds the products, it does not run them
if (ST.builtWith && PRODUCTS.length) add({ id: 'howbuilt', theme: 'cream', dur: 8000, rd: 3600, energy: 3, html: () => `
  ${shapes([{k:'flower',x:68,y:-8,w:46,c:C.orange,t:20,o:.9}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">How I build</div>
    <div class="h1 a mt1" style="--d:.2s;font-size:11cqw">${esc(ST.builtWith.headline || 'Claude Code is one of the main tools behind')}</div>
    <div class="spacer"></div>
    <div class="${PRODUCTS.length > 1 ? 'pair' : ''} a" style="--d:.9s">${PRODUCTS.slice(0, 2).map(pcard).join('')}</div>
    ${ST.builtWith.note ? `<div class="h3 a mt3" style="--d:1.5s">${esc(ST.builtWith.note)}</div>` : ''}
    <div class="spacer"></div>
  </div>` });

// prompts and words (story only, not in the reel)
if (T.prompts) {
  const novels = (T.claudeWords || 0) / 80000, nBooks = Math.max(1, Math.min(36, Math.round(novels)));
  const bookColors = [C.ink, C.orange, C.violet, C.cream, C.pink, C.sun, C.forest];
  add({ id: 'words', theme: 'lime', dur: 7500, energy: 3, reel: false, html: () => `
    <div class="content">
      <div class="kicker a" style="--d:.1s">The conversation</div>
      <div class="h1 a mt1" style="--d:.2s">I sent <span data-count="${T.prompts}">0</span> prompts.</div>
      <div class="h2 a mt2" style="--d:1.2s">Claude wrote back ${short(T.claudeWords)} words.</div>
      <div class="spacer"></div>
      <div class="books">${Array.from({ length: nBooks }, (_, i) => `<i style="height:${(nBooks > 18 ? 12 : 18) + (i*37)%(nBooks > 18 ? 8 : 14)}cqw;background:${bookColors[i % bookColors.length]};--d:${(1.8 + i*0.06).toFixed(2)}s"></i>`).join('')}</div>
      <div class="h3 a mt2" style="--d:2.4s">That's about ${fmt(Math.round(novels))} novels worth of words.</div>
    </div>` });
}

// dictation: numbers typed in from the dictation tool's own dashboard
if (ST.dictation && (ST.dictation.tiles || []).length) {
  const X = ST.dictation, cols = [[C.sun, C.ink], [C.mint, C.forest], [C.mint, C.forest], [C.sun, C.ink]];
  add({ id: 'dictation', theme: 'forest', dur: 9000, rd: 4800, energy: 3, html: () => `
  ${shapes([{k:'circle',x:68,y:-10,w:50,c:'#1B6B4A',t:18}])}
  <div class="content" style="padding-top:15cqw">
    <div class="kicker a" style="--d:.1s">${esc(X.tool || 'Dictation')}</div>
    <div class="h2 a mt1" style="--d:.2s">${esc(X.headline || 'I mostly talk to Claude.')}</div>
    <div class="tiles mt2">${X.tiles.slice(0, 4).map((t, i) => tile((.5 + i*.15).toFixed(2), cols[i][0], cols[i][1], t.value, t.label, isNum(t.value))).join('')}</div>
    <div class="spacer"></div>
    ${X.image ? img(X.image, 'dictation activity', 'border-radius:3.4cqw') : ''}
  </div>` });
}

// biggest day (story only)
if (D.biggestDay) {
  const b = D.biggestDay, bc = HAS_G ? G.biggestCommitDay : null;
  add({ id: 'bigday', theme: 'orange', dur: 8500, rd: 4500, energy: 3, reel: false, html: () => `
    ${shapes([{k:'circle',x:70,y:58,w:44,c:C.ink,t:20}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">My biggest Claude day</div>
      <div class="h1 a mt1" style="--d:.2s">${dateLong(b.date)} was a big one.</div>
      <div class="tiles mt3">
        <div class="tile pop" style="--d:.7s;background:${C.ink};color:${C.cream}"><b data-count="${b.prompts}">0</b><span>prompts</span></div>
        <div class="tile pop" style="--d:.85s;background:${C.cream};color:${C.ink}"><b>${fmt(b.sessions)}</b><span>sessions</span></div>
        <div class="tile pop" style="--d:1s;background:${C.cream};color:${C.ink}"><b>${b.claudeHours}</b><span>hours of Claude work in ${b.hours} real hours</span></div>
        ${bc && bc[0] ? `<div class="tile pop" style="--d:1.15s;background:${C.ink};color:${C.cream}"><b data-count="${bc[1]}">0</b><span>commits of my own on my biggest shipping day, ${dateLong(bc[0])}</span></div>` : ''}
      </div>
    </div>` });
}

// top model (story only)
if (topModel) {
  const others = D.models.slice(1, 5); const maxShare = D.models[0].share || 1;
  add({ id: 'model', theme: 'sun', dur: 8500, energy: 4, cue: 'impact', reel: false, html: () => `
    ${shapes([{k:'star',x:46,y:4,w:66,c:'#FFFFFF',t:26,r:120,o:.55},{k:'circle',x:-16,y:44,w:34,c:C.violet}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">My top model</div>
      <div class="big pop" style="--d:.25s;font-size:${bigSize(topModel.name.split(' ').reduce((a, w) => w.length > a.length ? w : a, ''), 32)}cqw;margin-top:4cqw;line-height:.86">${topModel.name.split(' ').map(esc).join('<br>')}</div>
      <div class="h3 a mt2" style="--d:.8s">${pct(topModel.share)} of the work ran on ${esc(topModel.name)}, with ${D.models.length} models in the mix.</div>
      <div class="spacer"></div>
      <div class="kicker a" style="--d:1.4s">The rest of the lineup</div>
      <div class="rank mt1">${others.map((m, i) => `<div class="barrow a" style="--d:${1.5 + i*.15}s"><span class="lab">${i+2}. ${esc(m.name)}</span><span class="track" style="background:rgba(22,20,18,.1)"><span class="fill" data-w="${Math.max(4, m.share / maxShare * 100)}" style="background:${C.ink}"></span></span><span class="val">${pct(m.share)}</span></div>`).join('')}</div>
    </div>` });
}

// delegator: agents started and the systems they touched
{
  const X = ST.delegator || {};
  const extra = (X.extraAgents || []).reduce((a, r) => a + (+r.count || 0), 0);
  const started = HAS_G ? (G.claude?.sessionsStarted || 0) : 0;
  const agents = (T.subagents || 0) + started + extra;
  const tc = Object.fromEntries((D.tools || []).map(t => [t.name, t.count]));
  const srv = HAS_G ? (G.claude?.mcpServers || []) : [];
  const groups = X.groups ? Object.entries(X.groups).map(([label, names]) => [label, srv.filter(s => names.includes(s.name)).reduce((a, s) => a + s.count, 0), 1]).filter(r => r[1] > 0)
    : srv.slice(0, 3).map(s => [s.name, s.count, 1]);
  const rows = [['Bash', tc.Bash || 0, 0], ['MCP', tc.MCP || 0, 0], ...groups].filter(r => r[1] > 0);
  const max = Math.max(1, ...rows.map(r => r[1]));
  if (agents > 0 || rows.length) add({ id: 'delegator', theme: 'ink', dur: 9000, energy: 3, rd: 4800, html: () => `
    ${shapes([{k:'half',x:66,y:-10,w:46,c:C.violet,t:14,o:.7}])}
    <div class="content">
      <div class="kicker a" style="--d:.1s">The delegator</div>
      <div class="h2 a mt1" style="--d:.2s">${esc(X.headline || 'I run Claude like a team.')}</div>
      <div class="tiles mt2">
        <div class="tile pop" style="--d:.5s;background:${C.orange};color:${C.ink}"><b data-count="${agents}">0</b><span>${esc(X.agentsLabel || 'agents put to work: subagents and parallel sessions')}</span></div>
        <div class="tile pop" style="--d:.65s;background:${C.cream};color:${C.ink}"><b data-count="${T.toolCalls || 0}" style="font-size:8.2cqw">0</b><span>tool calls, from shell to browser</span></div>
      </div>
      <div class="spacer"></div>
      <div class="kicker a" style="--d:1s">Most used tools</div>
      <div class="rank mt1">${rows.map(([n, c, sub], i) => `<div class="barrow a" style="--d:${1.1 + i*.12}s;grid-template-columns:40cqw 1fr 12cqw"><span class="lab">${sub ? '&#8627; ' : ''}${esc(n)}</span><span class="track" style="background:rgba(255,255,255,.08)"><span class="fill" data-w="${Math.max(3, c / max * 100)}" style="background:${sub ? C.sky : i ? C.cream : C.orange}"></span></span><span class="val">${short(c)}</span></div>`).join('')}</div>
    </div>` });
}

// builder: what you built around Claude (repos, skills, servers, data)
if (ST.builder && (ST.builder.tiles || []).length) {
  const X = ST.builder, cols = [[C.cream, C.ink], [C.sun, C.ink], [C.ink, C.cream], [C.orange, C.ink]];
  const td = 'padding:1.5cqw 0;border-bottom:.25cqw solid rgba(255,248,238,.22)';
  add({ id: 'builder', theme: 'violet', dur: 9000, rd: 5600, energy: 3, html: () => `
  ${shapes([{k:'star',x:72,y:-6,w:30,c:C.sun,t:22,r:90}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">Builder, not just prompter</div>
    <div class="h2 a mt1" style="--d:.2s">${esc(X.headline || 'Most people prompt. I build the machine.')}</div>
    <div class="tiles mt2">${X.tiles.slice(0, 4).map((t, i) => tile((.5 + i*.15).toFixed(2), cols[i][0], cols[i][1], t.value, t.label, isNum(t.value))).join('')}</div>
    ${X.table ? `<div class="kicker a mt3" style="--d:1.3s">${esc(X.table.title || '')}</div>
    <table class="a" style="--d:1.5s;width:100%;border-collapse:collapse;font-size:4cqw;margin-top:1.4cqw">
      <tr style="font:700 2.9cqw var(--mono);text-transform:uppercase;letter-spacing:.05em;opacity:.8"><td style="${td}"></td>${X.table.cols.map(c => `<td style="${td};text-align:right">${esc(c)}</td>`).join('')}</tr>
      ${X.table.rows.map(([l, ...v]) => `<tr><td style="${td};font-weight:700">${esc(l)}</td>${v.map(x => `<td style="${td};text-align:right;font:800 5cqw var(--display);color:${C.sun}">${esc(x)}</td>`).join('')}</tr>`).join('')}
    </table>` : ''}
    <div class="spacer"></div>
    ${X.foot ? `<div class="foot a" style="--d:2.2s">${esc(X.foot)}</div>` : ''}
  </div>` });
}

// team: the internal agents, one per department
if (ST.team && (ST.team.departments || []).length) {
  const X = ST.team;
  add({ id: 'team', theme: 'sun', dur: 10000, rd: 5600, energy: 3, html: () => `
  ${shapes([{k:'flower',x:72,y:-8,w:38,c:C.orange,t:20,o:.9}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">The team behind the team</div>
    <div class="h2 a mt1" style="--d:.2s;font-size:8cqw">${esc(X.headline || 'Every department got its own bot.')}</div>
    ${isNum(X.count) ? `<div class="a mt2" style="--d:.4s;display:flex;align-items:baseline;gap:3cqw"><b class="big" style="font-size:16cqw;line-height:.9" data-count="${X.count}">0</b><span style="font-size:4.2cqw;line-height:1.25;font-weight:700">${esc(X.label || 'internal agents')}</span></div>` : ''}
    <div class="mt2" style="display:grid;grid-template-columns:1fr 1fr;gap:2cqw">${X.departments.slice(0, 6).map((d, i) => `<div class="pop" style="--d:${(.8 + i*.12).toFixed(2)}s;background:${C.ink};color:${C.cream};border-radius:3cqw;padding:2.4cqw 2.8cqw"><b style="font:700 2.7cqw/1 var(--mono);text-transform:uppercase;letter-spacing:.08em;color:${C.sun}">${esc(d.name)}</b><div style="font-size:3.2cqw;line-height:1.25;margin-top:1cqw">${esc(d.text)}</div></div>`).join('')}</div>
    ${X.note ? `<div class="a mt2" style="--d:1.8s;font-size:3.6cqw;line-height:1.35">${esc(X.note)}</div>` : ''}
    <div class="spacer"></div>
    ${X.closer ? `<div class="h3 a mt2" style="--d:2.4s;font-size:5.4cqw">${esc(X.closer)}</div>` : ''}
  </div>` });
}

// clock (story only)
if (D.clock) {
  const H = D.clock.hours || []; const mx = Math.max(1, ...H); const ph = D.clock.peakHour ?? 12;
  const wd = D.weekdays || []; const topDay = wd.length ? DAYS[wd.indexOf(Math.max(...wd))] : null;
  const bars = H.map((v, h) => { const a = (h / 24) * Math.PI * 2 - Math.PI / 2; const r0 = 22, r1 = 22 + (v / mx) * 24;
    return `<line x1="${50 + r0*Math.cos(a)}" y1="${50 + r0*Math.sin(a)}" x2="${50 + r1*Math.cos(a)}" y2="${50 + r1*Math.sin(a)}" stroke="${h === ph ? C.orange : C.cream}" stroke-width="3.4" stroke-linecap="round" class="pop" style="--d:${(.6 + h*.04).toFixed(2)}s;transform-origin:50px 50px"/>`; }).join('');
  add({ id: 'clock', theme: 'night', dur: 8000, energy: 2, reel: false, html: () => `
    <div class="content">
      <div class="kicker a" style="--d:.1s">My Claude clock</div>
      <div class="h1 a mt1" style="--d:.2s">I'm ${/^[aeiou]/i.test(D.clock.label || 'Builder') ? 'an' : 'a'} <span style="color:${C.orange}">${esc(D.clock.label || 'Builder')}</span>.</div>
      <svg viewBox="0 0 100 100" class="mt2" style="width:78cqw;align-self:center;overflow:visible">${bars}
        <text x="50" y="47" text-anchor="middle" fill="${C.cream}" style="font:800 7px var(--display)">${esc(D.clock.peakLabel || '')}</text>
        <text x="50" y="56" text-anchor="middle" fill="${C.cream}" opacity=".7" style="font:500 3.2px var(--mono)">PEAK HOUR</text>
        ${[['12a',50,1.5],['6a',99,51],['12p',50,100],['6p',1,51]].map(([t,x,y]) => `<text x="${x}" y="${y}" text-anchor="middle" fill="${C.cream}" opacity=".55" style="font:500 3px var(--mono)">${t}</text>`).join('')}
      </svg>
      <div class="spacer"></div>
      ${topDay ? `<div class="h3 a" style="--d:1.8s">Busiest day of the week: ${topDay}.</div>` : ''}
    </div>` });
}

// value: the bill at API prices, and what it does not mean
if ((D.value?.usd || 0) > 0) add({ id: 'value', theme: 'ink', dur: 9500, rd: 5200, energy: 4, cue: 'impact', html: () => `
  ${shapes([{k:'star',x:66,y:70,w:40,c:C.sun,t:30,r:180,o:.9},{k:'circle',x:-14,y:76,w:30,c:C.orange}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">The bill I did not pay</div>
    <div class="h2 a mt1" style="--d:.2s">At API prices, my Claude Code work was worth</div>
    <div class="big a" style="--d:.5s;color:${C.sun};font-size:${D.value.usd >= 100000 ? 17 : 20}cqw;margin-top:3cqw">$<span data-count="${D.value.usd}">0</span></div>
    <div class="h3 a mt2" style="--d:1.3s">That's about $${fmt(Math.round(D.value.perActiveDay))} per active day. Anthropic's published average is about $13.</div>
    ${ST.value?.framing ? `<div class="body a mt2" style="--d:1.9s;color:${C.orange}">${esc(ST.value.framing)}</div>` : ''}
    <div class="spacer"></div>
    <div class="foot a" style="--d:2.2s">Estimate: my token counts (${short(T.tokens)}) times Anthropic's list prices per model. On a subscription this is not what I paid.</div>
  </div>` });

// one slide per product, in the product's own colours
PRODUCTS.forEach((p, i) => {
  if (!p.slide) return;
  const K = Object.assign({ bg: '#0B0B0F', fg: '#FFFFFF', ac: C.orange, card: 'rgba(255,255,255,.06)', line: 'rgba(255,255,255,.14)', mute: 'rgba(255,255,255,.7)' }, p.colors || {});
  const tid = `prod${i}`; P[tid] = { bg: K.bg, fg: K.fg, ac: K.ac, soft: 'rgba(255,255,255,.08)' };
  const lab = (t, c = K.ac) => `<div style="font:700 2.7cqw/1.3 var(--mono);text-transform:uppercase;letter-spacing:.12em;color:${c}">${esc(t)}</div>`;
  const steps = p.slide.steps || [];
  const node = (d, s, hot) => `<div class="a" style="--d:${d}s;background:${hot ? K.ac : K.card};border:.25cqw solid ${hot ? K.ac : K.line};border-radius:3.6cqw;padding:2.6cqw 3.8cqw">${lab(s.label, hot ? K.bg : K.ac)}<div style="font:600 4.1cqw/1.22 var(--display);color:${hot ? K.bg : K.fg};margin-top:.7cqw">${esc(s.text)}</div></div>`;
  add({ id: p.id || `product${i + 1}`, theme: tid, dur: 9500, rd: 5600, energy: 3, html: () => `
  <div style="position:absolute;right:-25cqw;top:-20cqw;width:80cqw;height:80cqw;border-radius:50%;background:radial-gradient(circle,${K.ac}33,transparent 65%)"></div>
  <div class="content">
    <div class="a" style="--d:.1s">${lab(p.slide.eyebrow || p.name)}</div>
    ${p.logo ? `<div class="a mt2" style="--d:.2s;${p.logoChip ? 'background:#f2f2f2;border-radius:3cqw;padding:1.4cqw 3cqw;' : ''}width:36cqw">${img(p.logoDark || p.logo, p.name)}</div>` : `<div class="h2 a mt1" style="--d:.2s;color:${K.fg}">${esc(p.name)}</div>`}
    <div class="a mt2" style="--d:.5s;font:800 7.6cqw/1.05 var(--display);letter-spacing:-.02em;color:${K.fg}">${esc(p.slide.headline || '')}</div>
    <div class="mt3" style="display:grid;gap:2.4cqw">${steps.slice(0, 3).map((s, j) => node((1 + j*.6).toFixed(1), s, j === steps.length - 1 && p.slide.highlightLast)).join('')}</div>
    <div class="spacer"></div>
    ${p.slide.footer ? `<div class="a" style="--d:2.8s;border-top:.3cqw solid ${K.line};padding-top:3cqw;font:600 4.2cqw/1.3 var(--display);color:${K.mute}">${esc(p.slide.footer)}</div>` : ''}
    ${p.url ? `<div class="a mt2" style="--d:3.1s;font:700 3.4cqw/1 var(--mono);color:${K.ac};letter-spacing:.04em">${esc(p.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</div>` : ''}
  </div>` });
});

// pattern: what the products have in common
if (ST.pattern && (ST.pattern.steps || []).length) {
  const X = ST.pattern;
  const step = (d, n, s) => `<div class="a" style="--d:${d}s;display:grid;grid-template-columns:7cqw 1fr;gap:3cqw;align-items:start"><span style="width:7cqw;height:7cqw;border-radius:50%;background:${C.sun};color:${C.ink};display:grid;place-items:center;font:800 3.6cqw var(--mono)">${n}</span><span><b style="font-size:4.6cqw;line-height:1.15;display:block">${esc(s.title)}</b><span style="font-size:3.5cqw;line-height:1.3;display:block;opacity:.8;margin-top:.6cqw">${esc(s.text || '')}</span></span></div>`;
  const shot = (d, s) => `<div class="a" style="--d:${d}s;position:relative">${img(s.src, s.label, 'border-radius:2.6cqw;box-shadow:0 1.6cqw 4cqw rgba(0,0,0,.45)')}
    <span style="position:absolute;left:2.4cqw;top:2.4cqw;background:${C.ink};color:${C.cream};font:700 2.6cqw/1 var(--mono);text-transform:uppercase;letter-spacing:.08em;padding:1.2cqw 1.8cqw;border-radius:1.4cqw">${esc(s.label || '')}</span></div>`;
  add({ id: 'pattern', theme: 'night', dur: 10000, rd: 6000, energy: 3, html: () => `
  <div class="content">
    <div class="kicker a" style="--d:.1s">${esc(X.kicker || 'The pattern')}</div>
    <div class="h2 a mt1" style="--d:.2s;font-size:7.6cqw">${esc(X.headline || '')}</div>
    <div class="mt2" style="display:grid;gap:2.6cqw">${X.steps.slice(0, 3).map((s, i) => step((.6 + i*.5).toFixed(1), i + 1, s)).join('')}</div>
    <div class="spacer"></div>
    <div style="display:grid;gap:3cqw">${(X.images || []).slice(0, 2).map((s, i) => shot((1.7 + i*.5).toFixed(1), s)).join('')}</div>
  </div>` });
}

// personality, from the scan, written in the first person
if (D.personality) {
  const p = D.personality;
  const fp1 = s => String(s || '').replace(/\bYou're\b/g, "I'm").replace(/\byou're\b/g, "I'm").replace(/\bYou\b/g, 'I').replace(/(\band|\bbut|\bso|\bthen|,)\s+you\b/g, '$1 I').replace(/\byour\b/gi, 'my').replace(/\byou\b/g, 'me');
  const c1 = p.colors?.[0] || C.violet, c2 = p.colors?.[1] || C.pink;
  add({ id: 'persona', theme: 'ink', dur: 11000, energy: 4, cue: 'impact', rd: 4800, bg: c1, html: () => `
    <div class="aura"><i style="width:90cqw;height:90cqw;left:-20cqw;top:-10cqw;background:${c1}"></i><i style="width:80cqw;height:80cqw;right:-25cqw;top:40cqh;background:${c2};animation-delay:-3s"></i><i style="width:60cqw;height:60cqw;left:10cqw;bottom:-20cqw;background:${C.ink};opacity:.6;animation-delay:-6s"></i></div>
    <div class="content" style="color:#fff;text-shadow:0 .4cqw 2cqw rgba(0,0,0,.25)">
      <div class="kicker a" style="--d:.1s">My Claude personality</div>
      <div class="h1 pop mt1" style="--d:.3s;font-size:15cqw">${esc(p.name || 'The Builder')}</div>
      <div class="h3 a mt2" style="--d:.8s">${esc(fp1(p.tagline))}</div>
      <div class="code mt3">${(p.legend || []).map((l, i) => `<div class="pop" style="--d:${1.2 + i*.15}s"><b>${l.letter}</b><small>${esc(l.word)}</small></div>`).join('')}</div>
      <div class="body a mt3" style="--d:1.9s">${esc(ST.persona?.desc || fp1(p.desc))}</div>
      <div class="spacer"></div>
      ${ST.persona?.rule ? `<div class="h3 a" style="--d:2.1s">${esc(ST.persona.rule)}</div>` : ''}
    </div>` });
}

// finale: where people can see the work
add({ id: 'finale', theme: 'cream', dur: 0, rd: 5500, energy: 3, cue: 'impact', html: () => `
  ${shapes([{k:'circle',x:-20,y:70,w:60,c:C.sky,t:18,o:.7},{k:'flower',x:70,y:-10,w:44,c:C.orange,t:20}])}
  <div class="content">
    <div class="kicker a" style="--d:.1s">${esc(ST.finale?.kicker || 'What all those hours are for')}</div>
    <div class="h1 a mt1" style="--d:.2s;font-size:12.5cqw">${esc(ST.finale?.headline || 'Come see')}<br><span style="color:${C.orange}">${esc(ST.finale?.headline2 || 'what I built.')}</span></div>
    <div class="spacer"></div>
    ${PRODUCTS.slice(0, 3).map((p, i) => `<div class="prod a" style="--d:${(.8 + i*.3).toFixed(1)}s">${pcard(p)}<div class="ptxt"><b>${esc(p.cta || p.tagline || '')}</b>${p.url ? `<a class="plink" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}</div></div>`).join('')}
    <div class="spacer"></div>
    <div class="a" style="--d:1.6s"><button class="start" id="toCard" style="font-size:4.4cqw;padding:3.6cqw 7cqw">Get my share card</button></div>
  </div>`,
  enter(el) { const b = el.querySelector('#toCard'); if (b) b.onclick = e => { e.stopPropagation(); Player.go(S.length - 1); }; } });

// share card
add({ id: 'summary', theme: 'ink', dur: 0, energy: 1, reel: false, html: () => `
  <div class="content">
    <div class="kicker a" style="--d:.1s;text-align:center">My ${YEAR} AI Work Wrapped</div>
    <img class="cardimg mt1 pop" style="--d:.2s" id="cardImg" alt="My AI Work Wrapped summary card">
    <div class="swatches" id="swatches"></div>
    <div class="actions"><button id="saveBtn">Save image</button><button class="ghost" id="shareBtn">Share</button><button class="ghost" id="replayBtn">Replay</button></div>
    <div class="foot" style="text-align:center;margin-top:2.4cqw">Claude numbers count from ${dateLong(FIRST)}.${HAS_G && COMMITS ? ' Commits are my own.' : ''}</div>
    <div class="unofficial">AI Work Wrapped, built on claude-wrapped by Nate Herk (MIT). Unofficial, not affiliated with Anthropic or Spotify.</div>
  </div>`,
  enter(el) { Card.mount(el); } });

// order from story.json, if given
if (Array.isArray(ST.order)) { const pos = id => { const i = ST.order.indexOf(id); return i < 0 ? 999 : i; };
  const fixed = S.filter(s => s.id === 'cover' || s.id === 'summary'), rest = S.filter(s => s.id !== 'cover' && s.id !== 'summary');
  rest.sort((a, b) => pos(a.id) - pos(b.id)); S.splice(0, S.length, fixed[0], ...rest.filter(s => pos(s.id) < 999 || s.id === 'finale'), fixed[1]); }

// reel mode: the shorter cut for the video (?reel=1)
if (params.has('reel')) {
  for (let i = S.length - 1; i >= 0; i--) if (S[i].reel === false) S.splice(i, 1);
  // with narration, each slide stays up at least as long as its voice line (0.4 s lead-in plus 0.7 s breath)
  S.forEach(s => { s.dur = Math.max(s.rd || s.dur, VOICE[s.id] ? Math.round((VOICE[s.id] + 1.1) * 1000) : 0); });
  window.__reelTotal = S.reduce((a, s) => a + s.dur, 0);
}
