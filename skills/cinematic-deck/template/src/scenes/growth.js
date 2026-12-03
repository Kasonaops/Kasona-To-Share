// Scene 3 — data as architecture.
// Pattern: camera on keyframes (track), a camera move IS the argument
// (close up it looks linear, pulled back it is exponential), a live counter,
// and a 3D-anchored callout.

const COUNT = 28;
const RATE = 1.22;
const HERE = 19;

export default {
  id: 'growth',
  title: 'Compounding',
  enterWith: 'iris',
  ambient: { drone: 0.3, air: 0.1, pulse: 0.25, pitch: 1.0 },
  post: { bloom: 0.5, threshold: 1.6, exposure: 1.05, vignette: 0.45, saturation: 0.95 },
  beats: [
    { note: 'Up close: "Week one. Week two. Barely different. This is why people quit."' },
    { sfx: ['swell', { gain: 0.6 }], ambient: { pulse: 0.55, pitch: 1.15 }, note: 'Let the camera pull back without talking. The room does the maths.' },
    { sfx: ['pluck', { gain: 0.8 }], note: '"We are here. Not at the end. The steep part is still ahead." Point at the marker.' },
  ],

  create(i) {
    const { THREE, ease, math } = i;
    const { track, clamp } = math;
    i.renderer.shadowMap.enabled = true;
    i.renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080a);
    scene.fog = new THREE.Fog(0x07080a, 30, 80);
    const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0b0b0b, 0.6));
    const sun = new THREE.DirectionalLight(0xfff3e6, 3.2);
    sun.position.set(-12, 26, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 80 });
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 4;
    scene.add(sun, sun.target);
    sun.target.position.set(14, 0, 0);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.85 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const heights = Array.from({ length: COUNT }, (_, k) => 0.12 * RATE ** k);
    const box = new THREE.BoxGeometry(0.72, 1, 0.72);
    box.translate(0, 0.5, 0);
    const cols = heights.map((h, k) => {
      const f = k / (COUNT - 1);
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.6, 0.06, 0.25 + f * 0.5),
        roughness: 0.45, metalness: 0.05,
      });
      if (k === HERE) {
        m.color.set(0xffc98a);
        m.emissive = new THREE.Color(0xff9a3c);
        m.emissiveIntensity = 0;
      }
      const mesh = new THREE.Mesh(box, m);
      mesh.position.x = k * 1.05;
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    });
    const tops = heights.map((h, k) => new THREE.Vector3(k * 1.05, h, 0));

    const kicker = i.text('03 — Compounding', { x: 160, y: 150, size: 20, font: 'mono', weight: 500, color: 'rgba(255,255,255,.55)', tracking: 0.12, upper: true });
    const a = i.text('Week one looks like nothing.', { x: 160, y: 250, size: 84, weight: 650, tracking: -0.025, color: '#f2f2f0' });
    const b = i.text('Week twenty-eight looks like *everything.*', { x: 160, y: 250, size: 84, weight: 650, tracking: -0.025, color: '#f2f2f0', accent: '#ffc98a', width: 1100 });
    const counter = i.text('', { x: 1760, y: 960, size: 64, font: 'mono', weight: 500, align: 'right', valign: 'baseline', color: 'rgba(255,255,255,.85)' });
    const caption = i.text('Illustration: 22 % growth per step over 28 steps, not real data.', {
      x: 164, y: 1000, size: 18, font: 'mono', weight: 400, color: 'rgba(255,255,255,.4)', valign: 'baseline',
    });
    let here = { x: 0, y: 0 };

    i.ink((c, s) => {
      const p = s.k(2, 0.3, 1.6, ease.out3);
      if (p <= 0) return false;
      i.two.callout(c, [here.x, here.y - 14], [here.x - 60, here.y - 170], 'YOU ARE HERE', p, { color: '#ffc98a', size: 22 });
      c.globalAlpha = p;
      c.fillStyle = '#ffc98a';
      c.beginPath();
      c.arc(here.x, here.y - 14, 5, 0, Math.PI * 2);
      c.fill();
    });

    return {
      resize(v) {
        cam.aspect = v.aspect;
        cam.updateProjectionMatrix();
      },
      update(s) {
        const t = s.t;
        // columns rise in sequence
        cols.forEach((m, k) => {
          const q = s.k(0, 0.15 + k * 0.05, 1.2 + k * 0.05, ease.out4);
          m.scale.y = Math.max(1e-3, heights[k] * q);
        });
        cols[HERE].material.emissiveIntensity = s.k(2, 0, 1) * (0.6 + 0.25 * Math.sin(t * 4));
        // camera keyframes: close & low -> wide & high
        const pull = s.k(1, 0, 4.0, ease.io4);
        const eye = track([[0, [3.2, 0.55, 5.2]], [1, [21, 10, 44]]], pull, ease.lin);
        const look = track([[0, [3.6, 0.3, 0]], [1, [17.5, 6.5, 0]]], pull, ease.lin);
        const drift = Math.sin(t * 0.15) * 0.35;
        cam.position.set(eye[0] + i.mouse.sx * 0.8 + drift, eye[1] - i.mouse.sy * 0.5, eye[2]);
        cam.lookAt(look[0], look[1], look[2]);
        cam.updateMatrixWorld();
        here = i.project(tops[HERE].clone().setY(cols[HERE].scale.y), cam);

        // visible multiple tracks the camera pull
        const step = Math.round(1 + pull * (COUNT - 1));
        const mult = RATE ** (step - 1);
        counter.set(`×${mult < 10 ? mult.toFixed(1) : Math.round(mult)}`);
        counter.show(s.k(0, 1.6, 2.4) , { style: 'fade' });

        kicker.show(s.k(0, 0.3, 1.3), { style: 'fade' });
        a.show(s.k(0, 0.6, 1.8) * (1 - s.k(1, 1.0, 1.6)), { style: 'rise', by: 'word', stagger: 0.12, ease: ease.out4 });
        b.show(s.k(1, 1.8, 3.2), { style: 'rise', by: 'word', stagger: 0.12, ease: ease.out4 });
        caption.show(s.k(1, 3.0, 4.0), { style: 'fade' });
      },
      render(rt) {
        i.gfx.draw(scene, cam, rt, { color: 0x07080a });
      },
      anchor: () => here,
    };
  },
};
