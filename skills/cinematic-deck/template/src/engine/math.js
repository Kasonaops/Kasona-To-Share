// Small math kit used by scenes, transitions and the runtime.
// Everything here is pure and deterministic, so scenes stay seekable.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a));
export const remap = (x, a, b, c = 0, d = 1) => c + (d - c) * invLerp(a, b, x);
export const smooth = (a, b, x) => {
  const t = invLerp(a, b, x);
  return t * t * (3 - 2 * t);
};
export const smoother = (a, b, x) => {
  const t = invLerp(a, b, x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
// Frame-rate independent exponential smoothing toward a target.
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
// 0 -> 1 -> 0 over t in [0,1]
export const bump = (t) => Math.sin(Math.PI * clamp(t));
export const fract = (x) => x - Math.floor(x);
export const TAU = Math.PI * 2;

export const ease = {
  lin: (t) => t,
  in2: (t) => t * t,
  out2: (t) => 1 - (1 - t) * (1 - t),
  io2: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  in3: (t) => t * t * t,
  out3: (t) => 1 - (1 - t) ** 3,
  io3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - 4 * (1 - t) ** 3),
  out4: (t) => 1 - (1 - t) ** 4,
  io4: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4),
  out5: (t) => 1 - (1 - t) ** 5,
  outExpo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  ioExpo: (t) =>
    t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2,
  outBack: (t, s = 1.6) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
  // Critically-damped-ish settle with a single soft overshoot.
  settle: (t) => 1 - Math.exp(-7 * t) * Math.cos(4.2 * t) * (1 - t),
  // Slow start, long glide — good for camera moves.
  glide: (t) => 1 - (1 - t) ** 3 * (1 - t * 0.3),
};

// Seeded RNG (mulberry32). Use one per scene so layouts are stable.
export function rng(seed = 1) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.gauss = () => {
    const u = 1 - r(), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };
  return r;
}

// Cheap smooth 1D value noise for JS-side wobble (camera shake, drift).
export function noise1(x, seed = 0) {
  const h = (n) => fract(Math.sin((n + seed * 57.13) * 127.1) * 43758.5453);
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}

// Keyframe track: [[time, value], ...] -> value at t with easing per segment.
// Values may be numbers or arrays of numbers.
export function track(keys, t, e = ease.io3) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (t <= t1) {
      const q = (e1 || e)((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], q)) : lerp(v0, v1, q);
    }
  }
  return keys[keys.length - 1][1];
}
