// TokenFall: Pune's streets and blocks round the main road, laid out after the real Balewadi–Baner stretch (squeezed: Crescent Bay and ABZ are
// ~1.6 km apart in life, 92 m here). A compact patch of city: the main road from just west of the Bakarwadi shop to the 135 street, and a block
// deep either side of it. Every street has a carriageway, kerbs, brick footpaths and a pale edging band, and they meet properly at every
// junction (the footpaths run to the crossing road's kerb, a zebra over each side). The whole patch is walkable; buildings and walls stop you,
// a compound wall runs round its edge and metro-works barricades close every road out. North-south streets cross the main road at x 14.5, 60
// and 135. Block by block (x east, z south, from the zone's centre):
//   north of the main road   Balewadi corner: an Irani café, the bakarwadi shop, shops and a housing society | Crescent Bay (crescent-bay.js) with
//                            a society behind it | Skyline Tower and a society | the fuel station, ABZ, a society and the Sunday mandai
//   south of the main road   Skyline Tower and the bakery (pune.js, swapped with the Wada) between shops | the Tech Park | shops, the khau galli and the
//                            peepal katta (pune.js)
//   all round                more city out to the fog, behind the compound wall
// Puneri patya (the city's famously blunt shop signs) are hung all over. PUNE_EGGS lists quiet corners kept for Easter eggs.
// Classic script: shares one global scope with the other js/game files; loaded after pune.js, called from buildPune.

const PUNE_XS = [14.5, 60, 135];             // the north-south streets (14.5 and 60 are PUNE_RX and PUNE_RX2, the two with traffic and signals)
const PUNE_SIDE = { road: 3, foot: 4.8, edge: 5.12 };   // a side street's half widths: carriageway, footpath, edging band's back
const PUNE_WALK_BOX = [-62, -30, 140.1, 50.5];          // where you can go: out to the compound wall, and east to the 135 street's far footpath
const PUNE_STREET_Z = [-90, 80];                        // the north-south streets run on this far into the haze (closed at the walk box)
// the lots: [z0, z1] inside the edging bands. Main road edging backs at z 6.84 (north) and 25.16 (south)
const PUNE_LOT_N = [PUNE_WALK_BOX[1], 6.68], PUNE_LOT_S = [25.32, PUNE_WALK_BOX[3]];
// quiet corners kept for Easter eggs (x, z, what is there): nothing is placed on them yet
const PUNE_EGGS = [
  [-31, -14, 'Balewadi Heights: the garden, behind the slide'],
  [8, -19, 'behind Crescent Bay: the strip by Crescent Heights\' wall'],
  [126, -22, 'the Sunday mandai, under the last tarp'],
  [-60.5, 48.5, 'the south-west corner, behind the shops'],
  [-10, 48.5, 'Shaniwar Wada: the garden\'s back corner (pune-heritage.js)'],
  [51, 48.5, 'behind the Tech Park'],
  [92, 49.5, 'the peepal katta, behind the tree'],
  [138.5, -28.5, 'the 135 street, by its north barricade'],
];
const PUNE_BARRICADES = [];   // [x, z, length, across x?] in world metres, filled by puneGrid
const PUNE_PATYA = [
  'Ring the bell ONCE. We are not deaf.',
  'No parking. Not even "just 2 minutes".',
  'Closed 1 to 4 pm. Do not ask why.',
  'Do not ask for change. We also do not have.',
  'Directions not given here. You have a phone.',
  'Free advice not available. Paid advice also not.',
  'AI questions answered only after chai.',
  'Spitting: Rs 500 fine. And we will judge you.',
  'Bargaining allowed. Winning not guaranteed.',
];

// a strip of the two-lane street surface (edge lines, dashed centre) along x or z, its painting the right way round
function puneRoadStrip(M, x, z, len, alongX) {
  const g = new THREE.PlaneGeometry(alongX ? len : 6, alongX ? 6 : len); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); if (alongX) uv.setXY(i, v, u * len / 9); else uv.setXY(i, u, v * len / 9); }
  const me = new THREE.Mesh(g, M.street); me.position.set(x, .021, z); me.receiveShadow = true; scene.add(me); return me;
}
// [a, b] with the given cuts taken out (each cut [p, q])
function puneRuns(a, b, cuts) {
  const out = []; let s = a;
  for (const [p, q] of cuts.filter(([p, q]) => q > a && p < b).sort((m, n) => m[0] - n[0])) { if (p > s + .05) out.push([s, Math.min(p, b)]); s = Math.max(s, q); }
  if (b > s + .05) out.push([s, b]);
  return out;
}

// ---------------------------------------------------------------- the street grid (the main road itself: puneGround)
function puneGrid(cx, cz, M) {
  const { road: R, foot: F, edge: E } = PUNE_SIDE, Mz = PUNE_MZ, W = PUNE_WALK_BOX;
  // ---- the north-south streets
  for (const sx of PUNE_XS) {
    const X = cx + sx;
    // the carriageway either side of the main road (its own surface covers the junction)
    for (const [a, b] of puneRuns(PUNE_STREET_Z[0], PUNE_STREET_Z[1], [[Mz - 6.1, Mz + 6.1]])) puneRoadStrip(M, X, cz + (a + b) / 2, b - a, false);
    for (const s of [-1, 1]) {
      // footpaths to the main road's kerb; kerbs and edging stop at its footpath's back, leaving the corner dropped for the zebra
      for (const [a, b] of puneRuns(PUNE_STREET_Z[0], PUNE_STREET_Z[1], [[Mz - 6.1, Mz + 6.1]])) plane(F - R, b - a, M.brick, X + s * (R + F) / 2, .025, cz + (a + b) / 2, 3);
      for (const [a, b] of puneRuns(PUNE_STREET_Z[0], PUNE_STREET_Z[1], [[Mz - 9.16, Mz + 9.16]])) {
        box(.22, .16, b - a, MAT.concrete, X + s * R, 0, cz + (a + b) / 2, { cast: false });
        box(.32, .045, b - a, MAT.concrete, X + s * (E - .16), 0, cz + (a + b) / 2, { cast: false });
      }
    }
    // over the main road at the junction without signals (the two signal junctions have theirs: puneGround), and over this street at both main-road footpaths
    if (sx !== PUNE_RX && sx !== PUNE_RX2) {
      plane(11.5, 2.4, puneZebra(), X - 5.4, .034, cz + Mz, 1).rotation.y = Math.PI / 2;
      traffic.zebras.push({ x0: X - 6.6, z0: cz + Mz - 5.75, x1: X - 4.2, z1: cz + Mz + 5.75 });
      for (const z of [Mz - 7.5, Mz + 7.5]) plane(5.5, 2.4, puneZebra(), X, .034, cz + z, 1);
    }
  }
  // ---- street lights along the side streets, inside the walls: at the kerb, the arm over the road, clear of the junction
  for (const sx of PUNE_XS) for (let z = W[1] + 4; z < W[3] - 2; z += 16) for (const s of [-1, 1]) {
    const zz = z + (s > 0 ? 8 : 0);
    if (zz < W[3] - 1 && Math.abs(zz - Mz) > 11 && !(sx === PUNE_RX && zz > -18 && zz < 8)) streetLight(cx + sx + s * (R + .45), cz + zz, -s, 0);
  }
  // barricades where the walkable city ends on each street: the blue-and-white metro-works kind every Punekar knows. Every road out is closed,
  // kerb to kerb (the main road at both ends too); the traffic turns round short of them (pune.js)
  const ends = [];
  for (const sx of PUNE_XS) for (const z of [W[1] - .4, W[3] + .4]) ends.push([sx, z, true]);
  ends.push([W[0] - .4, PUNE_MZ, false, 18.4], [W[2] + .4, PUNE_MZ, false, 18.4]);
  for (const [x, z, acrossX, len] of ends) { puneBarricade(cx + x, cz + z, len || 2 * E, acrossX); PUNE_BARRICADES.push([cx + x, cz + z, len || 2 * E, acrossX]); }   // the map draws them too (zone-maps.js)
  // the compound wall round the edge, between the roads: plaster with a coping, a little taller than a society's
  const wall = pOnce('edgeWall', () => vTint(TX.plaster, 1, 0xe8dcc4)), H = 2.4, T = .3;
  const runX = (z, cuts) => { for (const [a, b] of puneRuns(W[0] - T, W[2] + T, cuts)) { box(b - a, H, T, wall, cx + (a + b) / 2, 0, cz + z); box(b - a + .06, .12, T + .1, MAT.concrete, cx + (a + b) / 2, H, cz + z, { cast: false }); } };
  const runZ = (x, cuts) => { for (const [a, b] of puneRuns(W[1], W[3], cuts)) { box(T, H, b - a, wall, cx + x, 0, cz + (a + b) / 2); box(T + .1, .12, b - a + .06, MAT.concrete, cx + x, H, cz + (a + b) / 2, { cast: false }); } };
  const streets = PUNE_XS.map((sx) => [sx - E, sx + E]), road = [[Mz - 9.16, Mz + 9.16]];
  runX(W[1] - T / 2, streets); runX(W[3] + T / 2, streets);
  runZ(W[0] - T / 2, road); runZ(W[2] + T / 2, road);
}

function puneZebra() {
  return pOnce('zebra', () => new THREE.MeshStandardMaterial({ color: MAT.white.color, roughness: MAT.white.roughness, alphaTest: .5,
    map: canvasTex(32, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 16, 4); }, { keep: true }) }));
}
// a run of blue-and-white sheet barricades (the metro works' kind), across a street where the walkable city stops; you cannot pass
function puneBarricade(x, z, len, acrossX) {
  const sheet = pOnce('barricade', () => { const m = std(canvasTex(256, 96, (g) => {
    g.fillStyle = '#2f5fb0'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#f4f2ec'; g.fillRect(0, 30, 256, 36);
    g.fillStyle = '#2f5fb0'; g.font = `700 22px ${SIGN_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('METRO WORK IN PROGRESS', 128, 49);
  }), 0, { roughness: .8 }); m.map.wrapS = THREE.RepeatWrapping; return m; });
  const w = acrossX ? len : .12, d = acrossX ? .12 : len;
  // its feet: a run of striped concrete blocks (they read on the map, too: a yellow-and-black bar across the road)
  const feet = pOnce('barricadeFeet', () => std(canvasTex(8, 2, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1c1c20' : '#f2c418'; g.fillRect(i, 0, 1, 2); } }, { nearest: true }), 1));
  box(acrossX ? len : .9, .3, acrossX ? .9 : len, feet, x, 0, z, { cast: false });
  box(w, 1.9, d, sheet, x, .05, z);
  for (let t = -len / 2; t <= len / 2 + .01; t += len / Math.max(1, Math.round(len / 2.4))) box(.1, 2, .1, MAT.metal, acrossX ? x + t : x, 0, acrossX ? z : z + t, { cast: false });
  colBox(x - (acrossX ? w / 2 : .45) - .05, z - (acrossX ? .45 : d / 2) - .05, x + (acrossX ? w / 2 : .45) + .05, z + (acrossX ? .45 : d / 2) + .05);
}

// ---------------------------------------------------------------- a Puneri patya: a blunt little shop sign, black on yellow or white on red
function punePatya(x, y, z, ry, k) {
  const text = PUNE_PATYA[k % PUNE_PATYA.length], red = k % 3 === 1;
  signBoard(text, x, y, z, 2.1, .52, ry, { size: 13, bg: red ? '#a8322a' : '#f2d24a', color: red ? '#fff6e0' : '#2a1a12', w: 300, h: 74 });
  INTER.push({ x: x + Math.sin(ry) * 1.2, z: z + Math.cos(ry) * 1.2, r: 1.4, label: 'Puneri patya', verb: 'Read', act: () => talk('Puneri patya', [`"${text}"`, k % 2 ? 'A Pune shop sign: polite is optional, clear is not.' : 'Pune\'s shopkeepers write the rules down. Bluntly. It saves time for everyone.']) });
}

// ---------------------------------------------------------------- a housing society: compound wall and gate, a watchman, blocks, a garden
// lot [x0, z0, x1, z1] relative; o: { name, gate: 'n'|'s'|'e'|'w', gateAt (along that side, relative), blocks: [[x, front, w, d, h, facing]], garden: [x0, z0, x1, z1], patya }
function puneSociety(cx, cz, [x0, z0, x1, z1], o) {
  const X0 = cx + x0, Z0 = cz + z0, X1 = cx + x1, Z1 = cz + z1, wallH = 1.5, gw = 4.4;
  const wall = pOnce('socWall' + (o.tint || 0), () => vTint(TX.plaster, 1, [0xf2e6cc, 0xe8d8e8, 0xd8e8dc, 0xf0d8c4][o.tint || 0]));
  plane(x1 - x0, z1 - z0, MAT.flag, (X0 + X1) / 2, .016, (Z0 + Z1) / 2, 2.5);
  const g = o.gate, along = g === 'n' || g === 's', ga = o.gateAt;
  const sides = { n: [X0, Z0, X1, Z0], s: [X0, Z1, X1, Z1], w: [X0, Z0, X0, Z1], e: [X1, Z0, X1, Z1] };
  for (const k of ['n', 's', 'w', 'e']) {
    const [a0, b0, a1, b1] = sides[k], horiz = k === 'n' || k === 's', lo = horiz ? a0 : b0, hi = horiz ? a1 : b1;
    const cuts = k === g ? [[(horiz ? cx : cz) + ga - gw / 2, (horiz ? cx : cz) + ga + gw / 2]] : [];
    for (const [p, q] of puneRuns(lo, hi, cuts)) {
      if (horiz) { box(q - p, wallH, .22, wall, (p + q) / 2, 0, b0); box(q - p + .1, .1, .3, MAT.concrete, (p + q) / 2, wallH, b0, { cast: false }); colBox(p, b0 - .2, q, b0 + .2); }
      else { box(.22, wallH, q - p, wall, a0, 0, (p + q) / 2); box(.3, .1, q - p + .1, MAT.concrete, a0, wallH, (p + q) / 2, { cast: false }); colBox(a0 - .2, p, a0 + .2, q); }
    }
  }
  // the gate: two pillars, the name across the top, the watchman's cabin just inside
  const gx = along ? cx + ga : (g === 'w' ? X0 : X1), gz = along ? (g === 'n' ? Z0 : Z1) : cz + ga, out = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[g];
  const ry = Math.atan2(out[0], out[1]);
  for (const s of [-1, 1]) { const px = gx + (along ? s * (gw / 2 + .3) : 0), pz = gz + (along ? 0 : s * (gw / 2 + .3)); box(.6, 2.6, .6, wall, px, 0, pz); box(.7, .16, .7, MAT.concrete, px, 2.6, pz, { cast: false }); colBox(px - .3, pz - .3, px + .3, pz + .3); }
  box(along ? gw + 1.2 : .3, .7, along ? .3 : gw + 1.2, MAT.darkWood, gx, 2.75, gz, { cast: false });
  signBoard(o.name, gx + out[0] * .18, 3.1, gz + out[1] * .18, gw + .6, .55, ry, { size: 17, bg: '#24527a', color: '#fff3d0', w: 300, h: 44 });
  const cbx = gx - out[0] * 2.2 + (along ? gw / 2 + 1.6 : 0), cbz = gz - out[1] * 2.2 + (along ? 0 : gw / 2 + 1.6);
  box(1.6, 2.3, 1.6, MAT.white, cbx, 0, cbz); box(1.9, .12, 1.9, MAT.awning, cbx, 2.3, cbz, { cast: false }); box(1.1, .7, .04, MAT.glassLit, cbx + out[0] * .81, 1.1, cbz + out[1] * .81, { cast: false });
  colBox(cbx - .85, cbz - .85, cbx + .85, cbz + .85);
  INTER.push({ x: cbx + out[0] * 1.6, z: cbz + out[1] * 1.6, r: 1.5, label: 'Watchman', verb: 'Talk', act: () => talk('Watchman', o.watchman || ['"Which flat? Name? Whom to meet?" He writes it all in a big register.', 'The register has columns for name, flat, time in. And one for "purpose": somebody wrote "vibes".']) });
  if (o.patya !== undefined) punePatya(gx + out[0] * .14 + (along ? -(gw / 2 + 2.2) : 0), 1.0, gz + out[1] * .14 + (along ? 0 : -(gw / 2 + 2.2)), ry, o.patya);
  // the blocks
  for (const [x, front, w, d, h, facing] of o.blocks) puneBlock(cx + x, cz + front, w, d, h, { facing, shops: false });
  // the garden: lawn, a swing and a slide, a bench, two trees
  if (o.garden) {
    const [a, b, c, d] = o.garden, mx = cx + (a + c) / 2, mz = cz + (b + d) / 2;
    plane(c - a, d - b, MAT.darkGrass, mx, .02, mz, 2);
    for (const s of [-1, 1]) box(.1, 2.2, .1, MAT.metal, mx - 2.2 + s * .9, 0, mz - 1, { cast: false });
    box(2, .1, .1, MAT.metal, mx - 2.2, 2.2, mz - 1, { cast: false }); box(.6, .06, .3, MAT.wood, mx - 2.2, .55, mz - 1, { cast: false });
    for (const s of [-.25, .25]) box(.03, 1.6, .03, MAT.metal, mx - 2.2 + s, .6, mz - 1, { cast: false });
    colBox(mx - 3.3, mz - 1.3, mx - 1.1, mz - .7);
    const sl = box(.7, .08, 2.6, pOnce('slide', () => new THREE.MeshStandardMaterial({ color: 0xf2a03a, roughness: .6 })), mx + 2, .7, mz + .4); sl.rotation.x = .5;
    box(.7, 1.4, .5, MAT.metal, mx + 2, 0, mz - .9); colBox(mx + 1.6, mz - 1.2, mx + 2.4, mz + 1.6);
    bench(mx, mz + (d - b) / 2 - 1, Math.PI);
    for (const [tx, tz] of [[a + 1.2, b + 1.2], [c - 1.2, d - 1.2]]) tree(cx + tx, cz + tz, rr(.9, 1.2), [MAT.leafA, MAT.leafC, puneMaterials().tabebuia][rnd() * 3 | 0]);   // the flowering one a gulmohar (pune.js)
  }
  // scooters parked inside the gate
  for (let i = 0; i < 4; i++) { const t = (i - 1.5) * .9; bike(gx - out[0] * 3.6 + (along ? -gw / 2 - 2.8 + t * -1 : t), gz - out[1] * 3.6 + (along ? 0 : -gw / 2 - 2.8 - t), ry + Math.PI / 2); }
}

// ---------------------------------------------------------------- the corner of Balewadi: an Irani café and a sweets shop on the main road
function puneIraniCafe(cx, cz, x, front) {
  const X = cx + x, F = cz + front, W = 10, D = 9, H = 4.2;
  const wall = pOnce('irani', () => vTint(TX.plaster, 1, 0xf3ead2)), green = pOnce('iraniGreen', () => new THREE.MeshStandardMaterial({ color: 0x2f6a4a, roughness: .6 }));
  box(W, H, D, wall, X, 0, F - D / 2); box(W + .4, .4, D + .4, green, X, H, F - D / 2);
  for (let i = 0; i < 3; i++) { const dx = -3.2 + i * 3.2; box(1.8, 2.4, .08, i === 1 ? MAT.glassLit : MAT.glass, X + dx, .2, F + .02, { cast: false }); box(2.1, .5, .12, green, X + dx, 2.6, F + .04, { cast: false }); }
  signBoard('CAFE GOOD MORNING · Est. 1932', X, 3.5, F + .1, 6.2, .6, 0, { size: 18, bg: '#2f6a4a', color: '#fff3d0', w: 320, h: 44 });
  box(W, .08, 2.2, MAT.awning, X, 3.05, F + 1.1, { cast: false });
  for (const dx of [-3, 3]) { box(.7, .75, .7, MAT.darkWood, X + dx, 0, F + 1.6); for (const s of [-1, 1]) box(.4, .45, .4, MAT.darkWood, X + dx + s * .7, 0, F + 1.6, { cast: false }); colBox(X + dx - 1, F + 1.2, X + dx + 1, F + 2); }
  colBox(X - W / 2, F - D, X + W / 2, F);
  punePatya(X + W / 2 - 1.3, 1.6, F + .1, 0, 7);
  INTER.push({ x: X, z: F + 1.6, r: 1.8, label: 'Irani café', verb: 'Order', act: () => talk('Irani café', ['Bun maska and Irani chai, ₹60. The bun is soft, the butter is generous, the chai is very sweet.', 'The menu on the wall has 14 rules. Rule 6: "No discussing deployment on Friday."', 'A Pune classic since before anybody here was born. The chairs are older than the internet.']) });
}
function puneSweets(cx, cz, x, front) {
  const X = cx + x, F = cz + front, W = 9, D = 8;
  puneBlock(X, F, W, D, 13, { facing: 1, shops: false });
  box(W - .6, 2.4, .08, MAT.glassLit, X, .2, F + .05, { cast: false });
  signBoard('BAKARWADI · MITHAI · FARSAN', X, 2.95, F + .12, W - 1, .55, 0, { size: 16, bg: '#b8543c', color: '#fff3d0', w: 300, h: 44 });
  punePatya(X - W / 2 + 1.4, 1.5, F + .15, 0, 2);
  INTER.push({ x: X, z: F + 1.5, r: 1.8, label: 'Sweet shop', verb: 'Buy', act: () => talk('Sweet shop', ['Bakarwadi: crisp, spiced, a little sweet. Pune\'s famous snack, sold by the kilo.', '"Sample? No sample. Buy 250 grams and decide."']) });
}

// ---------------------------------------------------------------- the Sunday mandai: a vegetable market under tarps
function puneMandai(cx, cz, [x0, z0, x1, z1]) {
  const X0 = cx + x0, Z0 = cz + z0, X1 = cx + x1, Z1 = cz + z1;
  plane(x1 - x0, z1 - z0, MAT.dirt, (X0 + X1) / 2, .015, (Z0 + Z1) / 2, 2);
  const tarps = [0x2f7fb8, 0xd8a030, 0x3a8a5a, 0xc8503a].map((c, i) => pOnce('tarp' + i, () => new THREE.MeshStandardMaterial({ color: c, roughness: .9, side: THREE.DoubleSide })));
  const veg = [0xd83a2a, 0x3aa03a, 0xf2a030, 0x8a3a8a, 0xe8d8a0, 0x6ac040].map((c, i) => pOnce('veg' + i, () => new THREE.MeshStandardMaterial({ color: c, roughness: .7 })));
  let k = 0;
  for (let z = Z0 + 4; z < Z1 - 3; z += 7) for (let x = X0 + 4; x < X1 - 3; x += 7.5, k++) {
    box(3.4, .7, 1.6, MAT.wood, x, 0, z); colBox(x - 1.8, z - .9, x + 1.8, z + .9);
    for (const dx of [-1.6, 1.6]) for (const dz of [-1, 1]) box(.06, 2.3, .06, MAT.wood, x + dx, 0, z + dz, { cast: false });
    const t = box(3.8, .05, 2.6, tarps[k % 4], x, 2.3, z, { cast: false }); t.rotation.x = .12;
    for (let j = 0; j < 3; j++) { const pile = add(new THREE.Mesh(new THREE.SphereGeometry(.42, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), veg[(k + j) % veg.length])); pile.position.set(x - 1.05 + j * 1.05, .7, z); pile.scale.y = .7; }
  }
  signBoard('SUNDAY MANDAI', (X0 + X1) / 2, 2.9, Z1 - .3, 4, .6, 0, { size: 20, bg: '#3a8a5a', color: '#fff3d0', w: 220, h: 40 });
  for (const s of [-2.3, 2.3]) box(.12, 3.2, .12, MAT.wood, (X0 + X1) / 2 + s, 0, Z1 - .3, { cast: false });
  INTER.push({ x: (X0 + X1) / 2, z: Z1 - 1.4, r: 2, label: 'Sunday mandai', verb: 'Look', act: () => talk('Sunday mandai', ['Tomatoes, methi, bhindi, raw mangoes in season. Prices shouted, then argued, then agreed.', '"Kothimbir free with every kilo!" Coriander, the original free tier.']) });
  punePatya(X0 + 2.5, 1.6, Z1 - .3, 0, 8);
}

// ---------------------------------------------------------------- more city, out to the fog (outside the compound wall)
function puneOuterCity(cx, cz, M) {
  const W = PUNE_WALK_BOX, streets = [...PUNE_XS.map((sx) => [sx - 6, -1e9, sx + 6, 1e9]), [-1e9, PUNE_MZ - 9.5, 1e9, PUNE_MZ + 9.5]];
  const keep = [[W[0] - 2, W[1] - 2, W[2] + 2, W[3] + 2]];
  const hits = (r, x0, z0, x1, z1) => r[0] < x1 && r[2] > x0 && r[1] < z1 && r[3] > z0;
  for (let gx = W[0] - 70; gx < W[2] + 70; gx += 16) for (let gz = W[1] - 70; gz < W[3] + 70; gz += 16) {
    const w = rr(9, 13), d = rr(9, 13), x = gx + rr(0, 14 - w) + w / 2, z = gz + rr(0, 14 - d) + d / 2;
    if ([...streets, ...keep].some((r) => hits(r, x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z + d / 2 + 1))) continue;
    const far = Math.hypot(x - 40, z - 10), h = rr(14, 30) + Math.min(24, far / 7);
    puneFiller(cx + x, cz + z, w, d, h, M);
  }
}

// ---------------------------------------------------------------- the blocks this file builds (Shaniwar Wada has its own file)
function puneBlocks(cx, cz, M) {
  const [n0, n1] = PUNE_LOT_N, [s0, s1] = PUNE_LOT_S, E = PUNE_SIDE.edge, W = PUNE_WALK_BOX;
  // every lot gets the sandy stone underfoot first (Crescent Bay's own tiles), so no block is bare concrete; what stands on a lot lays its own ground over it.
  // Crescent Bay's plot (x -25.8..9.4, z -17.9..6.7) paves itself, so its lot goes round it
  { const xs = [W[0], ...PUNE_XS.map((sx) => [sx - E, sx + E]).flat()], lots = [];
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] > xs[i]) lots.push([xs[i], n0, xs[i + 1], n1], [xs[i], s0, xs[i + 1], s1]);
    for (const [a, b, c, d] of lots) for (const [p, q, r, t] of (a < -25.8 && c > 9 && b < 0 ? [[a, b, -25.8, d], [-25.8, b, c, -17.9]] : [[a, b, c, d]])) { const wada = p < 38 && r > 38 && q < -4 && t > -4;   // Shaniwar Wada's lot (since the swap, pune.js PUNE_SWAP): its forecourt's pale flagstones out to the street, no strip of brown tiles beside it
        plane(r - p, t - q, wada ? MAT.flag : cbStone(), cx + (p + r) / 2, .008, cz + (q + t) / 2, wada ? 2.5 : 2); } }
  // Balewadi corner (north, x -62..-26): the Irani café, the bakarwadi shop and a row of shops on the road; a society behind, its gate on the lane behind the shops
  puneIraniCafe(cx, cz, -55.5, n1 - 2.6);   // set back, so its pavement tables stand on its own forecourt, not the footpath
  puneSweets(cx, cz, -44, n1 - .2);
  puneBlock(cx - 32.5, cz + n1 - 4.2, 11, 9, 16, { facing: 1 });   // set 4 m back off the footpath: the street tree at x -27.5 (pune.js) stands in front of it, not inside it
  puneSociety(cx, cz, [-61.8, n0 + .2, -27, -12], { name: 'BALEWADI HEIGHTS CHS', gate: 's', gateAt: -45, tint: 0, patya: 0,
    blocks: [[-52, n0 + .6, 14, 8, 19, -1], [-36, n0 + .6, 12, 8, 22, -1]], garden: [-58, -21, -32, -16.4] });
  // behind Crescent Bay: a quiet society, its gate on the 14.5 street
  puneSociety(cx, cz, [-24.6, n0 + .2, 9, -18.2], { name: 'CRESCENT HEIGHTS', gate: 'e', gateAt: -23.15, tint: 1, patya: 1,
    blocks: [[-15, n0 + .6, 14, 8, 18, -1], [-1, n0 + .6, 6, 8, 15, -1]],
    watchman: ['"Calfus? Front side, on the main road. This is the back of it."', 'He has watched the Calfus lift go up and down for years. He has opinions about the lift.'] });
  // Shaniwar Wada's block (it stands where Skyline Tower did: pune.js PUNE_SWAP): a society behind its back wall (z -18.5), its garden gone to make room
  puneSociety(cx, cz, [19.9, n0 + .2, 54.6, -19], { name: 'SAI SHRADDHA APARTMENTS', gate: 'w', gateAt: -22, tint: 2, patya: 5,
    blocks: [[37, n0 + .6, 15, 8, 20, -1]] });
  // ABZ's block: a society off the 60 street, the Sunday mandai beside it, an office on the east corner
  puneSociety(cx, cz, [65.4, n0 + .2, 98, -18], { name: 'BANER GREENS CHS', gate: 'w', gateAt: -23, tint: 3, patya: 4,
    blocks: [[79, n0 + .6, 12, 8, 21, -1], [91.5, n0 + .6, 9, 8, 18, -1]] });
  puneMandai(cx, cz, [100, n0 + .4, 129.4, -16]);
  officeBlock(cx + 120, cz - 6, 16, 12, 20, { floors: 6, fins: 2.5, front: MAT.glassLit, side: MAT.cladding });
  ledSign(['BANER BUSINESS BAY'], '#d6ecff', cx + 120, 3.4, cz + .1, 4.6, .5);
  // south, either side of Skyline Tower (it stands on Shaniwar Wada's old lot: pune.js PUNE_SWAP): shop blocks on the road
  puneBlock(cx - 51.5, cz + s0 + .2, 18, 11, 18);
  puneBlock(cx + 1.2, cz + s0 + .2, 12, 11, 16);
  // south of the main road, x 65..130: shop blocks on the road, homes behind the galli (the galli and the katta: pune.js)
  puneBlock(cx + 72, cz + s0 + .2, 12.6, 11, 18);
  puneBlock(cx + 85.5, cz + s0 + .2, 12, 11, 22);
  puneBlock(cx + 98.6, cz + s0 + .2, 9.6, 11, 15);
  puneBlock(cx + 120.6, cz + s0 + .2, 15, 11, 20);
  puneBlock(cx + 99, cz + 38, 9.4, 11, 12, { shops: false }); puneBlock(cx + 116.5, cz + 38, 8, 11, 12, { shops: false });   // behind the galli's stalls
  puneBlock(cx + 125.6, cz + 38.5, 7, 11, 22, { shops: false });
  // patya on the galli's shops and the Wada corner
  punePatya(cx + 113.4, 1.6, cz + s0 + .15, Math.PI, 0);
  punePatya(cx + 66.2, 1.6, cz + s0 + .15, Math.PI, 1);
}
