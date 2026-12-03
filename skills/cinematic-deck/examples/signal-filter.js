// Example scene: "signal filter". One claim: out of a flood of incoming items, almost everything is noise,
// and exactly one thing needs a person. Metaphor: a counter runs up, a swarm of dots meets a sieve,
// nearly all of them stop, one gets through and lights up.
//
// Copy to src/scenes/signal_filter.js, register it in src/deck.config.js, then change the constants.
// Honesty rule that comes with this scene: the two counters must be real figures with a named source and a date.
// The sieve stage and the dot density are an illustration, so they carry no number and the caption says so.
// Idea (counter, grid filter, survivors) borrowed from the pacing of a reference keynote, built from scratch.

const IN_TOTAL = 12000;   // items that came in in one real period. Replace with a measured figure.
const MATCHED = 8500;     // of those, items that matched something the audience cares about. Real figure too.
const PERIOD = 'last Tuesday';
const SOURCE = 'Source: internal pipeline log, one day. Sieve stage and dot density: illustration, no figure.';

const N = 2200, SIEVE_X = 1180, MID_Y = 545, END_X = 1580;
const ACCENT = '#ffc98a', COOL = '#9fd8ff', INK = '#f2f2f0', MUTE = 'rgba(242,242,240,.55)';
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export default {
  id: 'signal_filter',
  title: 'The noise',
  enterWith: 'fade',
  ambient: { drone: 0.3, air: 0.2, pulse: 0 },
  post: { bloom: 0.3, threshold: 1.2, vignette: 0.45, grain: 0.04, tone: 'none' },
  beats: [
    { note: `The counter runs up to ${fmt(IN_TOTAL)} (${PERIOD}). Say nothing until the number stands. Then the claim.` },
    { sfx: ['tick', { gain: 0.5 }], note: `Second figure: ${fmt(MATCHED)} of them matched. Now the sieve: every item is checked against the audience's own criteria.` },
    { sfx: ['glass', { gain: 0.6 }], note: 'Almost everything stops. One dot gets through and turns warm. Let the pause work. Do not claim every day looks like this.' },
  ],

  create(i) {
    const { ease, two } = i;
    const r = i.rng(17);
    const label = { font: 'text', weight: 500, size: 17, color: MUTE, tracking: 0.14, upper: true };
    const headline = { font: 'display', weight: 400, color: INK, accent: ACCENT, leading: 1.1 };

    const P = [];
    for (let k = 0; k < N; k++) {
      const sx = Math.min(1090, Math.max(165, 620 + r.gauss() * 270));
      const sy = Math.min(715, Math.max(365, MID_Y + r.gauss() * 100));
      P.push({
        sx, sy, ph: r.range(0, 6.28), fr: r.range(0.4, 1.1), sz: r.range(1.3, 3.2),
        f: r.range(0, 1), a: r.range(0.35, 0.9),
        yEnd: MID_Y + (sy - MID_Y) * 0.55 + r.range(-8, 8), xEnd: END_X + r.range(-60, 30),
      });
    }
    // roughly 4 percent get through. This is schematic, not a statistic.
    const surv = P.filter((p) => p.f < 0.04);
    const chosen = surv.reduce((b, p) => (Math.abs(p.sy - MID_Y) < Math.abs(b.sy - MID_Y) ? p : b), surv[0]);
    chosen.xEnd = END_X + 40; chosen.yEnd = MID_Y;

    const lab1 = i.text('Items in one day', { ...label, x: 160, y: 304 });
    const lab2 = i.text('of those, matched', { ...label, x: 610, y: 304 });
    const labS = i.text('checked against your criteria', { ...label, x: SIEVE_X - 46, y: 304 });
    const h1 = i.text('The world never stops sending. *You need a fraction.*', { ...headline, x: 160, y: 790, size: 72, width: 1560 });
    const h2 = i.text('Every item is checked against *your criteria.*', { ...headline, x: 160, y: 790, size: 76, width: 1560 });
    const h3 = i.text('Most days stay quiet. *That is the point.*', { ...headline, x: 160, y: 790, size: 80, width: 1560 });
    const cap = i.text(SOURCE, { font: 'text', weight: 400, size: 19, color: 'rgba(242,242,240,.42)', x: 160, y: 1010, width: 1560 });

    i.ink((c, s) => {
      const b1 = s.k(1, 0, 0.9), cnt1 = s.k(0, 0.4, 3.4, ease.out3), cnt2 = s.k(1, 0.1, 1.8, ease.out3);
      c.save();
      c.font = '600 76px "Helvetica Neue", Helvetica, Arial, sans-serif';
      c.fillStyle = INK; c.globalAlpha = s.k(0, 0.2, 0.9);
      c.fillText(fmt(IN_TOTAL * cnt1), 160, 282);
      c.globalAlpha = Math.min(1, cnt2 * 3); c.fillStyle = COOL;
      c.fillText(fmt(MATCHED * cnt2), 610, 282);
      c.restore();

      for (let k = 0; k < N; k++) {
        const p = P[k];
        const grow = s.k(0, 0.2 + (k / N) * 2.6, 1.0 + (k / N) * 2.6);
        if (grow <= 0) continue;
        const fx = p.sx + 14 * Math.sin(s.t * p.fr + p.ph), fy = p.sy + 11 * Math.cos(s.t * p.fr * 0.8 + p.ph * 1.3);
        const delay = ((1090 - p.sx) / 925) * 0.9;           // the dots nearest the sieve leave first
        const to = s.k(1, 0.5 + delay, 2.1 + delay, ease.io3);
        const x0 = fx + (SIEVE_X - 8 - fx) * to, y0 = fy + (MID_Y + (p.sy - MID_Y) * 0.6 - fy) * to;
        let x = x0, y = y0, alpha = p.a * grow, col = '242,242,240', rad = p.sz;
        if (p.f >= 0.04) {                                     // stopped by the sieve
          const d = s.k(1, 1.9 + delay, 2.5 + delay);
          alpha *= 1 - d; rad *= 1 - 0.5 * d;
        } else {                                               // survivors continue to the right
          const after = s.k(1, 2.0 + delay, 3.6 + delay, ease.out3);
          x = x0 + (p.xEnd - x0) * after; y = y0 + (p.yEnd - y0) * after;
          col = '159,216,255'; alpha = Math.min(1, alpha + 0.5 * after);
          if (p !== chosen) alpha *= 1 - 0.8 * s.k(2, 0.1, 1.0);
        }
        if (alpha <= 0.01) continue;
        if (p === chosen) {
          const g = s.k(2, 0.2, 1.1);
          c.save(); c.fillStyle = g > 0 ? ACCENT : `rgba(${col},${alpha})`;
          c.shadowColor = ACCENT; c.shadowBlur = 36 * g * i.view.scale;
          c.beginPath(); c.arc(x, y, rad + 7 * g, 0, Math.PI * 2); c.fill(); c.restore();
        } else {
          c.fillStyle = `rgba(${col},${alpha})`; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
        }
      }

      if (b1 > 0) {                                            // the sieve: a small grid of cells
        c.save(); c.lineWidth = 1.5;
        for (let col = -1; col <= 1; col++) for (let row = 0; row < 12; row++) {
          const pulse = 0.5 + 0.5 * Math.sin(s.t * 2 + row * 0.7 + col);
          c.strokeStyle = `rgba(159,216,255,${(0.14 + 0.14 * pulse) * b1})`;
          c.strokeRect(SIEVE_X + col * 30 - 4 - 11, 366 + row * 32 - 11, 22, 22);
        }
        c.restore();
      }
      if (s.k(2, 0.3, 1.2) > 0) {
        two.ring(c, chosen.xEnd, chosen.yEnd, 34, s.k(2, 0.5, 1.5, ease.out3), { color: 'rgba(255,210,163,.9)', width: 2 });
        two.callout(c, [chosen.xEnd + 22, chosen.yEnd - 22], [chosen.xEnd - 40, chosen.yEnd - 130], 'speaks up',
          s.k(2, 0.8, 1.9), { color: ACCENT, size: 22, font: 'text' });
      }
    });

    return {
      update(s) {
        lab1.show(s.k(0, 0.6, 1.5), { style: 'fade' });
        lab2.show(s.k(1, 0.3, 1.2), { style: 'fade' });
        labS.show(s.k(1, 0.3, 1.2), { style: 'fade' });
        h1.show(s.k(0, 2.2, 3.6) * (1 - s.k(1, 0, 0.6)), { style: 'blur', by: 'word', stagger: 0.1 });
        h2.show(s.k(1, 0.7, 2.2) * (1 - s.k(2, 0, 0.6)), { style: 'blur', by: 'word', stagger: 0.1 });
        h3.show(s.k(2, 1.0, 2.6), { style: 'blur', by: 'word', stagger: 0.1 });
        cap.show(s.k(0, 3.0, 4.0), { style: 'fade' });
      },
      anchor: () => ({ x: chosen.xEnd, y: chosen.yEnd }),
    };
  },
};
