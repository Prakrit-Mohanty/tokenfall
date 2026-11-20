// TOKEN-1's body: a rounded, glossy toy robot, the same in the lobby (village-ai.js) and in glitch battles. PARTS is the plan, every part
// centred at `at` inside its group; build() turns it into meshes. The groups are what token1.js moves: body bobs, arms swing, tip blinks.
// Browser: window.Token1Body (build needs three.js and add() from geometry.js). Node: require() for the plan.
(function () {
  const PIVOTS = { body: [0, 0, 0], head: [0, 1.2, 0], armL: [-.52, .7, 0], armR: [.52, .7, 0] };
  const BEVEL = .7;
  const HEAD = 2.35;
  const LOBBY_SCALE = .8;
  const TOY = { roughness: .42, clearcoat: .7, clearcoatRoughness: .25 };

  const MATERIALS = {
    shell: { ...TOY, color: 0xf4efe6 },
    joint: { ...TOY, color: 0xb9b2a6 },
    foot: { ...TOY, color: 0x6a6470 },
    screen: { ...TOY, color: 0x141f26, roughness: .1, clearcoat: 1 },
    eye: { color: 0xffd27a, emissive: 0xffd27a, emissiveIntensity: 1, roughness: .4 },
    lamp: { ...TOY, color: 0x4a4452 },
    metal: { ...TOY, color: 0x8a8478, metalness: .5 },
    tip: { ...TOY, color: 0xffb347, emissive: 0xff9a2a, emissiveIntensity: .8 },
    halo: { color: 0xffb347, opacity: .35 },
  };

  const PARTS = [
    { name: 'torso', group: 'body', shape: 'rounded', size: [.8, .62, .56], r: .2, at: [0, .49, 0], mat: 'shell' },
    { name: 'lamp', group: 'body', shape: 'sphere', r: .09, at: [0, .53, .3], mat: 'lamp' },
    { name: 'foot', group: 'body', shape: 'rounded', size: [.26, .14, .32], r: .06, at: [-.2, .13, .04], mat: 'foot' },
    { name: 'foot', group: 'body', shape: 'rounded', size: [.26, .14, .32], r: .06, at: [.2, .13, .04], mat: 'foot' },
    { name: 'arm', group: 'armL', shape: 'rounded', size: [.18, .46, .2], r: .08, at: [0, -.21, 0], mat: 'joint' },
    { name: 'arm', group: 'armR', shape: 'rounded', size: [.18, .46, .2], r: .08, at: [0, -.21, 0], mat: 'joint' },
    { name: 'neck', group: 'head', shape: 'cylinder', r: .14, h: .14, at: [0, -.35, 0], mat: 'joint' },
    { name: 'head', group: 'head', shape: 'rounded', size: [1.05, .78, .74], r: .2, at: [0, .1, 0], mat: 'shell' },
    { name: 'screen', group: 'head', shape: 'rounded', size: [.8, .5, .1], r: .1, at: [0, .1, .34], mat: 'screen' },
    { name: 'eye', group: 'head', shape: 'rounded', size: [.12, .12, .04], r: .05, at: [-.18, .15, .4], mat: 'eye' },
    { name: 'eye', group: 'head', shape: 'rounded', size: [.12, .12, .04], r: .05, at: [.18, .15, .4], mat: 'eye' },
    { name: 'smile', group: 'head', shape: 'rounded', size: [.2, .045, .03], r: .02, at: [0, 0, .4], mat: 'eye' },
    { name: 'antenna', group: 'head', shape: 'cylinder', r: .025, h: .32, at: [0, .63, 0], mat: 'metal' },
    { name: 'tip', group: 'head', shape: 'sphere', r: .075, at: [0, .81, 0], mat: 'tip' },
  ];

  const material = (THREE, key) => {
    const spec = MATERIALS[key];
    if (key === 'halo') return new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: spec.opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    return spec.clearcoat ? new THREE.MeshPhysicalMaterial(spec) : new THREE.MeshStandardMaterial(spec);
  };

  // a rounded rectangle pushed out with a soft bevel: the vinyl-toy look of the characters (the glitch models use it too)
  const rounded = (THREE, [w, h, d], r) => {
    const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + iw, y - r); s.quadraticCurveTo(x + iw + r, y - r, x + iw + r, y); s.lineTo(x + iw + r, y + ih); s.quadraticCurveTo(x + iw + r, y + ih + r, x + iw, y + ih + r);
    s.lineTo(x, y + ih + r); s.quadraticCurveTo(x - r, y + ih + r, x - r, y + ih); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * r * BEVEL), bevelEnabled: true, bevelSize: r * BEVEL, bevelThickness: r * BEVEL, bevelSegments: 5, curveSegments: 10 });
    g.center();
    return g;
  };

  const geometry = (THREE, p) => {
    if (p.shape === 'rounded') return rounded(THREE, p.size, p.r);
    if (p.shape === 'cylinder') return new THREE.CylinderGeometry(p.r, p.r, p.h, 16);
    return new THREE.SphereGeometry(p.r, 32, 24);
  };

  const build = (THREE) => {
    const groups = Object.fromEntries(Object.entries(PIVOTS).map(([k, [x, y, z]]) => { const g = new THREE.Group(); g.position.set(x, y, z); return [k, g]; }));
    groups.body.add(groups.head, groups.armL, groups.armR);

    const mats = {}, meshes = {};
    for (const p of PARTS) {
      mats[p.mat] = mats[p.mat] || material(THREE, p.mat);
      const m = new THREE.Mesh(geometry(THREE, p), mats[p.mat]);
      m.position.set(...p.at);
      add(m, groups[p.group], p.mat !== 'eye');
      meshes[p.name] = m;
    }

    const halo = new THREE.Mesh(new THREE.SphereGeometry(.16, 24, 16), material(THREE, 'halo'));
    meshes.tip.add(halo);

    return { body: groups.body, head: groups.head, arms: [groups.armL, groups.armR], tip: meshes.tip, eyes: mats.eye, halo };
  };

  const api = { PIVOTS, BEVEL, HEAD, LOBBY_SCALE, TOY, MATERIALS, PARTS, rounded, build };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.Token1Body = api;
})();
