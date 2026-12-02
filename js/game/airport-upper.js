// TokenFall: Pune Airport's 1st floor (zone "airport1"), the Sky Lounge level, 8 m above the apron, after the team's reference photos.
//   - the way up, on the ground floor's left (west) side: a pair of escalators climbing west over the hall's wall, and a glass lift against
//     that wall. Keep left: the up escalator is the south one (on your left at its foot), the down one the north. The escalators are real
//     ones: steps that move (level at both ends, bending into the slope), stainless skirts with a light line, glass balustrades, black
//     handrails looping round the newels. Walk onto one and you ride it; hold the way you are going to walk up (or down) it. The lift is one
//     car in one glass shaft: call it, its doors open, you step in, it rises with you, and the doors on its other side open onto a glazed
//     bridge into the 1st floor. Neither has a cover or a title card: the floor (the zone) changes quietly halfway.
//   - the hall: sky-high glass on two sides, the north wall raked outward like a modern pier, white tree columns, a living green wall;
//   - the Sky Lounge (west): cognac leather club chairs at the glass with brass lamps, a curved buffet with a stone top, marble café tables with
//     tub chairs, sofas round a marble table with a fruit stand, a glowing back bar, lattice screens; every armchair and sofa can be sat in,
//     and sitting frames the view (the north row over Gate 12's plane and the apron, the west row down the pier of parked jets);
//   - the gate (east): Gate 12 to Bengaluru (the flight lands at the Calfus Bengaluru office, as Gate 7's lands at the US one) with its
//     podium, pillar, boarding lane and the plane at the glass, gate seating, a duty-free kiosk.
// Outside, only seen from up here: Gate 12's plane and its jet bridge, and a pier to the west with three jets nosed in, tails toward you.
// The hall stands beside the ground floor's west wall (its east wall 4 m from it) so both floors look over the same apron; the floor is 8 m up.
// Every sign is the airport's one sign family (apSign, airport.js).
// Classic script: shares one global scope with the other js/game files; after airport.js, airport-apron.js and airport-assets.js (it uses their
// helpers: apSign, apPlane, apMat, apAsset), before build-areas.js, which calls buildAirportUpper.

const AP_UP = {
  H: 8,                       // the 1st floor's height above the apron
  X0: -4.6, X1: -20.3,        // the escalators' combs: the foot (in the ground hall's own x) and the top, just inside the 1st floor
  FLAT: 1.0, BEND: 1.5,       // the level run of steps at each end, and the bend from it into the slope
  LANE: { up: .85, down: -.75 },   // keep left: at the foot the up escalator is on your left, at the top the down one is on yours
  V: 1.3, IDLE: .55, WALK: 1.7,   // the steps' speed with someone on them, and with no one          // the steps' speed; walking on them (holding the way you go) adds this
  PITCH: .4, TREAD: .045,     // a step's depth; its tread's height over the line the steps run along
  SWITCH: -18,                // halfway across the gap between the halls (ground hall x): the zone changes here, with nothing on screen
  ride: null,                 // the escalator ride in progress: { dir, sign, lane, s, y, e }
  lift: null,                 // the lift (apLift)
  drive: null,                // a scripted step's input: the walk cycle plays while the code moves the hero
};
// the step line: its height over a horizontal run u (metres uphill from the foot comb), level for FLAT, bending over BEND, straight between;
// and the same by the distance s along the line (the steps' chain), from a table
const AP_ESC = (() => {
  const U = AP_UP.X0 - AP_UP.X1, F = AP_UP.FLAT, T = AP_UP.BEND, H = AP_UP.H, m = H / (U - 2 * F - T);
  const yAt = (u) => u <= F ? 0 : u >= U - F ? H : u < F + T ? m * (u - F) ** 2 / (2 * T) : u > U - F - T ? H - m * (U - F - u) ** 2 / (2 * T) : m * T / 2 + m * (u - F - T);
  const SA = [], UA = [], du = .005;
  for (let u = -2, s = -2, py = 0; u <= U + 2.0001; u += du) { const y = yAt(u); if (SA.length) s += Math.hypot(du, y - py); SA.push(s); UA.push(u); py = y; }
  const look = (A, B, v) => { let lo = 0, hi = A.length - 1; if (v <= A[0]) return B[0] + (v - A[0]); if (v >= A[hi]) return B[hi] + (v - A[hi]);
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (A[mid] <= v) lo = mid; else hi = mid; } return B[lo] + (B[hi] - B[lo]) * (v - A[lo]) / (A[hi] - A[lo]); };
  const uAt = (s) => look(SA, UA, s), sAt = (u) => look(UA, SA, u);
  return { U, m, yAt, uAt, sAt, S: sAt(U) };
})();
// the hero's height on an escalator's steps at ground-hall x (the ground hall's own coordinates): the line, no steps (for things beside it)
const apEscY = (xl) => AP_ESC.yAt(AP_UP.X0 - xl);

// a box (w across, h tall) from point a to point b (its length): the jet bridges
function apOrient(m, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0); return m;
}
function apBeam(w, h, mat, a, b, parent, cast = true) {
  const m = apOrient(new THREE.Mesh(boxGeo(w, h, a.distanceTo(b), 0), mat), a, b);
  m.castShadow = cast; m.receiveShadow = true; (parent || scene).add(m); return m;
}
// build everything fn adds to the scene one storey up: scene.add goes to a group standing h up while it runs, so the shared builders (box,
// portal, bigPlant, pointLight, the departures board) work unchanged with their y measured from the 1st floor's floor
function apLifted(h, fn) {
  const g = new THREE.Group(); g.position.y = h; scene.add(g);
  scene.add = function (...o) { return g.add(...o); };
  try { fn(g); } finally { delete scene.add; }
  return g;
}
// a lit canvas panel (the lounge's sign, the gate's door), as the ground floor's
function apLit(w, h, draw, glow = .6) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: .45 });
}
const apFont = (wt, px) => `${wt} ${px}px "Fredoka", "Baloo 2", "Trebuchet MS", sans-serif`;
// boxes [w, h, d, x, y, z] in one geometry; uv u runs across z (an escalator step's cleats run along it)
function apBoxes(list) {
  const pos = [], nor = [], uv = [];
  for (const [w, h, d, x, y, z] of list) {
    const b = new PlainBox(w, h, d).toNonIndexed(); b.translate(x, y, z); const p = b.attributes.position, n = b.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(p.getZ(i) + .5, .5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// a strip swept along the step line from run ua to ub: its cross-section a list of [z, dy] (across, in the ground hall's z, and up from the
// line). The skirts, the decking, the light line and the glass balustrades are all one of these, so they follow the bends exactly.
function apEscStrip(ua, ub, sec, mat, cast = false) {
  const a = AREAS.airport, n = Math.ceil((ub - ua) / .1), pos = [], idx = [], k = sec.length;
  for (let i = 0; i <= n; i++) { const u = ua + (ub - ua) * i / n, x = a.cx + AP_UP.X0 - u, y = AP_ESC.yAt(u); for (const [z, dy] of sec) pos.push(x, y + dy, a.cz + z); }
  for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const p = i * k + j, q = p + k; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
}
// a non-indexed geometry without its zero-area triangles. Earcut leaves some in an extrusion's caps where the outline runs straight (three
// points in a line), and their normals come out zero: once moved and projected, a sliver of one can still cover a pixel, which then shades
// NaN (normalize of a zero normal), and the bloom's blur spreads that one pixel into a black square: the "black patches" seen riding the escalator
function apNoSlivers(g) {
  const p = g.attributes.position, keep = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) { a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1).sub(a); c.fromBufferAttribute(p, t + 2).sub(a); if (b.cross(c).lengthSq() > 1e-10) keep.push(t); }
  if (keep.length * 3 === p.count) return g;
  for (const name in g.attributes) {
    const at = g.attributes[name], k = at.itemSize, arr = new at.array.constructor(keep.length * 3 * k);
    keep.forEach((t, i) => arr.set(at.array.subarray(t * k, (t + 3) * k), i * 3 * k)); g.setAttribute(name, new THREE.BufferAttribute(arr, k));
  }
  const groups = g.groups.slice(); g.clearGroups();   // the caps' and the sides' groups, each shortened by the triangles it lost
  for (const gr of groups) { const kept = keep.filter((t) => t >= gr.start && t < gr.start + gr.count).length * 3; if (kept) g.addGroup(keep.filter((t) => t < gr.start).length * 3, kept, gr.materialIndex); }
  return g;
}

// ================= the escalators: one pair, from the ground hall up over its west wall to the 1st floor (seen from both) =================
function apEscalators() {
  const a = AREAS.airport, AX = (v) => a.cx + v, AZ = (v) => a.cz + v, H = AP_UP.H, E = AP_ESC, P = AP_UP.PITCH;
  const steel = apMat('escSteel', 0xdfe3e8, { roughness: .3, metalness: .3, side: THREE.DoubleSide });   // (little metalness: with no reflections to show, a mirror metal renders near black)
  const clad = apMat('escClad', 0xc9ced4, { roughness: .38, metalness: .25 });
  const rubber = apMat('escRail', 0x17181a, { roughness: .5 });
  const comb = apMat('escComb', 0xf2b705, { roughness: .45 });
  const glow = apMat('escGlow', 0xdff2ff, { emissive: 0xcfeaff, emissiveIntensity: 1.3, roughness: .4, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: 0xe2f4ff, transparent: true, opacity: .2, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide });
  const ua = -1.0, ub = E.U + 1.0;   // the newels: a metre past each comb, over the landing
  // the truss, clad in brushed steel, under both: its top just under the steps, a metre deep, following the line (into the pit at the foot,
  // into the 1st floor's slab at the top)
  { const sh = new THREE.Shape(), n = 90, pt = (u, dy) => [-(AP_UP.X0 - u), E.yAt(u) + dy];   // shape x = -(ground-hall x), so the extrusion faces south
    for (let i = 0; i <= n; i++) { const u = ua + (ub - ua) * i / n, [x, y] = pt(u, -.3); i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const u = ua + (ub - ua) * i / n, [x, y] = pt(u, -1.25); sh.lineTo(x, y); }
    const g = apNoSlivers(new THREE.ExtrudeGeometry(sh, { depth: 3.2, bevelEnabled: false, curveSegments: 1 }).rotateY(Math.PI));   // x back to +x; the depth now runs to -z
    const t = new THREE.Mesh(g, clad); t.position.set(a.cx, 0, AZ(1.65)); t.castShadow = t.receiveShadow = true; scene.add(t); }
  for (const [dir, zc] of Object.entries(AP_UP.LANE)) {
    const out = dir === 'up' ? 1 : -1, edge = dir === 'up' ? 1.65 : -1.55;   // the outer side: south for the up one, north for the down one
    for (const s of [-1, 1]) {
      apEscStrip(ua, ub, [[zc + s * .52, -.3], [zc + s * .52, .14]], steel);                 // the skirt beside the steps
      apEscStrip(ua, ub, [[zc + s * .514, .095], [zc + s * .514, .125]], glow);               // its light line
      apEscStrip(ua, ub, [[zc + s * .62, .21], [zc + s * .62, 1.0]], glass);                  // the glass balustrade
      // the handrail: along the glass's top edge, looping down round each newel
      const pts = [], rr = .4, V3 = (u, y) => new THREE.Vector3(AX(AP_UP.X0 - u), y, AZ(zc + s * .62));
      for (let i = 0; i <= 10; i++) { const th = -Math.PI / 2 + Math.PI * i / 10; pts.push(V3(ua - rr * Math.cos(th), .62 + rr * Math.sin(th))); }
      for (let u = ua + .25; u < ub - .2; u += .25) pts.push(V3(u, E.yAt(u) + 1.02));
      for (let i = 0; i <= 10; i++) { const th = Math.PI / 2 - Math.PI * i / 10; pts.push(V3(ub + rr * Math.cos(th), H + .62 + rr * Math.sin(th))); }
      const hr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 260, .048, 8, false), rubber); hr.castShadow = true; scene.add(hr);
      // the newels' steel feet under the loops
      for (const [u0, y0] of [[ua, 0], [ub, H]]) box(.5, .22, .14, clad, AX(AP_UP.X0 - u0), y0, AZ(zc + s * .6));
    }
    apEscStrip(ua, ub, [[zc + out * .52, .14], [zc + out * .66, .21], [edge, .21], [edge, -.3]], clad);   // the outer decking, down to the truss
    // the landings: a grooved steel plate a step's width, the yellow comb where the steps slide under it, an entry light at each newel
    for (const [ux, y0, sgn] of [[0, 0, 1], [E.U, H, -1]]) {
      const x = AX(AP_UP.X0 - ux);
      box(1.25, .07, 1.06, apOnce('escPlateM', () => new THREE.MeshStandardMaterial({ color: 0xc4cad1, metalness: .7, roughness: .35, map: canvasTex(64, 64, (g) => { g.fillStyle = '#c8ced5'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8a9099'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 3); }, { keep: true }) })), x + sgn * .625, y0, AZ(zc), { cast: false });
      box(.08, .076, 1.0, comb, x + sgn * .02, y0, AZ(zc), { cast: false });
      const enter = (dir === 'up') === (sgn > 0);   // the up one is entered at its foot, the down one at its top
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), apOnce('escSig' + enter, () => apLit(64, 64, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 64, 64);
        g.fillStyle = enter ? '#3cff7a' : '#ff3b3b'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.fillStyle = '#111';
        if (enter) { g.beginPath(); g.moveTo(32, 12); g.lineTo(48, 34); g.lineTo(38, 34); g.lineTo(38, 52); g.lineTo(26, 52); g.lineTo(26, 34); g.lineTo(16, 34); g.closePath(); g.fill(); } else g.fillRect(14, 27, 36, 10); }, 1.2)));
      sig.position.set(AX(AP_UP.X0 - (sgn > 0 ? ua : ub)) + sgn * .26, y0 + .12, AZ(zc + out * .6)); sig.rotation.y = sgn * Math.PI / 2; scene.add(sig);
    }
  }
  apEscStrip(ua, ub, [[-.23, .14], [-.09, .21], [.19, .21], [.33, .14]], clad);   // the decking between the two
  // the steps: real ones, a tread with cleats and a yellow edge and a riser under its front, moving along the line (level at the ends, bending
  // into the slope); one instanced mesh for both escalators' steps, one for their yellow edges
  const cleats = canvasTex(192, 4, (g) => { g.fillStyle = '#2b2e33'; g.fillRect(0, 0, 192, 4); g.fillStyle = '#5a5f67'; for (let x = 0; x < 192; x += 4) g.fillRect(x, 0, 2, 4); }, { keep: true });
  const stepM = new THREE.MeshStandardMaterial({ map: cleats, metalness: .55, roughness: .42 });
  const bodyG = apBoxes([[P, .05, 1.0, -P / 2, -.025, 0], [.022, .25, 1.0, -.011, -.125, 0]]);
  const edgeG = apBoxes([[.045, .053, .98, -.0225, -.0245, 0], [P - .05, .053, .035, -P / 2 - .02, -.0245, -.4825], [P - .05, .053, .035, -P / 2 - .02, -.0245, .4825]]);
  const N = Math.ceil(E.S / P) + 3;   // from under the foot's plate to under the top's, at any phase: never out past either plate
  const body = new THREE.InstancedMesh(bodyG, stepM, N * 2), edges = new THREE.InstancedMesh(edgeG, comb, N * 2);
  for (const im of [body, edges]) { im.frustumCulled = false; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  body.castShadow = true;
  const grp = new THREE.Group(); grp.userData.dyn = true; grp.add(body, edges); scene.add(grp);
  const esc = AP_UP.esc = { up: { off: 0, sign: 1, lane: AP_UP.LANE.up, i0: 0 }, down: { off: 0, sign: -1, lane: AP_UP.LANE.down, i0: N } };
  const M = new THREE.Matrix4();
  // the tread under a point s of an escalator's line: the step whose front edge is the last one at or before s
  esc.treadY = (e, s) => { const k = Math.floor((s + 2 * P - e.off) / P), sf = -2 * P + e.off + k * P; return E.yAt(E.uAt(sf)) + AP_UP.TREAD; };
  esc.step = (dt) => {
    for (const e of [esc.up, esc.down]) {
      const want = AP_UP.ride && AP_UP.ride.e === e ? AP_UP.V : AP_UP.IDLE;   // speed on demand, as real ones do: slow while empty, up to speed once someone steps on
      e.v = (e.v ?? AP_UP.IDLE) + (want - (e.v ?? AP_UP.IDLE)) * Math.min(1, dt * 3);
      e.off = ((e.off + e.sign * e.v * dt) % P + P) % P;
      for (let k = 0; k < N; k++) {
        const s = -2 * P + e.off + k * P, u = E.uAt(s), dip = s < -P ? Math.min(1, (-P - s) / .25) : s > E.S ? Math.min(1, (s - E.S) / .25) : 0;   // a step sinks only once all of its tread is under a plate (at the foot the tread runs uphill of its front edge): one still showing past the comb never drops below the plate's lit edge
        M.makeTranslation(AX(AP_UP.X0 - u), E.yAt(u) + AP_UP.TREAD - dip * .09, AZ(e.lane)); body.setMatrixAt(e.i0 + k, M); edges.setMatrixAt(e.i0 + k, M);
      }
    }
    body.instanceMatrix.needsUpdate = edges.instanceMatrix.needsUpdate = true;
  };
  esc.step(0);
  // over the gap between the two halls, a glazed canopy on the escalators
  { const V = (x, y, z) => new THREE.Vector3(x, y, z), ya = apEscY(-15.9) + 3.05, yb = H + 3.25, roof = apMat('escRoof', 0xe9e4da, { roughness: .6 });
    apBeam(3.7, .18, roof, V(AX(-15.9), ya, AZ(.05)), V(AX(-20.3), yb, AZ(.05)));
    for (const s of [-1, 1]) apBeam(.04, 2.6, glass, V(AX(-15.9), ya - 1.4, AZ(.05 + s * 1.78)), V(AX(-20.2), yb - 1.4, AZ(.05 + s * 1.78)), null, false); }
  colBox(AX(-15.9), AZ(-1.55), AX(AP_UP.X0 - .05), AZ(1.65));   // the ground floor: you get on from the east end only
  // from the check-in side (north of them) the camera looks at you through the escalators: they turn see-through until you come round
  const fade = [steel, clad, rubber, comb, glow, stepM, apOnce('escPlateM', () => null)];
  let k = 1;
  anim.push(() => {
    const behind = zone === 'airport' && !AP_UP.ride && typeof hero !== 'undefined' && hero && hero.y < AZ(-1.75) && hero.x > AX(-21) && hero.x < AX(-3) && !TF.cameraHeld;
    const want = behind ? .22 : 1; if (Math.abs(want - k) < .002) return;
    k += (want - k) * .12;
    for (const m of fade) { m.transparent = k < .99; m.opacity = k; m.depthWrite = k > .95; }
  });
}

// ================= the lift: one glass car in one glass shaft against the ground hall's west wall =================
// On the ground floor its doors face east, into the hall (the passage between the escalators and the gate benches); on the 1st floor its
// doors on the other side, the west, open onto a glazed bridge across the gap into the 1st floor. Call it (E), it comes to your floor if it
// is not there, the doors open, you step in, they close, it carries you up (or down) in full view, and you step out at the other side.
const AP_LIFT = { x0: -15.84, x1: -13.74, z0: 2.0, z1: 3.9 };   // the shaft, in the ground hall's own coordinates
function apLift() {
  const a = AREAS.airport, AX = (v) => a.cx + v, AZ = (v) => a.cz + v, H = AP_UP.H, { x0, x1, z0, z1 } = AP_LIFT, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, top = H + 3.0;
  const steel = apMat('liftSteel', 0xd3d8de, { roughness: .3, metalness: .25 }), dark = apMat('liftDark', 0x2a2e36, { roughness: .4 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xd6f0ff, transparent: true, opacity: .16, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide });
  const pane = (w, h, d, x, y, z) => { const g = new THREE.Mesh(new PlainBox(w, h, d), glass); g.position.set(x, y + h / 2, z); scene.add(g); return g; };
  // the shaft: steel corner posts, glass all round, a steel band at each floor, the machine cap
  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) box(.12, top, .12, steel, AX(px), 0, AZ(pz));
  for (const z of [z0, z1]) pane(x1 - x0, top, .02, AX(cx), 0, AZ(z));
  pane(.02, top - 2.45, z1 - z0, AX(x1), 2.45, AZ(cz));                        // east: above the ground floor's doors
  pane(.02, H, z1 - z0, AX(x0), 0, AZ(cz)); pane(.02, top - H - 2.45, z1 - z0, AX(x0), H + 2.45, AZ(cz));   // west: below and above the 1st floor's doors
  for (const y of [2.4, H - .3, H + 2.4]) for (const z of [z0, z1]) box(x1 - x0, .12, .1, steel, AX(cx), y, AZ(z));
  box(x1 - x0 + .3, .35, z1 - z0 + .3, steel, AX(cx), top, AZ(cz));
  // the landing doors' frames: a steel surround on each open face
  for (const [fx, y] of [[x1, 0], [x0, H]]) { for (const s of [-1, 1]) box(.1, 2.4, .1, dark, AX(fx), y, AZ(cz + s * .55)); box(.1, .14, 1.2, dark, AX(fx), y + 2.33, AZ(cz)); }
  colBox(AX(x0 - .02), AZ(z0 - .02), AX(x1 + .02), AZ(z1 + .02));
  // the car (it moves): steel floor and roof, a warm light panel, glass sides north and south, a brass handrail; open east and west
  const car = new THREE.Group(); car.userData.dyn = true; car.position.set(AX(cx), 0, AZ(cz)); scene.add(car);
  const cw = x1 - x0 - .18, cd = z1 - z0 - .2, cb = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new PlainBox(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = m !== glass; car.add(b); return b; };
  cb(cw, .1, cd, steel, 0, -.1, 0); cb(cw, .12, cd, steel, 0, 2.42, 0);
  cb(cw - .5, .02, cd - .5, new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe2b0, emissiveIntensity: 1.1 }), 0, 2.4, 0);
  for (const s of [-1, 1]) { cb(cw, 2.4, .02, glass, 0, 0, s * cd / 2); for (const t of [-1, 1]) cb(.06, 2.42, .06, steel, t * cw / 2, 0, s * cd / 2); }
  cb(cw - .3, .04, .04, apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 }), 0, .92, -cd / 2 + .08);
  // the landing doors: two glass leaves on steel edges at each floor, sliding apart along the face
  const leafM = new THREE.MeshStandardMaterial({ color: 0xbfe2f4, transparent: true, opacity: .42, roughness: .08, metalness: .3, side: THREE.DoubleSide });
  const doors = [[x1, 0], [x0, H]].map(([fx, y]) => [-1, 1].map((s) => {
    const g = new THREE.Group(); g.userData.dyn = true; g.position.set(AX(fx), y, AZ(cz)); scene.add(g);
    const leaf = new THREE.Mesh(new PlainBox(.03, 2.24, .5), leafM); leaf.position.y = 1.12; g.add(leaf);
    for (const e of [-.24, .24]) { const st = new THREE.Mesh(new PlainBox(.05, 2.24, .03), steel); st.position.set(0, 1.12, e); g.add(st); }
    g.userData.s = s; return g;
  }));
  const setDoor = (i, k) => { for (const g of doors[i]) g.position.z = AZ(cz + g.userData.s * (.25 + .5 * k)); };
  setDoor(0, 0); setDoor(1, 0);
  // the floor shown over each door, lit, and the arrow while it moves
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const ig = cv.getContext('2d'), itex = new THREE.CanvasTexture(cv);
  const ind = new THREE.MeshStandardMaterial({ map: itex, emissive: 0xffffff, emissiveMap: itex, emissiveIntensity: 1, roughness: .4 });
  const drawInd = (floor, dir) => { ig.fillStyle = '#0c0e12'; ig.fillRect(0, 0, 128, 64); ig.fillStyle = '#ffb020'; ig.font = apSignFont(46); ig.textAlign = 'center'; ig.textBaseline = 'middle'; ig.fillText(floor, 44, 35);
    if (dir) { ig.beginPath(); const y = 32, k = dir > 0 ? -1 : 1; ig.moveTo(96, y + k * 14); ig.lineTo(110, y - k * 8); ig.lineTo(82, y - k * 8); ig.closePath(); ig.fill(); } itex.needsUpdate = true; };
  drawInd('G', 0);
  for (const [fx, y, f] of [[x1, 0, 1], [x0, H, -1]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.42, .21), ind); p.position.set(AX(fx) + f * .07, y + 2.68, AZ(cz)); p.rotation.y = f * Math.PI / 2; scene.add(p); }
  // the sign on the face you see from the hall, and the call buttons
  apSign([['lift', 'Lift']], AX(cx), 3.05, AZ(z1) + .05, 0, { h: .38 });
  for (const [fx, y, f] of [[x1, 0, 1], [x0, H, -1]]) { box(.04, .26, .12, steel, AX(fx) + f * .07, y + 1.0, AZ(cz - .72), { cast: false }); box(.02, .08, .06, apMat('callBtn', 0x9fffb0, { emissive: 0x4cff7a, emissiveIntensity: 1.2 }), AX(fx) + f * .1, y + 1.1, AZ(cz - .72), { cast: false }); }
  // the glazed bridge at the 1st floor, from the west doors across the gap into the hall
  const bx0 = -20.2, slab = apMat('bridgeSlab', 0xdcd6cc, { roughness: .6 });
  box(x0 - bx0, .3, z1 - z0 - .1, slab, AX((bx0 + x0) / 2), H - .3, AZ(cz)); plane(x0 - bx0, z1 - z0 - .3, apMat('bridgeFloor', 0xeee8de, { roughness: .3 }), AX((bx0 + x0) / 2), H + .012, AZ(cz));
  for (const z of [z0 + .05, z1 - .05]) { pane(x0 - bx0, 2.45, .02, AX((bx0 + x0) / 2), H, AZ(z)); box(x0 - bx0, .08, .08, steel, AX((bx0 + x0) / 2), H + 2.45, AZ(z)); box(x0 - bx0, .1, .1, steel, AX((bx0 + x0) / 2), H, AZ(z), { cast: false }); }
  box(x0 - bx0 + .1, .12, z1 - z0, apMat('escRoof', 0xe9e4da, { roughness: .6 }), AX((bx0 + x0) / 2), H + 2.6, AZ(cz));
  for (const z of [z0, z1 - .12]) colBox(AX(bx0), AZ(z), AX(x0), AZ(z + .12));
  FLOORS.push([AX(bx0), AZ(z0), AX(x0), AZ(z1), H]); WALK.push([AX(-20.7), AZ(z0 + .15), AX(-15.5), AZ(z1 - .15)]);
  // the ground hall's west wall stands where the bridge meets the shaft: its collider gives way there (the shaft's own one covers that
  // stretch on the ground floor, so nothing changes down there)
  { const w = COL.findIndex((c) => c.x0 !== undefined && Math.abs(c.x0 - (AX(-16) - .2)) < 1e-6 && Math.abs(c.x1 - (AX(-16) + .2)) < 1e-6 && c.z1 - c.z0 > 15);
    if (w >= 0) { const c = COL[w]; COL.splice(w, 1, { x0: c.x0, z0: c.z0, x1: c.x1, z1: AZ(z0) }, { x0: c.x0, z0: AZ(z1), x1: c.x1, z1: c.z1 }); } }
  const L = AP_UP.lift = { y: 0, k: [0, 0], carry: false, busy: false, cx: AX(cx), cz: AZ(cz), x0: AX(x0), x1: AX(x1), car, setDoor, drawInd };
  L.place = () => { car.position.y = L.y; setDoor(0, L.k[0]); setDoor(1, L.k[1]); };
  return L;
}

// ================= the 1st floor's furniture =================
function apClubChair(x, z, ry) {   // a cognac leather club armchair on brass feet; faces -z, turned by ry
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const L = apMat('clubLeather', 0x9a5a2c, { roughness: .5 }), Ld = apMat('clubLeatherDk', 0x74401f, { roughness: .55 }), brass = apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 });
  const b = (w, h, d, m, px, py, pz) => { const k = new THREE.Mesh(boxGeo(w, h, d, 0), m); k.position.set(px, py + h / 2, pz); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
  for (const sx of [-.34, .34]) for (const sz of [-.3, .3]) { const leg = new THREE.Mesh(apOnce('clubLeg', () => new THREE.CylinderGeometry(.03, .022, .12, 8)), brass); leg.position.set(sx, .06, sz); g.add(leg); }
  b(.86, .2, .8, Ld, 0, .12, 0); b(.62, .17, .6, L, 0, .32, -.05); b(.86, .55, .2, L, 0, .3, .31);
  for (const s of [-1, 1]) b(.15, .42, .8, L, s * .355, .3, 0);
  return g;
}
function apTubChair(x, z, ry) {   // a grey fabric tub chair on thin black legs (the café tables); faces -z, turned by ry
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const fab = apMat('tubFabric', 0xb9b1a6, { roughness: .9 }), blk = apMat('tubLeg', 0x24262a, { roughness: .5 });
  const seat = new THREE.Mesh(apOnce('tubSeat', () => new THREE.CylinderGeometry(.29, .27, .13, 20)), fab); seat.position.y = .43; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(apOnce('tubBack', () => new THREE.CylinderGeometry(.32, .3, .36, 20, 1, true, -Math.PI * .55, Math.PI * 1.1)), fab); back.material.side = THREE.DoubleSide; back.position.y = .66; back.castShadow = true; g.add(back);
  for (const [lx, lz] of [[.18, .18], [-.18, .18], [.18, -.18], [-.18, -.18]]) { const l = new THREE.Mesh(apOnce('tubLegG', () => new THREE.CylinderGeometry(.018, .014, .38, 6)), blk); l.position.set(lx, .19, lz); g.add(l); }
  return g;
}
function apMarbleMat() {
  return apOnce('marbleTop', () => new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g) => {
    g.fillStyle = '#f4f1ec'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(${120 + i * 3},${116 + i * 3},${112 + i * 3},${.12 + (i % 3) * .06})`; g.lineWidth = .6 + (i % 4) * .5; g.beginPath(); let x = (i * 53) % 256, y = 0; g.moveTo(x, y); while (y < 256) { x += Math.sin(y * .05 + i) * 9; y += 12; g.lineTo(x, y); } g.stroke(); }
  }, { keep: true }), roughness: .18, metalness: .05 }));
}
function apCafeTable(x, z, chairs) {   // a round marble table on a brass pedestal, tub chairs round it
  const brass = apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 });
  const top = new THREE.Mesh(apOnce('cafeTop', () => new THREE.CylinderGeometry(.5, .5, .05, 28)), apMarbleMat()); top.position.set(x, .74, z); top.castShadow = top.receiveShadow = true; scene.add(top);
  box(.09, .72, .09, brass, x, 0, z); const base = new THREE.Mesh(apOnce('cafeBase', () => new THREE.CylinderGeometry(.28, .3, .04, 20)), brass); base.position.set(x, .02, z); scene.add(base);
  const cup = new THREE.Mesh(apOnce('cup', () => new THREE.CylinderGeometry(.05, .04, .08, 12)), apMat('cupWhite', 0xffffff, { roughness: .3 })); cup.position.set(x + .15, .81, z - .08); scene.add(cup);
  chairs.forEach((ang) => apTubChair(x + Math.sin(ang) * .82, z + Math.cos(ang) * .82, ang));   // each faces the table
  colCirc(x, z, 1.05);
}
function apTableLamp(x, y, z) {   // brass stem, a warm glowing shade
  const brass = apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 });
  box(.04, .3, .04, brass, x, y, z, { cast: false });
  const sh = new THREE.Mesh(apOnce('lampShade', () => new THREE.CylinderGeometry(.11, .14, .18, 18)), apMat('lampGlow', 0xffe4b0, { emissive: 0xffb860, emissiveIntensity: 1.3, roughness: .8 })); sh.position.set(x, y + .36, z); scene.add(sh);
}
function apFloorLamp(x, z) {   // a tall brass pole with an amber glass shade, as by the lounge chairs in the photos
  const brass = apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 });
  box(.05, 1.6, .05, brass, x, 0, z, { cast: false }); const base = new THREE.Mesh(apOnce('flBase', () => new THREE.CylinderGeometry(.18, .2, .04, 18)), brass); base.position.set(x, .02, z); scene.add(base);
  const sh = new THREE.Mesh(apOnce('flShade', () => new THREE.CylinderGeometry(.2, .3, .32, 20, 1, true)), apMat('flShadeM', 0xffc870, { emissive: 0xffa040, emissiveIntensity: 1.1, roughness: .4, side: THREE.DoubleSide })); sh.position.set(x, 1.62, z); scene.add(sh);
  colCirc(x, z, .25);
}
// a single row of gate seats facing the glass (-z), as in the photos: taupe upholstery on a chrome frame, an armrest between each pair
function apGateRow(x0, x1, zc) {
  const up = apMat('gateTaupe', 0x9c8478, { roughness: .8 }), upDk = apMat('gateTaupeDk', 0x7c665c, { roughness: .85 }), chrome = apMat('alu', 0xc4cad2, { roughness: .3, metalness: .6 });
  const n = Math.max(2, Math.round((x1 - x0) / .62)), step = (x1 - x0) / n;
  box(x1 - x0, .08, .14, chrome, (x0 + x1) / 2, .28, zc + .05);
  for (let i = 0; i < n; i++) {
    const x = x0 + step * (i + .5);
    box(step - .06, .11, .5, up, x, .36, zc); box(step - .06, .04, .46, upDk, x, .33, zc, { cast: false });
    const b = box(step - .06, .56, .09, up, x, .4, zc + .27); b.rotation.x = .16;
    if (i % 2 === 0) { box(.05, .05, .44, chrome, x0 + step * i + .02, .66, zc - .02); box(.04, .22, .04, chrome, x0 + step * i + .02, .44, zc - .2, { cast: false }); }
  }
  for (const xl of [x0 + .15, (x0 + x1) / 2, x1 - .15]) { box(.07, .28, .07, chrome, xl, 0, zc + .05, { cast: false }); box(.06, .03, .5, chrome, xl, 0, zc + .05, { cast: false }); }
  colBox(x0 - .1, zc - .36, x1 + .1, zc + .42);
}
// tree columns: white round columns with struts branching up to the roof, like the photo of the gate hall
function apTreeColumn(x, z) {
  const white = apMat('treeCol', 0xf3f1ec, { roughness: .45 });
  const c = new THREE.Mesh(apOnce('treeColG', () => new THREE.CylinderGeometry(.42, .46, 4.6, 28)), white); c.position.set(x, 2.3, z); c.castShadow = c.receiveShadow = true; scene.add(c);
  const ring = new THREE.Mesh(apOnce('treeRing', () => new THREE.CylinderGeometry(.5, .44, .3, 28)), white); ring.position.set(x, 4.6, z); scene.add(ring);
  for (let i = 0; i < 6; i++) {
    const ang = i / 6 * Math.PI * 2 + .3, r = 2.4;
    const strut = new THREE.Mesh(apOnce('treeStrut', () => new THREE.CylinderGeometry(.07, .09, 1, 10).translate(0, .5, 0)), white);
    const a = new THREE.Vector3(x, 4.65, z), b = new THREE.Vector3(x + Math.cos(ang) * r, 8.2, z + Math.sin(ang) * r * .7);
    strut.position.copy(a); strut.scale.y = a.distanceTo(b); strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); strut.castShadow = true; scene.add(strut);
  }
  const f = new THREE.Mesh(apOnce('treeFoot', () => new THREE.CylinderGeometry(.5, .5, .2, 28)), apMat('alu', 0xc4cad2, { roughness: .3, metalness: .6 })); f.position.set(x, .1, z); scene.add(f);
  colCirc(x, z, .55);
}

// the curved buffet (the photos' lounge): a walnut-slatted counter swinging round in an arc, a pale stone top, a warm light under its foot,
// a glass sneeze guard on brass posts, and the spread on it: fruit, pastries, idli, jalebi, cupcakes. Its back bar of glowing shelves behind.
function apBuffet(cx, cz, R) {
  const r = R - .62, th0 = -.25, th1 = Math.PI + .25;   // the arc's open side faces south, to the back bar
  const sector = (ro, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, th0, th1, false); s.absarc(0, 0, ri, th1, th0, true); return s; };
  const slab = (ro, ri, h, m, y) => { const g = new THREE.ExtrudeGeometry(sector(ro, ri), { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2); const k = new THREE.Mesh(g, m); k.position.set(cx, y, cz); k.castShadow = k.receiveShadow = true; scene.add(k); return k; };
  const walnut = apMat('walnut', 0x6a4428, { roughness: .6 }), slatM = apMat('slat', 0x8a5a34, { roughness: .55 }), stone = apMat('buffetStone', 0xd9d2c6, { roughness: .3 });
  slab(R, r, .92, walnut, 0); slab(R + .1, r - .04, .06, stone, .92);
  slab(R + .02, R - .02, .05, new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb050, emissiveIntensity: 1.6 }), .02);   // the glow at its foot
  for (let i = 0; i <= 36; i++) { const a = th0 + (th1 - th0) * i / 36, x = cx + Math.cos(a) * (R + .03), z = cz - Math.sin(a) * (R + .03); box(.05, .8, .05, slatM, x, .08, z, { cast: false }); }
  const guard = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: .25, roughness: .05, depthWrite: false, side: THREE.DoubleSide });
  { const g = new THREE.Mesh(new THREE.CylinderGeometry(R - .2, R - .2, .3, 40, 1, true, Math.PI / 2 + th0, th1 - th0), guard); g.position.set(cx, 1.32, cz); scene.add(g); }   // a cylinder's angle t sits at (sin t, cos t): the arc's angle a at (cos a, -sin a) is t = a + 90°
  const brass = apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 });
  for (let i = 0; i <= 4; i++) { const a = th0 + (th1 - th0) * i / 4; box(.03, .5, .03, brass, cx + Math.cos(a) * (R - .2), .97, cz - Math.sin(a) * (R - .2), { cast: false }); }
  // the spread: a platter every few degrees, each with something on it
  const plateM = apMat('plate', 0xfbfbf8, { roughness: .25 });
  const food = [[0xf28a1e, 'ball'], [0xd83a2a, 'ball'], [0xe8b860, 'roll'], [0xf6f0e2, 'idli'], [0xf2a21a, 'ring'], [0x8bc34a, 'ball'], [0xf0c048, 'roll'], [0xe87aa0, 'cake'], [0xc85a2a, 'ball']];
  for (let i = 0; i < food.length; i++) {
    const a = th0 + .15 + (th1 - th0 - .3) * i / (food.length - 1), px = cx + Math.cos(a) * (R - .42), pz = cz - Math.sin(a) * (R - .42);
    const p = new THREE.Mesh(apOnce('platter', () => new THREE.CylinderGeometry(.2, .17, .03, 20)), plateM); p.position.set(px, .99, pz); scene.add(p);
    const [col, kind] = food[i], m = apMat('food' + col, col, { roughness: .6 });
    for (let k = 0; k < 5; k++) {
      const ox = Math.cos(k * 1.3) * .1 * (k ? 1 : 0), oz = Math.sin(k * 1.3) * .1 * (k ? 1 : 0);
      const geo = kind === 'ball' ? apOnce('fBall', () => new THREE.SphereGeometry(.045, 10, 8)) : kind === 'roll' ? apOnce('fRoll', () => new THREE.CylinderGeometry(.035, .035, .1, 8).rotateZ(Math.PI / 2))
        : kind === 'idli' ? apOnce('fIdli', () => new THREE.SphereGeometry(.05, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .6, 1)) : kind === 'ring' ? apOnce('fRing', () => new THREE.TorusGeometry(.04, .016, 6, 12).rotateX(Math.PI / 2)) : apOnce('fCake', () => new THREE.CylinderGeometry(.035, .03, .05, 10));
      const f = new THREE.Mesh(geo, m); f.position.set(px + ox, 1.04, pz + oz); scene.add(f);
      if (kind === 'cake') { const top = new THREE.Mesh(apOnce('fIcing', () => new THREE.SphereGeometry(.036, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), apMat('icing', 0xfff0f4)); top.position.set(px + ox, 1.065, pz + oz); scene.add(top); }
    }
  }
  colCirc(cx, cz, R + .12);
}
// the back bar: walnut shelves lit from inside with vases and jars, a counter with the coffee machine and the chai urn
function apBackBar(x, z, w) {
  const walnut = apMat('walnut', 0x6a4428, { roughness: .6 }), glow = new THREE.MeshStandardMaterial({ color: 0xffe6c0, emissive: 0xffc070, emissiveIntensity: .9 });
  // kept low (1.9 m): the camera looks into the lounge from the south, over it
  box(w, 1.0, .6, walnut, x, 0, z); box(w + .06, .05, .64, apMat('buffetStone', 0xd9d2c6, { roughness: .3 }), x, 1.0, z);
  box(w, 1.9, .12, walnut, x, 0, z + .42);
  for (const y of [1.45, 1.85]) { box(w - .2, .04, .34, walnut, x, y, z + .24); box(w - .24, .02, .02, glow, x, y - .03, z + .08, { cast: false }); }
  for (let i = 0; i < 5; i++) box(.05, .85, .34, walnut, x - w / 2 + .1 + i * (w - .2) / 4, 1.05, z + .24, { cast: false });
  const vase = [0xf2ece2, 0x3a6a8a, 0xc87a4a, 0xe8d8b0, 0x6a8a5a];
  for (let i = 0; i < 10; i++) {   // five on each of the two lower shelves
    const vh = .22 + (i % 2) * .12, k = new THREE.Mesh(apOnce('vase' + (i % 3) + (i % 2), () => new THREE.CylinderGeometry(.06 + (i % 3) * .03, .09, vh, 14)), apMat('vase' + vase[i % 5], vase[i % 5], { roughness: .3 }));
    k.position.set(x - w / 2 + .5 + (i % 5) * (w - 1) / 4 + (i < 5 ? 0 : .25), (i < 5 ? 1.05 : 1.47) + vh / 2, z + (i < 5 ? .05 : .22)); scene.add(k);
  }
  box(.55, .55, .4, apMat('liftSteel', 0xd3d8de, { roughness: .3, metalness: .25 }), x - w / 2 + .6, 1.02, z + .02);   // the coffee machine
  const urn = new THREE.Mesh(apOnce('urn', () => new THREE.CylinderGeometry(.2, .22, .5, 18)), apMat('copper', 0xb8743a, { roughness: .3, metalness: .6 })); urn.position.set(x + w / 2 - .6, 1.3, z + .02); scene.add(urn);
  colBox(x - w / 2 - .05, z - .35, x + w / 2 + .05, z + .5);
}
function apLattice(x, z, ry) {   // a carved bronze lattice screen in a stone frame (the lounge's dividers)
  const t = apOnce('latticeTex', () => canvasTex(256, 512, (g) => {
    g.clearRect(0, 0, 256, 512); g.strokeStyle = '#b08a52'; g.lineWidth = 9;
    for (let y = -32; y < 544; y += 64) for (let x = -32; x < 288; x += 64) { g.beginPath(); g.arc(x, y, 32, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 32, y + 32, 32, 0, 7); g.stroke(); }
  }, { keep: true }));
  const m = apOnce('latticeM', () => new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .4, metalness: .4 }));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), m); p.position.set(x, 1.4, z); p.rotation.y = ry; p.castShadow = true; scene.add(p);
  const fr = apMat('latticeFrame', 0xe2d8c6, { roughness: .6 }), c = Math.cos(ry), s = Math.sin(ry);
  for (const k of [-1, 1]) box(.12, 2.8, .12, fr, x + c * k * .61, 0, z - s * k * .61);
  const top = box(1.34, .12, .14, fr, x, 2.68, z); top.rotation.y = ry; const bot = box(1.34, .2, .14, fr, x, 0, z, { cast: false }); bot.rotation.y = ry;
}

// ================= Gate 12, for Bengaluru =================
function apGate12(X, Z) {
  const navy = new THREE.MeshStandardMaterial({ color: 0x2b48b4, roughness: .45 }), top = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: .4 });
  const chrome = apMat('chromeSt', 0xdde2e8, { roughness: .22, metalness: .55 }), black = apMat('screenBlk', 0x1a1c20, { roughness: .5 });
  const flight = apFlightScreen('12', 'Bengaluru');   // the gate's screens: the gate, the city, BOARDING (apSign's look)
  const gx = 9.4, gz = -6.6;
  // warm gate carpet under the lane and the podium
  const carpet = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, W) => { g.fillStyle = '#b98a5a'; g.fillRect(0, 0, W, W); for (let i = 0; i < 9000; i++) { g.fillStyle = ['#a87a4a', '#c89a68', '#9a6c40', '#d4a878'][i % 4]; g.fillRect(Math.random() * W, Math.random() * W, 2, 2); } }, { keep: true }), roughness: 1 });
  carpet.map.repeat.set(4, 3); { const cp = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 7.4), carpet); cp.rotation.x = -Math.PI / 2; cp.position.set(X(gx - .6), .018, Z(-5.9)); cp.receiveShadow = true; scene.add(cp); }
  // the podium, the agent's screens and the pass scanner
  const dx = gx - 2.5, dz = gz + 1.2;
  box(.9, 1.0, 2.6, navy, X(dx), 0, Z(dz)); box(1.0, .06, 2.7, top, X(dx), 1.0, Z(dz)); box(.3, .25, 2.7, navy, X(dx + .4), 1.0, Z(dz)); box(.36, .05, 2.76, top, X(dx + .4), 1.25, Z(dz));
  for (const oz of [-.55, .55]) { box(.06, .32, .5, black, X(dx - .1), 1.06, Z(dz + oz)); const s = new THREE.Mesh(new THREE.PlaneGeometry(.44, .28), apLit(128, 96, flight, .7)); s.position.set(X(dx - .135), 1.24, Z(dz + oz)); s.rotation.y = -Math.PI / 2; scene.add(s); }
  box(.22, .1, .3, black, X(dx + .4), 1.3, Z(dz + 1.0)); box(.18, .02, .2, new THREE.MeshStandardMaterial({ color: 0x40ff80, emissive: 0x30ff70, emissiveIntensity: 1 }), X(dx + .4), 1.4, Z(dz + 1.0), { cast: false });
  colBox(X(dx - .5), Z(dz - 1.4), X(dx + .6), Z(dz + 1.4));
  INTER.push({ x: X(dx + 1.2), z: Z(dz), y: AP_UP.H + PROMPT_Y, r: 1.3, label: 'Gate 12', verb: 'Ask', act: () => talk('Gate 12', ['"TF 312 to Bengaluru, boarding now. Step through the gate when you\'re ready."', '"An hour and a half to Kempegowda, then a short drive to the Calfus office. Filter coffee is waiting."']) });
  // the gate pillar with a big 12 on both faces and a flight screen
  const px = dx, pz = dz + 2.1;
  box(.8, 4.4, .8, navy, X(px), 0, Z(pz)); colBox(X(px - .5), Z(pz - .5), X(px + .5), Z(pz + .5));
  const num = apLit(160, 160, (g, W, Hh) => { g.fillStyle = '#2b48b4'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#fff'; g.font = apFont(700, 116); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('12', W / 2, Hh / 2 + 6); }, .5);
  const tv = apLit(256, 160, flight, .8);
  for (const [ry, oz] of [[0, .41], [Math.PI, -.41]]) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(.76, .76), num); n.position.set(X(px), 3.9, Z(pz + oz)); n.rotation.y = ry; scene.add(n);
    box(.74, .5, .05, black, X(px), 2.55, Z(pz + oz * 1.06), { cast: false });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(.68, .42), tv); s.position.set(X(px), 2.8, Z(pz + oz * 1.15)); s.rotation.y = ry; scene.add(s);
  }
  // the boarding lane: chrome posts and blue belts from the hall to the door in the glass
  const belt = new THREE.MeshStandardMaterial({ color: 0x2f4fb0, roughness: .6 });
  for (const lx of [gx - 1.4, gx + 1.4]) {
    const zs = [gz + 4.0, gz + 2.7, gz + 1.4];
    for (const z of zs) { box(.07, .95, .07, chrome, X(lx), 0, Z(z), { cast: false }); const base = new THREE.Mesh(apOnce('stanBase', () => new THREE.CylinderGeometry(.18, .2, .05, 16)), chrome); base.position.set(X(lx), .025, Z(z)); scene.add(base); }
    for (let i = 0; i < zs.length - 1; i++) box(.025, .07, 1.3, belt, X(lx), .86, Z((zs[i] + zs[i + 1]) / 2), { cast: false });
    colBox(X(lx) - .06, Z(zs[2]), X(lx) + .06, Z(zs[0]));
  }
  // the door in the glass, two glass leaves with a lit corridor beyond, and the gate's sign over it
  const door = apLit(256, 320, (g) => { const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#dfe9f2'); gr.addColorStop(1, '#a9bccb'); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
    g.fillStyle = 'rgba(255,248,226,.85)'; g.fillRect(70, 40, 116, 250); g.fillStyle = '#3a4250'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 0, 10, 320); g.fillRect(246, 0, 10, 320); g.fillRect(124, 0, 8, 320); }, .35);
  box(2.4, 3, .2, apMat('charcoalGate', 0x3a3e46, { roughness: .5 }), X(gx), 0, Z(-9.75));
  { const dm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.6), door); dm.position.set(X(gx), 1.4, Z(-9.64)); scene.add(dm); }
  apSign([['12', 'Bengaluru']], X(gx), 3.55, Z(-9.62), 0, { theme: 'yellow', h: .72 });
  // a freestanding flight monitor by the glass
  const mx = 11.9, mz = -8.3;
  box(.5, .06, .5, black, X(mx), 0, Z(mz)); box(.14, 2.2, .14, black, X(mx), 0, Z(mz)); box(1.5, .95, .12, black, X(mx), 2.1, Z(mz));
  { const big = new THREE.Mesh(new THREE.PlaneGeometry(1.36, .82), apLit(320, 192, flight, .85)); big.position.set(X(mx), 2.575, Z(mz) + .07); scene.add(big); }
  colBox(X(mx - .3), Z(mz - .3), X(mx + .3), Z(mz + .3));
  return { gx, gz };
}

// ================= the 1st floor =================
function buildAirportUpper(a) {
  const { cx, cz } = a, H = AP_UP.H, X = (v) => cx + v, Z = (v) => cz + v, ZN = 'airport1', hx = 16, hz = 10, PY = H + PROMPT_Y;
  TF.zoneEnv.airport1 = TF.zoneEnv.airport || { near: 60, far: 215 };
  apEscalators();   // (the ground hall's signpost points the way: airportWaySign)
  // the building under the floor: the lower storey of the wing, on the apron
  const clad = apMat('wingClad', 0xe8e2d6, { roughness: .7 }), band = apMat('wingBand', 0x9ab7c8, { roughness: .25, metalness: 0 });   // (no metalness: with nothing to reflect it renders near black)
  box(2 * hx, H - .06, 2 * hz, clad, cx, 0, cz);
  for (const [w, d, x, z] of [[2 * hx + .06, 2 * hz - 2, cx, cz], [2 * hx - 2, 2 * hz + .06, cx, cz]]) box(w, 2.2, d, band, x, 2.6, z, { cast: false });   // the lower storey's window band
  FLOORS.push([X(-hx), Z(-hz), X(hx), Z(hz), H]);   // everyone up here stands on the 1st floor
  WALK.push([X(-hx + .4), Z(-hz + .4), X(hx - .4), Z(hz - .4)]);
  apLifted(H, () => {
    // ---- floors: pale marble in the gate half, a soft grey patterned carpet in the lounge ----
    const marble = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g) => {
      g.fillStyle = '#eee8de'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(150,140,128,${.1 + (i % 4) * .05})`; g.lineWidth = .8 + (i % 3); g.beginPath(); let x = (i * 97) % 512, y = (i * 61) % 512; g.moveTo(x, y); for (let k = 0; k < 20; k++) { x += 14 + Math.sin(k + i) * 10; y += Math.cos(k * .7 + i) * 16; g.lineTo(x % 512, y); } g.stroke(); }
      g.fillStyle = 'rgba(170,160,148,.6)'; g.fillRect(0, 0, 512, 2); g.fillRect(0, 0, 2, 512); g.fillRect(0, 255, 512, 2); g.fillRect(255, 0, 2, 512);
    }, { keep: true }), roughness: .22, metalness: .05 });
    plane(2 * hx, 2 * hz, marble, cx, .012, cz, 2.4);
    const carpet = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#6a7079'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 * 8; x < 256; x += 16) { g.fillStyle = 'rgba(150,158,168,.35)'; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 16, y + 8); g.lineTo(x + 8, y + 16); g.lineTo(x, y + 8); g.fill(); }
      for (let i = 0; i < 5000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(40,44,50,.25)' : 'rgba(200,205,212,.18)'; g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); }
    }, { keep: true }), roughness: 1 });
    plane(19.6, 19.6, carpet, X(-6.2), .02, cz, 1.6);
    // ---- the north wall: sky-high glass raked outward, white mullions and transoms ----
    const RAKE = .21, GH = 8.4, lean = GH * Math.sin(RAKE), V = (x, y, z) => new THREE.Vector3(x, y, z);
    const glassM = pOnce('apGlass', () => new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: .14, roughness: .05, metalness: .2, depthWrite: false }));
    const glassD = pOnce('apGlassD', () => { const m = glassM.clone(); m.side = THREE.DoubleSide; return m; });
    const white = apMat('mullion', 0xf4f4f0, { roughness: .4 });
    box(2 * hx, .3, .4, white, cx, 0, Z(-hz));
    apBeam(2 * hx, .05, glassM, V(cx, .3, Z(-hz)), V(cx, .3 + GH * Math.cos(RAKE), Z(-hz) - lean), null, false);
    for (let x = -hx; x <= hx + .01; x += 2 * hx / 12) apBeam(.14, .24, white, V(X(x), .3, Z(-hz)), V(X(x), .3 + GH * Math.cos(RAKE), Z(-hz) - lean));
    for (const k of [.3, .6, .9]) { const y = .3 + k * GH * Math.cos(RAKE), z = Z(-hz) - k * lean; box(2 * hx, .1, .18, white, cx, y - .05, z, { cast: false }); }
    // ---- the west wall: glass too (the pier and its jets are that way), vertical ----
    box(.4, .3, 2 * hz, white, X(-hx), 0, cz);
    { const g = new THREE.Mesh(new THREE.BoxGeometry(.05, GH, 2 * hz), glassM); g.position.set(X(-hx), .3 + GH / 2, cz); scene.add(g); }
    for (let z = -hz; z <= hz + .01; z += 2.5) box(.14, GH, .24, white, X(-hx), .3, Z(z));
    for (const y of [2.8, 5.6]) box(.18, .1, 2 * hz, white, X(-hx), y, cz, { cast: false });
    // the corners where the raked glass meets the side walls
    const tri = (m, x) => { const s = new THREE.Shape([new THREE.Vector2(0, .3), new THREE.Vector2(-lean, .3 + GH * Math.cos(RAKE)), new THREE.Vector2(0, .3 + GH * Math.cos(RAKE))]);
      const k = new THREE.Mesh(new THREE.ShapeGeometry(s), m); k.rotation.y = -Math.PI / 2; k.position.set(x, 0, Z(-hz)); scene.add(k); };
    tri(glassD, X(-hx)); tri(apOnce('plasterD', () => { const m = MAT.plaster.clone(); m.side = THREE.DoubleSide; return m; }), X(hx));
    colBox(X(-hx), Z(-hz) - .2, X(hx), Z(-hz) + .25); colBox(X(-hx) - .2, Z(-hz), X(-hx) + .25, Z(hz));
    // ---- the east wall: solid, the escalators coming through it, a living green wall on it ----
    const EH = 6, OPS = [[-1.65, 1.75, 3.3], [2.15, 3.75, 2.6]], jamb = apMat('liftSteel', 0xd3d8de, { roughness: .3, metalness: .25 });   // the escalators' opening, the lift bridge's
    for (const [z0, z1] of [[-hz, OPS[0][0]], [OPS[0][1], OPS[1][0]], [OPS[1][1], hz]]) { box(.3, EH, z1 - z0, MAT.plaster, X(hx), 0, Z((z0 + z1) / 2)); colBox(X(hx) - .2, Z(z0), X(hx) + .2, Z(z1)); }
    for (const [z0, z1, oh] of OPS) {
      box(.3, EH - oh, z1 - z0, MAT.plaster, X(hx), oh, Z((z0 + z1) / 2));
      for (const z of [z0, z1]) box(.4, oh, .14, jamb, X(hx), 0, Z(z));
      box(.42, .16, z1 - z0 + .14, jamb, X(hx), oh - .08, Z((z0 + z1) / 2));
    }
    { const leaf = canvasTex(256, 256, (g) => { g.fillStyle = '#2f5a2a'; g.fillRect(0, 0, 256, 256);
        const c = ['#3f7a35', '#5a9a3e', '#7fb84e', '#2a4a24', '#9acd5a', '#4a8a5a']; for (let i = 0; i < 900; i++) { g.fillStyle = c[i % c.length]; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 7, 2 + Math.random() * 4, Math.random() * 3, 0, 7); g.fill(); } }, { keep: true });
      leaf.repeat.set(2, 1.5); const gw = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), new THREE.MeshStandardMaterial({ map: leaf, roughness: .9 })); gw.rotation.y = -Math.PI / 2; gw.position.set(X(hx) - .17, 2.3, Z(-7.3)); scene.add(gw);
      box(.2, .25, 4.4, apMat('walnut', 0x6a4428, { roughness: .6 }), X(hx) - .2, .45, Z(-7.3)); box(.2, .15, 4.4, apMat('walnut', 0x6a4428, { roughness: .6 }), X(hx) - .2, 4.05, Z(-7.3)); }
    // ---- the south side: a low wall (the camera looks in over it) with planters ----
    box(2 * hx, 1.1, .3, MAT.plaster, cx, 0, Z(hz)); colBox(X(-hx), Z(hz) - .2, X(hx), Z(hz) + .2);
    for (const [x0, x1] of [[-6.8, 3.4], [5.0, 11.6]]) { box(x1 - x0, .5, .6, apMat('planterBox', 0xd8cfc0, { roughness: .7 }), X((x0 + x1) / 2), 0, Z(hz - .55)); box(x1 - x0 - .12, .5, .48, MAT.hedge, X((x0 + x1) / 2), .5, Z(hz - .55)); colBox(X(x0), Z(hz - .9), X(x1), Z(hz - .2)); }
    // ---- columns, plants, lights ----
    for (const [x, z] of [[5.7, -8.7], [13.6, -8.4]]) apTreeColumn(X(x), Z(z));   // in the gate hall only: the lounge's chairs keep a clear view
    for (const [x, z] of [[-15.1, 6.0], [-15.1, 8.9], [3.0, -4.7], [15.2, 5.7]]) bigPlant(X(x), Z(z));
    for (const [x, z] of [[-10, -3.5], [-4, 4.5], [5.5, -3], [11, 4]]) pointLight(ZN, 0xfff0dc, 1.3, 14, X(x), 3.6, Z(z));

    // ================= the Sky Lounge (west) =================
    // club chairs in pairs at the north glass, a lamp table between each pair; and two pairs at the west glass, looking down the pier
    const seats = [];
    for (const pc of [-13.4, -8.5, -3.4, 1.4]) {
      for (const s of [-1, 1]) { apClubChair(X(pc + s * .62), Z(-7.7), 0); seats.push({ x: pc + s * .62, z: -7.7, face: 'north' }); }
      box(.46, .55, .46, apMat('walnut', 0x6a4428, { roughness: .6 }), X(pc), 0, Z(-7.75)); box(.5, .03, .5, apMarbleMat(), X(pc), .55, Z(-7.75), { cast: false }); apTableLamp(X(pc), .58, Z(-7.75));
      colBox(X(pc - 1.1), Z(-8.2), X(pc + 1.1), Z(-7.25));
    }
    for (const pz of [-4.0, .2]) {
      for (const s of [-1, 1]) { apClubChair(X(-14.6), Z(pz + s * .62), Math.PI / 2); seats.push({ x: -14.6, z: pz + s * .62, face: 'west' }); }
      box(.46, .55, .46, apMat('walnut', 0x6a4428, { roughness: .6 }), X(-14.65), 0, Z(pz)); box(.5, .03, .5, apMarbleMat(), X(-14.65), .55, Z(pz), { cast: false }); apTableLamp(X(-14.65), .58, Z(pz));
      colBox(X(-15.1), Z(pz - 1.1), X(-14.15), Z(pz + 1.1));
    }
    apFloorLamp(X(-15.2), Z(2.3)); apFloorLamp(X(-11.0), Z(-6.6));   // (none in front of a chair: the glass is the view)
    // marble café tables with tub chairs
    apCafeTable(X(-9.8), Z(-3.6), [0, Math.PI * .7, -Math.PI * .7]);
    apCafeTable(X(-5.4), Z(-4.1), [Math.PI * .3, Math.PI, -Math.PI * .3]);
    apCafeTable(X(-1.2), Z(-3.4), [0, Math.PI * .7, -Math.PI * .7]);
    // two sofas facing each other over a marble table with a tiered fruit stand
    const beige = apMat('sofaBeige', 0xcfc2ae, { roughness: .85 }), beigeDk = apMat('sofaBeigeDk', 0xb3a58e, { roughness: .9 }), walnut = apMat('walnut', 0x6a4428, { roughness: .6 });
    const sofa = (x, z, s) => {   // s: -1 faces north, +1 faces south
      box(2.2, .14, .9, walnut, X(x), .04, Z(z)); box(2.1, .24, .86, beigeDk, X(x), .18, Z(z));
      for (const k of [-1, 0, 1]) box(.68, .16, .72, beige, X(x + k * .69), .42, Z(z + s * .04));
      for (const k of [-1, 0, 1]) box(.66, .5, .22, beige, X(x + k * .69), .46, Z(z - s * .34));
      for (const k of [-1, 1]) box(.2, .56, .88, beigeDk, X(x + k * 1.1), .18, Z(z));
      colBox(X(x - 1.2), Z(z - .48), X(x + 1.2), Z(z + .48));
    };
    sofa(-6.0, .2, 1); sofa(-6.0, 3.1, -1);
    box(1.4, .38, .7, walnut, X(-6.0), 0, Z(1.65)); box(1.5, .05, .8, apMarbleMat(), X(-6.0), .38, Z(1.65)); colBox(X(-6.75), Z(1.25), X(-5.25), Z(2.05));
    { const chrome = apMat('alu', 0xc4cad2, { roughness: .3, metalness: .6 }), gl = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: .45, roughness: .05, depthWrite: false });
      box(.03, .62, .03, chrome, X(-6.25), .43, Z(1.65), { cast: false });
      const fruit = [0xf28a1e, 0xd83a2a, 0x8bc34a, 0xf2d03a, 0xd83a2a];
      [[.26, .5], [.2, .72], [.14, .94]].forEach(([r, y], j) => { const d = new THREE.Mesh(apOnce('standDisc' + j, () => new THREE.CylinderGeometry(r, r * .9, .015, 24)), gl); d.position.set(X(-6.25), y, Z(1.65)); scene.add(d);
        for (let k = 0; k < 6 - j * 2; k++) { const f = new THREE.Mesh(apOnce('fBall2', () => new THREE.SphereGeometry(.055, 10, 8)), apMat('food' + fruit[(k + j) % 5], fruit[(k + j) % 5], { roughness: .6 })); f.position.set(X(-6.25) + Math.cos(k * 1.2 + j) * r * .6, y + .06, Z(1.65) + Math.sin(k * 1.2 + j) * r * .6); scene.add(f); } });
      for (const [ox, c] of [[.3, 0xfdfdfb], [.45, 0xfdfdfb]]) { const cup = new THREE.Mesh(apOnce('cup', () => new THREE.CylinderGeometry(.05, .04, .08, 12)), apMat('cupWhite', c, { roughness: .3 })); cup.position.set(X(-6.0 + ox), .47, Z(1.5)); scene.add(cup); }
      const jug = new THREE.Mesh(apOnce('juice', () => new THREE.CylinderGeometry(.04, .035, .2, 12)), apMat('juiceM', 0xffa62a, { roughness: .2 })); jug.position.set(X(-5.5), .53, Z(1.8)); scene.add(jug); }
    INTER.push({ x: X(-6.0), z: Z(1.65), y: PY, r: 1.2, label: 'Fruit stand', verb: 'Take', act: () => talk('Fruit stand', ['You take an orange from the top tier. It\'s real. Probably.', 'Chikoo, guava and a Nagpur orange: a lounge with taste.']) });
    for (const [x, z, s] of [[-6.0, .2, 1], [-6.0, 3.1, -1]]) for (const k of [-1, 0, 1]) seats.push({ x: x + k * .69, z, face: s > 0 ? 'south' : 'north', sofa: true });
    // the curved buffet and its back bar
    apBuffet(X(-10.4), Z(4.4), 2.15);
    apBackBar(X(-10.4), Z(8.3), 5.4);
    INTER.push({ x: X(-10.4), z: Z(1.75), y: PY, r: 1.5, label: 'Lounge buffet', verb: 'Help yourself', act: () => talk('Lounge buffet', ['Poha, idli with chutney, warm jalebi, croissants, fruit. All free for Sky Lounge guests.', 'The chef says: "Like a good prompt, take only what you need. Come back for more."']) });
    INTER.push({ x: X(-7.2), z: Z(7.6), y: PY, r: 1.3, label: 'Chai & coffee', verb: 'Order', act: () => talk('Chai & coffee', ['Masala chai from the copper urn, or a flat white from the machine.', 'The barista draws a little plane in your foam. TokenAir, of course.']) });
    // lattice screens between the lounge and the gate, and the lounge's sign over them
    for (const z of [2.7, 4.0, 5.3, 6.6, 7.9]) apLattice(X(3.8), Z(z), Math.PI / 2);
    colBox(X(3.6), Z(2.0), X(4.0), Z(8.6));
    apSign([['chair', 'Sky Lounge']], X(3.8), 3.25, Z(1.6), 0, { theme: 'lounge', h: .56, back: true });   // facing the room (and the camera), over the lattice's end
    box(.1, 2.97, .1, apMat('brass', 0xc8a060, { roughness: .3, metalness: .6 }), X(3.8), 0, Z(1.6)); colCirc(X(3.8), Z(1.6), .15);
    apSign([['chair', 'Sky Lounge']], X(-10.4), 1.5, Z(8.8), 0, { theme: 'lounge', h: .38 });   // on the back bar's back, for the camera behind it

    // ================= the gate (east) =================
    const g12 = apGate12(X, Z);
    portal(X(g12.gx), Z(g12.gz), 0x2aa59a, ZN, 'blr', 'Board · Bengaluru', { kind: 'flight', y: H + PORTAL_Y });   // lands at the Calfus Bengaluru office (its way back is the train)
    apGateRow(X(5.0), X(11.4), Z(-.4)); apGateRow(X(5.0), X(11.4), Z(2.2));   // in this floor's own frame (unplaced, the seats hung 8 m over the lobby plaza and their colliders walled off its east arm)
    // the duty-free kiosk in the south-east corner: shelves of bright boxes along the wall, a counter, its sign
    { const shelf = apMat('dfShelf', 0xf2ece2, { roughness: .5 }), cols = [0xd83a5a, 0x3a6ad0, 0xf2b53a, 0x2aa59a, 0x9a6ad8, 0xffffff];
      box(.25, 2.4, 3.2, shelf, X(15.66), 0, Z(8.1));
      for (const y of [.5, 1.1, 1.7]) { box(.42, .04, 3.2, shelf, X(15.36), y - .04, Z(8.1), { cast: false }); for (let i = 0; i < 9; i++) { const c = cols[(i + Math.round(y * 10)) % 6]; box(.24, .32, .26, apMat('dfBox' + c, c, { roughness: .5 }), X(15.36), y, Z(6.75 + i * .34), { cast: false }); } }
      box(.7, 1.0, 2.2, apMat('navyDF', 0x1f2f66, { roughness: .5 }), X(13.1), 0, Z(8.1)); box(.8, .05, 2.3, apMat('buffetStone', 0xd9d2c6, { roughness: .3 }), X(13.1), 1.0, Z(8.1));
      apSign([['bag', 'Duty Free']], X(13.1), 2.5, Z(6.9), 0, { h: .5, back: true }); box(.06, 1.4, .06, apMat('liftDark', 0x2a2e36, { roughness: .4 }), X(13.1), 1.05, Z(6.9), { cast: false });
      colBox(X(12.7), Z(6.9), X(16), Z(9.4));
      INTER.push({ x: X(12.2), z: Z(8.1), y: PY, r: 1.4, label: 'Duty free', verb: 'Browse', act: () => talk('Duty free', ['Kolhapuri chappals, Pune\'s Chitale bakarwadi, and a very large Toblerone.', 'The shopkeeper winks: "Ask your AI for a gift idea, then ask a friend. Only one of them knows your mother."']) }); }
    // the way down: a directory facing the room as you step off the escalator, and a blade sign over the lift bridge's mouth
    { const b = apSign([['left', 'Sky Lounge'], ['upleft', 'Gate 12'], ['right', 'Ground floor']], X(11.75), 2.55, Z(-1.9), 0, { h: 1.08, back: true });
      box(.1, 2.55 - b.userData.h / 2, .1, apMat('liftDark', 0x2a2e36, { roughness: .4 }), X(11.75), 0, Z(-1.9)); colCirc(X(11.75), Z(-1.9), .15);
      const l = apSign([['lift', 'Lift']], X(15.0), 3.1, Z(2.95), 0, { h: .4, back: true });
      box(hx - .15 - (15.0 + l.userData.w / 2), .06, .06, apMat('liftDark', 0x2a2e36, { roughness: .4 }), X((15.0 + l.userData.w / 2 + hx - .15) / 2), 3.27, Z(2.95), { cast: false }); }

    // ================= sitting: every club chair and sofa; the camera frames the view =================
    let sitting = null, since = 0;
    const stand = () => { if (!sitting) return; hero.x = sitting.back[0]; hero.y = sitting.back[1]; sitting = null; TF.lockPlayer(false); TF.cameraRestore(900); };
    window.addEventListener('keydown', (e) => {
      if (!sitting || performance.now() - since < 400) return;
      if (['e', 'E', 'Escape', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) { e.stopPropagation(); stand(); }
    }, true);
    const pier = new THREE.Vector3(AREAS.airport.cx - 90, 3.5, AREAS.airport.cz - 44);
    for (const s of seats) {
      const out = s.face === 'west' ? [-1, 0] : s.face === 'south' ? [0, 1] : [0, -1], back = [X(s.x - out[0] * 1.05), Z(s.z - out[1] * 1.05)];
      INTER.push({ x: X(s.x - out[0] * .2), z: Z(s.z - out[1] * .2), y: PY, r: 1.5, label: s.sofa ? 'Sofa' : 'Club chair', verb: 'Sit', act: () => {
        sitting = { back }; since = performance.now();
        hero.x = X(s.x); hero.y = Z(s.z) - out[1] * .1; hero.dir = s.face === 'west' ? 'left' : s.face === 'south' ? 'down' : 'up'; TF.lockPlayer(true);
        if (s.face === 'west') TF.cameraTo(new THREE.Vector3(X(s.x + 2.6), H + 2.4, Z(s.z + 1.6)), pier, 1400, 54);   // down the pier: the parked jets' tails in a row
        else if (s.face === 'north') TF.cameraTo(new THREE.Vector3(X(s.x + 1.2), H + 2.35, Z(s.z + 3.0)), new THREE.Vector3(X(s.x + (6 - s.x) * .4), 2.2, Z(-40)), 1400, 54);   // over Gate 12's plane and the apron
        else TF.cameraTo(new THREE.Vector3(X(s.x + 1.4), H + 2.3, Z(s.z - 3.4)), new THREE.Vector3(X(s.x - .4), H + .9, Z(s.z + 2)), 1200, 50);   // the sofa that faces the room
        if (window.__apron && window.__apron.jets && s.face !== 'south') window.__apron.jets.cue(2.5);
        log('', s.face === 'west' ? '🛋️ You sink into the leather and watch the jets at the pier. Press E or Esc to stand up.' : '🛋️ You settle in with the whole apron below you. Press E or Esc to stand up.', true);
      } });
    }
  });
  apUpperApron(a);
  apRides();
  TF.on('enter', (prev, z) => {
    if (prev === 'airport1' && z === 'blr') log('', '✈ Flight PNQ → BLR landed. A short drive later: the Calfus Bengaluru office.', true);
    if (prev === 'blr' && z === 'airport1') log('', '✈ Flight BLR → PNQ landed at Gate 12. Gate 7, downstairs, flies on to the US office.', true);
  });
}

// ================= outside, seen only from the 1st floor: Gate 12's plane and jet bridge, the west pier with three jets =================
function apUpperApron(up) {
  const g = AREAS.airport, AX = (v) => g.cx + v, AZ = (v) => g.cz + v, UX = (v) => up.cx + v;
  const gr = new THREE.Group(); gr.userData.dyn = true; gr.visible = false; scene.add(gr);
  anim.push(() => { gr.visible = typeof zone !== 'undefined' && (zone === 'airport1' || (apZone(zone) && apAloft())); });   // and all through a ride up or down
  const gp = (w, d, m, x, z, y) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); k.rotation.x = -Math.PI / 2; k.position.set(x, y, z); k.receiveShadow = true; gr.add(k); return k; };
  const yellow = apMat('yel', 0xf2c418, { roughness: .8 }), bridgeM = apMat('bridge', 0xe4e6e2, { roughness: .6 }), glassM = apMat('bgl', 0x5a7a90, { roughness: .2, metalness: .3 }), dark = apMat('dark', 0x30363e);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const planes = [];
  // Gate 12's plane, nose to the 1st floor's glass (its tail clear of the taxiway behind), the stand's paint, the lead-in line
  const bx = UX(6), bnose = -13.5;
  { const p = apPlane(AP_LIVERY[0], true); p.g.position.set(bx, 0, AZ(bnose - AP_L / 2)); p.g.rotation.y = -Math.PI / 2; gr.add(p.g); planes.push({ p, kit: '184Airplane', len: 19, nose: [bx, AZ(bnose)], ry: -Math.PI / 2 }); }
  const st = gp(24, 36, apStandDecal('12'), bx, AZ(bnose - 18 + .5), .011); st.castShadow = false;
  gp(.22, 28, yellow, bx, AZ(bnose - 14.5), .008); gp(4, .5, apMat('red', 0xe0483a), bx, AZ(bnose + .6), .009);
  // its jet bridge: from the wing's lower storey, angled out to the front door
  const fa = V(UX(10.6), 2.1, AZ(-10.15)), fb = V(bx + 2.9, 2.1, AZ(bnose - 1.9));
  apBeam(1.8, 2.5, bridgeM, V(fa.x, 3.35, fa.z), V(fb.x, 3.35, fb.z), gr); apBeam(1.84, .5, glassM, V(fa.x, 3.6, fa.z), V(fb.x, 3.6, fb.z), gr, false);
  box(2.4, 2.6, 2.2, bridgeM, bx + 2.65, 2.05, AZ(bnose - 2.9), { p: gr }); box(.5, 2.1, .5, dark, bx + 3.0, 0, AZ(bnose - 2.4), { p: gr }); box(1.6, .5, .8, dark, bx + 3.0, 0, AZ(bnose - 2.4), { p: gr });
  // ground power, cones, a belt loader at the hold
  box(1.6, .9, 1, apMat('gseYel', 0xf2c418, { roughness: .55 }), bx - 3.2, .3, AZ(bnose - 1.2), { p: gr });
  for (const [x, z] of [[-2, 0], [2.2, 0], [-6, -17], [6.5, -17]]) { const c = new THREE.Mesh(apOnce('cone', () => new THREE.ConeGeometry(.18, .5, 10)), apMat('cone', 0xff7a2a)); c.position.set(bx + x, .25, AZ(bnose + z - 1)); gr.add(c); }
  { const l = new THREE.Group(); l.position.set(bx - 4.2, 0, AZ(bnose - 7)); l.rotation.y = Math.PI / 2; gr.add(l);
    const k = (w, h, d, m, x, y, z, rz = 0) => { const b = new THREE.Mesh(boxGeo(w, h, d, 0), m); b.position.set(x, y + h / 2, z); b.rotation.z = rz; b.castShadow = true; l.add(b); };
    k(3.2, .6, 1.4, apMat('gseYel', 0xf2c418, { roughness: .55 }), -.6, .25, 0); k(4.2, .12, .8, dark, .6, 1.05, 0, .27); k(.9, .8, 1.2, apMat('gseYel', 0xf2c418, { roughness: .55 }), -2, .85, 0); }
  // the west pier: a long low building running out from the terminal, three jets nosed in along its east side (tails toward the lounge)
  const PX = -101, termM = apMat('term', 0xe8e2d6, { roughness: .7 }), roofM = apMat('roof', 0x8fa2b0, { roughness: .5 });
  box(6, 7, 68, termM, AX(PX), 0, AZ(-46), { p: gr }); box(7, .6, 69, roofM, AX(PX), 7, AZ(-46), { p: gr }); box(.1, 2.2, 66, glassM, AX(PX + 3.02), 3.4, AZ(-46), { p: gr, cast: false });
  const stands = [['14', -22, AP_LIVERY[1], '181Airplane', 21], ['15', -46, AP_LIVERY[2], '182Airplane', 23], ['16', -70, AP_LIVERY[4], '183Airplane', 22]];
  for (const [num, zc, liv, kit, len] of stands) {
    const nose = AX(PX + 5);   // 2 m off the pier's face
    const p = apPlane(liv, true); p.g.position.set(nose + AP_L / 2, 0, AZ(zc)); p.g.rotation.y = Math.PI; gr.add(p.g); planes.push({ p, kit, len, nose: [nose, AZ(zc)], ry: Math.PI });
    apBeam(1.6, 2.4, bridgeM, V(AX(PX + 3), 3.3, AZ(zc + 3.2)), V(nose + 2.2, 3.3, AZ(zc + 3.2)), gr); box(2.0, 2.5, 1.8, bridgeM, nose + 2.8, 2.05, AZ(zc + 2.6), { p: gr });
    box(.4, 2.1, .4, dark, nose + 2.8, 0, AZ(zc + 3.2), { p: gr });
    const sn = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), apLit(128, 96, (c, W, Hh) => { c.fillStyle = '#1e1e22'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#f2c418'; c.fillRect(6, 6, W - 12, Hh - 12); c.fillStyle = '#1e1e22'; c.font = apFont(700, 64); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, W / 2, Hh / 2 + 4); }, .4));
    sn.position.set(AX(PX + 3.08), 5.9, AZ(zc + 6)); sn.rotation.y = Math.PI / 2; gr.add(sn);
    gp(.22, 20, yellow, nose + 10, AZ(zc), .008).rotation.z = Math.PI / 2;
    // a baggage cart train and a fuel truck by each
    for (let i = 0; i < 3; i++) { box(1.5, .5, 1, apMat('cart', 0x3a6ad0), nose + 9 + i * 1.9, .3, AZ(zc - 5.5), { p: gr }); box(1.3, .45, .85, apMat('bags', 0xc89a5a), nose + 9 + i * 1.9, .8, AZ(zc - 5.5), { p: gr }); }
    box(4.6, 1.4, 1.8, apMat('white', 0xf6f6f2), nose + 15, .4, AZ(zc + 7), { p: gr }); box(1.4, 1.3, 1.8, apMat('cab' + 0xf2b53a, 0xf2b53a), nose + 12.3, .4, AZ(zc + 7), { p: gr });
  }
  for (const z of [-12, -36, -60, -84]) { box(.35, 14, .35, apMat('pole', 0x8a9098), AX(PX + 8), 0, AZ(z), { p: gr }); box(2.2, .3, .5, apMat('pole', 0x8a9098), AX(PX + 8), 14, AZ(z), { p: gr });
    box(1.6, .2, .4, apMat('lamp', 0xfff2c8, { emissive: 0xfff2c8, emissiveIntensity: .6 }), AX(PX + 8), 13.8, AZ(z) + .1, { p: gr, cast: false }); }
  // the real models: each stand-in swapped for the kit's airliner once they are in (nose kept at its stand)
  TF.on('enter', (prev, z) => { if (apZone(z)) apWhenAssets(() => {   // on either floor: swapped before you ride up, not as the plane comes into view
    if (planes.swapped) return; planes.swapped = true;
    for (const q of planes) {
      const m = apAsset(q.kit, q.len); if (!m) continue;
      for (const c of [...q.p.g.children]) q.p.g.remove(c); q.p.g.add(m);
      const half = q.len / 2; q.p.g.position.x = q.ry === Math.PI ? q.nose[0] + half : q.nose[0]; q.p.g.position.z = q.ry === Math.PI ? q.nose[1] : q.nose[1] - half;
    }
    // the kit's vehicles round the pier and the gate
    for (const [n, x, z, ry, len] of [['211BaggageTruck', AX(PX + 18), AZ(-34), 0, 3.4], ['212BaggageTruck', AX(PX + 20), AZ(-58), Math.PI / 2, 3.4], ['03AirplaneStairs', bx - 5.5, AZ(bnose - 9), 0, 5], ['20PassengerBus', AX(PX + 24), AZ(-82), Math.PI / 2, 11]]) {
      const v = apAsset(n, len); if (!v) continue; v.position.set(x, 0, z); v.rotation.y = ry; gr.add(v);
    }
  }); });
}

// ================= riding: the escalators and the lift, with no cover =================
// The two floors are two zones side by side (the colliders are flat, so the 1st floor cannot stand over the ground floor). A ride carries you
// across the gap between them and changes the zone quietly halfway (apFloorSwitch): no iris, no card, no chime. What would show the change is
// kept from changing: both floors' lamps stay on in either zone, their brightness following how high you are (apLamps), and the pier and
// Gate 12's plane (only seen from upstairs) show for the whole ride.
function apFloorSwitch(to) {
  if (zone === to) return;
  TF.quietEnter = true; try { setZone(to); } finally { TF.quietEnter = false; }
  hero.zone = to;
}
const apAloft = () => !!(AP_UP.ride || (AP_UP.lift && AP_UP.lift.carry));
const apHeroY = () => AP_UP.ride ? AP_UP.ride.y : AP_UP.lift && AP_UP.lift.carry ? AP_UP.lift.y : floorAt(hero.x, hero.y);
function apLamps() {
  const k = Math.max(0, Math.min(1, (((typeof hero !== 'undefined' && hero && hero.fy) || 0) - 1.5) / 5)), w = k * k * (3 - 2 * k);
  const e = TF.lampK ?? 1;   // the hour's lamp factor (daylight.js), so this and the day's own updates always agree
  for (const l of ZONE_LIGHTS.airport) { l.userData.k = 1 - w; l.intensity = l.userData.base * e * (1 - w); }
  for (const l of ZONE_LIGHTS.airport1) { l.userData.k = w; l.intensity = l.userData.base * e * w; }
}
// a scripted step's walk cycle (into or out of the lift, walking up the escalator): the frame loop's input is replaced by this one
const AP_STILL = { up: false, down: false, left: false, right: false, run: false };
function apDrive(input) {
  if (!hero.__apSet) { const set = hero.setInput.bind(hero); hero.__apSet = set; hero.setInput = (p) => set(AP_UP.drive || p); }
  AP_UP.drive = input ? Object.assign({}, AP_STILL, input) : null;
}
// held for a ride: no keys, no prompts, TOKEN-1 waits; the camera follows, and whatever comes between it and you still fades (TF.riding)
function apHold(on) {
  TF.lockPlayer(on); TF.riding = on;
  if (on) { if (typeof walkStop === 'function') walkStop(false); TF.heroFloor.airport = apHeroY; }
  else { apDrive(null); if (!apAloft()) delete TF.heroFloor.airport; }
}
function apRides() {
  const g = AREAS.airport, H = AP_UP.H, E = AP_ESC, esc = AP_UP.esc, L = apLift();
  const AX = (v) => g.cx + v, xl = () => hero.x - g.cx;
  TF.heroFloor.airport1 = apHeroY;
  // ---- the escalators: you stand on a step and it carries you; hold the way you are going and you walk up (or down) the steps ----
  const ride = (dir) => {
    const e = esc[dir], s = E.sAt(AP_UP.X0 - xl());
    AP_UP.ride = { dir, e, sign: e.sign, lane: g.cz + e.lane, s: dir === 'up' ? Math.max(-.6, s) : Math.min(E.S + .6, s), y: 0 };
    AP_UP.ride.y = esc.treadY(e, AP_UP.ride.s);
    apHold(true);
  };
  const rideStep = (dt) => {
    const r = AP_UP.ride, walk = r.sign > 0 ? (keys.KeyA || keys.ArrowLeft || keys.KeyW || keys.ArrowUp) : (keys.KeyD || keys.ArrowRight || keys.KeyS || keys.ArrowDown);
    r.s += r.sign * ((r.e.v ?? AP_UP.V) + (walk ? AP_UP.WALK : 0)) * dt;   // carried at the steps' own speed, so you never slide on them while they speed up
    hero.x = g.cx + AP_UP.X0 - E.uAt(r.s); hero.y += (r.lane - hero.y) * Math.min(1, dt * 8);
    r.y = esc.treadY(r.e, r.s);   // on the tread under you: standing, one step; walking, step by step
    hero.dir = r.sign > 0 ? 'left' : 'right'; apDrive(walk ? (r.sign > 0 ? { left: true } : { right: true }) : AP_STILL);
    if (r.sign > 0 && xl() < AP_UP.SWITCH) apFloorSwitch('airport1');
    if (r.sign < 0 && xl() > AP_UP.SWITCH) apFloorSwitch('airport');
    if (r.sign > 0 ? r.s > E.S + .75 : r.s < -.75) { AP_UP.ride = null; apHold(false); }   // off onto the landing
  };
  // ---- the lift: its trips are lists of steps, run one after another ----
  let seq = [], cur = null;
  const run = (list) => { seq = list; cur = null; L.busy = true; };
  const walkTo = (x, z, speed = 2.1) => ({ go(dt) {
    const dx = x - hero.x, dz = z - hero.y, d = Math.hypot(dx, dz), st = speed * dt;
    apDrive(Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? { left: true } : { right: true }) : (dz < 0 ? { up: true } : { down: true }));
    if (d <= st) { hero.x = x; hero.y = z; apDrive(AP_STILL); return true; }
    hero.x += dx / d * st; hero.y += dz / d * st; return false;
  } });
  const face = (d) => ({ go() { hero.dir = d; return true; } });
  const doors = (i, open) => ({ go(dt) { L.k[i] = Math.max(0, Math.min(1, L.k[i] + (open ? 1 : -1) * dt / .7)); L.place(); return L.k[i] === (open ? 1 : 0); } });
  const wait = (s) => { let t = 0; return { go(dt) { return (t += dt) >= s; } }; };
  const call = (f) => ({ go() { f(); return true; } });
  const move = (to) => { let t = 0, from, dur; return { go(dt) {
    if (from === undefined) { from = L.y; dur = 1.6 + Math.abs(to - from) / 2.6; L.drawInd(from < H / 2 ? 'G' : '1', Math.sign(to - from)); }
    t += dt; const k = Math.min(1, t / dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;   // eases off and in
    L.y = from + (to - from) * e; L.place();
    if (L.carry) { if (to > from && L.y > H / 2) apFloorSwitch('airport1'); if (to < from && L.y < H / 2) apFloorSwitch('airport'); }
    if (k < 1) return false; L.drawInd(to > H / 2 ? '1' : 'G', 0); return true;
  } }; };
  const ding = () => call(() => TF.ambience && TF.ambience.chime && TF.ambience.chime());
  const up = () => run([
    ...(L.y > .01 ? [move(0)] : []), doors(0, true),
    walkTo(L.x1 + .5, L.cz), call(() => { L.carry = true; }), walkTo(L.cx + .15, L.cz), face('down'),
    doors(0, false), move(H), ding(), doors(1, true),
    face('left'), walkTo(L.x0 - 1.0, L.cz), call(() => { L.carry = false; apHold(false); }),
    wait(.8), doors(1, false),
  ]);
  const down = () => run([
    ...(L.y < H - .01 ? [move(H)] : []), doors(1, true),
    walkTo(L.x0 - .5, L.cz), call(() => { L.carry = true; }), walkTo(L.cx - .15, L.cz), face('down'),
    doors(1, false), move(0), ding(), doors(0, true),
    face('right'), walkTo(L.x1 + 1.0, L.cz), call(() => { L.carry = false; apHold(false); }),
    wait(.8), doors(0, false),
  ]);
  const free = () => !L.busy && !AP_UP.ride && !traveling && !playerLocked && !dialog;
  INTER.push({ x: L.x1 + .75, z: L.cz, r: 1.2, label: 'Lift', verb: 'Up to the 1st floor', act: () => { if (free() && zone === 'airport') { apHold(true); up(); } } });
  INTER.push({ x: L.x0 - .75, z: L.cz, y: H + PROMPT_Y, r: 1.2, label: 'Lift', verb: 'Down to the ground floor', act: () => { if (free() && zone === 'airport1') { apHold(true); down(); } } });
  // ---- each frame, on either floor (zoneTick runs right after the hero's step, before the camera) ----
  let armedUp = false, armedDown = false, lastX = null;
  TF.zoneTick.airport = TF.zoneTick.airport1 = (ms) => {
    let dt = Math.min(.1, ms / 1000);
    esc.step(dt);
    if (AP_UP.ride) rideStep(dt);
    if (L.busy) for (;;) {
      if (!cur && !(cur = seq.shift())) { L.busy = false; break; }
      if (!cur.go(dt)) break;
      cur = null; dt = 0;   // the next step starts on this frame, with no time of its own yet
    }
    const x = xl(), z = hero.y - g.cz, dx = lastX === null ? 0 : x - lastX; lastX = x;
    if (AP_UP.ride || L.busy || traveling || playerLocked || dialog) return;
    if (zone === 'airport') {   // onto the up escalator's foot, heading west
      const on = x < AP_UP.X0 + 1.3 && x > AP_UP.X0 - .4 && Math.abs(z - AP_UP.LANE.up) < .45;
      if (!on) armedUp = true; else if (armedUp && (dx < -1e-3 || /left/.test(hero.dir))) { armedUp = false; ride('up'); }
    } else {                    // onto the down escalator's top, heading east
      const on = x > AP_UP.X1 - 1.3 && x < AP_UP.X1 + .4 && Math.abs(z - AP_UP.LANE.down) < .45;
      if (!on) armedDown = true; else if (armedDown && (dx > 1e-3 || /right/.test(hero.dir))) { armedDown = false; ride('down'); }
    }
  };
  // arriving by a trip (the lobby's gate, a flight back): stand on the floor at once; on either floor, keep the other floor's
  // lamps switched on (the lamp count, and so the shaders, never change between the floors), at the brightness apLamps gives them
  TF.on('enter', (prev, z) => {
    if (!apZone(z)) return;
    if (!apAloft() && typeof hero !== 'undefined' && hero) hero.fy = apHeroY();
    for (const l of ZONE_LIGHTS[z === 'airport' ? 'airport1' : 'airport']) l.visible = true;
    apLamps();
  });
  anim.push(() => { if (apZone(zone)) apLamps(); });
}
