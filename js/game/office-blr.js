// TokenFall: the Calfus Bengaluru office (zone "blr"), where the train from the lobby's station brings you. Laid out from the office's top-down
// plan and the team's photos. Every position below is a pixel on that plan (main door at the bottom, back windows at the top), turned into
// metres at BLR_PX (set from the photos: the main double door, the corridor by Atrium), so the floor is about 34 m by 17 m. The camera looks north: the main door is nearest it, the back windows furthest.
//   north-west: the tree sitting area (the plank tree, an acapulco chair, potted palms), a desk along Luminus's glass
//   west:       Atrium by the windows, the corridor beside it, then the tiled passage and the pantry (blue tables, dark wood cabinets)
//   south-west: the room below the kitchen, the washroom corridor (helmet stands) and the two washrooms
//   middle:     Luminus, Triumph and Unity (black-framed frosted glass with the circuit pattern), the couches, the entrance lobby, the main door
//   east:       the desks along the back windows, the booth, three long desk rows, the storage cabinets and the screen, a desk row along
//               the front, the front meeting room and the storage room behind it
// Classic script: shares one global scope with the other js/game files; loaded after office-kit.js (room helpers, chairs, desks).

const BLR_PX = 1 / 38;
const BLR_PLAN_MID = [754.5, 554];
const BLR_WEST_ROOMS = [[383, 50], [583, 30], [763, -50]];
const BLR_TEAM = [['kavya.n', 5.15, 1.2], ['rohan.b', 10.5, -3.75], ['divya.s', -3.55, 4.35]];

function blrMaterials() {
  const speckle = (base, flecks, n) => canvasTex(64, 64, (g) => { g.fillStyle = base; g.fillRect(0, 0, 64, 64); for (let i = 0; i < n; i++) { g.fillStyle = flecks[i % flecks.length]; g.fillRect(rnd() * 64 | 0, rnd() * 64 | 0, 1, 1); } }, { keep: true });
  const frost = canvasTex(256, 128, (g) => {
    g.fillStyle = 'rgba(236,242,240,.78)'; g.fillRect(0, 0, 256, 128);
    g.clearRect(0, 10, 256, 3); g.clearRect(0, 18, 256, 2); g.clearRect(0, 112, 256, 3);   // the clear stripes along the band
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) {   // the circuit traces from the photos: runs with a kink, a dot at the end
      const y = 34 + i * 10, x0 = 120 + rnd() * 30, k = x0 + 30 + rnd() * 40, x1 = 236 - rnd() * 20;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(k, y); g.lineTo(k + 8, y + 6); g.lineTo(x1, y + 6); g.stroke();
      g.beginPath(); g.arc(x1, y + 6, 3, 0, 7); g.fill();
    }
    g.strokeRect(150, 30, 22, 16);
  }, { keep: true, smooth: true });
  return {
    carpet: std(speckle('#7f7f80', ['#6c6c6e', '#939394', '#77787a'], 900), 1.5, { roughness: 1 }),
    treeCarpet: std(speckle('#5f6670', ['#525862', '#6d7580', '#59606b'], 900), 1.5, { roughness: 1 }),
    tile: std(canvasTex(64, 64, (g) => { g.fillStyle = '#d9d8d4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c4c3bf'; g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64); }, { keep: true }), 1.2, { roughness: .45 }),
    oak: new THREE.MeshStandardMaterial({ color: 0xc8975e, roughness: .55 }),
    maroon: new THREE.MeshStandardMaterial({ color: 0x6b2a22, roughness: .6 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: .5, metalness: .3 }),
    frost: new THREE.MeshStandardMaterial({ map: frost, transparent: true, depthWrite: false, roughness: .3, side: THREE.DoubleSide }),
    wall: new THREE.MeshStandardMaterial({ color: 0xefeeea, roughness: .9 }),
    pine: new THREE.MeshStandardMaterial({ color: 0xd08a48, roughness: .7 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: .35 }),
    glossBrown: new THREE.MeshStandardMaterial({ color: 0x4a3228, roughness: .2, metalness: .1 }),
    blueTop: new THREE.MeshStandardMaterial({ color: 0x3f6f8f, roughness: .15 }),
    blueSeat: new THREE.MeshStandardMaterial({ color: 0x4d6684, roughness: .9 }),
    greenTile: new THREE.MeshStandardMaterial({ color: 0x8a9a72, roughness: .4, emissive: 0x6a5a20, emissiveIntensity: .25 }),
    tan: new THREE.MeshStandardMaterial({ color: 0xc9b597, roughness: .95 }),
    tanBack: new THREE.MeshStandardMaterial({ color: 0xc9b597, roughness: .95, side: THREE.DoubleSide }),
    rope: new THREE.MeshStandardMaterial({ color: 0x9fb4c8, roughness: .7, side: THREE.DoubleSide }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f7f3a, roughness: .8, side: THREE.DoubleSide }),
    navyPot: new THREE.MeshStandardMaterial({ color: 0x223a66, roughness: .3 }),
  };
}

// a name in grey letters on the frosted glass, as on the real doors
function blrNameMat(name) {
  return new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(256, 64, (g) => { g.font = '500 40px "Helvetica Neue", Arial, sans-serif'; g.fillStyle = '#3a3c3f'; g.textBaseline = 'middle'; g.fillText(name, 8, 34); }, { keep: true, smooth: true }) });
}

// one glass wall, axis-aligned, metres: black frame, clear glass, the frosted band, and an open doorway at gap ([from, to] along the wall)
function blrGlassRun(g, M, x0, z0, x1, z1, gap) {
  const horiz = z0 === z1, len = horiz ? x1 - x0 : z1 - z0;
  const put = (t0, t1, y, h, mat, th) => { const m = (t0 + t1) / 2, w = t1 - t0; horiz ? box(w, h, th, mat, x0 + m, y, z0, { p: g, cast: false }) : box(th, h, w, mat, x0, y, z0 + m, { p: g, cast: false }); };
  for (const [t0, t1] of gap ? [[0, gap[0]], [gap[1], len]] : [[0, len]]) {
    if (t1 - t0 < .05) continue;
    put(t0, t1, .06, 2.84, MAT.pane, .04); put(t0, t1, .2, 1.7, M.frost, .05);
    put(t0, t1, 0, .06, M.frame, .09); put(t0, t1, 2.9, .1, M.frame, .1);
    const n = Math.max(1, Math.round((t1 - t0) / 1.3));
    for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; put(t - .03, t + .03, 0, 3, M.frame, .07); }
    horiz ? colBox(x0 + t0, z0 - .08, x0 + t1, z0 + .08) : colBox(x0 - .08, z0 + t0, x0 + .08, z0 + t1);
  }
  if (!gap) return;
  put(gap[0], gap[1], 2.3, .6, MAT.pane, .04); put(gap[0], gap[1], 2.9, .1, M.frame, .1);
  put(gap[0] - .16, gap[0] - .12, .6, 1.1, M.frame, .1);   // the long pull handle beside the doorway
}

// a solid white wall, axis-aligned, metres, with an optional doorway
function blrSolidRun(g, M, x0, z0, x1, z1, gap, h = 3) {
  const horiz = z0 === z1, len = horiz ? x1 - x0 : z1 - z0;
  const put = (t0, t1, y, hh) => { const m = (t0 + t1) / 2, w = t1 - t0; horiz ? box(w, hh, .16, M.wall, x0 + m, y, z0, { p: g }) : box(.16, hh, w, M.wall, x0, y, z0 + m, { p: g }); };
  for (const [t0, t1] of gap ? [[0, gap[0]], [gap[1], len]] : [[0, len]]) {
    if (t1 - t0 < .05) continue;
    put(t0, t1, 0, h);
    horiz ? colBox(x0 + t0, z0 - .1, x0 + t1, z0 + .1) : colBox(x0 - .1, z0 + t0, x0 + .1, z0 + t1);
  }
  if (gap) put(gap[0], gap[1], 2.3, h - 2.3);
}

// a room from the plan: r.x0..x1, r.y0..y1 in plan pixels; r.sides says which walls are 'glass', 'solid' or 'none' (glass when unsaid);
// r.door { side, at (plan pixel along that side), w }; r.name goes on the glass by the door (unnamed rooms have none); r.label, r.lines for the look;
// r.west places it in the stretched west column (k.ZW)
function blrRoom(k, r) {
  const { X, M } = k, Z = r.west ? k.ZW : k.Z, x0 = X(r.x0), x1 = X(r.x1), z0 = Z(r.y0), z1 = Z(r.y1), g = grp();
  const runs = { n: [x0, z0, x1, z0], s: [x0, z1, x1, z1], w: [x0, z0, x0, z1], e: [x1, z0, x1, z1] };
  let door = null;
  for (const side in runs) {
    const kind = r.sides?.[side] || 'glass';
    if (kind === 'none') continue;

    const [a, b, c, d] = runs[side], horiz = side === 'n' || side === 's', out = side === 'n' || side === 'w' ? -1 : 1;
    const hw = (r.door.w || 1.2) / 2, mid = r.door.side === side ? (horiz ? X(r.door.at) - a : Z(r.door.at) - b) : null, gap = mid === null ? null : [mid - hw, mid + hw];
    kind === 'glass' ? blrGlassRun(g, M, a, b, c, d, gap) : blrSolidRun(g, M, a, b, c, d, gap);
    if (!gap) continue;

    door = horiz ? [a + mid, b + out] : [a + out, b + mid];
    if (r.name && kind === 'glass') {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .3), blrNameMat(r.name)), t = mid - hw - .75;
      if (horiz) sign.position.set(a + t, 1.55, b + out * .04); else { sign.position.set(a + out * .04, 1.55, b + t); sign.rotation.y = Math.PI / 2; }
      g.add(sign);
    }
  }
  makeFader(compact(g), () => hero.zone === 'blr' && hero.x > x0 - .6 && hero.x < x1 + .6 && hero.y < z1 + .3 && hero.y > z0 - 8);
  INTER.push({ x: door[0], z: door[1], r: 1.3, label: r.label || r.name, verb: 'Look', act: () => talk(r.label || r.name, r.lines) });
}

// an office chair turned to face 'n', 's', 'e' or 'w' (the kit's chair faces north)
function blrSeat(x, z, face) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[face]; scene.add(g);
  chair(0, 0, 1, g);
}

// a meeting table, metres: oak top, black legs; perSide chairs along each long side (it runs east-west unless ns)
function blrTable(k, x, z, w, d, perSide, ns = false) {
  const { M } = k, [tw, td] = ns ? [d, w] : [w, d];
  box(tw, .05, td, M.oak, x, .72, z);
  for (const s of [-1, 1]) ns ? box(td - .1, .72, .06, M.frame, x, 0, z + s * (tw / 2 - .25)) : box(.06, .72, td - .1, M.frame, x + s * (tw / 2 - .25), 0, z);
  for (let i = 0; i < perSide; i++) {
    const t = -w / 2 + (i + .5) * w / perSide;
    if (ns) { blrSeat(x - td / 2 - .35, z + t, 'e'); blrSeat(x + td / 2 + .35, z + t, 'w'); } else { chair(x + t, z - td / 2 - .35, -1); chair(x + t, z + td / 2 + .35, 1); }
  }
  colBox(x - tw / 2 - .1, z - td / 2 - .1, x + tw / 2 + .1, z + td / 2 + .1);   // the table only: you can squeeze past the chairs, as in the real rooms
}

// a run of desks against a wall, metres: x0..x1 along the wall at desk-centre z, chairs on the 'n' or 's' side, n seats
function blrDeskRow(k, x0, x1, z, depth, chairs, n) {
  const { M } = k, s = chairs === 's' ? 1 : -1, P = (x1 - x0) / n;
  box(x1 - x0, .05, depth, M.oak, (x0 + x1) / 2, .72, z);
  for (let i = 0; i <= n; i++) box(.06, .72, depth - .08, M.maroon, x0 + i * P, 0, z);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + .5) * P;
    box(.6, .36, .04, MAT.charcoal, x, .9, z - s * depth * .3); box(.56, .32, .02, nextScreen(), x, .92, z - s * (depth * .3 - .03));
    box(.06, .14, .06, MAT.charcoal, x, .77, z - s * depth * .34);
    keyboardAt(x, .77, z + s * depth * .12, s); deskClutter(x + .4, .77, z + s * depth * .2);
    chair(x, z + s * (depth / 2 + .4), s);
  }
  colBox(x0, z - depth / 2, x1, z + depth / 2);
}

// a potted dracaena: a white (or given) pot, a fan of long thin leaves
function blrPalm(k, x, z, s = 1, pot = MAT.white) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.26 * s, .2 * s, .5 * s, 14), pot); p.position.y = .25 * s; g.add(p);
  const leaf = new THREE.PlaneGeometry(.09 * s, .9 * s); leaf.translate(0, .45 * s, 0);
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(leaf, k.M.leaf); m.position.y = .5 * s + (i % 3) * .18 * s; m.rotation.set(0, i * 2.4, .35 + (i % 4) * .22, 'YXZ'); g.add(m); }
  compact(g);   // one mesh for the pot, one for the leaves
  colCirc(x, z, .3 * s);
}

function blrShell(k) {
  const { X, Z, ZW, M, cx, cz } = k, GROUND = -4.6, ZN = 'blr';
  // the floors: carpet through the office, blue-grey carpet in the tree area, tiles in the passage, the pantry and the washroom corridor
  plane(X(1397) - X(112), Z(763) - Z(240), M.carpet, (X(112) + X(1397)) / 2, .012, (Z(240) + Z(763)) / 2, 1.5);
  plane(X(528) - X(112), ZW(865) - Z(763), M.carpet, (X(112) + X(528)) / 2, .012, (Z(763) + ZW(865)) / 2, 1.5);
  plane(X(1397) - X(897), Z(868) - Z(763), M.carpet, (X(897) + X(1397)) / 2, .012, (Z(763) + Z(868)) / 2, 1.5);
  plane(X(513) - X(112), ZW(383) - Z(240), M.treeCarpet, (X(112) + X(513)) / 2, .016, (Z(240) + ZW(383)) / 2, 1.5);
  plane(X(513) - X(112), ZW(763) - ZW(583), M.tile, (X(112) + X(513)) / 2, .018, (ZW(583) + ZW(763)) / 2, 1.2);
  plane(X(528) - X(407), ZW(810) - ZW(763), M.tile, (X(407) + X(528)) / 2, .018, (ZW(763) + ZW(810)) / 2, 1.2);
  WALK.push([X(112) + .2, Z(240) + .2, X(1397) - .2, Z(763)], [X(112) + .2, Z(763) - .1, X(528) - .2, ZW(865) - .2], [X(897) + .2, Z(763) - .1, X(1397) - .2, Z(868) - .2]);
  // the building below, the gardens round it: trees right up to the window line, as in the photos
  box(X(1397) - X(112) + .3, -GROUND - .05, Z(868) - Z(240) + .3, MAT.plaster, cx, GROUND, cz);
  box(X(528) - X(112) + .3, -GROUND - .05, ZW(865) - Z(868) + .3, MAT.plaster, (X(112) + X(528)) / 2, GROUND, (Z(868) + ZW(865)) / 2);
  plane(150, 120, MAT.darkGrass, cx, GROUND, cz, 2);
  for (let i = 0; i < 22; i++) tree(cx + rr(-30, 30), Z(240) - rr(4, 22), rr(1.9, 2.6), [MAT.leafA, MAT.leafB, MAT.leafC][rnd() * 3 | 0], false).position.y = GROUND;
  for (let i = 0; i < 10; i++) tree(X(112) - rr(4, 16), Z(240) + rr(0, 20), rr(1.9, 2.4), MAT.leafB, false).position.y = GROUND;
  // the outer walls: windows along the back and the west side, white wall elsewhere; the front is cut low so the camera sees in
  const run = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = x0 === x1 ? Math.PI / 2 : 0; scene.add(g);
    box(len, .5, .3, M.wall, 0, 0, 0, { p: g }); box(len, 2.6, .06, MAT.paneGlass, 0, .5, 0, { p: g, cast: false }); box(len, .3, .3, M.wall, 0, 3.1, 0, { p: g });
    for (let s = 0; s <= len; s += 2.4) box(.1, 3.4, .32, M.frame, s - len / 2, 0, 0, { p: g });
    x0 === x1 ? colBox(x0 - .15, Math.min(z0, z1), x0 + .15, Math.max(z0, z1)) : colBox(Math.min(x0, x1), z0 - .15, Math.max(x0, x1), z0 + .15);
  };
  const solid = (x0, z0, x1, z1, h = 3.4) => blrSolidRun(scene, M, x0, z0, x1, z1, null, h);
  run(X(112), Z(240), X(498), Z(240)); solid(X(498), Z(240), X(527), Z(240)); run(X(527), Z(240), X(1095), Z(240)); solid(X(1095), Z(240), X(1150), Z(240));
  run(X(1150), Z(240), X(1335), Z(240)); solid(X(1335), Z(240), X(1397), Z(240));
  run(X(112), Z(240), X(112), ZW(583)); solid(X(112), ZW(583), X(112), ZW(865));
  solid(X(528), Z(763), X(528), ZW(763), 3);   // the passage's east wall, where the west column stands out past the lobby
  solid(X(1397), Z(240), X(1397), Z(675)); run(X(1397), Z(675), X(1397), Z(763)); solid(X(1397), Z(763), X(1397), Z(868));
  solid(X(112), ZW(865), X(528), ZW(865), 1.1);
  for (const [a, b, z] of [[528, 675, 763], [762, 897, 763], [897, 1397, 868]]) solid(X(a), Z(z), X(b), Z(z), 1.1);
  sunShafts(ZN, X(112) + .1, Z(245), ZW(580), 3.6, .55, 3.1);
  for (const [x, y] of [[300, 320], [300, 680], [610, 330], [610, 600], [800, 450], [830, 690], [1000, 300], [1150, 410], [1150, 560], [1300, 690], [1020, 815]]) pointLight(ZN, 0xfff2dc, 1.1, 13, X(x), 2.8, x < 528 ? ZW(y) : Z(y));
}

function blrTreeCorner(k) {
  const { X, ZW: Z, M } = k;
  // the plank tree: two pine planks leaning on each other up to the ceiling, branches fanning out from them
  const plank = (x, z, w, h, rz, ry, y = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), M.pine); m.geometry.translate(0, h / 2, 0); m.position.set(x, y, z); m.rotation.set(0, ry, rz, 'YXZ'); m.castShadow = true; scene.add(m); };
  const tx = X(203), tz = Z(270);
  plank(tx - .08, tz, .42, 3.1, -.05, .2); plank(tx + .14, tz + .05, .32, 3, .12, .2);
  for (const [dy, rz, len] of [[1.6, .8, 1.1], [2, -.75, 1.3], [2.3, .55, .9], [2.5, -.4, .8], [2.6, 1.1, 1]]) plank(tx + (rz > 0 ? -.1 : .2), tz, .1, len, rz, .2, dy);
  colCirc(tx + .05, tz, .45);
  // the acapulco chair: a hoop strung with pale blue cord on black wire legs
  { const x = X(155), z = Z(348), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = .5; scene.add(g);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(.48, .025, 6, 32), M.frame); hoop.position.y = .78; hoop.rotation.x = -1.1; g.add(hoop);
    const seat = new THREE.Mesh(new THREE.CircleGeometry(.47, 32), M.rope); seat.position.y = .78; seat.rotation.x = -1.1; g.add(seat);
    for (const a of [0, 2.1, 4.2]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .62, 5), M.frame); l.position.set(Math.cos(a) * .26, .3, Math.sin(a) * .26); l.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3); g.add(l); }
    colCirc(x, z, .5); }
  // the little walnut side table beside it
  { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .04, 20), MAT.walnut)); t.position.set(X(122) + .2, .55, Z(372)); box(.03, .55, .03, M.frame, X(122) + .2, 0, Z(372)); colCirc(X(122) + .2, Z(372), .35); }
  for (const [x, y, s] of [[135, 263, 1.1], [270, 263, 1], [307, 262, 1.15], [419, 262, 1], [455, 263, 1.1]]) blrPalm(k, X(x), Z(y), s);
  bigPlant(X(132), Z(303));
  for (const x of [262, 372]) bigPlant(X(x), Z(383) - .5);   // along Atrium's glass, the south edge, so the middle stays open
  INTER.push({ x: tx + 1.2, z: tz + 1.3, r: 1.6, label: 'The Tree', verb: 'Look', act: () => talk('The Tree', ['Two pine planks leaning up to the ceiling with branches nailed on, palms in pots all round, and an acapulco chair by the window.', 'The quietest corner in the office. People come here to think before they type a prompt.']) });
  // the desk along Luminus's glass, chairs on its west side
  { const x0 = X(486), x1 = X(513), z0 = k.Z(247), z1 = k.Z(378), xm = (x0 + x1) / 2;   // the plan's own scale, so it ends before Luminus's door
    box(x1 - x0, .05, z1 - z0, M.oak, xm, .72, (z0 + z1) / 2);
    for (const z of [z0 + .1, z1 - .1]) box(x1 - x0 - .06, .72, .06, M.maroon, xm, 0, z);
    for (const z of [k.Z(290), k.Z(340)]) blrSeat(x0 - .4, z, 'e');
    colBox(x0, z0, x1, z1); }
}

function blrWest(k) {
  const { X, ZW: Z, M } = k;
  blrRoom(k, { x0: 115, y0: 383, x1: 415, y1: 583, sides: { w: 'none', s: 'solid' }, door: { side: 'e', at: 481 }, west: true, name: 'Atrium', lines: ['Atrium: the meeting room by the windows, a long oak table and grey mesh chairs.', 'On the whiteboard: "Give the model the context you would give a new teammate."'] });
  blrTable(k, X(264), Z(500), 2.4, 1, 3);
  // the pantry: dark wood base units and a black top on the west wall, green tiles lit warm under glossy brown wall units, the fridge by them
  const wx = X(112) + .1, k0 = Z(639), k1 = Z(727), km = (k0 + k1) / 2, kl = k1 - k0;
  box(.62, .88, kl, M.darkWood, wx + .31, 0, km); box(.66, .05, kl, MAT.charcoal, wx + .33, .88, km);
  box(.03, .62, kl, M.greenTile, wx + .02, .93, km); box(.03, .03, kl - .1, glowStrip(0xffd48a), wx + .2, 1.5, km, { cast: false });
  box(.36, .8, kl, M.glossBrown, wx + .18, 1.55, km);
  box(.45, .28, .34, MAT.charcoal, wx + .3, .93, k0 + .5); box(.32, .03, .4, MAT.steel, wx + .34, .92, km + .3);
  { const pot = add(new THREE.Mesh(new THREE.CylinderGeometry(.13, .12, .14, 14), MAT.steel)); pot.position.set(wx + .35, 1, k1 - .4); }
  colBox(wx, k0, wx + .66, k1);
  box(.75, 1.85, .9, MAT.charcoal, X(132), 0, Z(744)); box(.03, .8, .04, MAT.chrome, X(132) + .39, .8, Z(744) - .2); colBox(X(117), Z(728), X(148), Z(760));
  // two blue tables side by side in an east-west row, blue-cushioned chairs on dark wood frames along their north and south sides
  const dining = (x, z, s) => { box(.42, .06, .42, M.blueSeat, x, .44, z); box(.42, .5, .04, M.darkWood, x, .47, z + s * .2); for (const [dx, dz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) box(.04, .44, .04, M.darkWood, x + dx, 0, z + dz, { cast: false }); };
  const z = (Z(583) + Z(763)) / 2;
  for (const x of [X(270) - 1.05, X(270) + 1.05]) {
    box(1.6, .04, .75, M.blueTop, x, .74, z); for (const dx of [-.72, .72]) for (const dz of [-.3, .3]) box(.05, .74, .05, MAT.charcoal, x + dx, 0, z + dz, { cast: false });
    for (const dx of [-.4, .4]) { dining(x + dx, z - .55, -1); dining(x + dx, z + .55, 1); }
    colBox(x - .85, z - .45, x + .85, z + .45);
  }
  INTER.push({ x: X(400), z: Z(670), r: 1.6, label: 'Pantry', verb: 'Look', act: () => talk('Pantry', ['Dark wood cabinets, green tiles lit warm under the wall units, a big steel pot on the counter and the fridge at the end.', 'Two blue tables. Lunch is at one, and somebody is always explaining a prompt at the other.']) });
}

function blrSouthWest(k) {
  const { X, ZW: Z, M } = k;
  // the room below the kitchen, in from the washroom corridor; the washrooms; the corridor's east wall
  blrRoom(k, { x0: 112, y0: 763, x1: 407, y1: 865, sides: { n: 'solid', e: 'solid', w: 'none', s: 'none' }, door: { side: 'e', at: 788 }, west: true, label: 'Meeting Room', lines: ['A small room tucked behind the kitchen, in from the washroom corridor.', 'A table, four chairs and a door that shuts. Good for a call.'] });
  blrTable(k, X(250), Z(814), 1.6, .8, 2);
  const wc = grp(), wz0 = Z(810), wz1 = Z(865);
  box(X(528) - X(407), 3, wz1 - wz0, M.wall, (X(407) + X(528)) / 2, 0, (wz0 + wz1) / 2, { p: wc });
  for (const x of [437, 496]) box(.9, 2.1, .05, MAT.walnut, X(x), 0, wz0 - .03, { p: wc });
  blrSolidRun(wc, M, X(528), Z(763), X(528), Z(810));
  makeFader(compact(wc), () => hero.zone === 'blr' && hero.x > X(400) && hero.x < X(540) && hero.y < wz1 && hero.y > wz0 - 8);
  colBox(X(407), wz0, X(528), wz1);
  for (const [x, t] of [[437, 'MEN'], [496, 'WOMEN']]) signBoard(t, X(x), 2.25, wz0 - .08, .7, .22, 0, { size: 14, bg: '#2a2b2e', w: 120, h: 36 });
  INTER.push({ x: X(467), z: wz0 - .8, r: 1.3, label: 'Washrooms', verb: 'Read', act: () => talk('Washrooms', ['Men on the left, women on the right.', 'Wash your hands. The models are not the only thing that can catch a bug.']) });
  // the helmet stands against the corridor wall, the palm in a navy pot
  for (const y of [775, 798]) { const x = X(528) - .25, z = Z(y); box(.05, 1.6, .05, M.frame, x, 0, z); box(.4, .03, .4, M.frame, x, 0, z, { cast: false }); box(.5, .03, .03, M.frame, x, 1.3, z, { cast: false }); const h = add(new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8, 0, 6.3, 0, 1.7), MAT.charcoal)); h.position.set(x - .2, 1.2, z); }
  colBox(X(528) - .5, Z(768), X(528), Z(805));
  blrPalm(k, X(490), Z(745), .9, M.navyPot);
}

function blrMiddle(k) {
  const { X, Z, M } = k;
  blrRoom(k, { x0: 513, y0: 245, x1: 713, y1: 522, sides: { n: 'none' }, door: { side: 'w', at: 421 }, name: 'Luminus', lines: ['Luminus: a long oak table under the white triangle panels, grey mesh chairs.', 'A poster by the door: "Check it before you send it."'] });
  blrTable(k, X(614), Z(433), 2, .9, 2);
  blrRoom(k, { x0: 513, y0: 522, x1: 713, y1: 655, sides: { n: 'none' }, door: { side: 's', at: 605 }, name: 'Triumph', lines: ['Triumph: the meeting room off the lobby. A long oak table, grey chairs.', 'Booked for "AI demo, take two". Take one went fine. Take two will be better.'] });
  blrTable(k, X(614), Z(588), 2, .9, 2);
  blrRoom(k, { x0: 713, y0: 365, x1: 893, y1: 522, sides: { w: 'none' }, door: { side: 'e', at: 459 }, name: 'Unity', lines: ['Unity: a round oak table, four chairs, plants in the corner.', 'Someone wrote on the glass: "Two people checking one answer beats one person trusting it."'] });
  { const x = X(804), z = Z(471), t = add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .05, 28), M.oak)); t.position.set(x, .72, z); box(.1, .72, .1, M.frame, x, 0, z);
    chair(x - .32, z - .85, -1); chair(x + .32, z - .85, -1); chair(x - .32, z + .85, 1); chair(x + .32, z + .85, 1); colCirc(x, z, .65); }
  blrDeskRow(k, X(718), X(890), Z(351), .7, 'n', 3);
  // the two tan couches by Unity, plants round the lobby
  // the two tan tub couches centred under Unity's glass, the little round table between them: the west one turned to the table, the east one
  // turned away from it, to the main door. face is where the seat looks (radians from +z); the curved back wraps the other side,
  // drawn on both faces: one-sided, its inside vanished and the couches looked turned round
  const tub = (x, z, face) => {
    const c = add(new THREE.Mesh(new THREE.CylinderGeometry(.56, .52, .44, 24), M.tan)); c.position.set(x, .22, z);
    const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.6, .58, .78, 24, 1, true, face + Math.PI * .45, Math.PI * 1.1), M.tanBack)); b.position.set(x, .39, z);
    colCirc(x, z, .56);
  };
  const cx = X(803), cz = Z(522) + 1.05;
  tub(cx - 1.15, cz, Math.PI / 2); tub(cx + 1.15, cz, Math.atan2(X(718) - (cx + 1.15), Z(763) - cz));
  { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .04, 24), MAT.walnut)); t.position.set(cx, .45, cz); box(.05, .45, .05, k.M.frame, cx, 0, cz); colCirc(cx, cz, .3); }
  bigPlant(X(938), Z(635));
  // the main door: a doormat and the biometric reader by the frame
  box(1.6, .015, .9, MAT.charcoal, X(718), 0, Z(763) - .6, { cast: false });
  box(.12, .18, .05, MAT.charcoal, X(773), 1.25, Z(763) - .1); box(.08, .05, .02, glowStrip(0x58e08a), X(773), 1.38, Z(763) - .13, { cast: false });
  INTER.push({ x: X(773), z: Z(763) - .8, r: 1, label: 'Biometric', verb: 'Read', act: () => talk('Biometric', ['A fingerprint reader by the main door. It beeps green for the team.', 'Badge in, then coffee. In that order.']) });
}

function blrEast(k) {
  const { X, Z, M } = k;
  blrDeskRow(k, X(718), X(1325), Z(258), .7, 's', 11);
  // the booth: one seat, felt walls, a glass front
  blrRoom(k, { x0: 1337, y0: 243, x1: 1395, y1: 299, sides: { n: 'none', e: 'none', w: 'solid' }, door: { side: 's', at: 1367, w: 1.1 }, label: 'Booth', lines: ['A one-person booth in the corner, a ledge and a stool.', 'For calls. Or for reading an AI answer twice, in peace.'] });
  box(.6, .04, .4, M.oak, X(1366), .95, Z(243) + .3); stool(X(1366), Z(270));
  // three long desk rows, seven seats a side
  for (const y of [355, 467, 579]) deskCluster(X(1153.5), Z(y), 5, false, { pitch: 1.2, tight: true, top: M.oak, leg: M.maroon, hz: .7 });   // five a side, as in the photos
  // the storage cabinets and the big screen along the east wall
  const ex = X(1397) - .15;
  box(.5, 2.2, Z(543) - Z(352), M.wall, ex - .25, 0, (Z(352) + Z(543)) / 2);
  for (let z = Z(352) + .45; z < Z(543); z += .9) { box(.02, 2.1, .02, MAT.charcoal, ex - .5, .05, z, { cast: false }); box(.02, .3, .5, MAT.charcoal, ex - .51, 1.5, z - .45, { cast: false }); }
  colBox(ex - .5, Z(352), ex, Z(543));
  box(.06, 1.6, Z(660) - Z(565), MAT.charcoal, ex - .03, .9, (Z(565) + Z(660)) / 2); box(.01, 1.5, Z(660) - Z(565) - .1, std(ledTex(['Calfus Bengaluru', 'Check every answer'], '#e8f0ff', 256, 128), 0), ex - .07, .95, (Z(565) + Z(660)) / 2, { s: 0 });
  blrDeskRow(k, X(1005), X(1230), Z(745), .7, 'n', 4);
  INTER.push({ x: X(1153.5), z: Z(411), r: 2, label: 'Workspace', verb: 'Look', act: () => talk('Open Workspace', ['Three long oak desks, seven seats a side, a row along the back windows and one along the front.', 'Every screen has a sticky note somewhere. Most of them say "ask it where it got that".']) });
}

function blrFront(k) {
  const { X, Z } = k;
  blrRoom(k, { x0: 897, y0: 763, x1: 1145, y1: 868, sides: { w: 'solid', s: 'none', e: 'none' }, door: { side: 'n', at: 942 }, label: 'Meeting Room', lines: ['The meeting room by the front: a long desk along the wall, three chairs, a TV in the corner.', 'The storage room is through the door on the right.'] });
  { const x0 = X(903), x1 = X(1046), z = Z(851); box(x1 - x0, .05, .85, k.M.oak, (x0 + x1) / 2, .72, z); for (const x of [x0 + .1, x1 - .1]) box(.06, .72, .78, k.M.maroon, x, 0, z);
    for (const x of [926, 974, 1022]) chair(X(x), Z(825), -1);
    colBox(x0, z - .43, x1, z + .43);
    box(1.2, .7, .05, MAT.charcoal, X(1122), 1.1, Z(868) - .15); box(.5, .03, .3, MAT.charcoal, X(1122), 0, Z(868) - .3, { cast: false }); box(.06, 1.1, .06, MAT.charcoal, X(1122), 0, Z(868) - .2); colBox(X(1122) - .3, Z(868) - .45, X(1122) + .3, Z(868)); }
  // storage: in through the meeting room; shelves along its walls
  blrRoom(k, { x0: 1145, y0: 763, x1: 1397, y1: 868, sides: { n: 'solid', e: 'none', s: 'none', w: 'solid' }, door: { side: 'w', at: 820, w: 1.1 }, label: 'Storage', lines: ['Storage: shelves of boxes, spare monitors, the old chairs.', 'Somewhere in here is the printer nobody misses.'] });
  for (const x of [1185, 1250, 1315, 1365]) { box(1.2, 2, .45, k.M.wall, X(x), 0, Z(763) + .35); for (const y of [.5, 1, 1.5]) box(.4, .3, .35, k.M.tan, X(x) + rr(-.4, .4), y, Z(763) + .35); }
  colBox(X(1175), Z(763), X(1397), Z(763) + .6);
}

function buildBLR(a) {
  const { cx, cz } = a, [mx, my] = BLR_PLAN_MID, X = (p) => cx + (p - mx) * BLR_PX, Z = (p) => cz + (p - my) * BLR_PX;
  // the west column (the tree corner, Atrium, the kitchen, the rooms below) is resized north-south band by band: BLR_WEST_ROOMS lists each
  // band's south edge on the plan and the plan pixels it gains (or loses); the tree corner and Atrium are roomier, the kitchen smaller, as in
  // real life. Everything below the last band moves by the total; the rest of the office keeps the plan's own scale.
  const ZW = (p) => {
    let at = 240, out = 240;
    for (const [end, grow] of BLR_WEST_ROOMS) {
      const len = end - at;
      if (p <= end) return Z(out + (Math.max(p, at) - at) * (len + grow) / len);
      out += len + grow; at = end;
    }
    return Z(p + out - at);
  };
  const d0 = decorSeed, s0 = screenTurn, prevKit = KIT_ZONE, kitChair = chair, charcoal = MAT.charcoal;
  withSideRandom(() => {
    KIT_ZONE = 'blr';
    MAT.charcoal = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: .6 });   // the monitors and keyboards are black in the photos
    chair = meshTaskChair({ frame: 0x8f9297, seat: 0x7c7f85, mesh: 0xb3b6ba, meshBg: '#babdc1', meshDot: '#8a8d92' });   // the grey mesh chairs from the photos
    try {
      const k = { X, Z, ZW, M: blrMaterials(), cx, cz };
      blrShell(k); blrTreeCorner(k); blrWest(k); blrSouthWest(k); blrMiddle(k); blrEast(k); blrFront(k);
      // the landing outside the main door, where the train home waits, so it never blocks the lobby
      const lx0 = X(718) - 2.2, lx1 = X(718) + 2.2, lz0 = Z(763), lz1 = Z(763) + 3.6;
      plane(lx1 - lx0, lz1 - lz0, MAT.concrete, X(718), .012, (lz0 + lz1) / 2, 1.5);
      box(lx1 - lx0, 4.55, lz1 - lz0, MAT.plaster, X(718), -4.6, (lz0 + lz1) / 2);
      WALK.push([lx0 + .2, lz0 - .1, lx1 - .2, lz1 - .2]);
      // the way out asks where you are heading (blr-leave.js): the flight to Pune Airport (Gate 7 goes on to the US) or the train to the lobby
      portal(X(718), lz0 + 1.9, 0xb48ce6, 'blr', 'lobby', 'Leaving Bengaluru', { kind: 'train', pick: (p) => BlrLeave.open(p) });
      { const p = PORTALS[PORTALS.length - 1]; INTER.push({ x: p.x, z: p.z, r: 1.3, label: 'Leaving Bengaluru', verb: 'Where to?', act: () => BlrLeave.open(p) }); }
      NPC_BOUNDS.blr = [X(720), Z(290), X(1330), Z(700)];
    } finally { chair = kitChair; MAT.charcoal = charcoal; KIT_ZONE = prevKit; }
  });
  decorSeed = d0; screenTurn = s0;
  Object.assign(NPC_TALK, {   // what the Bengaluru team says (main.js makes them)
    'kavya.n': ['Welcome to Bengaluru! The pantry is past Triumph, through the passage. The blue tables are ours at lunch.', 'We check every AI answer before it goes anywhere. Every single one.'],
    'rohan.b': ['You came by train? Lucky. The Outer Ring Road was a car park this morning.', 'I asked an AI for the fastest route here. It said "teleport". Technically true.'],
    'divya.s': ['Tip from the Bengaluru team: ask the model where it got that, then go and read it yourself.', 'Sit by the tree for five minutes before a big prompt. It helps. Probably.'],
  });
}
