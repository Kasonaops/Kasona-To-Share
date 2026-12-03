// Scene stub — copy to src/scenes/<id>.js, then add it to deck.config.js.
// Keep every visual a pure function of `s` (time + beat progress) so the
// scene can be seeked, rewound and screenshot by scripts/check.py.

export default {
  id: 'blank',                 // URL-safe, unique (#blank/1 deep-links here)
  title: 'Blank',              // shown in notes + presenter
  enterWith: 'fade',           // transition INTO this scene (see transitions.md)
  ambient: { drone: 0.3, air: 0.1, pulse: 0 },
  post: { bloom: 0.6, threshold: 1.0, vignette: 0.35 },
  beats: [
    { note: 'What you say while the first image settles.' },
    { sfx: ['chime', { gain: 0.5 }], note: 'The turn: what you say when the headline lands.' },
  ],

  create(i) {
    const { THREE, ease } = i;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 100);
    cam.position.set(0, 0, 6);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x111111, 1.2));
    const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.3, 200, 24), new THREE.MeshStandardMaterial({ roughness: 0.3 }));
    scene.add(mesh);

    const head = i.text('One idea per scene. *One image per idea.*', {
      x: 160, y: 820, size: 88, weight: 650, width: 1400, color: '#f4f4f2', accent: '#9cc2ff',
    });

    return {
      resize(v) { cam.aspect = v.aspect; cam.updateProjectionMatrix(); },
      update(s) {
        mesh.rotation.y = s.t * 0.3 + i.mouse.sx * 0.4;
        mesh.scale.setScalar(0.6 + 0.4 * s.k(0, 0, 1.6, ease.out4));
        head.show(s.k(1, 0, 1.4), { style: 'rise', by: 'word' });
      },
      render(rt) { i.gfx.draw(scene, cam, rt, { color: 0x050505 }); },
      anchor: () => ({ x: 960, y: 540 }),
    };
  },
};
