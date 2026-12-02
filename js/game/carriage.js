// TokenFall: the Bengaluru Express's walk-in carriage. One model (assets/models/train-carriage.glb, from hogwarts_express_carriage.blend by
// tools/carriage-pack.mjs) is used twice:
//   CARRIAGE.platformCoach(train, rail, nearZ)   the first coach of the train at the lobby's station (station.js), the one you board;
//                                                returns its length and the x of its two doors
//   CARRIAGE.platformRake(train, rail, nearZ, xs) the three coaches behind it: the same carriage, merged
//   CARRIAGE.build(AREAS.carriage)               zone "carriage": the same carriage at full size as a cut-away, its roof and corridor-side wall
//                                                left off so you look down into it from the platform side. Walk the corridor, slide into one of
//                                                the three compartments and sit down (E) to ride to the Bengaluru office; E at the door steps
//                                                you back off onto the platform.
// The model's own frame (Blender metres): x across (the corridor side at +x, the compartments at -x), y along (front end -y), z up, the
// floor at z 0. Placed with rotation.y = -90°, its y runs along world x and its x along world z, so the corridor faces the camera.
// Classic script: shares one global scope with the other js/game files; after station.js, before build-areas.js.

const CARRIAGE = (() => {
  const YC = 3.5, XC = -.6, LEN = 11.24, WHEEL = 1.05;   // its centre (along, across), length, wheel bottom below the floor
  const DOORS = [-1.2, 8.3];                              // the corridor side's two outside doors, one near each end: both get you on and off
  const COMP = [0, 1, 2].map((k) => ({ y0: 1 + 2.5 * k, door: [1.93 + 2.5 * k, 2.52 + 2.5 * k], seat: [1.67 + 2.5 * k, 2.83 + 2.5 * k] }));   // the three compartments: their span, sliding door, the gap between the benches
  let parsed = null;
  const model = () => parsed || (parsed = ModelFiles.parse('train-carriage', window.CARRIAGE_MODEL));
  // its materials, made at home here (as the locomotive's, station.js stationLocoLook): textures used as painted (the scene is drawn without sRGB
  // decoding, so a texture marked sRGB would come out several times darker) and the colour factors brought to the same space; the brass,
  // gold and iron, all-metal in the .blend, made mostly paint (with no sky to mirror, full metal renders near black), the glossy maroon satin
  const looked = new Set();
  function look(mat) {
    if (!mat || looked.has(mat)) return; looked.add(mat);
    for (const k of ['map', 'emissiveMap']) if (mat[k]) { mat[k].encoding = THREE.LinearEncoding; mat[k].needsUpdate = true; }
    mat.color.convertLinearToSRGB(); if (mat.emissive) mat.emissive.convertLinearToSRGB();
    if (mat.metalness > .5) { mat.metalness = .3; mat.roughness = Math.max(mat.roughness, .35); }
    if (mat.name === 'ExteriorMaroon' || mat.name === 'MaroonWood') mat.roughness = Math.max(mat.roughness, .45);
    mat.needsUpdate = true;
  }
  // the poster on the corridor side of the partition is 30 x 40 cm in the .blend: a blur at the game's distance. Grown 2.2x about its own centre
  // (its geometry, once: both carriages share it) and brightened a little, so it reads from the corridor
  function poster(o) {
    const g = o.geometry; if (g.userData.grown) return; g.userData.grown = true;
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z); g.scale(2.2, 2.2, 2.2); g.translate(c.x, c.y, c.z); g.computeBoundingBox(); g.computeBoundingSphere();
    g.deleteAttribute('normal'); g.computeVertexNormals();   // its normals are packed int8: r128's scale() writes them back as zeros, and a zero normal is NaN light (a black block through the bloom)
    const m = o.material; m.color.multiplyScalar(1.35); m.needsUpdate = true;   // (not an emissive map: that put NaN pixels into the post-processing, a black block over the screen)
    o.renderOrder = 1;   // drawn after the partition's glass beside it
  }
  const prep = (m) => m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; look(o.material); if (/Art_poster$/.test(o.name)) poster(o); } });

  // The model came lettered for a school train in a story: a line of gold letters mid-way along each side. Its triangles are taken out of the
  // gold trim (they are the only gold within a metre of the middle, at that height, on a coach set up as the platform's is), once: every copy
  // shares the geometry, the walk-in one included. station.js paints the train's own name there instead.
  const UNLETTERED = new WeakSet();
  function unletter(m, g, cx = 0) {   // cx: the coach's centre along the train, in g
    m.updateMatrixWorld(true);
    const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    m.traverse((o) => {
      if (!o.isMesh || !/GoldTrim/.test(o.material.name) || !o.geometry.index || UNLETTERED.has(o.geometry)) return;
      const geo = o.geometry, P = geo.attributes.position, I = geo.index, mw = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), keep = [];
      const inBand = (i) => { v.fromBufferAttribute(P, i).applyMatrix4(mw); return Math.abs(v.x - cx) < 1 && v.y > 1.7 && v.y < 1.96; };
      for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(inBand(a) && inBand(b) && inBand(c))) keep.push(a, b, c); }
      if (keep.length < I.count) geo.setIndex(keep);
      UNLETTERED.add(geo);   // (not a flag in userData: a cloned geometry shares its source's userData object in r128)
    });
  }
  // the first coach at the station: scaled to stand as tall as the painted coaches (k .85), its corridor side to the platform (+z),
  // wheels on the rails; parent is the train's group (it moves when the train does)
  function platformCoach(parent, rail, nearZ, k = .85) {
    const g = new THREE.Group(); parent.add(g);
    const ret = { length: k * LEN, doorXs: DOORS.map((y) => k * (y - YC)), seatXs: COMP.map((c) => k * ((c.seat[0] + c.seat[1]) / 2 - YC)), click: null };   // doorXs / seatXs: the doors and the compartments along the train; click: set by station.js
    ModelFiles.when(parent).then(model).then((gl) => {
      const m = gl.scene.clone(true); prep(m);
      m.traverse((o) => { if (o.isMesh) o.userData.click = () => ret.click && ret.click(); });   // a click anywhere on it boards (walk-to.js picks userData.click)
      m.scale.setScalar(k); m.rotation.y = -Math.PI / 2; m.position.set(-k * YC, rail + k * WHEEL, nearZ - k * 1.24);
      g.add(m);
      unletter(m, g);   // before the rake below clones the geometry: its coaches lose the lettering too
    }).catch((e) => console.warn('station: the carriage did not load', e));
    return ret;
  }

  // the three carriages behind the first: the same model, merged into one mesh per material for all three (office-kit.js compact),
  // so they cost about thirty draws rather than a hundred and thirty-five. Their normals are packed int8, and r128's applyMatrix4 (which compact
  // uses) writes those back as zeros, NaN light: each clone gets float normals first. xs: their centres along the train.
  // A click on any of them boards too (ret.click, set by station.js), so nobody has to find the first coach's doors.
  function platformRake(parent, rail, nearZ, xs, k = .85) {
    const g = new THREE.Group(); parent.add(g);
    const ret = { click: null };
    ModelFiles.when(parent).then(model).then((gl) => {
      for (const x of xs) {
        const m = gl.scene.clone(true); prep(m);
        m.traverse((o) => {
          if (!o.isMesh) return;
          const geo = o.geometry = o.geometry.clone(), n = geo.attributes.normal;
          if (n && n.normalized) { const f = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { f[i * 3] = n.getX(i) / 127; f[i * 3 + 1] = n.getY(i) / 127; f[i * 3 + 2] = n.getZ(i) / 127; } geo.setAttribute('normal', new THREE.BufferAttribute(f, 3)); }
          if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));   // the untextured parts (brass, glass, trim) too: compact merges only what has UVs, and left out they cost a draw per coach
        });
        m.scale.setScalar(k); m.rotation.y = -Math.PI / 2; m.position.set(x - k * YC, rail + k * WHEEL, nearZ - k * 1.24);
        g.add(m); unletter(m, g, x);
      }
      compact(g);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.click = () => ret.click && ret.click(); } });
    }).catch((e) => console.warn('station: the carriages did not load', e));
    return ret;
  }

  // ---- the walk-in carriage ----
  function build(a) {
    const cx = a.cx, cz = a.cz, ZN = 'carriage';
    const W = (xb, yb) => [cx + yb - YC, cz + xb - XC];   // the model's (across, along) to world (x, z)
    const g = new THREE.Group(); g.position.set(cx - YC, 0, cz - XC); g.rotation.y = -Math.PI / 2; scene.add(g);
    ModelFiles.when(g).then(model).then((gl) => {
      const m = gl.scene.clone(true); prep(m);
      m.traverse((o) => { if (o.isMesh && /^(roof|near)/.test(o.name)) o.visible = false; });   // the cut-away: no roof, no corridor-side wall
      g.add(m);
    }).catch((e) => console.warn('carriage: the model did not load', e));
    // outside: the platform you stepped off, beside the open side, and the dark ballast far below
    plane(80, 60, MAT.charcoal, cx, -1.2, cz, 4);
    box(LEN + 8, .7, 3, MAT.concrete, cx, -1.2, cz + 1.24 - XC + 1.6, { p: scene });
    // where you can walk: the corridor, each compartment's sliding door and the floor between its benches (points, so kept clear of the walls)
    { const [x0, z0] = W(.32, -1.7), [x1, z1] = W(.78, 8.7); WALK.push([x0, z0, x1, z1]); }
    for (const c of COMP) {
      const [dx0, dz0] = W(-.35, c.door[0] + .05), [dx1, dz1] = W(.5, c.door[1] - .05); WALK.push([dx0, dz0, dx1, dz1]);
      const [sx0, sz0] = W(-1.85, c.seat[0] + .3), [sx1, sz1] = W(-.2, c.seat[1] - .3); WALK.push([sx0, sz0, sx1, sz1]);
    }
    // warm lamps: one in each compartment, two along the corridor
    for (const c of COMP) { const [x, z] = W(-1.15, c.y0 + 1.25); pointLight(ZN, 0xffd9a0, 1.6, 6, x, 2.2, z); }
    for (const yb of [-.5, 3.5, 7.5]) { const [x, z] = W(.55, yb); pointLight(ZN, 0xffe2b8, 1.2, 7, x, 2.4, z); }
    // sit down in a compartment and the train leaves for Bengaluru; the door takes you back to the platform
    COMP.forEach((c, i) => {
      const [x, z] = W(-1.05, (c.seat[0] + c.seat[1]) / 2);
      seats[i] = W(-.85, (c.seat[0] + c.seat[1]) / 2);   // boarding from the platform beside the coach puts you here, by the bench, its "Sit" in reach (station.js)
      INTER.push({ x, z, r: 1, label: `Compartment ${'ABC'[i]}`, verb: 'Sit and ride to Bengaluru', act: () => { if (traveling) return; if (window.lobbyStation) lobbyStation.depart(); else travel({ to: 'blr', zone: ZN, label: 'Calfus Bengaluru', kind: 'train' }); } });   // the departure, watched from the platform (station.js)
    });
    // both outside doors: E steps you off onto the platform outside that door; boarding by one puts you in the corridor just inside it
    DOORS.forEach((yb, i) => {
      const [x, z] = W(.55, yb); inside[i] = W(.55, yb + (i ? -.6 : .6));
      INTER.push({ x, z, r: 1.1, label: i ? 'Rear door' : 'Front door', verb: 'Step off', act: () => { if (!traveling) travel({ to: 'lobby', zone: ZN, kind: 'carriage', kicker: 'Stepping off at', label: 'Platform 1', at: [STATION.doors[i], STATION.board], dir: 'down' }); } });
    });
    a.spawn = [inside[1][0] - cx, inside[1][1] - cz]; NPC_BOUNDS[ZN] = [inside[1][0], inside[1][1], inside[1][0], inside[1][1]];
  }
  // where boarding by door i puts you, and which way you face (down the corridor, away from the door)
  const inside = [], seats = [];
  return { platformCoach, platformRake, build, inside: (i) => inside[i], faces: (i) => (i ? 'left' : 'right'), seat: (i) => seats[i] };
})();
