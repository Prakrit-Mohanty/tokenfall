// TokenFall: Pune, a city street. A wide concrete main road runs from Crescent Bay east to ABZ, crossed by two side streets
// at signal junctions; office towers, mixed-use blocks with shops, a fuel station, apartment rows and a glass office on
// stilts line it; autos park along the kerbs, a metro viaduct runs over the west end, a khau galli opens opposite ABZ,
// and a bike taxi rides you between Crescent Bay and ABZ, following the traffic.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

const PUNE_MZ = 16;
const PUNE_RX = 14.5;
const PUNE_RX2 = 60;
const PUNE_ABZ = [92, -4.5];
const PUNE_CAMPUS = [22, 28, 53, 46];
const PUNE_GALLI = [104, 25, 112, 50];
const PUNE_SQUARE = [68, 38.6, 94, 50.3];   // the peepal katta's square, behind the shops west of the galli (in from the 60 street)
const PUNE_ROAD_X = [-200, 300];   // west, it stops 100 m short of the lobby's island (Pune's zone sits 300 m east of it)
const PUNE_PARK_AISLE = -6.95;   // Crescent Bay's drive (crescent-bay.js), x from cx: the north kerb is dropped for it
const PUNE_LANE_X = [-58.5, 137.5];   // where the main road's traffic turns round: short of the metro-works barricades closing it at either end (pune-city.js)
const PUNE_SIDE_LANE_Z = [-28, 48.5];   // and the side streets' (their barricades stand at the compound wall)
const PUNE_LANES = { eastOuter: 12.6, eastInner: 14.6, westInner: 17.4, westOuter: 19.4 };
const PUNE_TAXI_STANDS = { cb: [5, 8.6], abz: [80, 8.6] };
const PUNE_TAXI_BAY = PUNE_MZ - 5.05;
const PUNE_DOF = { farStart: 14, farRange: 50, edgeBlur: .25 };
const PUNE_WALLS = [0xf2ece0, 0xf3e3b8, 0xf2d2cc, 0xd8e6ee, 0xe8e2d6, 0xf0dcc0];
const PUNE_FOOD = [['Amruttulya Chai', 0xb8543c, ['Cutting chai, ₹12. Strong enough to fix any bug.', 'The tea master says his recipe has never been "retrained".']], ['Vada Pav', 0xc98a3a, ['Two vada pav with garlic chutney!', 'A model would call this "two tokens of happiness".']], ['Misal House', 0xa8432c, ['Misal pav, extra tarri.', 'Spice level: "are you sure?"']], ['Juice Centre', PAL.leaf, ['Sugarcane juice, fresh.', 'The menu changes with the season, unlike some training data.']], ['Bhel & Pani Puri', PAL.rose, ['Pani puri, six pieces. Pace yourself.', 'Fun fact: nobody has ever eaten just one.']], ['Bakery', 0x8a6a3a, ['Shrewsbury-style biscuits, still warm.', 'Fresh batch every hour. Fresher than most chatbots\' knowledge.']], ['Momos', 0x6a5a8a, ['Steamed momos with red chutney.', 'Eight per plate, counted carefully.']], ['Kulfi', 0x3f6f9f, ['Malai kulfi on a stick.', 'It melts faster than a deadline.']]];

const pMats = {};
const pOnce = (key, make) => pMats[key] || (pMats[key] = make());

// ---------------------------------------------------------------- materials drawn for Pune (pixel textures, like the rest of the game)
function puneMaterials() {
  // Pune's footpaths (only Pune's: the lobby keeps its pastel tile): basket-weave pavers (pavement_1.glb via tools/roads-pack.py), a texture every ~2.4 m
  // (callers lay it every 3 m, hence the repeat), so each brick is a real ~20 x 10 cm
  const brick = pOnce('brick', () => { const t = new THREE.TextureLoader().load(window.ROAD_TEX.pavers); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.25, 1.25); t.anisotropy = 8; return std(t, 0, { roughness: .9 }); });
  const granite = pOnce('granite', () => std(canvasTex(32, 16, (g) => {
    g.fillStyle = PAL.paint; g.fillRect(0, 0, 32, 16);
    for (let y = 0; y < 16; y += 8) for (let x = (y / 8) * 4; x < 36; x += 8) { g.fillStyle = [PAL.paint, PAL.paintLight, PAL.plum][rnd() * 3 | 0]; g.fillRect(x - 4, y, 7, 7); }
    for (const x of [6, 22]) { g.fillStyle = PAL.paintLight; g.fillRect(x, 2, 2, 5); g.fillRect(x + 4, 10, 2, 5); }
  }, { nearest: false }), 1.2, { roughness: .7, metalness: 0 }));
  // the road surfaces (js/models/road-tex.js, tools/roads-pack.py): asphalt for every road, and the two-lane street strip (edge lines and a dashed centre) for the side streets
  const roadTex = (k) => { const t = new THREE.TextureLoader().load(window.ROAD_TEX[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const concrete = pOnce('roadConcrete', () => std(roadTex('asphalt'), 4, { roughness: .92 }));
  const street = pOnce('roadStreet', () => std(roadTex('street'), 0, { roughness: .92 }));
  // the flowering street tree: a gulmohar, flame red-orange blooms over its fern-green leaves (it was a pink tabebuia; the name stayed)
  const tabebuia = pOnce('gulmohar', () => std(canvasTex(16, 16, (g) => {
    g.fillStyle = '#e0442a'; g.fillRect(0, 0, 16, 16);
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#4f8a32', '#3d7428', '#5f9a3a'][i % 3]; g.fillRect(rnd() * 16 | 0, rnd() * 16 | 0, 2, 1); }
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#ff7a2a', '#c8281e', '#ff9a3a', '#e85a24'][i % 4]; g.fillRect(rnd() * 16 | 0, rnd() * 16 | 0, 1, 1); }
  }, { nearest: true }), 0));
  return { brick, granite, concrete, tabebuia, street };
}

// ---------------------------------------------------------------- ground: the concrete road, brick footpaths, two side streets
function puneGround(cx, cz, M) {
  plane(500, 300, std(TX.concrete, 1.5, { roughness: 1, color: 0x8a8c90 }), cx + 50, -.012, cz - 5, 1.5);
  const [x0, x1] = PUNE_ROAD_X, rl = x1 - x0, rm = (x0 + x1) / 2;
  plane(rl, 12, M.concrete, cx + rm, .02, cz + PUNE_MZ, 4);
  // lane markings on the main road, kept out of the junctions: a solid double centre line, dashed lines between the two lanes each way, solid edge lines
  const paint = pOnce('roadPaint', () => new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: .8 })), amber = pOnce('roadAmber', () => new THREE.MeshStandardMaterial({ color: 0xf0c060, roughness: .8 }));
  for (const [a, b] of puneRuns(x0, x1, PUNE_XS.map((sx) => [sx - 6, sx + 6]))) {
    for (const dz of [-.14, .14]) box(b - a, .01, .1, amber, cx + (a + b) / 2, .021, cz + PUNE_MZ + dz, { cast: false });
    for (const dz of [-5.4, 5.4]) box(b - a, .01, .12, paint, cx + (a + b) / 2, .021, cz + PUNE_MZ + dz, { cast: false });
    for (const dz of [-2.4, 2.4]) for (let x = a + 1; x + 3 <= b; x += 6) box(3, .01, .12, paint, cx + x + 1.5, .021, cz + PUNE_MZ + dz, { cast: false });
  }
  const runs = puneRuns(x0, x1, PUNE_XS.map((sx) => [sx - 3, sx + 3]));
  for (const [a, b] of runs) {
    for (const z of [PUNE_MZ - 7.5, PUNE_MZ + 7.5]) plane(b - a, 3, M.brick, cx + (a + b) / 2, .024, cz + z, 3);
    { const p = a > x0 ? a + 1.8 : a, q = b < x1 ? b - 1.8 : b;   // stopped short of the side streets' own footpaths, so it never cuts across one
      for (const z of [PUNE_MZ - 9.16, PUNE_MZ + 9.16]) box(q - p, .045, .32, MAT.concrete, cx + (p + q) / 2, 0, cz + z, { cast: false }); }   // the pale edging band at the back of every footpath, against the forecourts and the ground behind
    for (const z of [PUNE_MZ - 6.1, PUNE_MZ + 6.1]) {
      const cut = z < PUNE_MZ && a < PUNE_PARK_AISLE && b > PUNE_PARK_AISLE ? [PUNE_PARK_AISLE - 2.6, PUNE_PARK_AISLE + 2.6] : null;   // the dropped kerb at the car park's driveway
      for (const [p, q] of cut ? [[a, cut[0]], [cut[1], b]] : [[a, b]]) box(q - p, .16, .22, MAT.concrete, cx + (p + q) / 2, 0, cz + z, { cast: false });
    }
  }
  // the side streets, the back streets and their junctions: puneGrid (pune-city.js)
  const yb = pOnce('yb', () => std(canvasTex(8, 2, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1c1c20' : '#f2c418'; g.fillRect(i, 0, 1, 2); } }, { nearest: true }), 1));
  for (const x of [36, 118]) box(.6, .08, 11.6, yb, cx + x, .02, cz + PUNE_MZ, { cast: false });
  // zebra crossings: over the main road either side of each junction and at the khau galli, over each side street at both footpaths
  const Mz = cz + PUNE_MZ, gx = cx + (PUNE_GALLI[0] + PUNE_GALLI[2]) / 2;
  // each crossing is one flat decal (white bars, see-through gaps), not a row of 15 mm slabs: the slabs' little steps tripped the post pass's
  // depth-edge ink (post.js), which drew broken dark lines along the bars and shimmered as you walked
  // (it lies at .034, just over the painted lane lines, whose 10 mm boxes top out at .031)
  const zm = pOnce('zebra', () => new THREE.MeshStandardMaterial({ color: MAT.white.color, roughness: MAT.white.roughness, alphaTest: .5,
    map: canvasTex(32, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 4); }, { keep: true }) }));   // one 1 m period per repeat: a 0.5 m bar, a 0.5 m gap
  for (const x of [cx + PUNE_RX - 5.4, cx + PUNE_RX + 5.4, cx + PUNE_RX2 - 5.4, cx + PUNE_RX2 + 5.4, gx]) {
    const w = x === gx ? 4 : 2.4; plane(11.5, w, zm, x, .034, Mz, 1).rotation.y = Math.PI / 2;
    traffic.zebras.push({ x0: x - w / 2, z0: Mz - 5.75, x1: x + w / 2, z1: Mz + 5.75 });   // the cars wait for anyone on it (city.js)
  }
  for (const sx of [PUNE_RX, PUNE_RX2]) for (const z of [Mz - 7.5, Mz + 7.5]) { plane(5.5, 2.4, zm, cx + sx, .034, z, 1); traffic.zebras.push({ x0: cx + sx - 2.75, z0: z - 1.2, x1: cx + sx + 2.75, z1: z + 1.2 }); }
  // keep clear: each junction with its two zebras for the main road, the main road with the two side zebras for the side street, and the galli's crossing
  for (const J of [cx + PUNE_RX, cx + PUNE_RX2]) traffic.clear.push({ axis: 'x', a: J - 6.6, b: J + 6.6, lo: Mz - 5.75, hi: Mz + 5.75 }, { axis: 'z', a: Mz - 8.7, b: Mz + 8.7, lo: J - 2.75, hi: J + 2.75 });
  traffic.clear.push({ axis: 'x', a: gx - 2, b: gx + 2, lo: Mz - 5.75, hi: Mz + 5.75 });
  // the stop lines: a white bar across each lane that meets a signal, a metre short of the zebra (the cars' fronts wait at it, city.js)
  for (const J of [cx + PUNE_RX, cx + PUNE_RX2]) {
    plane(.3, 5.6, MAT.white, J - 7.45, .033, Mz - 2.9, 1); plane(.3, 5.6, MAT.white, J + 7.45, .033, Mz + 2.9, 1);   // the main road, each way's own half
    plane(2.6, .3, MAT.white, J - 1.4, .033, Mz - 9.55, 1); plane(2.6, .3, MAT.white, J + 1.4, .033, Mz + 9.55, 1);   // the side street, each way's own half
  }
  manholes([[cx + 20, cz + PUNE_MZ - 2], [cx + 70, cz + PUNE_MZ + 2], [cx - 30, cz + PUNE_MZ - 1.5], [cx + 44, cz + PUNE_MZ + 3]]);
}

// a low black granite wall with a planter strip behind it; gaps let you through
function graniteWall(M, x0, x1, z, gaps, side, trees) {
  const cuts = [x0, ...gaps.flatMap((g) => [g - 1.3, g + 1.3]), x1];
  for (let i = 0; i < cuts.length; i += 2) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    box(b - a, 1.2, .4, M.granite, m, 0, z);
    box(b - a, .3, 2.2, MAT.concrete, m, 0, z - side * 1.3, { cast: false }); plane(b - a - .2, 2, MAT.dirt, m, .31, z - side * 1.3, 1);
    for (let x = a + 1; x < b - .5; x += 1.4) bush(x, z - side * 1.3, rr(.55, .8), [MAT.leafA, MAT.leafC][rnd() * 2 | 0]);
    for (let x = a + 3; x < b - 2; x += 6) tree(x, z - side * 1.6, rr(.9, 1.2), trees, false);
    colBox(a, Math.min(z, z - side * 2.4) - .2, b, Math.max(z, z - side * 2.4) + .2);
  }
}

// Skyline Tower's block and Shaniwar Wada trade places across the main road. Each is still built where it was drawn, then turned half round
// about PUNE_SWAP (a point on the road's centre line), which lands it on the other side, facing the road: Skyline (x 22..52, north) on the Wada's
// old lot (x -41..-7, south) and the Wada on Skyline's. Everything the builder made moves with it: its meshes (into one group, so mergeStatic
// and the zone tags see them as one place), its colliders, its interactables, its lights and its faders (their tests look from where you'd be
// if you were turned too).
const PUNE_SWAP = [6.625, PUNE_MZ];
function puneTurned(cx, cz, build) {
  const A = 2 * (cx + PUNE_SWAP[0]), B = 2 * (cz + PUNE_SWAP[1]);
  const kids = new Set(scene.children), c0 = COL.length, i0 = INTER.length, f0 = FADERS.length;
  // High's leaves are batched in world space and built later (Greenery.flush), outside the group below: Greenery turns them the same way.
  // Paving is tiled from the world grid where it will lie once turned (geometry.js plane), so the Wada's forecourt meets the street's without a seam
  PLANE_TURN = [A, B];
  try { Greenery.turned(build, A, B); } finally { PLANE_TURN = null; }
  const g = new THREE.Group(); g.position.set(A, 0, B); g.rotation.y = Math.PI;
  for (const o of scene.children.slice()) if (!kids.has(o) && o !== g) g.add(o);   // .add moves it out of the scene, keeping its position as the group's local one
  scene.add(g); g.updateMatrixWorld(true);
  for (let i = c0; i < COL.length; i++) {
    const c = COL[i];
    if (c.r !== undefined) { c.x = A - c.x; c.z = B - c.z; }
    else if (c.x0 !== undefined) { const { x0, z0, x1, z1 } = c; c.x0 = A - x1; c.x1 = A - x0; c.z0 = B - z1; c.z1 = B - z0; }
    else if (c.ex !== undefined) { c.ex = A - c.ex; c.ez = B - c.ez; }
  }
  for (let i = i0; i < INTER.length; i++) { INTER[i].x = A - INTER[i].x; INTER[i].z = B - INTER[i].z; }
  for (let i = f0; i < FADERS.length; i++) {
    const f = FADERS[i], t = f.test;
    f.test = () => { if (!hero) return false; const hx = hero.x, hy = hero.y; hero.x = A - hx; hero.y = B - hy; try { return t(); } finally { hero.x = hx; hero.y = hy; } };
  }
}

// ---------------------------------------------------------------- buildings
// a Pune block with shops on the ground floor and balconies above; facing +1 fronts it towards +z, -1 towards -z
function puneBlock(x, front, w, d, h, { facing = -1, shops = true } = {}) {
  const f = facing, wall = vTint(TX.plaster, 1, PUNE_WALLS[rnd() * PUNE_WALLS.length | 0]), floors = Math.max(3, Math.round(h / 3));
  box(w, h, d, wall, x, 0, front - f * d / 2);
  for (let i = 1; i < floors; i++) {
    const y = i * h / floors;
    box(w + .3, .14, .9, MAT.concrete, x, y - .07, front + f * .4);
    box(w + .3, .5, .06, MAT.metal, x, y, front + f * .82, { cast: false });
    for (let k = 0; k < Math.floor(w / 2.2); k++) {
      const wx = x - w / 2 + 1.1 + k * 2.2;
      framedWindow(wx, y - 1.7, front, .9, 1.1, rnd() < .4 ? MAT.glassLit : MAT.glass, f, decorRandom() < .3);
      if (rnd() < .3) box(.7, .45, .35, MAT.white, wx + .9, y - 1.2, front + f * .2);
      if (rnd() < .22) box(.5, .45, .03, pOnce('laundry' + (k % 4), () => new THREE.MeshStandardMaterial({ color: [PAL.coral, PAL.sky, PAL.gold, 0xe8e6e0][k % 4], roughness: 1 })), wx, y - .05 - .45, front + f * .84, { cast: false });
    }
  }
  for (let k = 0; k < 2; k++) { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .9, 10), MAT.charcoal)); t.position.set(x - w / 4 + k * w / 2, h + .45, front - f * d / 2); }
  if (shops) {
    const n = Math.max(1, Math.floor(w / 4.5)), sw = w / n;
    for (let i = 0; i < n; i++) {
      const sx = x - w / 2 + sw * (i + .5);
      box(sw - .3, 2.2, .06, rnd() < .75 ? MAT.glassLit : MAT.metal, sx, .3, front + f * .04, { cast: false, s: 0 });
      box(sw - .2, .1, 1, MAT.awning, sx, 2.6, front + f * .5);
      signBoard(SHOP_NAMES[rnd() * SHOP_NAMES.length | 0], sx, 3.05, front + f * .08, sw - .5, .42, f > 0 ? 0 : Math.PI, { size: 18, bg: ['#7a2a24', '#24527a', '#2a6a3a', '#6a4a1a'][rnd() * 4 | 0], color: '#fff3d0', w: 200, h: 40 });
    }
  }
  colBox(x - w / 2, Math.min(front, front - f * d), x + w / 2, Math.max(front, front - f * d));
}

// the north side between the two junctions: a glass office tower on a plaza, and a mixed-use block with shops
function puneTowers(cx, cz, M) {
  const front = cz + 4;
  plane(30, 2.84, cbStone(), cx + 37, .022, front + 1.42, 2);   // its plaza in the same stone as the forecourts round it, stopping at the footpath's edging band (z 6.84), not running over the footpath
  officeBlock(cx + 30, front - 8, 15, 16, 30, { floors: 9, fins: 2.5, front: MAT.glass, side: MAT.cladding });
  ledSign(['SKYLINE TOWER'], '#d6ecff', cx + 30, 3.6, front + .1, 3.6, .5);
  // (two square concrete planters stood here, half on the footpath, and caught people walking past the street tree beside one: gone. Their bushes'
  // twelve layout random draws are still taken, so everything built after them stays exactly where it was)
  for (let i = 0; i < 12; i++) rnd();
  puneBlock(cx + 46.5, front, 11, 12, 22, { facing: 1, shops: false }); for (let i = 0; i < 4; i++) rnd();   // its two shops' draws, still taken: everything after stays put
  puneBakery(cx + 46.5, front, 11);
  INTER.push({ x: cx + 30, z: front + 1.6, r: 1.8, label: 'Skyline Tower', verb: 'Look', act: () => talk('Skyline Tower', ['Thirty floors of glass. The lifts have a waiting list.', 'A screen in the lobby: "Today\'s town hall: AI at work — what changes, what doesn\'t."']) });
}

// the bakery on the ground floor of the block east of Skyline Tower: a dark brick front, two big lit windows under maroon and white striped
// awnings with a scalloped edge, a red-framed glass door between them, a warm yellow neon name over the door, a lamp and a chalk menu either side
function puneBakery(X, F, W) {
  const brick = pOnce('bakeryBrick', () => std(canvasTex(32, 32, (g) => {
    g.fillStyle = '#1e1a1c'; g.fillRect(0, 0, 32, 32);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const v = 44 + ((r * 7 + c * 13 + 5) % 16); g.fillStyle = `rgb(${v + 6},${v - 4},${v - 2})`; g.fillRect(c * 8 + (r % 2) * 4 + 1, r * 4 + 1, 7, 3); }
  }, { nearest: true }), 1.2, { roughness: .9 }));
  const stripes = pOnce('bakeryAwning', () => std(canvasTex(16, 4, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e8dcdc' : '#7a2236'; g.fillRect(i, 0, 1, 4); } }, { nearest: true }), 0, { roughness: .8 }));
  const red = pOnce('bakeryRed', () => new THREE.MeshStandardMaterial({ color: 0xc8262a, roughness: .5 }));
  const glow = (draw, w, h) => { const t = canvasTex(w, h, draw, { nearest: false }), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .55, roughness: .4 }); return m; };
  // a window: a warm room behind the glass, a white loaf painted on it and a steaming cup
  const win = pOnce('bakeryWindow', () => glow((g) => {
    g.fillStyle = '#6a4a2e'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#8a6440'; g.fillRect(0, 40, 128, 24);
    g.fillStyle = '#4a3220'; for (const x of [14, 50, 86]) { g.fillRect(x, 30, 22, 4); g.fillRect(x + 2, 34, 3, 14); g.fillRect(x + 17, 34, 3, 14); }   // tables
    g.fillStyle = '#fbf6ee'; g.save(); g.translate(96, 26); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 20, 7, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6a4a2e'; g.lineWidth = 1.6; for (const dx of [-9, -2, 5, 12]) { g.beginPath(); g.moveTo(dx - 2, -5); g.lineTo(dx + 2, 4); g.stroke(); } g.restore();
    g.strokeStyle = '#fbf6ee'; g.lineWidth = 1.5; g.beginPath(); g.arc(30, 52, 7, 0, Math.PI); g.stroke(); g.beginPath(); g.moveTo(22, 52); g.lineTo(38, 52); g.stroke();
    for (const dx of [26, 32]) { g.beginPath(); g.moveTo(dx, 46); g.quadraticCurveTo(dx + 3, 42, dx, 38); g.stroke(); }
  }, 128, 64));
  // the door: lit glass in a red frame, small panes up top
  const door = pOnce('bakeryDoor', () => glow((g) => {
    g.fillStyle = '#3a2e26'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#5a4430'; g.fillRect(0, 40, 32, 24);
    g.fillStyle = '#c8262a'; g.fillRect(0, 0, 32, 2); g.fillRect(0, 62, 32, 2); g.fillRect(0, 0, 2, 64); g.fillRect(30, 0, 2, 64); g.fillRect(15, 18, 2, 46); g.fillRect(0, 18, 32, 2);
    for (const y of [8]) g.fillRect(0, y, 32, 1); for (const x of [8, 16, 24]) g.fillRect(x, 0, 1, 18);
    for (const y of [30, 42, 54]) { g.fillRect(0, y, 32, 1); } for (const x of [8, 24]) g.fillRect(x, 18, 1, 46);
  }, 32, 64));
  const menu = pOnce('bakeryMenu', () => glow((g) => {
    g.fillStyle = '#26282c'; g.fillRect(0, 0, 32, 48); g.fillStyle = '#f2ead8'; g.fillRect(8, 4, 16, 2);
    const dots = ['#e8902a', '#d8402e', '#f2c84a', '#a8642e', '#e8902a'];
    for (let i = 0; i < 5; i++) { g.fillStyle = dots[i]; g.beginPath(); g.arc(6, 12 + i * 7.5, 2.4, 0, 6.3); g.fill(); g.fillStyle = '#cfc8b8'; g.fillRect(11, 11 + i * 7.5, 13, 1); g.fillRect(11, 13 + i * 7.5, 9, 1); g.fillRect(26, 11 + i * 7.5, 3, 2); }
  }, 32, 48));
  const neon = pOnce('bakeryNeon', () => { const t = canvasTex(512, 96, (g) => {
    g.font = 'italic 600 64px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ffd84a'; g.shadowBlur = 18; g.fillStyle = '#fff07a'; g.fillText('Token Bakery', 256, 50); g.shadowBlur = 6; g.fillText('Token Bakery', 256, 50);
  }); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); });
  const lamp = pOnce('bakeryLamp', () => glowStrip(0xffe2a8));

  const z = F + .06, ww = (W - 3) / 2, wl = X - W / 2 + ww / 2 + .15, wr = X + W / 2 - ww / 2 - .15;
  box(W, 3.1, .1, brick, X, 0, F + .01, { cast: false });   // the brick front of the ground floor
  for (const wx of [wl, wr]) {
    box(ww, 1.9, .03, win, wx, .45, z + .02, { cast: false });   // the lit window
    box(ww + .1, .1, .12, MAT.charcoal, wx, .4, z + .02, { cast: false }); for (let k = 0; k <= 3; k++) box(.07, 1.95, .1, MAT.charcoal, wx - ww / 2 + k * ww / 3, .42, z + .03, { cast: false });   // its frame and mullions
    // the awning: a striped sheet sloping out and down, its scalloped edge, the steel rail at its foot
    const a = add(new THREE.Mesh(new THREE.BoxGeometry(ww + .3, .05, 1.3), stripes)); a.position.set(wx, 2.62, F + .62); a.rotation.x = .5;
    const lip = F + .62 + Math.cos(.5) * .65, ly = 2.62 - Math.sin(.5) * .65;
    for (let k = 0; k < 9; k++) { const sc = add(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .03, 10, 1, false, 0, Math.PI), stripes)); sc.rotation.x = Math.PI / 2; sc.rotation.y = 0; sc.position.set(wx - (ww + .3) / 2 + (k + .5) * (ww + .3) / 9, ly - .02, lip); }
    box(ww + .4, .05, .05, MAT.charcoal, wx, ly - .02, lip + .02, { cast: false });
  }
  box(1.5, 2.3, .03, door, X, 0, z + .02, { cast: false }); box(1.7, .1, .1, red, X, 2.3, z + .02, { cast: false });   // the door and its red head
  const n = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, .47), neon), undefined, false); n.position.set(X, 2.72, F + .1);   // narrower than the gap between the awnings   // the neon name over the door
  for (const s2 of [-1, 1]) {
    box(.16, .5, .1, lamp, X + s2 * 1.25, 1.75, z + .03, { cast: false }); box(.2, .06, .14, MAT.charcoal, X + s2 * 1.25, 2.25, z + .03, { cast: false });   // a wall lamp
    box(.5, .75, .03, menu, X + s2 * 1.25, .55, z + .03, { cast: false }); box(.56, .81, .02, MAT.charcoal, X + s2 * 1.25, .52, z + .015, { cast: false });   // a menu board
  }
  INTER.push({ x: X, z: F + 1.5, r: 1.8, label: 'Token Bakery', verb: 'Buy', act: () => talk('Token Bakery', ['Fresh pav, khari and nankhatai, out of the oven at seven.', 'The baker trusts his nose over any timer. "A timer never smelled a burnt khari."', 'Today\'s special: a cream roll the size of your forearm, ₹25.']) });
}

// a fuel station on the corner before ABZ: a canopy, two pump islands, a price board and a kiosk
// the fuel station: a white canopy on four columns with a teal and orange fascia carrying its name, six light panels under it that come on at
// dusk, two islands with yellow and black kerb ends and striped bollards, two modern dispensers on each (a lit price display, a nozzle in its
// holster, the hose hanging in a loop), the kiosk with a striped awning and a lit sign, and the price totem by the road
function puneFuel(cx, cz) {
  const x = cx + 72, z = cz + 1, teal = pOnce('fuelTeal', () => new THREE.MeshStandardMaterial({ color: 0x2a8a8a, roughness: .5 }));
  const orange = pOnce('fuelOrange', () => new THREE.MeshStandardMaterial({ color: 0xf08a2e, roughness: .5 })), rubber = pOnce('fuelHose', () => new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: .7 }));
  const panel = pOnce('fuelPanel', () => glowStrip(0xfff3dc)), display = pOnce('fuelDisplay', () => glowStrip(0x9ff0c8));
  const yb = pOnce('yb', () => std(canvasTex(8, 2, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1c1c20' : '#f2c418'; g.fillRect(i, 0, 1, 2); } }, { nearest: true }), 1));
  const redWhite = pOnce('fuelBollard', () => std(canvasTex(2, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = (i >> 1) % 2 ? '#ffffff' : '#d8402e'; g.fillRect(0, i, 2, 1); } }, { nearest: true }), 1));
  plane(12, 12, MAT.concrete, x, .021, z, 1.5);   // its apron, clear of the side street's footpath (x 65.1) and ABZ's forecourt (x 79)
  // the canopy: its slab, the fascia in teal with an orange line, the name on the front, the light panels under it
  box(13, .7, 8.5, MAT.white, x, 4.6, z); box(13.1, .25, 8.6, teal, x, 4.6, z); box(13.12, .08, 8.62, orange, x, 4.86, z);
  ledSign(['TOKEN FUEL'], '#ffffff', x, 4.98, z + 4.32, 3.4, .42, 0, [256, 32], PLAIN);
  for (const dx of [-4, 0, 4]) for (const dz of [-2, 2]) box(2.6, .04, 1.3, panel, x + dx, 4.56, z + dz, { cast: false });
  for (const [dx, dz] of [[-4.5, -2.6], [4.5, -2.6], [-4.5, 2.6], [4.5, 2.6]]) { box(.4, 4.6, .4, MAT.white, x + dx, 0, z + dz); box(.44, .5, .44, teal, x + dx, 0, z + dz); colCirc(x + dx, z + dz, .3); }
  for (const dx of [-2.2, 2.2]) {
    box(1, .25, 4.2, MAT.concrete, x + dx, 0, z);
    for (const dz of [-2.06, 2.06]) box(1.02, .26, .1, yb, x + dx, 0, z + dz, { cast: false });   // the island's kerb ends
    for (const dz of [-1.9, 1.9]) { const b = box(.14, .62, .14, redWhite, x + dx, .25, z + dz); b.castShadow = true; }   // bollards guarding the dispensers
    for (const dz of [-1.1, 1.1]) {
      box(.62, 1.55, .5, teal, x + dx, .25, z + dz); box(.64, .3, .52, MAT.white, x + dx, 1.8, z + dz);   // the dispenser and its white head
      box(.44, .18, .03, display, x + dx, 1.86, z + dz + .27, { cast: false }); box(.44, .18, .03, display, x + dx, 1.86, z + dz - .27, { cast: false });   // its lit price display, both faces
      box(.4, .3, .04, MAT.screen, x + dx, 1.1, z + dz + .26, { cast: false });
      // the nozzle in its holster on the dispenser's side, the hose hanging from the top in a loop
      const sx = x + dx + (dx < 0 ? -.33 : .33), hz = z + dz;
      box(.06, .22, .12, rubber, sx, .95, hz, { cast: false });
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sx, 1.72, hz - .12), new THREE.Vector3(sx + (dx < 0 ? -.1 : .1), 1.1, hz - .16), new THREE.Vector3(sx + (dx < 0 ? -.14 : .14), .5, hz - .05), new THREE.Vector3(sx + (dx < 0 ? -.08 : .08), .62, hz + .08), new THREE.Vector3(sx, 1.02, hz + .04)]);
      const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .022, 6), rubber); hose.castShadow = true; scene.add(hose);
    }
    colBox(x + dx - .55, z - 2.15, x + dx + .55, z + 2.15);
  }
  // the kiosk: plaster, a lit shop front, a striped awning over it and a lit sign above
  box(5, 3, 3, MAT.plaster, x, 0, z - 5.5); box(4, 2.2, .06, MAT.glassLit, x, .3, z - 3.97, { cast: false }); colBox(x - 2.5, z - 7, x + 2.5, z - 4);
  for (let i = 0; i < 8; i++) box(.6, .08, .7, i % 2 ? MAT.white : teal, x - 2.1 + i * .6, 2.62, z - 3.7, { cast: false });   // the awning, stripe by stripe
  ledSign(['SHOP · TEA · SNACKS'], '#ffd27a', x, 2.95, z - 3.95, 3.6, .3, 0, [256, 24], PLAIN);
  box(.3, 3.4, .3, MAT.metal, x + 6.2, 0, z + 5.2); colCirc(x + 6.2, z + 5.2, .25);
  ledSign(['FUEL', 'PETROL 106.3', 'DIESEL 92.8'], '#ffd27a', x + 6.2, 4.1, z + 5.2, 1.6, 1.4, 0, [128, 112]);
  pointLight('pune', 0xfff2dc, 1.3, 11, x, 4.2, z);
  INTER.push({ x, z: z + 3.4, r: 1.8, label: 'Fuel station', verb: 'Look', act: () => talk('Fuel station', ['"Petrol or diesel?"', 'The attendant keeps a tally of electric scooters that never stop here. It\'s getting long.']) });
}

// the glass office on stilts on the south side, with a granite wall and a gate
function puneCampus(cx, cz, M) {
  const [x0, z0, x1, z1] = PUNE_CAMPUS.map((v, i) => v + (i % 2 ? cz : cx)), W = x1 - x0, D = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, lift = 6, H = 12;
  plane(W + 2, D + 1, MAT.paver, mx, .018, mz - .5, 3);
  for (let x = x0 + 2.5; x <= x1 - 2; x += 6.5) for (let z = z0 + 2; z <= z1 - 2; z += 6) { box(.5, lift, .5, MAT.white, x, 0, z); colCirc(x, z, .35); }
  box(7, lift, 6, MAT.glassLit, mx, 0, mz, { cast: false }); colBox(mx - 3.5, mz - 3, mx + 3.5, mz + 3);
  box(W + 3, .6, D + 2, MAT.white, mx, lift, mz);
  faceBox(W + 3, H, D + 2, [MAT.glass, MAT.glass, MAT.roofFlat, MAT.glass, MAT.glass, MAT.glass], mx, lift + .6, mz);
  for (let k = 1; k < 4; k++) box(W + 3.2, .25, D + 2.2, MAT.white, mx, lift + .6 + k * H / 4, mz);
  pointLight('pune', 0xfff0d8, 1.2, 14, mx, lift - 1, mz);
  graniteWall(M, x0 - 3, x1 + 1.5, cz + PUNE_MZ + 9.3, [mx], -1, M.tabebuia);
  for (const [x, z] of [[x0 + 3, z0 - .5], [x1 - 3, z0 - .5]]) { treeGrate(x, z); tree(x, z, 1.1, M.tabebuia); }
  INTER.push({ x: mx, z: mz + 4, r: 2, label: 'Tech Park', verb: 'Look', act: () => talk('Tech Park', ['A glass office floating on white columns. The shade underneath is the best spot on the street at 2 pm.', 'Through the glass: rows of people in meetings about meetings.']) });
}

// ---------------------------------------------------------------- the rest of the city, out to the fog

// a cheap distant building: glass office, banded apartment block, or a tower with a crown
function puneFiller(x, z, w, d, h, M) {
  const kind = rnd();
  if (kind < .4) {
    faceBox(w, h, d, [MAT.glass, MAT.glass, MAT.roofFlat, MAT.glass, MAT.glass, MAT.glass], x, 0, z);
    for (let y = 4; y < h - 1; y += 4) box(w + .2, .3, d + .2, MAT.concrete, x, y, z, { cast: false });
  } else if (kind < .85) {
    box(w, h, d, vTint(TX.plaster, 1, PUNE_WALLS[rnd() * PUNE_WALLS.length | 0]), x, 0, z);
    for (let y = 3; y < h - 1; y += 3) { box(w + .5, .14, d + .5, MAT.concrete, x, y, z, { cast: false }); box(w + .04, 1, d + .04, rnd() < .3 ? MAT.glassLit : MAT.glass, x, y + .8, z, { cast: false, s: 2 }); }
    const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1, 10), MAT.charcoal)); t.position.set(x + w / 4, h + .5, z);
  } else {
    faceBox(w * .8, h * 1.3, d * .8, [MAT.glass, MAT.glass, MAT.roofFlat, MAT.glass, MAT.glass, MAT.glass], x, 0, z);
    box(w * .5, 3, d * .5, MAT.white, x, h * 1.3, z); box(.2, 4, .2, MAT.metal, x, h * 1.3 + 3, z);
  }
}

// ---------------------------------------------------------------- the khau galli and the peepal tree square, opposite ABZ
function puneGalli(cx, cz) {
  const [gx0, gz0, gx1, gz1] = PUNE_GALLI, [sx0, sz0, sx1, sz1] = PUNE_SQUARE, gm = (gx0 + gx1) / 2, sm = (sx0 + sx1) / 2;
  plane(gx1 - gx0, gz1 - gz0, MAT.flag, cx + gm, .02, cz + (gz0 + gz1) / 2, 2.5);
  plane(sx1 - sx0, sz1 - sz0, MAT.flag, cx + sm, .02, cz + (sz0 + sz1) / 2, 2.5);
  PUNE_FOOD.forEach(([name, colour, lines], i) => {
    const west = i % 2 === 0, z = gz0 + 4 + Math.floor(i / 2) * 5.2;
    vStall(cx + (west ? gx0 + 1.1 : gx1 - 1.1), cz + z, west ? Math.PI / 2 : -Math.PI / 2, name, colour, lines);
  });
  const bulbs = [];
  for (let z = gz0 + 2; z < gz1 - 1; z += 4) for (let k = 0; k <= 10; k++) { const t = k / 10; bulbs.push([cx + gx0 + .8 + t * (gx1 - gx0 - 1.6), 3.4 - Math.sin(t * Math.PI) * .45, cz + z + t * 2]); }
  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 4), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc070, emissiveIntensity: 2.6 }), bulbs.length);
  const d = new THREE.Object3D(); bulbs.forEach((p, i) => { d.position.set(...p); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); }); scene.add(bm);
  pointLight('pune', 0xffc878, 1.4, 12, cx + gm, 3, cz + gz0 + 10);
  const tx = cx + sm, tz = cz + (sz0 + sz1) / 2;
  const ring = add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, .5, 24), MAT.stone)); ring.position.set(tx, .25, tz);
  plane(4.6, 4.6, MAT.dirt, tx, .51, tz, 1);
  tree(tx, tz, 2.3, MAT.leafB, false); colCirc(tx, tz, 2.7);
  for (const [dx, dz, r] of [[-8, -4, 0], [8, -4, 0], [-8, 4, Math.PI], [8, 4, Math.PI]]) bench(tx + dx, tz + dz, r);
  for (const [dx, dz] of [[-10.5, -5], [10.5, -5], [-10.5, 5], [10.5, 5]]) pot(tx + dx, tz + dz, 1.1);
  INTER.push({ x: tx, z: tz + 3.4, r: 1.8, label: 'Peepal katta', verb: 'Sit', act: () => talk('Peepal katta', ['The old peepal tree. Half the neighbourhood\'s gossip happens on this ring of stone.', 'Someone is explaining large language models to a very patient uncle.']) });
}

function puneABZ(cx, cz) {
  const [ax, az] = PUNE_ABZ, tf = finTower(cx + ax, cz + az);
  plane(26, 11.5, cbStone(), cx + ax, .018, cz + az + 5.6, 2);   // the forecourt in Crescent Bay's sandy stone tiles, not the lobby's pastel pavers
  for (const x of [-12, -6.6, 6.6, 12]) { treeGrate(cx + ax + x, tf + 3, 1.3); palm(cx + ax + x, tf + 3, rr(3.2, 3.8)); }   // each palm in an iron grate, like the street trees
  ledSign(['ABZ'], '#9fd8ff', cx + ax, 2.15, tf + .45, 2.4, .5);
  portal(cx + ax, tf + 1.6, 0x9fd8ff, 'pune', 'abz', 'ABZ Office');
}

// Crescent Bay car park, laid out like a real one: a 5 m two-way aisle down the middle that runs on south as a driveway over the footpath, through a dropped
// kerb (PUNE_PARK_GAP, cut in puneGround) onto the main road; five 2.8 m car bays along the west side, cars nose-in to the aisle; a two-wheeler row on the east

// ---------------------------------------------------------------- street furniture, parked autos, traffic
function puneStreet(cx, cz) {
  const nz = cz + PUNE_MZ - 7.3, sz = cz + PUNE_MZ + 7.3, nearStreet = (x) => PUNE_XS.some((sx) => Math.abs(x - sx) < 6);
  for (let x = -60; x < 138; x += 14) {
    if (!nearStreet(x) && Object.values(PUNE_TAXI_STANDS).every(([sx]) => Math.abs(x - sx) > 3)) streetLight(cx + x, cz + PUNE_MZ - 6.55, 0, 1);   // at the kerb, arm over the road: the footpath behind it stays clear
    if (!nearStreet(x + 7) && Math.abs(x + 7 - (PUNE_GALLI[0] + PUNE_GALLI[2]) / 2) > 6) streetLight(cx + x + 7, cz + PUNE_MZ + 6.55, 0, -1);
  }
  busStop(cx + 112, nz - .6);
  const parked = (x, z, ry, c) => { const a = autoRickshaw(c); a.position.set(x, 0, z); a.rotation.y = ry; colBox(x - 1.5, z - .75, x + 1.5, z + .75); };
  for (const x of [26, 29.3, 44, 47.3]) parked(cx + x, cz + PUNE_MZ - 5.35, Math.PI / 2, rnd() < .85 ? PAL.gold : PAL.sage);
  for (const x of [-54, -50.7, -2, 1.3, 70, 73.3, 92])   // (clear of Shaniwar Wada's gate at x -24) parked(cx + x, cz + PUNE_MZ + 5.35, -Math.PI / 2, rnd() < .85 ? PAL.gold : PAL.sage);
  bins(cx + 104, nz - .9); bins(cx - 6, sz + 1);
  for (const [x, z] of [[cx + 106.4, nz - .9], [cx - 3.6, sz + 1]]) { streetProp('hydrant', x, 0, z, 0); colCirc(x, z, .25); }   // a fire hydrant by each pair of bins
  const M = cz + PUNE_MZ, J1 = cx + PUNE_RX, J2 = cx + PUNE_RX2, [x0, x1] = PUNE_LANE_X, L = PUNE_LANES;
  trafficLights(J1, M, 4.6, 6.7); trafficLights(J2, M, 4.6, 6.7);
  const eastStops = [J1 - 7.6, J2 - 7.6], westStops = [J1 + 7.6, J2 + 7.6];   // where a waiting car's front bumper stops: a metre short of the zebra (city.js measures to the front)
  // the cars in traffic take turns from one fixed rotation, so every model shows up as often as the others (two each), spread out instead of bunched
  const ROTA = ['creta', 'm4', 'scorpio', 'eeco', 'omni', 'bmw', 'jesko', 'cybertruck'];
  let rota = 0; const nextCar = () => ROTA[rota++ % ROTA.length];
  const eo = lane('x', cz + L.eastOuter, 1, cx + x0, cx + x1, eastStops, 'ew', [[cx - 30, nextCar()], [cx + 40, 'auto', PAL.gold], [cx + 100, nextCar()], [cx + 72, nextCar()], [cx + 130, 'evel']]);
  const ei = lane('x', cz + L.eastInner, 1, cx + x0, cx + x1, eastStops, 'ew', [[cx - 10, nextCar()], [cx + 70, nextCar()], [cx + 125, 'auto', PAL.sage], [cx + 100, nextCar()], [cx - 40, 'evel']]);
  const wi = lane('x', cz + L.westInner, -1, cx + x1, cx + x0, westStops, 'ew', [[cx + 120, nextCar()], [cx + 20, 'auto', PAL.gold], [cx + 80, nextCar()], [cx - 20, nextCar()], [cx + 60, 'evel']]);
  const wo = lane('x', cz + L.westOuter, -1, cx + x1, cx + x0, westStops, 'ew', [[cx + 95, 'auto', PAL.sage], [cx - 20, nextCar()], [cx + 50, nextCar()], [cx + 130, nextCar()], [cx - 45, 'evel']]);   // Evel Knievel, riding the main road
  eo.turn = wo; wo.turn = eo; ei.turn = wi; wi.turn = ei;   // the main road is closed at both ends: the cars turn round there, outer lane to outer lane
  for (const [J, cars] of [[J1, [[cz - 22, nextCar()], [cz + 40, 'auto', PAL.gold]]], [J2, [[cz - 20, 'auto', PAL.gold], [cz + 44, nextCar()]]]]) {
    const [za, zb] = PUNE_SIDE_LANE_Z.map((v) => cz + v);
    const a = lane('z', J - 1.5, 1, za, zb, M - 9.7, 'ns', cars);
    const b = lane('z', J + 1.5, -1, zb, za, M + 9.7, 'ns', cars.map(([s, k, c]) => [s + 30 < zb ? s + 30 : s - 30, ROTA.includes(k) ? nextCar() : k, c ^ 0x202020]));
    a.turn = b; b.turn = a;   // at a barricade each car U-turns into the other way's lane (city.js)   // the other way: its own cars from the rotation
  }
  // Low graphics (setup.js DETAIL 0): half the traffic. Every car is still made (the layout's random numbers stay the same); every other one is parked out of sight
  if (DETAIL === 0) for (const L of traffic.lanes) L.cars = L.cars.filter((v, i) => { if (i % 2) { v.g.visible = false; return false; } return true; });
  life.push((t, dt) => { if (zone === 'pune') stepTraffic(t, dt); });   // only while you are in Pune: the roads are 300 m from anywhere else, and the cars wait where they were
}

// ---------------------------------------------------------------- street life: trees, carts, parked two-wheelers, poles and wires, billboards
const PUNE_CARTS = [[106.8, 8.4, 'Vada Pav Cart', 0xc98a3a, ['Hot vada pav, ₹20. The bus-stop special.', 'The chutney recipe is a family secret. Not even the model knows it.']], [26, 23.6, 'Fruit Cart', PAL.leaf, ['Mangoes, bananas, chikoo.', 'Priced per dozen, haggled per piece.']], [86, 23.6, 'Coconut Water', 0x5f8a3a, ['One tender coconut, cut fresh.', 'Nature\'s electrolyte. No prompt needed.']], [-36, 23.6, 'Flower Stall', PAL.rose, ['Mogra and marigold garlands.', 'They smell better than any generated description of them.']]];
const PUNE_BILLBOARDS = [[-27, 8.2, ['LEARN AI', 'one token at a time']], [124, 8.2, ['CHAI BREAK?', 'Amruttulya, 2 min ->']]];

function puneTreeRows(cx, cz, M) {   // the street trees stand mid-footpath (3 m wide, kerb at 6.1 m from the road's centre line), so their 1.3 m surrounds stay off the kerb
  const keep = (x, avoid) => avoid.every(([a, r]) => Math.abs(x - a) > r);
  const lights = (base) => Array.from({ length: 23 }, (_, k) => [base + k * 14, 1.6]);
  const avoid = PUNE_XS.map((sx) => [sx, 7]);
  const north = [...avoid, [-6.5, 17], [80, 3.5], [112, 3], ...PUNE_CARTS.map(([x]) => [x, 2.5]), ...lights(-60), ...PUNE_BILLBOARDS.map(([x]) => [x, 4])];   // no tree in front of a billboard
  const south = [...avoid, [108, 6], [45.5, 6], [-24, 9], ...PUNE_CARTS.map(([x]) => [x, 2.5]), ...lights(-53)];   // none in front of Shaniwar Wada's gate
  for (let x = -58; x < 138; x += 9) if (keep(x, north) && !(x > -26 && x < -20)) { treeGrate(cx + x, cz + PUNE_MZ - 7.5, 1.3); tree(cx + x, cz + PUNE_MZ - 7.5, rr(.85, 1.1), [MAT.leafA, MAT.leafC, M.tabebuia][rnd() * 3 | 0], false); colCirc(cx + x, cz + PUNE_MZ - 7.5, .35); }
  for (let x = -58; x < 138; x += 9) if (keep(x, south)) { treeGrate(cx + x, cz + PUNE_MZ + 7.5, 1.3); tree(cx + x, cz + PUNE_MZ + 7.5, rr(.85, 1.1), [MAT.leafA, MAT.leafB, M.tabebuia][rnd() * 3 | 0], false); colCirc(cx + x, cz + PUNE_MZ + 7.5, .35); }
}

function puneCart(cx, cz, [x, z, name, colour, lines]) {
  const px = cx + x, pz = cz + z, umb = new THREE.MeshStandardMaterial({ color: colour, roughness: .8, side: THREE.DoubleSide });
  box(1.6, .8, .8, MAT.wood, px, .35, pz); box(1.7, .06, .9, MAT.wood, px, 1.15, pz);
  for (const s of [-1, 1]) { const w = add(new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .08, 12), MAT.charcoal)); w.rotation.x = Math.PI / 2; w.position.set(px + s * .5, .32, pz + s * .45); }
  box(.05, 2.2, .05, MAT.metal, px + .6, 1.15, pz);
  const u = add(new THREE.Mesh(new THREE.ConeGeometry(1.1, .5, 8, 1, true), umb)); u.position.set(px + .6, 3.4, pz);
  for (let k = 0; k < 6; k++) { const b = add(new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshStandardMaterial({ color: [PAL.gold, 0xe8476a, 0x9ad36a, 0xf2a03a][k % 4] }))); b.position.set(px - .55 + k * .22, 1.27, pz + (k % 2 ? .15 : -.15)); }
  signBoard(name, px, 1.55, pz + .46, 1.5, .32, 0, { size: 16, bg: '#2a1a12', color: '#ffe3a0', w: 180, h: 36 });
  colBox(px - .9, pz - .5, px + .9, pz + .5);
  INTER.push({ x: px, z: pz + (z < PUNE_MZ ? 1 : -1), r: 1.8, label: name, verb: 'Buy', act: () => talk(name, lines) });
}

function puneParkedTwoWheelers(cx, cz) {
  puneKickDock(cx + 84, cz + 5.5);   // in front of ABZ on its forecourt, beside the entrance: off the footpath, so the walkway stays its full width
}

const PUNE_ONCE = {}, puneOnce = (k, f) => PUNE_ONCE[k] || (PUNE_ONCE[k] = f());
// a yellow-and-black shared kick scooter, parked on its stand (length along z, front at +z); for looks only
function kickScooter(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const yel = puneOnce('ksY', () => new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: .45 })), blk = puneOnce('ksB', () => new THREE.MeshStandardMaterial({ color: 0x24252a, roughness: .55 }));
  const grey = puneOnce('ksG', () => new THREE.MeshStandardMaterial({ color: 0x55575e, roughness: .8 })), tyre = puneOnce('ksT', () => new THREE.MeshStandardMaterial({ color: 0x1a1a1d, roughness: .9 }));
  const lean = new THREE.Group(); lean.rotation.z = .07; g.add(lean);
  box(.17, .07, .78, blk, 0, .1, 0, { p: lean }); box(.15, .012, .66, grey, 0, .17, -.02, { p: lean, cast: false });   // the deck and its grip tape
  for (const zz of [-.4, .41]) { const w = add(new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .06, 18), tyre), lean); w.rotation.z = Math.PI / 2; w.position.set(0, .115, zz); const hub = add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .065, 12), grey), lean, false); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); }
  const fender = add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .1, 18, 1, true, -Math.PI / 2, Math.PI), yel), lean); fender.rotation.z = Math.PI / 2; fender.position.set(0, .13, -.42); fender.material.side = THREE.DoubleSide;
  const badge = add(new THREE.Mesh(new THREE.CircleGeometry(.04, 16), blk), lean, false); badge.position.set(0, .2, -.53); badge.rotation.y = Math.PI;
  box(.06, .03, .02, glowStrip(0xff3020), 0, .2, -.5, { p: lean, cast: false });
  const stem = new THREE.Group(); stem.position.set(0, .14, .4); stem.rotation.x = -.16; lean.add(stem);
  const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .95, 12), yel), stem); pole.position.y = .48;
  for (const y of [.2, .5, .62, .82]) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .05, 12), blk), stem, false); b.position.y = y; }
  const bar = add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .52, 10), blk), stem); bar.rotation.z = Math.PI / 2; bar.position.y = .96;
  for (const s of [-1, 1]) { const grip = add(new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .12, 10), tyre), stem, false); grip.rotation.z = Math.PI / 2; grip.position.set(s * .22, .96, 0); const cap = add(new THREE.Mesh(new THREE.SphereGeometry(.02, 8, 6), yel), stem, false); cap.position.set(s * .29, .96, 0); }
  box(.12, .07, .1, blk, 0, .93, .02, { p: stem }); box(.06, .03, .02, glowStrip(0xfff0c0), 0, .88, .07, { p: stem, cast: false });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(.1, .16), puneOnce('ksTag', () => new THREE.MeshStandardMaterial({ color: 0xfaf8f2, side: THREE.DoubleSide, roughness: .9 }))); tag.position.set(-.1, .82, .03); tag.rotation.y = Math.PI / 2; stem.add(tag);
  const stand = box(.02, .02, .2, grey, -.1, .02, -.05, { p: lean, cast: false }); stand.rotation.y = .5;
  return g;
}
// a scan-and-go e-scooter dock: a black rubber mat, four scooters on it and an A-frame sign with a QR code. Not rideable; E reads the sign
function puneKickDock(x, z) {
  const mat = puneOnce('ksMat', () => new THREE.MeshStandardMaterial({ color: 0x2a2b30, roughness: 1 }));
  box(4.6, .025, 1.8, mat, x, 0, z, { cast: false });
  for (let k = 0; k < 4; k++) kickScooter(x - 1.5 + k * 1, z + .05, Math.PI * .92 + (k % 2 ? .05 : -.03));
  const signTex = canvasTex(256, 384, (c) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 384);
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(40, 38, 20, 0, 6.3); c.fill(); c.fillStyle = '#24252a'; c.font = '700 26px Fredoka, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('T', 40, 39);
    c.textAlign = 'left'; c.font = '600 26px Fredoka, Arial'; c.fillText('TOKENRIDE', 70, 40);
    c.fillStyle = '#f2c230'; c.fillRect(38, 72, 180, 200); c.fillStyle = '#24252a'; c.font = '600 18px Fredoka, Arial'; c.textAlign = 'center'; c.fillText('Scan to ride', 128, 92);
    const q = 8, ox = 58, oy = 108, n = 17; c.fillStyle = '#fff'; c.fillRect(ox - 6, oy - 6, n * q + 12, n * q + 12); c.fillStyle = '#24252a';
    let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (r() < .48) c.fillRect(ox + i * q, oy + j * q, q, q);
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) { c.fillStyle = '#24252a'; c.fillRect(ox + fx * q, oy + fy * q, 7 * q, 7 * q); c.fillStyle = '#fff'; c.fillRect(ox + (fx + 1) * q, oy + (fy + 1) * q, 5 * q, 5 * q); c.fillStyle = '#24252a'; c.fillRect(ox + (fx + 2) * q, oy + (fy + 2) * q, 3 * q, 3 * q); }
    c.fillStyle = '#24252a'; c.font = '600 20px Fredoka, Arial'; c.fillText('HOW TO RIDE', 128, 300);
    c.font = '500 15px Fredoka, Arial'; c.fillText('1 Find  ·  2 Scan  ·  3 Ride  ·  4 Park', 128, 328);
    c.fillStyle = '#f2c230'; c.beginPath(); c.roundRect ? c.roundRect(40, 346, 176, 26, 13) : c.rect(40, 346, 176, 26); c.fill(); c.fillStyle = '#24252a'; c.font = '600 14px Fredoka, Arial'; c.fillText('Safety first: wear a helmet', 128, 360);
  }, { smooth: true, keep: true });
  const sg = new THREE.Group(); sg.position.set(x - 3, 0, z + .2); sg.rotation.y = .25; scene.add(sg);
  const frame = puneOnce('ksFrame', () => new THREE.MeshStandardMaterial({ color: 0x1e1f24, roughness: .6 })), face = new THREE.MeshStandardMaterial({ map: signTex, roughness: .7 });
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.y = 1.0; p.rotation.x = s * .2; sg.add(p);
    box(.66, .98, .04, frame, 0, -.98, s * -.0, { p }).position.z = s * .1;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.54, .8), s > 0 ? face : frame); f.position.set(0, -.47, s * .1 + s * .025); if (s < 0) f.rotation.y = Math.PI; p.add(f);
  }
  colBox(x - 3.4, z - .9, x + 2.3, z + .9);
  INTER.push({ x, z: z + 1.6, r: 2, label: 'TokenRide scooters', verb: 'Scan', act: () => talk('TokenRide scooters', ['A row of shared e-scooters on their own parking mat.', 'Scan the code, ride to wherever, park it back on a mat. Helmet first!', 'They are all charging right now. Maybe next sprint.']) });
}

function punePolesAndWires(cx, cz) {
  const z = cz + PUNE_MZ + 8.6, xs = [];
  for (let x = -50; x < 140; x += 18) if (PUNE_XS.every((sx) => Math.abs(x - sx) > 6) && Math.abs(x - 108) > 6) xs.push(cx + x);
  for (const x of xs) { box(.2, 8, .2, MAT.concrete, x, 0, z); box(1.4, .12, .12, MAT.metal, x, 7.4, z); colCirc(x, z, .15); }
  const pts = [];
  for (let i = 1; i < xs.length; i++) for (const dz of [-.6, 0, .6]) for (let k = 0; k < 8; k++) {
    const t0 = k / 8, t1 = (k + 1) / 8, sag = (t) => -Math.sin(t * Math.PI) * .9;
    pts.push(xs[i - 1] + (xs[i] - xs[i - 1]) * t0, 7.5 + sag(t0), z + dz, xs[i - 1] + (xs[i] - xs[i - 1]) * t1, 7.5 + sag(t1), z + dz);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x1c1c20 })));
}

function puneBillboards(cx, cz) {
  for (const [x, z, lines] of PUNE_BILLBOARDS) {
    for (const s of [-1.6, 1.6]) box(.2, 2.6, .2, MAT.metal, cx + x + s, 0, cz + z);
    box(4.6, 2.4, .2, MAT.metal, cx + x, 2.5, cz + z - .05);
    ledSign(lines, '#ffe9a8', cx + x, 3.7, cz + z + .07, 4.3, 2.1, 0, [256, 120], PLAIN);
    colBox(cx + x - 1.8, cz + z - .2, cx + x + 1.8, cz + z + .2);
  }
}

// ---------------------------------------------------------------- the bike taxi, a road user like any other
// is there a car within `back` metres behind or `front` metres ahead of x in any of the given main-road lanes?
function laneTraffic(lanes, x, back, front, dir) {
  return traffic.lanes.some((L) => L.axis === 'x' && lanes.includes(L) && L.cars.some((c) => { const rel = (c.s - x) * (dir || L.d); return rel > -back && rel < front; }));
}

// the rider is Prakrit on his Yamaha, a character sprite (SHAPE.prakrit in characters.js). RECKLESS: he speeds and weaves through the traffic
const RECKLESS = true;
function bikeTaxi(cx, cz) {
  const g = new THREE.Object3D(), drv = makeChar('Prakrit', 0, 0, { look: 'prakrit', zone: 'pune' }), stands = {}, names = { cb: 'Crescent Bay', abz: 'ABZ' };
  drv.rigid = true;   // a bike, not a walker: no step squash, breathing, sway, lift or start/stop bounce on the card, and it rides on the road, not on the strips (characters.js syncChar)
  for (const [k, [x, z]] of Object.entries(PUNE_TAXI_STANDS)) {
    stands[k] = [cx + x, cz + z];
    box(.12, 2.2, .12, MAT.metal, cx + x - 1.4, 0, cz + z - .4); colCirc(cx + x - 1.4, cz + z - .4, .15);
    ledSign(['BIKE TAXI'], '#ffd27a', cx + x - 1.4, 2.5, cz + z - .4, 1.8, .4);
    box(3, .015, 1.2, new THREE.MeshStandardMaterial({ color: PAL.gold, roughness: .9 }), cx + x, .03, cz + PUNE_TAXI_BAY, { cast: false });
  }
  let drvP = null;   // the bike with you behind Prakrit: the sheet for your pick, made on the first ride (there is no hero yet while the world is being built)
  const S = { at: 'cb', mode: 'idle', path: null, s: 0, v: 0, dest: null, model: g };
  // g is the bike's path-follower; a sprite takes its spot and heading. Empty (fetching you, or parked): one of the 8 still poses, or the leaned-in riding frame on the straight.
  // With you aboard: drvP, the bike with you seated behind Prakrit (profile only: upright when still, leaning in as it pulls away), and you are hidden; its zone is not the world's, so it has no second name tag.
  // which way the card faces: the sheets are side views (left or right) plus eight still poses for standing. On the move it is always the riding
  // frame, facing the way the bike heads, and it only turns round once the heading is clearly the other way (through a U-turn's ends it used to
  // flick between the two, and between the riding frame and the still poses). The lean-in plays when he pulls away from a real stop, not after a slow-down
  const face = (moving) => {
    const ry = g.rotation.y, side = Math.sin(ry), riding = S.mode === 'ride';
    if (riding && !drvP) { drvP = makeChar('Prakrit', 0, 0, { look: 'prakrit_ride_' + CharSelect.getChoice(), zone: 'pune-ride' }); drvP.noLift = true; drvP.rigid = true; loadSheet(drvP.look); }
    const d = riding ? drvP : drv;
    drv.g.visible = !riding; if (drvP) drvP.g.visible = riding; if (hero) hero.g.visible = !riding;   // (no hero yet while the world is being built)
    d.x = g.position.x; d.y = g.position.z; d.moving = moving;
    if (Math.abs(side) > .3 || !S.side) S.side = side >= 0 ? 'right' : 'left';
    if (moving) { if (riding && d.anim !== 'ride' && S.still > .6) d.t = 0; d.anim = 'ride'; d.dir = S.side; }
    else if (riding) { d.anim = 'idle'; d.dir = S.side; }
    else { d.anim = 'idle'; d.dir = String(Math.round((((ry * 180 / Math.PI) % 360) + 360) % 360 / 45) % 8 * 45); }
  };
  const park = (k) => { const [x] = stands[k]; g.position.set(x, 0, cz + PUNE_TAXI_BAY); g.rotation.y = Math.PI / 2; S.side = null; face(false); };   // both stands face east: every trip arrives heading east (it used to snap round half a turn at ABZ)
  park('cb');
  traffic.blockers.push(() => (S.mode === 'idle' ? null : { x: g.position.x, z: g.position.z }));
  // Prakrit and his bike are solid: nobody walks through him, parked or riding (except you, sitting on the back)
  const body = { x: 1e9, z: 1e9, r: .75, dyn: true }; COL.push(body);   // dyn: it moves (geometry.js colIndex keeps it out of the cells)

  // out into the lane for your direction. Eastbound is the near side: out, along, back in. Westbound is across the divider, so no cutting over
  // diagonally: out into the near lane heading east, a U-turn into the far side, along it past the stand, a second U-turn back, and in
  const uturn = (x, zFrom, zTo, bulge) => { const r = Math.abs(zTo - zFrom) / 2, zc = (zFrom + zTo) / 2, sg = Math.sign(zTo - zFrom); return Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [x + bulge * Math.sin(a) * r, zc - sg * Math.cos(a) * r]; }); };
  const route = (from, to) => {
    const [fx] = stands[from], [tx] = stands[to], dir = Math.sign(tx - fx), near = cz + PUNE_LANES.eastOuter, far = cz + PUNE_LANES.westOuter, laneZ = dir > 0 ? near : far;
    const bay = cz + PUNE_TAXI_BAY;
    let pts, main;
    if (dir > 0) { pts = [[fx, bay], [fx + 4, near], [tx - 4, near], [tx, bay]]; main = 1; }
    else {
      const u1 = uturn(fx + 10, near, far, 1), u2 = uturn(tx - 10, far, near, -1);
      pts = [[fx, bay], [fx + 4, near], ...u1, ...u2, [tx - 4, near], [tx, bay]]; main = 1 + u1.length - 1;   // the long westbound run starts where the first U-turn ends
    }
    const segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (L < 1e-4) continue; segs.push({ a: pts[i - 1], b: pts[i], L, s0: total }); total += L; }
    if (dir < 0) main = segs.findIndex((q) => Math.abs(q.a[1] - far) < .01 && Math.abs(q.b[1] - far) < .01 && q.L > 5);
    const own = traffic.lanes.find((L) => L.axis === 'x' && Math.abs(L.fixed - laneZ) < .01);
    const crossed = traffic.lanes.filter((L) => L.axis === 'x' && L.fixed <= near + .01 && Math.abs(L.fixed - near) < 8);   // pulling out only ever crosses the near side
    return { segs, total, dir, laneZ, own, crossed, main };
  };
  const at = (path, s) => {
    const i = path.segs.findIndex((q) => s <= q.s0 + q.L), seg = path.segs[i < 0 ? path.segs.length - 1 : i], k = Math.min(1, (s - seg.s0) / seg.L);
    return { x: seg.a[0] + (seg.b[0] - seg.a[0]) * k, z: seg.a[1] + (seg.b[1] - seg.a[1]) * k, ry: Math.atan2(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1]), seg: i < 0 ? path.segs.length - 1 : i };
  };
  const go = (from, to, rider) => { S.mode = rider ? 'ride' : 'fetch'; S.path = route(from, to); S.s = 0; S.v = 0; S.dest = to; S.lat = 0; S.weave = 0; S.weaveT = 0; S.moving = false; S.still = 9; };

  const book = (here) => {
    if (S.mode !== 'idle') { talk('Bike taxi', ['Prakrit is on the way. Watch the road!']); return; }
    const other = here === 'cb' ? 'abz' : 'cb';
    if (S.at !== here) { go(S.at, here, false); talk('Bike taxi', [`Ride booked to ${names[other]}. Prakrit is coming from ${names[S.at]}.`, 'Wait by the yellow box, then press E again to hop on.']); return; }
    TF.lockPlayer(true); go(here, other, true); face(false); TF.ambience?.horn();
  };
  for (const k of Object.keys(stands)) {
    const other = k === 'cb' ? 'abz' : 'cb';
    INTER.push({ x: stands[k][0], z: stands[k][1], r: 1.8, label: 'Bike taxi', pickAt: () => (S.at === k && S.mode === 'idle' ? [g.position.x, .9, g.position.z] : null), get verb() { return S.mode === 'idle' && S.at === k ? `Ride to ${names[other]}` : 'Book'; }, act: () => book(k) });
  }

  // how fast the bike may go right now: the car ahead, the red light, and a clear gap before pulling out or cutting back in
  const allowed = (t, p) => {
    const P = S.path, x = g.position.x, d = P.dir;
    // Prakrit rides flat out: well over the limit, no braking for the car ahead or the lights (he weaves past instead, see the lane swerve below)
    let cap = S.mode === 'ride' ? 22 : 26;
    cap = Math.min(cap, Math.max(1.2, Math.sqrt(2 * 10 * (P.total - S.s))));
    if (p.seg === 0 && S.s < .5 && (S.wait || 0) < (S.mode === 'ride' ? 1 : 3) && laneTraffic(P.crossed, P.segs[0].b[0], 14, 6, null)) return 0;   // a moment's look before pulling out; with you aboard he waits a second at most (the cars yield to him: waiting for them to clear could mean waiting forever)
    if (p.seg === P.main && !RECKLESS) {
      for (const c of P.own.cars) { const gap = (c.s - x) * d - c.len / 2 - .9; if (gap > -1 && gap < 30) cap = Math.min(cap, Math.max(0, gap - 2) * 1.2); }
      const st = lightState('ew', t), toStop = Math.min(...[].concat(P.own.stopAt).map((s) => (s - x) * d).filter((q) => q > 0), Infinity);
      if (st !== 'green' && toStop < 14) cap = Math.min(cap, Math.max(0, toStop - .3) * 1.1);
      const exitX = P.segs[P.main + 1].a[0];
      if ((exitX - x) * d < 3 && laneTraffic(P.crossed.filter((L) => L !== P.own), exitX, 12, 5, null)) cap = Math.min(cap, Math.max(0, (exitX - x) * d - .2) * 1.5);
    }
    // he runs a late amber, never a red: the junction is full of cars crossing the other way. And never over someone on a zebra
    if (p.seg === P.main) {
      const toStop = Math.min(...[].concat(P.own.stopAt).map((q) => (q - x) * d - .9).filter((q) => q > -.2), Infinity);
      if (lightState('ew', t) === 'red' && toStop < 16) cap = Math.min(cap, Math.max(0, toStop - .3) * 1.6);
      // (a cap of sqrt(2 a d) brakes him at 12 m/s², inside his 14: at full tilt with you aboard, 22 m/s, he needs 20 m, more than the 1.4 x d he had)
      const peds = streetPeople(); if (S.mode !== 'ride') peds.push({ x: hero.x, z: hero.y });
      const brake = (ahead) => Math.sqrt(24 * Math.max(0, ahead - .6));
      for (const z of traffic.zebras) {
        if (g.position.z < z.z0 || g.position.z > z.z1) continue;
        const ahead = ((d > 0 ? z.x0 : z.x1) - x) * d - .9;
        if (ahead > -.2 && ahead < 24 && peds.some((q) => q.x > z.x0 - .35 && q.x < z.x1 + .35 && q.z > z.z0 - .35 && q.z < z.z1 + .35)) cap = Math.min(cap, brake(ahead));
      }
    }
    // and never through anyone on foot, zebra or not, on any part of his path (pulling out of the bay, the U-turn, pulling in: the Crescent Bay stand is
    // right by a zebra): his own path walked ahead half a metre at a time, 24 m or to its end, and anyone within a metre of it holds him short of them.
    // You are left to the check below, which lets him pull in beside you
    { const walkers = streetPeople(), end = Math.min(P.total, S.s + 24);
      if (walkers.length) for (let s = S.s; s <= end; s += .5) {
        const q = at(P, s), qz = q.z + (S.lat || 0);
        if (walkers.some((w) => Math.abs(w.x - q.x) < 1 && Math.abs(w.z - qz) < 1)) { cap = Math.min(cap, Math.sqrt(24 * Math.max(0, s - S.s - 1.6))); break; }
      } }
    // fetching you, he does not ride through you either: you in the road in front of him and he waits
    if (S.mode !== 'ride') { const ahead = (hero.x - x) * d; if (Math.abs(hero.y - g.position.z) < 1.4 && ahead > 0 && ahead < 7) cap = Math.min(cap, Math.max(0, ahead - 2.2) * 1.5); }
    // never through a vehicle: he weaves round cars when the next lane is clear (the swerve below), but any car in the strip of road the bike
    // actually occupies right now (its lane, or both while it is changing lanes) holds him back behind its bumper until he can get round it
    if (p.seg === P.main) {
      const bz = g.position.z;
      for (const L of traffic.lanes) {
        if (L.axis !== 'x') continue;
        for (const c of L.cars) {
          const cz2 = L.fixed + (c.lat || 0), half = (c.wide || .9) + .55;   // the car's half width plus the bike's
          if (Math.abs(cz2 - bz) > half) continue;
          const gap = (c.s - x) * d - c.len / 2 - .9;
          if (gap > -1.2 && gap < 24) cap = Math.min(cap, Math.max(0, gap - .4) * 2.2);
        }
      }
    }
    return cap;
  };

  // each frame in Pune, before the people and the camera are placed (loop.js zoneTick): the bike, its card and you riding on it all move on the same
  // frame as the camera and the cars, so nothing trails a frame behind (it used to run after them, a step late against the traffic). Only in Pune:
  // elsewhere it used to keep forcing you visible while you were hidden on a ride somewhere else
  // the ride's card (you behind Prakrit, in your pick) gets ready as you arrive in Pune, under the trip's cover, not on the first ride: its sheet
  // goes up to the GPU, and it is drawn once far under the road (a character card is drawn wherever it is) so its program is linked then too
  TF.zoneLooks.pune = () => ['prakrit_ride_' + CharSelect.getChoice()];   // so a trip here fetches and uploads the ride's sheet under its cover (main.js uploadSheets)
  TF.on('enter', (prev, z) => {
    if (z !== 'pune' || drvP || typeof hero === 'undefined' || !hero) return;
    const look = 'prakrit_ride_' + CharSelect.getChoice();
    drvP = makeChar('Prakrit', 0, 0, { look, zone: 'pune-ride' }); drvP.noLift = true; drvP.rigid = true; drvP.anim = 'idle'; drvP.dir = 'right';   // this sheet is side views only: no 'down'
    if (sheetTex[look]) loadSheet(look).then(() => { renderer.initTexture(sheetTex[look]); renderer.initTexture(auxTex[look]); });   // fetched on the first visit (main.js)
    drvP.x = g.position.x; drvP.y = g.position.z; drvP.alt = -60; drvP.g.visible = true;
    setTimeout(() => { drvP.alt = 0; if (S.mode !== 'ride') drvP.g.visible = false; }, 500);
  });
  const prevTick = TF.zoneTick.pune;
  TF.zoneTick.pune = (ms) => { if (prevTick) prevTick(ms); step(TRAFFIC_T, Math.min(.05, ms / 1000)); };
  const step = (t, dt) => {
    if (drvP && S.mode === 'ride') drvP.t += dt * 1000;   // nothing else steps this sprite's clock
    { const inside = Math.hypot(hero.x - g.position.x, hero.y - g.position.z) < body.r + .36;   // you are standing where he stops (just dropped off): he goes solid once you step clear, so you are never trapped inside him
      if (S.mode === 'ride' || (inside && body.x > 1e8)) { body.x = body.z = 1e9; } else { body.x = g.position.x; body.z = g.position.z; } }
    if (S.mode === 'idle') { TF.ambience?.engine(0, 0); return; }
    const here = at(S.path, S.s), cap = allowed(t, here);
    S.v = cap < S.v ? Math.max(cap, S.v - 14 * dt) : Math.min(cap, S.v + (RECKLESS ? 11 : 3.5) * dt);
    if (here.seg === 0 && S.s < .5) S.wait = (S.wait || 0) + dt; else S.wait = 0;
    S.stuck = S.v < .3 && S.s < S.path.total - .5 ? (S.stuck || 0) + dt : 0;   // held up behind something: after a moment he picks any lane that is open and goes round
    S.s = Math.min(S.path.total, S.s + S.v * dt);
    S.moving = S.moving ? S.v > .15 : S.v > .6;   // moving, with a margin each way: no flicker between the riding frame and standing at a crawl
    S.still = S.moving ? 0 : (S.still || 0) + dt;
    const p = at(S.path, S.s);
    // the swerve: on the straight, a car close ahead in his lane sends him into the next lane over (the inner one), and back out past it
    let wantLat = 0;
    if (RECKLESS && p.seg === S.path.main) {
      const P = S.path, d = P.dir, other = P.laneZ === cz + PUNE_LANES.eastOuter ? cz + PUNE_LANES.eastInner : cz + PUNE_LANES.westInner, off = other - P.laneZ;
      const close = (L) => L && L.cars.some((c) => { const gap = (c.s - p.x) * d; return gap > -3 && gap < 16; });
      const ownL = P.own, innerL = traffic.lanes.find((L) => L.axis === 'x' && Math.abs(L.fixed - other) < .01);
      // and when both his lanes are jammed, he takes the wrong side: across into the oncoming inner lane, if nothing is coming at him for a good stretch
      const east = P.laneZ < cz + (PUNE_LANES.eastInner + PUNE_LANES.westInner) / 2, wrong = cz + (east ? PUNE_LANES.westInner : PUNE_LANES.eastInner);
      const wrongL = traffic.lanes.find((L) => L.axis === 'x' && Math.abs(L.fixed - wrong) < .01);
      const coming = (L) => L && L.cars.some((c) => { const gap = (c.s - p.x) * d; return gap > -3 && gap < 40; });   // oncoming: they close fast, so look much further
      const prev = S.weave ?? 0;
      S.weaveT = (S.weaveT || 0) + dt;
      if (S.weaveT > .9) {   // a lane, once chosen, is held for a moment: he used to zig-zag between two lanes deciding afresh every frame
        S.weave = !close(ownL) && prev !== 2 ? 0 : !close(innerL) ? 1 : !coming(wrongL) ? 2 : prev === 2 && coming(wrongL) ? 1 : prev;
        if (prev === 2 && !close(ownL)) S.weave = 0;   // back to his own side as soon as it clears
      }
      if (prev === 2 && coming(wrongL)) S.weave = close(innerL) ? 0 : 1;   // something coming at him on the wrong side: out of its way at once
      if (S.stuck > .8) {   // stopped behind a car: whichever of his lane, the inner lane or the wrong side has nothing right in front of him, he takes it
        const near = (L) => L && L.cars.some((c) => { const gap = (c.s - p.x) * d; return gap > -2.5 && gap < 7; });
        const pick = [[0, ownL], [1, innerL], [2, wrongL]].find(([, L]) => !near(L));
        if (pick) S.weave = pick[0];
      }
      if (S.weave !== prev) S.weaveT = 0;
      wantLat = S.weave === 2 ? wrong - P.laneZ : S.weave * off;
    }
    S.lat = (S.lat || 0) + (wantLat - (S.lat || 0)) * Math.min(1, dt * (p.seg === S.path.main ? 6 : 10));   // off the straight (turning out, a U-turn, pulling in) it settles back faster
    g.position.set(p.x, 0, p.z + S.lat); g.rotation.y += Math.atan2(Math.sin(p.ry - g.rotation.y), Math.cos(p.ry - g.rotation.y)) * Math.min(1, dt * 8);
    face(S.moving);
    TF.ambience?.engine(S.v, zone !== 'pune' ? 0 : S.mode === 'ride' ? 1 : Math.max(0, 1 - Math.hypot(p.x - hero.x, p.z - hero.y) / 45));   // heard in Pune, fading with distance when it is only fetching you
    if (S.mode === 'ride') { hero.x = p.x; hero.y = p.z + S.lat; hero.dir = Math.sin(g.rotation.y) >= 0 ? 'right' : 'left'; }
    if (S.s < S.path.total) return;
    const riding = S.mode === 'ride';
    S.mode = 'idle'; S.at = S.dest; park(S.at); TF.ambience?.engine(0, 0);
    if (!riding && zone === 'pune') TF.ambience?.horn();   // here: beep-beep
    if (riding) {
      const [x, z] = stands[S.at]; hero.x = x; hero.y = z - .6; hero.dir = 'down'; TF.lockPlayer(false);
      log('', `Bike taxi: dropped at ${names[S.at]}. ₹${S.at === 'abz' ? 32 : 30}, paid by UPI. Rate Prakrit: ★★★★★`, true);
    }
  };
  return S;
}

// ---------------------------------------------------------------- Pune
// the sandy stone tiles (stone_pavement_tiles.glb via tools/roads-pack.py): the Crescent Bay forecourt and the ground all round it, ~25 cm each,
// laid with a 2 m step (the texture holds 8 x 3 of them)
const cbStone = () => pOnce('cbStone', () => { const t = new THREE.TextureLoader().load(window.ROAD_TEX.stone); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8 / 3); t.anisotropy = 8; return std(t, 0, { roughness: .9 }); });
function buildPune(a) {
  const { cx, cz } = a;
  areaShell(a, MAT.paver, cbStone(), false, false, [8, 5.84]);   // the way home sits outside Crescent Bay's compound wall, on the strip of stone before the footpath   // the ground round Crescent Bay: the forecourt's stone tiles, not grey concrete
  TREE_PASTEL = false; TREE_STREET_FADE = true;   // props.js tree(): gulmohars, not pastel canopies, and street trees that fade out of your way
  withSideRandom(() => {
    const M = puneMaterials();
    puneGround(cx, cz, M);
    // Crescent Bay paves its own plot and the strip outside its gates (crescent-bay.js); a pale edging band where that strip meets the side street's footpath
    box(.32, .045, 7.9, MAT.concrete, cx + 9.54, 0, cz + .65, { cast: false });
    // the whole patch is walkable (pune-city.js): buildings and walls are what stop you, and the compound wall round its edge
    { const [a, b, c, d] = PUNE_WALK_BOX; WALK.push([cx + a, cz + b, cx + c, cz + d]); }
    puneGrid(cx, cz, M);
    crescentBay(cx, cz);   // Calfus at 35 Crescent Bay, rebuilt from the team's photos: its lift goes up to the HQ floor (crescent-bay.js)
    puneABZ(cx, cz);
    puneTurned(cx, cz, () => puneTowers(cx, cz, M));   // over the road, on Shaniwar Wada's old lot (PUNE_SWAP)
    puneFuel(cx, cz);
    puneCampus(cx, cz, M);
    puneGalli(cx, cz);
    puneBlocks(cx, cz, M);   // the societies, shops and the mandai (pune-city.js)
    puneStreet(cx, cz);
    PUNE_CARTS.forEach((c) => puneCart(cx, cz, c));
    puneParkedTwoWheelers(cx, cz);
    punePolesAndWires(cx, cz);
    puneBillboards(cx, cz);
    puneTreeRows(cx, cz, M);
    PUNE_TAXI = bikeTaxi(cx, cz);
    puneTurned(cx, cz, () => puneHeritage(cx, cz));     // Shaniwar Wada's gate and garden (pune-heritage.js), over the road on Skyline Tower's old lot
    puneOuterCity(cx, cz, M);
    for (const [x, z] of [[-40, 46], [108, 2], [79, -12], [-27.5, 4.2], [-8, 47]]) { treeGrate(cx + x, cz + z, 2); tree(cx + x, cz + z, rr(1, 1.3), [MAT.leafA, MAT.leafC, M.tabebuia][rnd() * 3 | 0]); }
  });
  NPC_BOUNDS.pune = [cx + PUNE_WALK_BOX[0], cz + PUNE_WALK_BOX[1], cx + PUNE_WALK_BOX[2], cz + PUNE_WALK_BOX[3]];
  // The wanderers (ananya.r, kabir_m, sneha.d) walk the footpaths like people do: never out over a carriageway, never off across a forecourt or a lawn.
  // Their no-go is everywhere that is not footpath (kerb to the edging band's back, half a metre more to step round a street tree or a pier), and
  // they pick where to go along a footpath's middle line (NPC_PICK, below): on to the corner, where they may turn into the crossing street's
  // footpath or come back. They keep to their own block; only the street's walkers (puneWalkers, below) cross, on a zebra, at their red
  NPC_NOGO.pune = (x, z) => !puneOnFoot(x - cx, z - cz);
  NPC_PICK.pune = (c) => puneFootTarget(c, cx, cz);
  TF.zoneEnv.pune = { near: 60, far: 190 };
  PUNE_WALKERS = puneWalkers(cx, cz);
  TREE_PASTEL = true; TREE_STREET_FADE = false;
}

// ---------------------------------------------------------------- the footpaths, for the wanderers
// (x, z) from the zone's centre is on a footpath: off every carriageway (and a body's width clear of it), within a footpath's band
function puneOnFoot(x, z) {
  const W = PUNE_WALK_BOX, R = PUNE_SIDE.road + .4, E = PUNE_SIDE.edge + .5, dm = Math.abs(z - PUNE_MZ);
  if (x < W[0] || x > W[2] || z < W[1] || z > W[3] || dm < 6.5) return false;
  for (const sx of PUNE_XS) if (Math.abs(x - sx) < R) return false;
  if (dm < 9.66) return true;
  for (const sx of PUNE_XS) if (Math.abs(x - sx) < E) return true;
  return false;
}
// where a wanderer heads next: along the middle line of a footpath it stands on, 5 to 25 m, stopping short of the corner (the crossing street's
// kerb) or anything in the way it cannot step round. At a corner it stands on two lines and may turn; mostly it keeps the way it was going
function puneFootTarget(c, cx, cz) {
  const x = c.x - cx, z = c.y - cz, F = (PUNE_SIDE.road + PUNE_SIDE.foot) / 2, lines = [];
  for (const zl of [PUNE_MZ - 7.6, PUNE_MZ + 7.6]) if (Math.abs(z - zl) < 1.6) lines.push(['x', zl]);
  for (const sx of PUNE_XS) for (const s of [-1, 1]) if (Math.abs(x - sx - s * F) < 1.2) lines.push(['z', sx + s * F]);
  if (!lines.length) return null;   // not on a footpath (pushed off it): the ordinary picker walks it back on
  if (c.lane === undefined) c.lane = (Math.random() - .5) * .7;   // each keeps a little to one side of the middle
  const ok = (ax, az) => puneOnFoot(ax, az) && !blocked(cx + ax, cz + az, .45);
  for (let t = 0; t < 8; t++) {
    const keep = c.fdir && Math.random() < .7 && lines.find((l) => l[0] === c.fdir[0]);
    const [axis, at] = keep || lines[Math.random() * lines.length | 0];
    const sg = keep ? (Math.random() < .85 ? c.fdir[1] : -c.fdir[1]) : Math.random() < .5 ? -1 : 1;
    const far = 5 + Math.random() * 20, fix = at + c.lane;
    let u = axis === 'x' ? x : z, best = null;
    for (let d = .5; d <= far; d += .5) {
      const a = u + sg * d;
      // passable here if the middle of the footpath, or a step to either side of it, is clear
      const side = [0, .6, -.6, 1].find((o) => (axis === 'x' ? ok(a, fix + o) : ok(fix + o, a)));
      if (side === undefined) break;
      if (side === 0) best = a;
    }
    if (best === null || Math.abs(best - u) < 2) continue;
    c.fdir = [axis, sg];
    return axis === 'x' ? { x: cx + best, z: cz + fix } : { x: cx + fix, z: cz + best };
  }
  return null;
}

// ---------------------------------------------------------------- the street's walkers: they cross only on a zebra, and only when it is safe
// Round a junction: over the main road on its west zebra, along the far footpath and over the side street's zebra, back over the main road on the east
// zebra, and over the side street on the near side. At a signal they wait at the kerb for their road's red, with time enough to get across (redLeft,
// city.js), and every car waits for anyone on a zebra. One more walks in and out of the khau galli over its zebra, which has no signal: they wait for
// no car to be close, and the ones further off stop for them. Made in main.js (makeCrowd), with routes (characters.js routeThink)
let PUNE_WALKERS = [];
function puneWalkers(cx, cz) {
  const N = cz + 8.5, NK = cz + 9.6, S = cz + 23.5, SK = cz + 22.4, Mz0 = cz + PUNE_MZ;   // the footpaths' middle lines (where the side streets' zebras are), the kerbs, the road's middle
  // a point's hold: true while it is not yet safe to go to it. At a signal: until their road has been red for the junction's 2 s to clear, with time
  // enough left to get across (12.8 m of main road at a walk: 7.5 s; 6.8 m of side street: 4.5 s). Anywhere: while a car is still on the zebra
  const zebraAt = (x, z) => traffic.zebras.find((q) => x > q.x0 - .5 && x < q.x1 + .5 && z > q.z0 - .5 && z < q.z1 + .5);
  const window = (dir, need) => { const r = redLeft(dir, TRAFFIC_T); return r >= need && r <= 11.5; };
  const signal = (x, z, dir, need) => { const q = zebraAt(x, z); return () => !window(dir, need) || (q && carOn(q)); };
  const round = (J) => [
    { x: J - 5.6, z: NK }, { x: J - 5.6, z: SK, hold: signal(J - 5.4, Mz0, 'ew', 7.8) }, { x: J - 5.6, z: S }, { x: J - 3.4, z: S }, { x: J + 3.4, z: S, hold: signal(J, S, 'ns', 4.5) }, { x: J + 5.6, z: S },
    { x: J + 5.6, z: SK }, { x: J + 5.6, z: NK, hold: signal(J + 5.4, Mz0, 'ew', 7.8) }, { x: J + 5.6, z: N }, { x: J + 3.4, z: N }, { x: J - 3.4, z: N, hold: signal(J, N, 'ns', 4.5) }, { x: J - 5.6, z: N },
  ];
  const gx = cx + (PUNE_GALLI[0] + PUNE_GALLI[2]) / 2, gq = zebraAt(gx, Mz0);
  // no signal on the galli's crossing: wait for no car to be close (the further ones stop for whoever is on it) and none on it
  const close = () => traffic.lanes.some((L) => L.axis === 'x' && L.cars.some((c) => { const a = (gx - c.s) * L.d; return a > -5.5 && a < 9; })) || (gq && carOn(gq));
  // over on the zebra's east half (it is 4 m wide, gx ± 2): the vada pav cart stands on the footpath just west of it (PUNE_CARTS, its counter to x 107.7),
  // and a walker set at gx - .6 started inside the cart and never moved
  const ga = gx + .5, gb = gx + 1.5;
  const galli = [{ x: ga, z: cz + 8, pause: 3000 }, { x: ga, z: NK }, { x: ga, z: SK, hold: close }, { x: ga, z: cz + 26.5, pause: 4000 },
    { x: gb, z: cz + 26.5 }, { x: gb, z: SK }, { x: gb, z: NK, hold: close }, { x: gb, z: cz + 8, pause: 3000 }];
  const J1 = cx + PUNE_RX, J2 = cx + PUNE_RX2;
  Object.assign(NPC_TALK, {
    'priya.n': ['Always the zebra. The autos here do not believe in brakes.', 'Green man, then go. Not before.'],
    'vikram.s': ['Off to the bakery across the road. Waiting for the red, like a law-abiding citizen.', 'Fun fact: a model will happily make up a bus timetable. Check the real one.'],
    'farah_k': ['I cross here twice a day. Never once without looking both ways.', 'Tip: ask an AI where it got a number from. Then go check.'],
    'nikhil.d': ['The signal is long, but so is a hospital queue. I wait.', 'Heading to ABZ. The lift up is slower than this crossing.'],
    'leela.m': ['Misal at the khau galli, then back to work.', 'No signal on this crossing, so I wait till the road is clear.'],
  });
  return [
    { name: 'priya.n', look: 'aditya', pts: round(J1), at: 0 }, { name: 'vikram.s', look: 'sudhanshu', pts: round(J1), at: 6 },
    { name: 'farah_k', look: 'sudhanshu', pts: round(J2), at: 3 }, { name: 'nikhil.d', look: 'aditya', pts: round(J2), at: 9 },
    { name: 'leela.m', look: 'aditya', pts: galli, at: 0 },
  ].slice(0, DETAIL === 0 ? 3 : 5);   // Low graphics: three of them
}

let PUNE_TAXI = null;
