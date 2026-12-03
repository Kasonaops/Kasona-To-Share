import * as THREE from 'three';
import { clamp, ease as E, rng, fract } from './math.js';

// ---------------------------------------------------------------------------
// Typography + 2D "ink" layer.
//
// Every scene owns an Ink: a list of text items and draw callbacks in the
// 1920x1080 virtual frame (y down, canvas convention). Each frame the runtime
// paints the scene's Ink into its slot's canvas, uploads it, and stamps it over
// the post-processed scene image. Text therefore travels with its scene through
// transitions, stays razor sharp, and is never tone-mapped or bloomed.
// ---------------------------------------------------------------------------

export const VW = 1920;
export const VH = 1080;

let FONTS = {
  display: '"Inter Tight", "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif',
  text: '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace',
  serif: '"Newsreader", "Iowan Old Style", Georgia, "Times New Roman", serif',
};
export function setFonts(f = {}) {
  FONTS = { ...FONTS, ...f };
}
export const fontFamily = (k) => FONTS[k] || k;

const measure = document.createElement('canvas').getContext('2d');

export class TypeLayer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
  }
  setSize(W, H) {
    this.canvas.width = W;
    this.canvas.height = H;
  }
  // Paint an ink list. Returns false if nothing was drawn (stamp can be skipped).
  paint(ink, s, view) {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!ink || !ink.items.length) return false;
    c.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    let any = false;
    for (const it of ink.items) {
      c.save();
      any = it.draw(c, s, view) !== false || any;
      c.restore();
    }
    this.tex.needsUpdate = true;
    return any;
  }
}

export class Ink {
  constructor(view) {
    this.view = view;
    this.items = [];
  }
  text(str, opt) {
    const t = new Text(str, opt, this.view);
    this.items.push(t);
    return t;
  }
  // fn(ctx, s, view) draws in virtual 1920x1080 coordinates.
  draw(fn) {
    const item = { draw: fn };
    this.items.push(item);
    return item;
  }
  clear() {
    this.items.length = 0;
  }
}

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------
//   const h = i.text('Most ideas *die* in slide 4', {x:160, y:420, size:110});
//   update(s){ h.show(s.k(1, 0, 1.4), {style:'rise', by:'word'}); }
//
// Words wrapped in *asterisks* render in opt.accent.
// Styles: fade | rise | drop | blur | mask | type | scramble | track
// ---------------------------------------------------------------------------

const SCRAMBLE = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=/<>';

class Text {
  constructor(str, opt = {}, view) {
    this.view = view;
    this.o = {
      x: 160, y: 160, size: 64, font: 'display', weight: 600, italic: false,
      color: '#ffffff', accent: '#ffffff', alpha: 1,
      align: 'left', valign: 'top', width: 0, leading: 1.08, tracking: 0,
      shadow: 0, upper: false,
      ...opt,
    };
    this.p = 0;
    this.style = { style: 'rise', by: 'word', stagger: 0.12, ease: E.out3 };
    this.dx = 0;
    this.dy = 0;
    this.set(str);
  }

  get font() {
    const o = this.o;
    return `${o.italic ? 'italic ' : ''}${o.weight} ${o.size}px ${fontFamily(o.font)}`;
  }

  set(str) {
    this.str = this.o.upper ? String(str).toUpperCase() : String(str);
    this.layout();
    return this;
  }

  // Change options (color, position...). Re-layouts when geometry changes.
  opt(patch) {
    Object.assign(this.o, patch);
    if ('size' in patch || 'width' in patch || 'font' in patch || 'weight' in patch ||
        'tracking' in patch || 'leading' in patch || 'align' in patch || 'x' in patch || 'y' in patch) this.layout();
    return this;
  }

  layout() {
    const o = this.o, m = measure;
    m.font = this.font;
    const track = o.tracking * o.size;
    if ('letterSpacing' in m) m.letterSpacing = `${track}px`;
    const w = (s) => m.measureText(s).width;
    const space = w(' ');
    const lines = [];
    let accent = false;
    for (const para of this.str.split('\n')) {
      let line = { words: [], w: 0 };
      for (let raw of para.split(/ +/)) {
        if (raw === '') continue;
        let a0 = accent;
        if (raw.startsWith('*')) { raw = raw.slice(1); a0 = true; accent = true; }
        let close = false;
        if (raw.endsWith('*')) { raw = raw.slice(0, -1); close = true; }
        // punctuation after closing star: "*word*,"
        const m2 = raw.match(/^(.*)\*([^*]*)$/);
        if (m2) { raw = m2[1] + m2[2]; close = true; }
        const ww = w(raw);
        if (o.width && line.words.length && line.w + space + ww > o.width) {
          lines.push(line);
          line = { words: [], w: 0 };
        }
        const x = line.words.length ? line.w + space : 0;
        const chars = [];
        for (let k = 0; k < raw.length; k++) chars.push({ c: raw[k], x: w(raw.slice(0, k)) });
        line.words.push({ t: raw, x, w: ww, accent: a0, chars });
        line.w = x + ww;
        if (close) accent = false;
      }
      lines.push(line);
    }
    const lh = o.size * o.leading;
    const mt = m.measureText('HxgÅ');
    this.ascent = mt.actualBoundingBoxAscent || o.size * 0.78;
    const cap = m.measureText('H').actualBoundingBoxAscent || o.size * 0.7;
    const total = (lines.length - 1) * lh;
    let y0 =
      o.valign === 'top' ? o.y + cap :
      o.valign === 'middle' ? o.y + cap / 2 - total / 2 :
      o.valign === 'bottom' ? o.y - total : o.y; // 'baseline'
    this.lines = lines.map((l, li) => {
      const ox = o.align === 'center' ? -l.w / 2 : o.align === 'right' ? -l.w : 0;
      return { ...l, x: o.x + ox, y: y0 + li * lh };
    });
    this.cap = cap;
    this.lh = lh;
    // Unit lists for animation.
    this.units = { line: [], word: [], char: [] };
    this.lines.forEach((l, li) => {
      this.units.line.push({ li, words: l.words, x: l.x, y: l.y });
      l.words.forEach((wd) => {
        this.units.word.push({ li, words: [wd], x: l.x, y: l.y });
        wd.chars.forEach((ch) => this.units.char.push({ li, ch, wd, x: l.x + wd.x + ch.x, y: l.y }));
      });
    });
    const xs = this.lines.map((l) => l.x), xe = this.lines.map((l) => l.x + l.w);
    this.box = {
      x: Math.min(...xs), y: y0 - cap,
      w: Math.max(...xe) - Math.min(...xs), h: total + cap + o.size * 0.22,
    };
  }

  // Bounding box in virtual coordinates: {x,y,w,h}
  bounds() {
    return { ...this.box, x: this.box.x + this.dx, y: this.box.y + this.dy };
  }

  // p: 0..1 reveal. opt: {style, by, stagger, ease}. Call every frame or once.
  show(p, opt) {
    this.p = clamp(p);
    if (opt) this.style = { ...this.style, ...opt };
    return this;
  }
  hide() {
    this.p = 0;
    return this;
  }

  draw(c, s) {
    if (this.p <= 0 || this.o.alpha <= 0) return false;
    const o = this.o, st = this.style;
    c.font = this.font;
    if ('letterSpacing' in c) c.letterSpacing = `${o.tracking * o.size}px`;
    c.textBaseline = 'alphabetic';
    c.translate(this.dx, this.dy);
    if (o.shadow) {
      c.shadowColor = 'rgba(0,0,0,0.55)';
      c.shadowBlur = o.shadow * this.view.scale;
    }
    const by = st.style === 'type' || st.style === 'scramble' ? 'char' : st.by;
    const units = this.units[by];
    const n = units.length;
    const stg = n > 1 ? Math.min(st.stagger, 1 / (n - 1)) : 0;
    const span = 1 + (n - 1) * stg;
    const time = s ? s.t : 0;
    for (let i = 0; i < n; i++) {
      const q = clamp(this.p * span - i * stg);
      if (q <= 0) {
        if (st.style === 'type' && i > 0 && clamp(this.p * span - (i - 1) * stg) > 0 && this.p < 1) {
          this.cursor(c, units[i], time);
        }
        continue;
      }
      this.unit(c, units[i], q, st.ease(q), i, time);
    }
    return true;
  }

  cursor(c, u, time) {
    if (fract(time * 1.6) > 0.55) return;
    c.globalAlpha = this.o.alpha;
    c.fillStyle = this.o.color;
    c.fillRect(u.x, u.y - this.cap, this.o.size * 0.06, this.cap * 1.15);
  }

  unit(c, u, q, e, i, time) {
    const o = this.o, st = this.style.style, size = o.size;
    let ox = 0, oy = 0, a = e;
    c.save();
    switch (st) {
      case 'rise': oy = (1 - e) * size * 0.45; break;
      case 'drop': oy = -(1 - e) * size * 0.5; break;
      case 'track': ox = (1 - e) * size * 0.8; break;
      case 'blur': {
        const b = (1 - e) * size * 0.18 * this.view.scale;
        if (b > 0.3) c.filter = `blur(${b.toFixed(2)}px)`;
        break;
      }
      case 'mask': {
        // Each unit slides up from behind its own baseline.
        const top = u.y - this.lh * 0.92, h = this.lh * 1.15;
        c.beginPath();
        c.rect(u.x - size, top, 1e5, h);
        c.clip();
        oy = (1 - e) * this.lh;
        a = 1;
        break;
      }
      case 'type': a = 1; break;
      case 'scramble': a = Math.min(1, q * 3); break;
      default: break; // fade
    }
    c.globalAlpha = a * o.alpha;
    if (u.ch) {
      let ch = u.ch.c;
      if (st === 'scramble' && q < 1 && ch !== ' ') {
        const r = rng(Math.floor(time * 24) * 977 + i * 131);
        ch = SCRAMBLE[Math.floor(r() * SCRAMBLE.length)];
      }
      c.fillStyle = u.wd.accent ? o.accent : o.color;
      c.fillText(ch, u.x + ox, u.y + oy);
    } else {
      for (const wd of u.words) {
        c.fillStyle = wd.accent ? o.accent : o.color;
        c.fillText(wd.t, u.x + wd.x + ox, u.y + oy);
      }
    }
    c.restore();
  }
}

// ---------------------------------------------------------------------------
// 2D helpers for ink callbacks.
// ---------------------------------------------------------------------------

// Stroke a polyline progressively. pts: [[x,y],...], p: 0..1
export function strokePath(c, pts, p, { width = 3, color = '#fff', cap = 'round', dash } = {}) {
  if (p <= 0 || pts.length < 2) return;
  let L = 0;
  const seg = [];
  for (let k = 1; k < pts.length; k++) {
    const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    seg.push(d);
    L += d;
  }
  let left = L * clamp(p);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  let end = pts[0];
  for (let k = 1; k < pts.length && left > 0; k++) {
    const d = seg[k - 1];
    if (left >= d) {
      c.lineTo(pts[k][0], pts[k][1]);
      end = pts[k];
    } else {
      const f = left / d;
      end = [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f];
      c.lineTo(end[0], end[1]);
    }
    left -= d;
  }
  c.lineWidth = width;
  c.strokeStyle = color;
  c.lineCap = cap;
  c.lineJoin = 'round';
  if (dash) c.setLineDash(dash);
  c.stroke();
  return end;
}

// Sample a cubic bezier into points (for strokePath).
export function bezier(p0, p1, p2, p3, n = 48) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

// Ring that draws itself around a point (callouts on 3D objects).
export function ring(c, x, y, r, p, { width = 2, color = '#fff', start = -Math.PI / 2 } = {}) {
  if (p <= 0) return;
  c.beginPath();
  c.arc(x, y, r, start, start + Math.PI * 2 * clamp(p));
  c.lineWidth = width;
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.stroke();
}

// Small mono label with a leader line: callout(c, from[x,y], to[x,y], 'TEXT', p)
export function callout(c, from, to, label, p, { color = '#fff', size = 22, font = 'mono' } = {}) {
  if (p <= 0) return;
  const pl = clamp(p * 1.6);
  strokePath(c, [from, to], pl, { width: 1.5, color });
  const a = clamp(p * 2 - 1);
  if (a > 0) {
    c.globalAlpha = a;
    c.font = `500 ${size}px ${fontFamily(font)}`;
    c.fillStyle = color;
    c.textBaseline = 'middle';
    c.textAlign = to[0] >= from[0] ? 'left' : 'right';
    c.fillText(label, to[0] + (to[0] >= from[0] ? 12 : -12), to[1]);
    c.globalAlpha = 1;
  }
}
