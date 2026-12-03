// Scene 2 — one instanced mesh, thousands of agents.
// Pattern: positions are a pure function of beat progress (seekable),
// a 3D object is labelled with 2D ink via i.project(), and the scene's
// anchor() hands the chosen agent to the next transition.

const GX = 96, GY = 48; // 4,608 instances

export default {
  id: 'crowd',
  title: 'One in four thousand six hundred',
  enterWith: 'zoom',
  ambient: { drone: 0.35, air: 0.25, pulse: 0 },
  post: { bloom: 0.9, threshold: 1.2, exposure: 1.0, vignette: 0.4 },
  beats: [
    { note: 'Drifting crowd. "Think of everyone who touches your product in a week."' },
    { sfx: ['rise', { gain: 0.5 }], note: 'They snap into a grid. "4,608 of them. Each one looks the same from here."' },
    { sfx: ['glass', { gain: 0.7 }], ambient: { pulse: 0.5 }, note: 'One lights up. Pause. "But one of them will tell ten others. That one is the whole talk."' },
  ],

  create(i) {
    const { THREE, ease, math } = i;
    const { clamp, lerp, track } = math;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030405);
    scene.fog = new THREE.Fog(0x030405, 14, 34);
    const cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);

    scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x080808, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(-6, 8, 10);
    scene.add(key);

    const geo = new THREE.IcosahedronGeometry(0.055, 2);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.0 });
    const mesh = new THREE.InstancedMesh(geo, mat, GX * GY);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);

    const r = i.rng(7);
    const scatter = [], grid = [], delay = [], phase = [];
    const sp = 0.13;
    for (let k = 0; k < GX * GY; k++) {
      const gx = k % GX, gy = Math.floor(k / GX);
      grid.push(new THREE.Vector3((gx - (GX - 1) / 2) * sp, (gy - (GY - 1) / 2) * sp, 0));
      scatter.push(new THREE.Vector3(r.range(-11, 11), r.range(-6, 6), r.range(-9, 3)));
      phase.push(r() * 6.283);
      delay.push(Math.hypot(gx - GX / 2, gy - GY / 2) / GX + r() * 0.25);
    }
    const chosen = 62 + 31 * GX;
    const glow = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.055, 3),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.45).multiplyScalar(6) }),
    );
    scene.add(glow);

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const pos = new THREE.Vector3();
    const target = new THREE.Vector3();

    const kicker = i.text('02 — Scale', { x: 160, y: 150, size: 20, font: 'mono', weight: 500, color: 'rgba(255,255,255,.55)', tracking: 0.12, upper: true });
    const big = i.text('4,608 people.', { x: 160, y: 860, size: 120, weight: 650, tracking: -0.03, color: '#f4f4f2' });
    const turn = i.text('One of them *changes the rest.*', { x: 160, y: 760, size: 104, weight: 650, tracking: -0.03, color: '#f4f4f2', accent: '#ffc98a', width: 1300, shadow: 24 });
    let chosenScreen = { x: 960, y: 540 };

    i.ink((c, s) => {
      const p = s.k(2, 0.6, 1.8, ease.out3);
      if (p <= 0) return false;
      const { x, y } = chosenScreen;
      i.two.ring(c, x, y, 34, p, { color: 'rgba(255,214,160,.9)', width: 2 });
      i.two.callout(c, [x + 26, y - 26], [x + 120, y - 110], 'THIS ONE', clamp(p * 1.4 - 0.4), { color: 'rgba(255,214,160,.95)', size: 20 });
    });

    return {
      resize(v) {
        cam.aspect = v.aspect;
        cam.updateProjectionMatrix();
      },
      update(s) {
        const t = s.t;
        const align = s.since(1);
        const focus = s.k(2, 0, 3.2, ease.io3);
        for (let k = 0; k < GX * GY; k++) {
          const q = align < 0 ? 0 : ease.io3(clamp((align - delay[k] * 1.1) / 1.3));
          const ph = phase[k];
          pos.copy(scatter[k]);
          pos.x += Math.sin(t * 0.21 + ph) * 0.4;
          pos.y += Math.cos(t * 0.17 + ph * 1.3) * 0.3;
          pos.lerp(grid[k], q);
          // after alignment a gentle breathing wave runs through the grid
          pos.z += Math.sin(grid[k].x * 1.6 + grid[k].y * 0.9 - t * 1.2) * 0.04 * q;
          dummy.position.copy(pos);
          const sc = k === chosen ? 0 : 1 + 0.6 * (1 - q);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          mesh.setMatrixAt(k, dummy.matrix);
          const dim = lerp(1, 0.22, focus);
          col.setRGB(0.75 * dim, 0.78 * dim, 0.82 * dim);
          mesh.setColorAt(k, col);
          if (k === chosen) target.copy(pos);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
        glow.position.copy(target);
        glow.scale.setScalar(1 + 1.6 * focus + Math.sin(t * 3) * 0.08 * focus);
        glow.material.color.setRGB(1, 0.78, 0.45).multiplyScalar(lerp(0.9, 7, focus));

        // camera: slow orbit -> frontal -> push toward the chosen agent
        const m = i.mouse;
        const base = new THREE.Vector3(...track([[0, [4, 1.5, 19]], [1, [0, 0, 16]]], s.k(1, 0, 2.4)));
        const near = target.clone().add(new THREE.Vector3(0.9, 0.4, 3.2));
        cam.position.copy(base.lerp(near, focus * 0.82));
        cam.position.x += m.sx * 0.6 + Math.sin(t * 0.1) * 0.3;
        cam.position.y += -m.sy * 0.4;
        const look = new THREE.Vector3(0, 0, 0).lerp(target, focus);
        cam.lookAt(look);
        cam.updateMatrixWorld();
        const pr = i.project(target, cam);
        chosenScreen = pr;

        kicker.show(s.k(0, 0.3, 1.3), { style: 'fade' });
        big.show(s.k(1, 0.8, 2.0) * (1 - s.k(2, 0, 0.5)), { style: 'mask', by: 'word', stagger: 0.15, ease: ease.out4 });
        turn.show(s.k(2, 1.2, 2.6), { style: 'mask', by: 'word', stagger: 0.12, ease: ease.out4 });
      },
      render(rt) {
        i.gfx.draw(scene, cam, rt, { color: 0x030405 });
      },
      anchor: () => chosenScreen,
    };
  },
};
