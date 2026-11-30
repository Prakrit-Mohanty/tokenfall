// TokenFall: the lobby's footbridge. A stone arch over the river in the old mountain-bridge style: rough, weathered flagstones in the lobby paving's colours, the
// whole thing in warm, aged stone; a low rubble parapet with rough upright stones set in its coping; face walls of coursed rubble
// streaked with damp; a ring of voussoirs around the arch; a rubble pier with a lantern at each corner.
//   ARCH          where it stands and how it rises; lobby-village.js stops the road and the path where the bridge takes over
//   archLift(z)   the deck's height above the paving at z (0 off the bridge); characters climb it through FLOORS slices (floorAt)
//   archBridge()  builds it, from vRiverAndBridge (lobby-village.js)
// Classic script: shares one global scope with the other js/game files; uses paving.js (MAT.paverLobby), stone-round.js and lobby-village.js at call time.

const ARCH = { x0: -2.5, x1: 2.5, zS: -29.5, zN: -38.5, banks: [-30.45, -37.55], rise: .85, under: .58, curb: .32, curbH: .14, y: .014, band: 1.6 };
const archT = (z) => (ARCH.zS - z) / (ARCH.zS - ARCH.zN);
const archLift = (z) => { const t = archT(z); return t <= 0 || t >= 1 ? 0 : ARCH.rise * Math.sin(Math.PI * t) ** 2; };
const archDeck = (z) => ARCH.y + archLift(z);
// the underside: a shallow arch from bank to bank; beyond the banks the bridge sits on the ground
const archUnder = (z) => { const [bS, bN] = ARCH.banks, s = (bS - z) / (bS - bN); return s <= 0 || s >= 1 ? 0 : .02 + ARCH.under * Math.sin(Math.PI * s); };

// ---- old-mountain stonework, painted once into canvases: rough flagstones for the deck, coursed rubble for the walls,
// and a ring of narrow upright voussoirs for the arch's face. Each canvas doubles as its own bump map, so joints sink and stone faces stand. ----
function archRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the lobby paving's own palette (palette.js: paveBase, paveLight, paveDeep, with a touch of sage, blue and blush), so the bridge sits in the same warm, sunny world
const ARCH_STONE = ['#e2d5b9', '#dccfb3', '#e6dac0', '#d6c9ac', '#dfd2b6', '#d9cbae'];   // the kerb's one colour (palette.js paveBase, as the kerbs between grass and paving wear it), with only a whisper of variation stone to stone
function archCanvasMat(key, w, h, draw, rough = .95, bump = .035) {
  return vOnce(key, () => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h, archRng(w * 7 + h + key.length * 131));
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: bump, roughness: rough, metalness: 0 }); m.userData.s = 2; return m;
  });
}
// one rough stone: a jittered rounded polygon, a light top edge, speckle
function archStone(g, r, x, y, w, h) {
  const pts = [], n = 10, cx = x + w / 2, cy = y + h / 2;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = .86 + r() * .14; const c = Math.cos(a), sn = Math.sin(a); pts.push([cx + Math.sign(c) * Math.abs(c) ** .45 * w / 2 * k, cy + Math.sign(sn) * Math.abs(sn) ** .45 * h / 2 * k]); }
  g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath();
  g.fillStyle = ARCH_STONE[(r() * ARCH_STONE.length) | 0]; g.fill();
  g.save(); g.clip();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,250,235,.22)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(120,98,74,.2)'); g.fillStyle = gr; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  for (let i = 0; i < w * h / 18; i++) { g.fillStyle = r() < .5 ? 'rgba(130,110,88,.12)' : 'rgba(255,250,235,.14)'; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2); }
  g.restore();
}
// deck: 5 m across (u) by 2.5 m along (v), irregular flags in loose rows, green running in every joint
const archDeckMat = () => archCanvasMat('archDeckStone', 512, 256, (g, w, h, r) => {
  g.fillStyle = '#a8977f'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h;) { const rh = 26 + r() * 22, hh = Math.min(rh, h - y); for (let x = -r() * 30; x < w;) { const sw = 22 + r() * 60, sh = hh * (.6 + r() * .4), oy = r() * (hh - sh); archStone(g, r, x + 2, y + 2 + oy, sw - 4, sh - 4); if (sh < hh * .85) archStone(g, r, x + 2 + r() * 6, y + 2 + (oy > (hh - sh) / 2 ? 0 : sh), sw * (.4 + r() * .4), hh - sh - 4); x += sw; } y += rh; }
  for (let i = 0; i < 0; i++) { g.fillStyle = `rgba(${165 + r() * 20 | 0},${185 + r() * 15 | 0},${140 + r() * 15 | 0},.35)`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 9, 1 + r() * 4, r() * 3, 0, 7); g.fill(); }
}, .95, .04);
// walls: 2 m (u) by 1 m (v) of coursed rubble, deep mortar and damp streaking down from the joints
const archWallMat = () => archCanvasMat('archWallStone', 512, 256, (g, w, h, r) => {
  g.fillStyle = '#a2917a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h;) { const rh = 18 + r() * 16, hh = Math.min(rh, h - y); for (let x = -r() * 40; x < w;) { const sw = 30 + r() * 60; archStone(g, r, x + 1.5, y + 1.5, sw - 3, hh - 3); x += sw; } y += rh; }
  for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 60; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(120,100,78,.15)'); gr.addColorStop(1, 'rgba(120,100,78,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 5, l); }
}, .95, .045);
// the arch ring: narrow stones standing on end, read along the curve
const archRingMat = () => archCanvasMat('archRingStone', 512, 64, (g, w, h, r) => {
  g.fillStyle = '#9d8c75'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w;) { const sw = 12 + r() * 9; archStone(g, r, x + 1.2, 1.5, sw - 2.4, h - 3); x += sw; }
}, .95, .05);

function archBridge() {
  const { x0, x1, zS, zN, curb } = ARCH, L = zS - zN, out = x1 + curb, PAR = .4;   // PAR: the parapet stands this far above the deck, a low rubble wall like the old mule bridges
  const slopeN = (z) => { const t = archT(z); return t <= 0 || t >= 1 ? 0 : ARCH.rise * Math.PI * Math.sin(2 * Math.PI * t) / L; };   // the deck's normal leans this much toward +z
  const g = new THREE.Group(); g.userData.dyn = true; scene.add(g);
  const N = 96, zAt = (i) => zS - L * i / N;
  const arc = [0]; for (let i = 1; i <= N; i++) arc.push(arc[i - 1] + Math.hypot(L / N, archDeck(zAt(i)) - archDeck(zAt(i - 1))));   // walked distance along the deck, so stones are not stretched up the slope
  const sAt = (z) => { const f = (zS - z) / L * N, i = Math.max(0, Math.min(N - 1, Math.floor(f))); return arc[i] + (arc[i + 1] - arc[i]) * (f - i); };
  // a ribbon between two edge lines a(z), b(z) -> [x, y], with UVs from (u, v) callbacks in metres
  const ribbon = (mat, fa, fb, uv, opt = {}) => {
    const pos = [], uvs = [], idx = [], i0 = opt.i0 ?? 0, i1 = opt.i1 ?? N, zf = opt.zf || zAt;
    for (let i = i0; i <= i1; i++) { const z = zf(i), a = fa(z), b = fb(z); pos.push(a[0], a[1], z, b[0], b[1], z); uvs.push(...uv(a, z), ...uv(b, z)); }
    for (let i = 0; i < i1 - i0; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.castShadow = opt.cast !== false; m.receiveShadow = true; g.add(m); return m;
  };
  const DECK = archDeckMat(), WALL = Object.assign(archWallMat().clone(), { side: THREE.DoubleSide }), RING = archRingMat();

  // ---- the deck: rough old flags, one surface over the whole hump ----
  ribbon(DECK, (z) => [x0, archDeck(z)], (z) => [x1, archDeck(z)], ([x], z) => [(x - x0) / 5, sAt(z) / 2.5]).castShadow = false;

  // ---- the stonework: a low rubble parapet each side, the face walls down to the arch, the arch ring's voussoirs and the barrel underneath ----
  const wallUV = (p, z) => [sAt(z) / 2, p[1]];
  for (const s of [-1, 1]) {
    const xi = s * x1, xo = s * out, top = (z) => archDeck(z) + PAR;
    ribbon(WALL, (z) => [xi, archDeck(z) - .01], (z) => [xi, top(z)], wallUV);                              // the parapet's inner face
    ribbon(WALL, (z) => [xi, top(z)], (z) => [xo, top(z)], (p, z) => [sAt(z) / 2, (p[0] - xi) * s]);        // its coping
    ribbon(WALL, (z) => [xo, top(z)], (z) => [xo, archUnder(z) - .02], wallUV);                             // the face wall, coping to arch (or bank)
    // the arch ring: a band of upright voussoirs proud of the face, following the soffit from bank to bank
    const [bS, bN] = ARCH.banks, zr = (i) => bS - (bS - bN) * i / 64, xr = xo + s * .025;
    ribbon(RING, (z) => [xr, archUnder(z) - .03], (z) => [xr, archUnder(z) + .2], (p, z) => [(bS - z) / 4.2, p[1] > archUnder(z) ? 1 : 0], { i1: 64, zf: zr });
    for (const z of [zS, zN]) {   // the ends, squared off
      const m = new THREE.Mesh(new THREE.PlaneGeometry(curb, PAR + ARCH.y), WALL); m.position.set(s * (x1 + curb / 2), (PAR + ARCH.y) / 2, z); g.add(m);
    }
    // the upright stones set into the coping at intervals, rough slabs of different heights and a slight lean, like the photo's parapet
    const R = archRng(s > 0 ? 911 : 517);
    for (let z = zS - .55; z > zN + .5; z -= .55 + R() * .25) {
      const hh = .12 + R() * .16, w = .12 + R() * .07, d = .16 + R() * .1, st = new THREE.Mesh(boxGeo(curb * .7, hh, d, 2), WALL);
      st.position.set(s * (x1 + curb / 2) + (R() - .5) * .04, top(z) + hh / 2 - .02, z); st.rotation.set(Math.atan(slopeN(z)) + (R() - .5) * .12, (R() - .5) * .3, (R() - .5) * .1); st.scale.x = w / (curb * .7) + .6;
      st.castShadow = true; st.receiveShadow = true; g.add(st);
    }
  }
  ribbon(WALL, (z) => [-out, archUnder(z) - .02], (z) => [out, archUnder(z) - .02], (p, z) => [sAt(z) / 2, p[0] / 1]);   // the barrel underneath

  // ---- a rubble pier at each corner where the parapet ends, capped with a slab, with a lantern for the night ----
  const postStone = archWallMat();
  for (const s of [-1, 1]) for (const z of [zS - .05, zN + .05]) {
    const x = s * (x1 + curb / 2), h = .8;
    box(.5, h, .5, postStone, x, 0, z, { p: g }); box(.64, .1, .64, postStone, x, h, z, { p: g });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 12), vGlow(V_LED_WARM)); lamp.position.set(x, h + .26, z); g.add(lamp);
    box(.16, .08, .16, MAT.metal, x, h + .1, z, { p: g });
    colCirc(x, z, .38); contact(x, z, .5);
  }

  // ---- walking: the deck in thin slices of height for floorAt; the parapets are walls ----
  for (let z = zN; z < zS - 1e-6; z += .25) FLOORS.push([x0, z, x1, Math.min(zS, z + .25), archDeck(z + .125)]);
  for (const s of [-1, 1]) colBox(s > 0 ? x1 - .02 : -out - .05, zN, s > 0 ? out + .05 : x0 + .02, zS);
  // nothing here moves: baked to one mesh per material (about fifty draws down to six); the deck and the lanterns cast no shadow, as before
  for (const m of compact(g)) if (m.material === DECK || m.material.emissive && m.material.emissiveIntensity > 0 && !m.material.map) m.castShadow = false;
  return g;
}

if (typeof module === 'object' && module.exports) module.exports = { ARCH, archLift, archUnder };
