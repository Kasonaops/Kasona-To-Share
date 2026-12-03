// ---------------------------------------------------------------------------
// Sound: fully procedural WebAudio. No samples, no files.
//   i.sfx('chime', {gain:.8, pitch:1.5, pan:-.3})
//   i.ambient({drone:.5, air:.2, pulse:0, pitch:1})   // smoothed bed
// Starts only after a user gesture (the start gate). Silent in headless mode.
// ---------------------------------------------------------------------------

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.amb = { drone: 0, air: 0, pulse: 0, pitch: 1 };
  }

  start() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    // Shared reverb send with a generated impulse.
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.impulse(3.2, 2.6);
    this.send = ctx.createGain();
    this.send.gain.value = 0.35;
    this.send.connect(this.verb).connect(this.master);
    this.noiseBuf = this.noise(2);
    this.buildBed();
    this.ambient(this.amb, 0.01);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  impulse(sec, decay) {
    const ctx = this.ctx, n = Math.floor(sec * ctx.sampleRate);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decay;
    }
    return b;
  }

  noise(sec) {
    const ctx = this.ctx, n = Math.floor(sec * ctx.sampleRate);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // ---- ambient bed ---------------------------------------------------------
  buildBed() {
    const ctx = this.ctx;
    // Drone: three detuned partials through a slowly breathing low-pass.
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.7;
    this.droneOsc = [55, 82.4, 110.3].map((f, k) => {
      const o = ctx.createOscillator();
      o.type = k === 1 ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = (k - 1) * 6;
      const g = ctx.createGain();
      g.gain.value = [0.5, 0.18, 0.22][k];
      o.connect(g).connect(lp);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 160;
    lfo.connect(lfoG).connect(lp.frequency);
    lfo.start();
    lp.connect(this.droneGain).connect(this.master);
    this.droneGain.connect(this.send);
    // Air: band-passed noise, like a room or wind.
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.4;
    this.airGain = ctx.createGain();
    this.airGain.gain.value = 0;
    n.connect(bp).connect(this.airGain).connect(this.master);
    n.start();
    // Pulse: soft heartbeat-like thump, gated by gain.
    this.pulseGain = ctx.createGain();
    this.pulseGain.gain.value = 0;
    this.pulseGain.connect(this.master);
    this.nextPulse = ctx.currentTime + 0.1;
    this.pulseTimer = setInterval(() => this.schedulePulse(), 100);
  }

  schedulePulse() {
    const ctx = this.ctx;
    while (this.nextPulse < ctx.currentTime + 0.3) {
      const t = this.nextPulse;
      if (this.amb.pulse > 0.01) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(90, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.9, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g).connect(this.pulseGain);
        o.start(t);
        o.stop(t + 0.45);
      }
      this.nextPulse += 60 / (64 * this.amb.pitch);
    }
  }

  // Smoothly move the ambient bed. tau = seconds to ~63% of target.
  ambient(p = {}, tau = 1.2) {
    Object.assign(this.amb, p);
    if (!this.ctx) return;
    const t = this.ctx.currentTime, a = this.amb;
    this.droneGain.gain.setTargetAtTime(a.drone * 0.22, t, tau);
    this.airGain.gain.setTargetAtTime(a.air * 0.08, t, tau);
    this.pulseGain.gain.setTargetAtTime(a.pulse * 0.5, t, tau);
    this.droneOsc.forEach((o, k) => o.frequency.setTargetAtTime([55, 82.4, 110.3][k] * a.pitch, t, tau));
  }

  // ---- one-shots -------------------------------------------------------------
  sfx(name, { gain = 1, pitch = 1, pan = 0, delay = 0, wet = null } = {}) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const fn = SFX[name];
    if (!fn) return console.warn(`[sound] unknown sfx "${name}"`);
    const t = ctx.currentTime + 0.005 + delay;
    const out = ctx.createGain();
    out.gain.value = gain;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    out.connect(p).connect(this.master);
    const w = ctx.createGain();
    w.gain.value = wet ?? fn.wet ?? 0.3;
    out.connect(w).connect(this.send);
    fn(this, out, t, pitch);
  }

  // building blocks
  osc(type, f, t, dur, dest, env = [0.005, dur], peak = 0.5) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + env[0]);
    g.gain.exponentialRampToValueAtTime(0.0001, t + env[1]);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + env[1] + 0.05);
    return o;
  }
  burst(t, dur, dest, { type = 'bandpass', f = 2000, q = 1, peak = 0.5, attack = 0.003 } = {}) {
    const ctx = this.ctx, n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = this.noiseBuf;
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(fl).connect(g).connect(dest);
    n.start(t, Math.random());
    n.stop(t + dur + 0.05);
    return { fl, g };
  }
}

// Each recipe: (sound, destination, startTime, pitch)
const SFX = {
  tick(S, d, t, p) { S.osc('sine', 2200 * p, t, 0.04, d, [0.002, 0.04], 0.25); },
  click(S, d, t, p) {
    S.burst(t, 0.02, d, { type: 'highpass', f: 3000 * p, peak: 0.5 });
    S.osc('sine', 900 * p, t, 0.03, d, [0.001, 0.03], 0.15);
  },
  type(S, d, t, p) { S.burst(t, 0.03, d, { f: 2600 * p * (0.8 + Math.random() * 0.4), q: 3, peak: 0.35 }); },
  pluck(S, d, t, p) {
    const o = S.osc('triangle', 330 * p, t, 0.6, d, [0.004, 0.6], 0.35);
    o.frequency.exponentialRampToValueAtTime(328 * p, t + 0.6);
  },
  chime(S, d, t, p) {
    [1, 2.76, 5.4, 8.93].forEach((h, k) =>
      S.osc('sine', 523 * p * h, t, 2.6, d, [0.003, 2.6 / (1 + k * 0.6)], 0.22 / (1 + k)));
  },
  glass(S, d, t, p) {
    [1, 1.5, 2.01, 3.2].forEach((h, k) => S.osc('sine', 1400 * p * h, t + k * 0.012, 1.2, d, [0.002, 1.2 - k * 0.2], 0.08));
  },
  whoosh(S, d, t, p) {
    const { fl } = S.burst(t, 0.9, d, { f: 300 * p, q: 0.9, peak: 0.6, attack: 0.35 });
    fl.frequency.exponentialRampToValueAtTime(2600 * p, t + 0.4);
    fl.frequency.exponentialRampToValueAtTime(500 * p, t + 0.9);
  },
  swell(S, d, t, p) {
    const { fl } = S.burst(t, 2.2, d, { type: 'lowpass', f: 200 * p, q: 2, peak: 0.45, attack: 1.8 });
    fl.frequency.exponentialRampToValueAtTime(4000 * p, t + 2.0);
    S.osc('sawtooth', 55 * p, t, 2.2, d, [1.8, 2.2], 0.06);
  },
  thump(S, d, t, p) {
    const o = S.osc('sine', 140 * p, t, 0.5, d, [0.004, 0.5], 0.9);
    o.frequency.exponentialRampToValueAtTime(42 * p, t + 0.3);
    S.burst(t, 0.05, d, { type: 'lowpass', f: 1200, peak: 0.3 });
  },
  drop(S, d, t, p) {
    const o = S.osc('sine', 420 * p, t, 1.4, d, [0.005, 1.4], 0.7);
    o.frequency.exponentialRampToValueAtTime(48 * p, t + 0.7);
    S.burst(t, 0.6, d, { type: 'lowpass', f: 700, peak: 0.35 });
  },
  shimmer(S, d, t, p) {
    for (let k = 0; k < 14; k++)
      S.osc('sine', (1800 + Math.random() * 2600) * p, t + Math.random() * 0.9, 0.5, d, [0.004, 0.45], 0.05);
  },
  paper(S, d, t, p) {
    for (let k = 0; k < 6; k++)
      S.burst(t + k * 0.035 + Math.random() * 0.02, 0.06, d, { f: (2500 + Math.random() * 3500) * p, q: 2, peak: 0.25 });
  },
  rise(S, d, t, p) {
    const o = S.osc('sine', 180 * p, t, 1.6, d, [1.2, 1.6], 0.25);
    o.frequency.exponentialRampToValueAtTime(720 * p, t + 1.5);
    S.osc('sine', 270 * p, t, 1.6, d, [1.2, 1.6], 0.12).frequency.exponentialRampToValueAtTime(1080 * p, t + 1.5);
  },
};
SFX.chime.wet = 0.6;
SFX.glass.wet = 0.7;
SFX.shimmer.wet = 0.8;
SFX.swell.wet = 0.5;
SFX.drop.wet = 0.5;

export const SFX_NAMES = Object.keys(SFX);
