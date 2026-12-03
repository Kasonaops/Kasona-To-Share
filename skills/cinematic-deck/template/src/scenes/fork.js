// Scene 4 — a diagram that draws itself.
// Pattern: shader background + 2D ink paths with progress. Good for any
// "decision / flow / timeline" idea where 3D would be decoration.

const BG = /* glsl */ `
uniform float uT, uSplit;
void main(){
  vec2 p = vUv*vec2(uRes.x/uRes.y, 1.0);
  float w = warp(p*1.3, uT*0.6);
  vec3 a = rgb(10.0, 12.0, 16.0), b = rgb(26.0, 30.0, 40.0);
  vec3 col = mix(a, b, smoothstep(0.25, 0.85, w));
  // a faint warm wash appears on the upper path once the fork is visible
  float up = smoothstep(0.35, 1.0, vUv.y) * smoothstep(0.35, 1.0, vUv.x);
  col += rgb(60.0, 40.0, 20.0) * up * uSplit * 0.35;
  o = vec4(col, 1.0);
}`;

export default {
  id: 'fork',
  title: 'The fork',
  enterWith: 'burn',
  ambient: { drone: 0.25, air: 0.3, pulse: 0 },
  post: { bloom: 0.0, vignette: 0.55, grain: 0.05, tone: 'none' },
  beats: [
    { note: 'One line. "Every project starts on the same road."' },
    { sfx: ['tick', { gain: 0.9 }], note: '"At some point it splits. Nobody sends you a calendar invite for it."' },
    { sfx: ['thump', { gain: 0.7 }], note: 'Land the line. Then stop talking for two seconds.' },
  ],

  create(i) {
    const { THREE, ease, two, glsl } = i;
    const bg = i.gfx.pass(glsl.hash + glsl.noise + glsl.color + BG, { uT: 0, uSplit: 0 });

    const trunk = [[160, 620], [860, 620]];
    const up = two.bezier([860, 620], [1150, 620], [1250, 380], [1760, 380]);
    const down = two.bezier([860, 620], [1150, 620], [1250, 800], [1760, 800]);
    let dotPos = up[0];

    const kicker = i.text('04 — The fork', { x: 160, y: 150, size: 20, font: 'mono', weight: 500, color: 'rgba(255,255,255,.55)', tracking: 0.12, upper: true });
    const lblUp = i.text('deliberate', { x: 1760, y: 340, size: 30, font: 'mono', weight: 500, align: 'right', color: '#ffc98a', valign: 'baseline' });
    const lblDn = i.text('default', { x: 1760, y: 860, size: 30, font: 'mono', weight: 500, align: 'right', color: 'rgba(255,255,255,.45)', valign: 'baseline' });
    const head = i.text('The fork is quiet. *The outcome isn\'t.*', {
      x: 160, y: 900, size: 76, weight: 650, tracking: -0.02, color: '#f2f2f0', accent: '#ffc98a',
    });

    i.ink((c, s) => {
      const p0 = s.k(0, 0.4, 1.8, ease.io3);
      const p1 = s.k(1, 0.0, 1.6, ease.io3);
      two.strokePath(c, trunk, p0, { width: 5, color: 'rgba(255,255,255,.9)' });
      if (p1 > 0) {
        two.strokePath(c, down, p1, { width: 3, color: 'rgba(255,255,255,.35)', dash: [2, 14] });
        two.strokePath(c, up, p1, { width: 5, color: '#ffc98a' });
      }
      // origin node
      c.globalAlpha = p0;
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(160, 620, 8, 0, Math.PI * 2); c.fill();
      // traveller on the chosen path
      const p2 = s.k(2, 0, 1);
      if (p2 > 0) {
        c.globalAlpha = p2;
        c.fillStyle = '#ffe6c4';
        c.shadowColor = '#ffb057';
        c.shadowBlur = 24 * i.view.scale;
        c.beginPath(); c.arc(dotPos[0], dotPos[1], 9, 0, Math.PI * 2); c.fill();
      }
    });

    return {
      update(s) {
        bg.u.uT.value = s.t;
        bg.u.uSplit.value = s.k(1, 0.5, 2.5);
        const loop = ((s.since(2) * 0.25) % 1 + 1) % 1;
        dotPos = up[Math.floor(ease.io2(loop) * (up.length - 1))];
        kicker.show(s.k(0, 0.2, 1.2), { style: 'fade' });
        lblUp.show(s.k(1, 1.2, 2.2), { style: 'type' });
        lblDn.show(s.k(1, 1.4, 2.4), { style: 'type' });
        head.show(s.k(2, 0.2, 1.6), { style: 'blur', by: 'word', stagger: 0.12 });
      },
      render(rt) {
        bg.render(rt);
      },
      anchor: () => ({ x: 1760, y: 380 }),
    };
  },
};
