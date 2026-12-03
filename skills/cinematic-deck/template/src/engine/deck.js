import * as THREE from 'three';
import { Gfx, Post } from './gfx.js';
import { TypeLayer, Ink, VW, VH, setFonts } from './type.js';
import { Sound } from './audio.js';
import { TRANSITIONS, TRANSITION_HEADER } from './transitions.js';
import * as M from './math.js';
import * as glsl from './glsl.js';
import * as two from './type.js';
import { presenter } from './presenter.js';

const { clamp, ease, damp } = M;

// ---------------------------------------------------------------------------
// createDeck(config)
//
// Runtime for a cinematic, beat-driven talk. Each scene is a small program
// (see references/scene-api.md). The runtime owns time, navigation, the two
// render slots used for transitions, the type layer, post, sound, HUD, notes,
// presenter sync and the headless API used by scripts/check.py.
// ---------------------------------------------------------------------------

export async function createDeck(cfg) {
  const Q = new URLSearchParams(location.search);
  const channelName = 'cinedeck:' + (cfg.title || 'deck');
  if (Q.has('presenter')) return presenter(cfg, channelName);

  const headless = Q.has('headless');
  const quality = parseFloat(Q.get('q') || '1');
  setFonts(cfg.fonts);
  // Fix: @font-face fonts load lazily, so force-load every embedded face before any text is laid out.
  if (document.fonts) { await Promise.all([...document.fonts].map((f) => f.load().catch(() => {}))); await document.fonts.ready; }

  // ---- renderer ----------------------------------------------------------
  const canvas = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, powerPreference: 'high-performance',
    preserveDrawingBuffer: headless,
  });
  renderer.autoClear = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const gfx = new Gfx(renderer);

  // ---- virtual frame -----------------------------------------------------
  // Design space is 1920x1080 ("the safe frame"), fitted inside the window.
  // Wider/taller windows reveal extra space: x0..x1, y0..y1.
  const view = {
    W: 1, H: 1, scale: 1, ox: 0, oy: 0, aspect: 16 / 9, dpr: 1,
    x0: 0, x1: VW, y0: 0, y1: VH, w: VW, h: VH,
    // virtual -> clip space (-1..1)
    toClip(x, y) { return [((view.ox + x * view.scale) / view.W) * 2 - 1, 1 - ((view.oy + y * view.scale) / view.H) * 2]; },
    // virtual -> uv (0..1, y up) for shaders
    toUv(x, y) { return [(view.ox + x * view.scale) / view.W, 1 - (view.oy + y * view.scale) / view.H]; },
    fromClip(cx, cy) { return [(((cx + 1) / 2) * view.W - view.ox) / view.scale, (((1 - cy) / 2) * view.H - view.oy) / view.scale]; },
  };
  const _v = new THREE.Vector3();
  // Project a world-space point through a camera into virtual coordinates.
  function project(p, camera) {
    _v.copy(p).project(camera);
    const [x, y] = view.fromClip(_v.x, _v.y);
    return { x, y, behind: _v.z > 1 };
  }

  // ---- shared services -----------------------------------------------------
  const sound = new Sound();
  const slots = [0, 1].map(() => ({
    hdr: null, ldr: null, post: null, type: new TypeLayer(),
  }));
  const stamp = gfx.pass(`uniform sampler2D uT; void main(){ o = texture(uT, vUv); }`, { uT: null }, { blend: 'alpha' });
  const screen = gfx.pass(/* glsl */ `
    uniform sampler2D uSrc; uniform float uFade;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec3 c = texture(uSrc, vUv).rgb * uFade;
      c = mix(c*12.92, 1.055*pow(max(c,0.0), vec3(1.0/2.4))-0.055, step(0.0031308, c));
      c += (h(vUv*uRes + uTime) - 0.5)/255.0;   // dither against banding
      o = vec4(c, 1.0);
    }`, { uSrc: null, uFade: 1 });
  const transitions = { ...TRANSITIONS, ...(cfg.transitions || {}) };
  const trPasses = {};
  function trPass(name) {
    if (!trPasses[name]) {
      const tr = transitions[name];
      if (!tr) throw new Error(`Unknown transition "${name}"`);
      trPasses[name] = gfx.pass(TRANSITION_HEADER + tr.frag, {
        uA: null, uB: null, uP: 0, uAnchor: new THREE.Vector2(0.5, 0.5), uAsp: 1, uDir: 1,
      });
    }
    return trPasses[name];
  }
  const trOut = { rt: null };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    const cw = headless ? (+Q.get('w') || 1280) : window.innerWidth;
    const ch = headless ? (+Q.get('h') || 720) : window.innerHeight;
    renderer.setPixelRatio(headless ? 1 : dpr);
    renderer.setSize(cw, ch);
    const W = Math.round(cw * (headless ? 1 : dpr)), H = Math.round(ch * (headless ? 1 : dpr));
    view.W = W; view.H = H; view.dpr = headless ? 1 : dpr;
    view.aspect = W / H;
    view.scale = Math.min(W / VW, H / VH);
    view.ox = (W - VW * view.scale) / 2;
    view.oy = (H - VH * view.scale) / 2;
    view.x0 = -view.ox / view.scale; view.x1 = (W - view.ox) / view.scale;
    view.y0 = -view.oy / view.scale; view.y1 = (H - view.oy) / view.scale;
    view.w = view.x1 - view.x0; view.h = view.y1 - view.y0;
    gfx.setSize(W, H);
    for (const s of slots) {
      if (!s.hdr) {
        s.hdr = gfx.target({ depth: true, samples: cfg.msaa ?? 4 });
        s.ldr = gfx.target({});
        s.post = new Post(gfx);
      }
      s.type.setSize(W, H);
    }
    if (!trOut.rt) trOut.rt = gfx.target({});
    for (const rt of runtimes) rt.inst.resize?.(view);
  }

  // ---- scenes ------------------------------------------------------------------
  const defs = cfg.scenes;
  const runtimes = [];
  const mouse = { x: VW / 2, y: VH / 2, nx: 0, ny: 0, sx: 0, sy: 0, down: false };

  function context(def, ink) {
    return {
      THREE, gfx, view, renderer, glsl, math: M, ease, two, headless, cfg, mouse, project,
      text: (str, opt) => ink.text(str, opt),
      ink: (fn) => ink.draw(fn),
      sfx: (name, opt) => !headless && sound.sfx(name, opt),
      ambient: (p, tau) => !headless && sound.ambient(p, tau),
      rng: M.rng,
      def,
    };
  }

  resize(); // sizes needed before scene creation
  const loader = document.getElementById('loader');
  const bar = loader?.querySelector('i');
  for (let k = 0; k < defs.length; k++) {
    const def = defs[k];
    const ink = new Ink(view);
    const inst = def.create(context(def, ink)) || {};
    if (inst.init) await inst.init();
    runtimes.push({ k, def, inst, ink, t: 0, beat: 0, starts: [0], enter: 1, exit: 0, dir: 1 });
    if (bar) bar.style.transform = `scaleX(${(k + 1) / defs.length})`;
    await new Promise((r) => setTimeout(r, 0));
  }

  // ---- scene state -------------------------------------------------------------
  function since(rt, b) {
    if (b > rt.beat || rt.starts[b] === undefined) return -1;
    return rt.t - rt.starts[b];
  }
  function stateOf(rt, dt) {
    const s = {
      t: rt.t, dt, beat: rt.beat, beats: rt.def.beats?.length || 1,
      enter: rt.enter, exit: rt.exit, dir: rt.dir, view, mouse, time: T,
      since: (b) => since(rt, b),
      at: (b) => (rt.beat >= b ? 1 : 0),
      // k(beat, t0, t1, ease): 0..1 progress of a timed move that starts t0 s
      // after `beat` began and ends at t1. Negative/unreached -> 0.
      k: (b, t0 = 0, t1 = 1, e = ease.io3) => {
        const x = since(rt, b);
        return x < 0 ? 0 : e(clamp((x - t0) / (t1 - t0)));
      },
    };
    return s;
  }

  function resetScene(rt, beat = 0, settled = false) {
    rt.t = settled ? 1000 : 0;
    rt.beat = beat;
    rt.starts = [];
    for (let b = 0; b <= beat; b++) rt.starts[b] = settled || b < beat ? rt.t - 1000 + b : 0;
    if (!settled) rt.starts[beat] = 0;
  }

  function fireBeat(rt, b) {
    const bt = rt.def.beats?.[b];
    if (bt?.sfx) {
      const list = Array.isArray(bt.sfx) && typeof bt.sfx[0] !== 'string' ? bt.sfx : [bt.sfx];
      for (const x of list) {
        const [name, opt] = Array.isArray(x) ? x : [x, {}];
        if (!headless) sound.sfx(name, opt);
      }
    }
    if (bt?.ambient && !headless) sound.ambient(bt.ambient);
    rt.inst.beat?.(b, stateOf(rt, 0));
    publish();
  }

  // ---- navigation ------------------------------------------------------------------
  let cur = runtimes[0];
  let trans = null; // {A, B, name, t, dur, p0, p1, anchor, dir}
  let T = 0;
  let blackout = 0, blackoutTarget = 0;

  function enterScene(rt, dir, beat, settled) {
    resetScene(rt, beat, settled);
    rt.dir = dir;
    rt.enter = 0;
    rt.exit = 0;
    rt.inst.enter?.(stateOf(rt, 0));
    if (!headless && rt.def.ambient) sound.ambient(rt.def.ambient);
    if (!settled) fireBeat(rt, beat);
  }

  function anchorOf(rt) {
    const a = rt.inst.anchor?.(stateOf(rt, 0));
    return a ? view.toUv(a.x, a.y) : [0.5, 0.5];
  }

  function goTo(k, dir = 1, { beat = 0, settled = false, instant = false } = {}) {
    k = clamp(k, 0, runtimes.length - 1);
    if (trans) finishTransition();
    if (k === cur.k && !instant) return;
    const from = cur, to = runtimes[k];
    // Forward uses the incoming scene's enterWith; backward plays the
    // outgoing scene's enterWith in reverse.
    const name = dir > 0 ? to.def.enterWith || 'fade' : from.def.enterWith || 'fade';
    enterScene(to, dir, beat, settled);
    if (instant || from === to) {
      from.inst.exit?.();
      cur = to;
      cur.enter = 1;
      publish();
      return;
    }
    const tr = transitions[name];
    trans = {
      name, t: 0, dur: tr.dur, ease: tr.ease || ease.io3, dir,
      // A is always the scene at p=0, B at p=1.
      A: dir > 0 ? from : to, B: dir > 0 ? to : from,
      anchor: dir > 0 ? anchorOf(from) : anchorOf(to),
    };
    if (tr.sfx && !headless) sound.sfx(tr.sfx[0], tr.sfx[1]);
    cur = to;
    publish();
  }

  function finishTransition() {
    if (!trans) return;
    const old = trans.dir > 0 ? trans.A : trans.B;
    old.inst.exit?.();
    cur.enter = 1;
    trans = null;
  }

  function next() {
    if (trans) return finishTransition();
    const nb = cur.def.beats?.length || 1;
    if (cur.beat < nb - 1) {
      cur.beat++;
      cur.starts[cur.beat] = cur.t;
      fireBeat(cur, cur.beat);
    } else if (cur.k < runtimes.length - 1) goTo(cur.k + 1, 1);
  }

  function prev() {
    if (trans) return finishTransition();
    if (cur.beat > 0) {
      const b = cur.beat - 1;
      resetScene(cur, b, true);
      publish();
    } else if (cur.k > 0) {
      const to = runtimes[cur.k - 1];
      goTo(cur.k - 1, -1, { beat: (to.def.beats?.length || 1) - 1, settled: true });
    }
  }

  // ---- frame -----------------------------------------------------------------------
  function step(rt, dt) {
    rt.t += dt;
    const s = stateOf(rt, dt);
    // auto-advancing beats
    const bt = rt.def.beats?.[rt.beat];
    if (!headless && rt === cur && !trans && bt?.auto && since(rt, rt.beat) > bt.auto) next();
    rt.inst.update?.(s);
    return s;
  }

  function renderSlot(slot, rt, s) {
    const sl = slots[slot];
    if (rt.inst.render) rt.inst.render(sl.hdr, s);
    else gfx.clear(sl.hdr, cfg.background ?? 0x000000);
    const post = typeof rt.def.post === 'function' ? rt.def.post(s) : rt.def.post;
    sl.post.run(sl.hdr, sl.ldr, { ...(cfg.post || {}), ...(post || {}) });
    if (sl.type.paint(rt.ink, s, view)) {
      stamp.u.uT.value = sl.type.tex;
      stamp.render(sl.ldr);
    }
    return sl.ldr;
  }

  function frame(dt) {
    T += dt;
    gfx.time = T;
    mouse.sx = damp(mouse.sx, mouse.nx, 3, dt);
    mouse.sy = damp(mouse.sy, mouse.ny, 3, dt);
    blackout = damp(blackout, blackoutTarget, 6, dt);
    let out;
    if (trans) {
      trans.t += dt;
      const lin = clamp(trans.t / trans.dur);
      const pe = trans.ease(lin);
      const incoming = trans.dir > 0 ? trans.B : trans.A;
      const outgoing = trans.dir > 0 ? trans.A : trans.B;
      incoming.enter = lin;
      outgoing.exit = lin;
      const sA = step(trans.A, dt), sB = step(trans.B, dt);
      const a = renderSlot(0, trans.A, sA);
      const b = renderSlot(1, trans.B, sB);
      const tp = trPass(trans.name);
      tp.u.uA.value = a.texture;
      tp.u.uB.value = b.texture;
      tp.u.uP.value = trans.dir > 0 ? pe : 1 - pe;
      tp.u.uAnchor.value.set(...trans.anchor);
      tp.u.uAsp.value = view.aspect;
      tp.u.uDir.value = trans.dir;
      tp.render(trOut.rt);
      out = trOut.rt;
      if (lin >= 1) finishTransition();
    } else {
      out = renderSlot(0, cur, step(cur, dt));
    }
    screen.u.uSrc.value = out.texture;
    screen.u.uFade.value = 1 - blackout;
    screen.render(null);
    hud();
  }

  // ---- HUD + notes -----------------------------------------------------------------
  const hudEl = document.getElementById('hud');
  const notesEl = document.getElementById('notes');
  let hudOn = !Q.has('nohud') && cfg.hud !== false;
  let lastHud = '';
  function hud() {
    if (!hudEl) return;
    const d = cur.def;
    const s = stateOf(cur, 0);
    const color = typeof d.hud?.color === 'function' ? d.hud.color(s) : d.hud?.color || 'rgba(255,255,255,.6)';
    const nb = d.beats?.length || 1;
    const key = [cur.k, cur.beat, color, hudOn, d.hud?.hidden].join('|');
    if (key === lastHud) return;
    lastHud = key;
    hudEl.style.opacity = hudOn && !d.hud?.hidden ? 1 : 0;
    hudEl.style.color = color;
    hudEl.querySelector('.l').textContent = cfg.title || '';
    hudEl.querySelector('.c').innerHTML = Array.from({ length: nb }, (_, b) => `<b class="${b <= cur.beat ? 'on' : ''}"></b>`).join('');
    hudEl.querySelector('.r').textContent =
      `${String(cur.k + 1).padStart(2, '0')} / ${String(runtimes.length).padStart(2, '0')}`;
    if (notesEl) notesEl.innerHTML = noteHtml(cur, cur.beat);
  }
  function noteText(rt, b) {
    const bt = rt.def.beats?.[b];
    return bt?.note || (b === 0 ? rt.def.notes || '' : '');
  }
  function noteHtml(rt, b) {
    return `<h4>${rt.def.title || rt.def.id} · ${b + 1}/${rt.def.beats?.length || 1}</h4><p>${noteText(rt, b)}</p>`;
  }

  // ---- presenter sync ----------------------------------------------------------------
  // Two transports: BroadcastChannel (works when served over http) and direct
  // postMessage to the popup opened with P (also works from file://).
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel(channelName) : null;
  let presWin = null;
  function outline() {
    return runtimes.map((rt) => ({
      id: rt.def.id, title: rt.def.title || rt.def.id,
      beats: (rt.def.beats || [{}]).map((_, b) => noteText(rt, b)),
    }));
  }
  function send(msg) {
    bc?.postMessage(msg);
    if (presWin && !presWin.closed) presWin.postMessage({ __cine: 1, ...msg }, '*');
  }
  function publish() {
    if (!headless) history.replaceState(null, '', `#${cur.def.id}/${cur.beat}`);
    send({ type: 'state', k: cur.k, beat: cur.beat });
  }
  const seen = new Set();
  function onMsg(m) {
    if (!m || (m.id && seen.has(m.id))) return; // both transports may deliver
    if (m.id) seen.add(m.id);
    if (m.type === 'hello') send({ type: 'outline', outline: outline(), k: cur.k, beat: cur.beat, title: cfg.title });
    if (m.type === 'cmd') cmd(m.cmd, m.arg);
  }
  if (bc) bc.onmessage = (e) => onMsg(e.data);
  window.addEventListener('message', (e) => {
    if (!e.data?.__cine) return;
    if (!presWin && e.source) presWin = e.source;
    onMsg(e.data);
  });
  function openPresenter() {
    presWin = window.open(location.href.split('#')[0].split('?')[0] + '?presenter', 'presenter', 'width=1100,height=700');
  }

  function cmd(c, arg) {
    if (c === 'next') next();
    else if (c === 'prev') prev();
    else if (c === 'goto') goTo(arg, arg >= cur.k ? 1 : -1);
    else if (c === 'black') blackoutTarget = blackoutTarget ? 0 : 1;
  }

  // ---- input -----------------------------------------------------------------------------
  function bindInput() {
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
      else if (k === 'Home') goTo(0, -1, { instant: true });
      else if (k === 'End') goTo(runtimes.length - 1, 1, { instant: true });
      else if (k === 'f' || k === 'F') {
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      } else if (k === 'n' || k === 'N') notesEl?.classList.toggle('on');
      else if (k === 'h' || k === 'H') { hudOn = !hudOn; lastHud = ''; }
      else if (k === 'm' || k === 'M') sound.setMuted(!sound.muted);
      else if (k === 'b' || k === 'B' || k === '.') blackoutTarget = blackoutTarget ? 0 : 1;
      else if (k === 'p' || k === 'P') openPresenter();
      else if (k === 'r' || k === 'R') goTo(cur.k, 1, { instant: true }); // restart scene
    });
    const toV = (e) => {
      const r = canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) * (view.W / r.width), py = (e.clientY - r.top) * (view.H / r.height);
      mouse.x = (px - view.ox) / view.scale;
      mouse.y = (py - view.oy) / view.scale;
      mouse.nx = clamp(mouse.x / VW, 0, 1) * 2 - 1;
      mouse.ny = clamp(mouse.y / VH, 0, 1) * 2 - 1;
    };
    let downAt = null;
    canvas.addEventListener('pointermove', (e) => { toV(e); cur.inst.pointer?.('move', mouse, stateOf(cur, 0)); });
    canvas.addEventListener('pointerdown', (e) => {
      toV(e); mouse.down = true; downAt = [e.clientX, e.clientY];
      cur.inst.pointer?.('down', mouse, stateOf(cur, 0));
    });
    canvas.addEventListener('pointerup', (e) => {
      toV(e); mouse.down = false;
      const handled = cur.inst.pointer?.('up', mouse, stateOf(cur, 0));
      const moved = downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6;
      if (!handled && !moved && e.button === 0) next();
    });
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); prev(); });
    window.addEventListener('resize', resize);
  }

  // ---- warm-up: compile every scene's shaders before the talk starts ------------------
  for (const rt of runtimes) {
    resetScene(rt, 0);
    rt.inst.enter?.(stateOf(rt, 0));
    const s = stateOf(rt, 1 / 60);
    rt.inst.update?.(s);
    renderSlot(0, rt, s);
    rt.inst.exit?.();
  }
  for (const name in transitions) trPass(name);

  // ---- start position from URL hash (#sceneId/beat or #3) ------------------------------
  function parseHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return null;
    const [id, b] = h.split('/');
    let k = runtimes.findIndex((rt) => rt.def.id === id);
    if (k < 0 && /^\d+$/.test(id)) k = +id - 1;
    return k >= 0 ? { k, beat: clamp(+b || 0, 0, (runtimes[k].def.beats?.length || 1) - 1) } : null;
  }

  // ---- headless API (scripts/check.py) ----------------------------------------------------
  const api = {
    scenes: () => runtimes.map((rt) => ({ id: rt.def.id, title: rt.def.title, beats: rt.def.beats?.length || 1 })),
    // Show scene k at beat b, `after` seconds after the beat started, earlier beats settled.
    seek(k, b = 0, after = 2.5) {
      trans = null;
      const rt = runtimes[k];
      cur = rt;
      resetScene(rt, b, true);
      rt.starts[b] = rt.t - after;
      rt.enter = 1; rt.exit = 0; rt.dir = 1;
      rt.inst.enter?.(stateOf(rt, 0));
      // run a few fixed steps so damped values settle a bit
      for (let i = 0; i < 3; i++) frame(1 / 60);
      return true;
    },
    // Freeze the transition into scene k at progress p (0..1).
    seekTransition(k, p = 0.5) {
      trans = null;
      const from = runtimes[k - 1], to = runtimes[k];
      resetScene(from, (from.def.beats?.length || 1) - 1, true);
      resetScene(to, 0);
      to.inst.enter?.(stateOf(to, 0));
      const tr = transitions[to.def.enterWith || 'fade'];
      trans = { name: to.def.enterWith || 'fade', t: 0, dur: tr.dur, ease: tr.ease || ease.io3, dir: 1, A: from, B: to, anchor: anchorOf(from) };
      cur = to;
      // invert the easing to find the raw time for display progress p
      let lo = 0, hi = 1;
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; (trans.ease(m) < p ? (lo = m) : (hi = m)); }
      trans.t = lo * tr.dur - 1 / 60;
      to.t = trans.t;
      frame(1 / 60);
      trans = null;
      return true;
    },
    frame: (dt = 1 / 60) => frame(dt),
    next, prev, goTo,
  };
  window.deck = api;

  // ---- go --------------------------------------------------------------------------------------
  loader?.remove();
  if (headless) {
    document.getElementById('gate')?.remove();
    api.ready = true;
    document.documentElement.dataset.ready = '1';
    return api;
  }
  bindInput();
  const start = parseHash();
  cur = start ? runtimes[start.k] : runtimes[0];
  enterScene(cur, 1, start ? start.beat : 0, !!start && start.beat > 0);
  cur.enter = 1;
  const gate = document.getElementById('gate');
  let running = !gate || !!start;
  if (gate) {
    gate.querySelector('h1').textContent = cfg.title || '';
    if (start) gate.remove();
    const go = (e) => {
      e?.preventDefault?.();
      e?.stopImmediatePropagation?.();
      if (gate.dataset.done) return;
      gate.dataset.done = '1';
      sound.start();
      if (cur.def.ambient) sound.ambient(cur.def.ambient, 0.01);
      gate.classList.add('off');
      setTimeout(() => gate.remove(), 900);
      enterScene(cur, 1, 0, false);
      cur.enter = 1;
      running = true;
      window.removeEventListener('keydown', go, true);
    };
    gate.addEventListener('click', go, { once: true });
    window.addEventListener('keydown', go, true);
  }
  // Audio needs a gesture even when the gate was skipped via hash.
  window.addEventListener('pointerdown', () => sound.start(), { once: true });

  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    frame(running ? dt : 0);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return api;
}
