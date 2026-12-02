// TokenFall: office building blocks shared by the HQ and ABZ: garlands, faders, office materials, desks, meeting rooms, sofas.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

// marigold garlands: every bead is collected here and drawn as one instanced mesh at the end of buildOffice
const BEADS = [];
// the zone the kit's lamps and room faders belong to: 'lab' by default, the 4th floor (office-hq4.js) sets it while it builds
let KIT_ZONE = 'lab';
function garlandV(x, z, y0, y1, pink) { return;   // the offices no longer have garlands
  for (let y = y0; y < y1; y += .075) BEADS.push([x + Math.sin(y * 9) * .012, y, z, pink]); }
function garlandSwag(x0, x1, z, y, sag, loops) {
  return;   // the offices no longer have garlands
  const w = (x1 - x0) / loops;
  for (let l = 0; l < loops; l++) for (let t = 0; t <= 1; t += .028) BEADS.push([x0 + (l + t) * w, y - sag * 4 * t * (1 - t), z]);
}
function grp() { const g = new THREE.Group(); g.userData.dyn = true; scene.add(g); return g; }
function fadeOf(mat) {
  if (!mat.userData.fade) {
    // a cut-out material (leaves) cuts at alpha * opacity, so its threshold fades with it; and its own shader edits (clone() drops them) come along
    mat.userData.fade = Object.assign(mat.clone(), { transparent: true, opacity: .22, depthWrite: false, alphaTest: mat.alphaTest * .22 });
    if (mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) { mat.userData.fade.onBeforeCompile = mat.onBeforeCompile; mat.userData.fade.customProgramCacheKey = () => mat.customProgramCacheKey() + '-fade'; }
  }
  return mat.userData.fade;
}
// meshes turn see-through while test() is true (used for anything that would hide the player)
function makeFader(meshes, test) {
  for (const m of meshes) { m.userData.mat = m.material; m.userData.fade = Array.isArray(m.material) ? m.material.map(fadeOf) : fadeOf(m.material); }
  FADERS.push({ meshes, test, faded: false });
}
const meshesOf = g => { const out = []; g.traverse(o => { if (o.isMesh) out.push(o); }); return out; };
// bakes a fading group (room, wall, baffles) down to one mesh per material so it costs a handful of draw calls
function compact(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), parts = new Map(), keep = [];
  for (const o of meshesOf(g)) {
    if (o.isInstancedMesh || !o.geometry.attributes.uv) { keep.push(o); continue; }
    const flat = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    flat.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const list = Array.isArray(o.material) ? o.geometry.groups.map(gr => [o.material[gr.materialIndex], gr.start, gr.count]) : [[o.material, 0, flat.attributes.position.count]];
    for (const [mat, start, count] of list) { if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push({ g: flat, start, count }); }
    o.parent.remove(o);
  }
  for (const [mat, list] of parts) {
    let n = 0; for (const p of list) n += p.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let k = 0;
    for (const { g: q, start, count } of list) {
      const A = q.attributes;
      pos.set(A.position.array.subarray(start * 3, (start + count) * 3), k * 3); nor.set(A.normal.array.subarray(start * 3, (start + count) * 3), k * 3);
      uv.set(A.uv.array.subarray(start * 2, (start + count) * 2), k * 2); k += count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent; m.receiveShadow = true; g.add(m); keep.push(m);
  }
  return keep;
}

// for a figure with moving parts (a robot, a toy train): within each group, the plain meshes that hang directly off it and share a material
// become one mesh, in that group's own space, so they still move with it. Meshes that move, swap material or blink by themselves go in
// `keep`; transparent ones and anything with children of its own are left as they are. Returns how many meshes were folded away.
function mergeSiblings(root, keep = new Set()) {
  const parents = []; root.traverse((o) => { if (o.children.length) parents.push(o); });
  let saved = 0;
  for (const P of parents) {
    const groups = new Map();
    for (const o of P.children) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || keep.has(o) || Array.isArray(o.material) || o.material.transparent || !o.visible || o.userData.click || o.userData.dyn) continue;
      const k = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '') + o.renderOrder;
      if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const parts = list.map((o) => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrix); return q; });
      let n = 0; for (const q of parts) n += q.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let k = 0;
      for (const q of parts) {
        const c = q.attributes.position.count; pos.set(q.attributes.position.array, k * 3);
        if (q.attributes.normal) nor.set(q.attributes.normal.array, k * 3);
        if (q.attributes.uv) uv.set(q.attributes.uv.array, k * 2);
        k += c;
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder;
      for (const o of list) P.remove(o);
      P.add(m); saved += list.length - 1;
    }
  }
  return saved;
}

function officeMaterials() {
  const TAU = Math.PI * 2;
  const T = {};
  const floorDraw = (random) => (g, W, H) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = Math.sin(x / W * TAU * 3 + Math.sin(y / H * TAU * 2) * 2) * Math.sin(y / H * TAU * 3 + x / W * TAU);
      P(g, x, y, [98, 110, 124], 1 + n * .08 + (random() - .5) * .04);
    }
  };
  T.floor = refineTexture(canvasTex(64, 64, floorDraw(rnd)), 160, 160, (g, W, H) => {
    floorDraw(decorRandom)(g, W, H);
    for (let i = 0; i < 260; i++) P(g, decorRandom() * W | 0, decorRandom() * H | 0, [128, 140, 154]);   // polished concrete flecks
  });
  // the feature wall's tiles: an eight-point star in rust with navy florals
  T.tile = canvasTex(32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const u = (x + .5) / 16 - 1, v = (y + .5) / 16 - 1, au = Math.abs(u), av = Math.abs(v);
      const star = Math.min(Math.max(au, av), (au + av) / 1.414);
      let c = [234, 226, 210];
      if (star > .56 && star < .74) c = [198, 108, 44];
      else if (star <= .6) {
        const a = Math.atan2(v, u), r = Math.hypot(u, v), petal = Math.cos(a * 8) * .5 + .5;
        if (r < .18) c = [206, 124, 52];
        else if (r < .48 && petal > .62 - r * .6) c = [50, 68, 108];
        else if (r < .56 && petal > .35) c = [126, 146, 178];
      } else {
        const cu = 1 - au, cv = 1 - av, rc = Math.hypot(cu, cv);
        if (rc < .2) c = [50, 68, 108]; else if (rc < .29) c = [212, 140, 70];
        else if (Math.abs(cu - cv) < .07 && rc < .5) c = [50, 68, 108];
      }
      P(g, x, y, c, 1 + (rnd() - .5) * .06);
    }
  }, { nearest: true });
  T.walnut = canvasTex(32, 32, (g, W, H) => { for (let x = 0; x < W; x++) { const b = 1 + Math.sin(x * .9) * .06 + (rnd() - .5) * .08; for (let y = 0; y < H; y++) P(g, x, y, [122, 76, 42], b * (1 + (rnd() - .5) * .05)); } });
  T.slat = canvasTex(16, 16, (g, W, H) => { for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) P(g, x, y, palRGB(PAL.woodDeep, .96), x % 4 === 0 ? .72 : 1 + (rnd() - .5) * .08); }, { nearest: true });
  const weave = (base, amt) => (g, W, H) => { noiseFill(g, W, H, base, amt, 1, decorRandom); for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2; x < W; x += 2) P(g, x, y, base, .94); };
  T.felt = refineTexture(canvasTex(16, 16, (g, W, H) => noiseFill(g, W, H, [204, 180, 142], .08)), 32, 32, weave([204, 180, 142], .08));
  T.fabric = refineTexture(canvasTex(16, 16, (g, W, H) => noiseFill(g, W, H, [158, 158, 152], .1)), 32, 32, weave([158, 158, 152], .1));
  T.navy = refineTexture(canvasTex(16, 16, (g, W, H) => noiseFill(g, W, H, palRGB(PAL.periwinkle, .78), .1)), 32, 32, weave(palRGB(PAL.periwinkle, .78), .1));
  T.window = refineTexture(canvasTex(32, 32, (g, W, H) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c;
      if (y < 17) c = y % 3 === 2 ? [196, 188, 170] : [218, 210, 192];                    // roller blind
      else c = [176, 204, 200];
      if (x === 0 || y === 17) c = [64, 66, 70];
      P(g, x, y, c, 1 + (rnd() - .5) * .05);
    }
    for (let i = 0; i < 9; i++) {                                                          // trees outside
      const bx = 2 + rnd() * 28 | 0, by = 20 + rnd() * 10 | 0, r = 2 + rnd() * 3, c = rnd() < .5 ? [86, 128, 74] : [112, 152, 90];
      for (let yy = 18; yy < H; yy++) for (let xx = 1; xx < W; xx++) if (Math.hypot(xx - bx, (yy - by) * 1.2) < r) P(g, xx, yy, c, 1 + (rnd() - .5) * .15);
    }
  }, { nearest: true }), 64, 64, (g, W, H) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = y < 34 ? (y % 4 === 3 ? [190, 182, 164] : y % 4 === 0 ? [230, 222, 204] : [216, 208, 190]) : [182, 210, 206];   // roller blind slats, then pale sky
      P(g, x, y, c, 1 + (decorRandom() - .5) * .04);
    }
    for (let i = 0; i < 28; i++) {                                                                    // tree crowns: lit tops, dark undersides
      const bx = decorRandom() * W, by = 40 + decorRandom() * 22, r = 3 + decorRandom() * 5, tone = [[78, 122, 66], [96, 140, 76], [66, 108, 60]][i % 3];
      for (let yy = 35; yy < H; yy++) for (let xx = 1; xx < W; xx++) {
        const dy = yy - by; if (Math.hypot(xx - bx, dy * 1.15) >= r) continue;
        P(g, xx, yy, tone, (dy < -r * .3 ? 1.22 : dy > r * .45 ? .8 : 1) * (1 + (decorRandom() - .5) * .12));
      }
    }
    g.fillStyle = PAL.plum; g.fillRect(0, 0, 1, H); g.fillRect(0, 34, W, 1);
  });
  T.exit = canvasTex(32, 64, (g, W, H) => {
    noiseFill(g, W, H, [112, 114, 116], .05);
    g.fillStyle = '#4a4c50'; g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, H); g.fillRect(W - 2, 0, 2, H);
    g.fillStyle = '#1f9a52'; g.fillRect(5, 6, 22, 9); g.fillStyle = '#eafff0'; g.fillRect(8, 9, 16, 1); g.fillRect(8, 12, 12, 1);
    g.fillStyle = '#9ec4d6'; g.fillRect(6, 19, 6, 8);
    g.fillStyle = '#d8d8d8'; g.fillRect(4, 34, 24, 2); g.fillStyle = '#1f9a52'; g.fillRect(9, 39, 14, 6);
  }, { nearest: true });
  T.carrom = canvasTex(32, 32, (g, W, H) => {
    noiseFill(g, W, H, [230, 204, 156], .05);
    g.fillStyle = PAL.brown; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3); g.fillRect(0, 0, 3, H); g.fillRect(W - 3, 0, 3, H);
    g.fillStyle = '#111'; for (const [x, y] of [[3, 3], [26, 3], [3, 26], [26, 26]]) g.fillRect(x, y, 3, 3);
    g.fillStyle = '#b8322a'; g.fillRect(14, 14, 4, 4); g.fillStyle = PAL.brown;
    for (const k of [7, 24]) { g.fillRect(7, k, 18, 1); g.fillRect(k, 7, 1, 18); }
  }, { nearest: true });
  T.lotusR = lotusTex('#d8443a', '#f2c14e'); T.lotusB = lotusTex('#2d4f8e', '#9ec4ff');
  function lotusTex(a, b) {
    return canvasTex(24, 24, g => {
      g.fillStyle = a;
      for (let i = -2; i <= 2; i++) { g.save(); g.translate(12, 20); g.rotate(i * .5); g.beginPath(); g.ellipse(0, -8, 3.2, 8, 0, 0, 6.3); g.fill(); g.restore(); }
      g.fillStyle = b; g.beginPath(); g.ellipse(12, 13, 2.5, 5, 0, 0, 6.3); g.fill(); g.fillRect(11, 20, 2, 4);
    }, { nearest: true });
  }
  MAT.oFloor = std(T.floor, 5, { roughness: 1, metalness: 0 });   // matte: no light spots on the floor
  MAT.tile = std(T.tile, .9); MAT.walnut = std(T.walnut, 1); MAT.slat = std(T.slat, .5);
  MAT.felt = std(T.felt, 1); MAT.fabric = std(T.fabric, 1); MAT.navy = std(T.navy, 1);
  MAT.navy2 = std(T.navy, 1, { side: THREE.DoubleSide }); MAT.navy2.color.setRGB(1.45, 1.45, 1.5);
  MAT.navy3 = std(T.navy, 1); MAT.navy3.color.setRGB(1.3, 1.3, 1.35);
  MAT.white = new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: .6 });
  MAT.charcoal = new THREE.MeshStandardMaterial({ color: PAL.plum, roughness: .8 });
  MAT.chrome = new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: .25, metalness: .8 });
  MAT.window = std(T.window, 2, { emissive: 0xffffff, emissiveMap: T.window, emissiveIntensity: .55 });
  // the HQ and ABZ window walls: plain glass panes, and their frame posts in a warm stone grey that goes with the plaster and wood
  MAT.paneGlass = new THREE.MeshStandardMaterial({ color: 0xe6f2f4, roughness: .05, metalness: 0, transparent: true, opacity: .18, depthWrite: false });
  MAT.paneFrame = new THREE.MeshStandardMaterial({ color: 0xb9ad96, roughness: .7, metalness: 0 });
  MAT.pane = new THREE.MeshStandardMaterial({ color: 0xd2e8ee, transparent: true, opacity: .16, roughness: .05, depthWrite: false });
  MAT.ledStrip = new THREE.MeshStandardMaterial({ color: 0xffc070, emissive: 0xffa040, emissiveIntensity: 2.2 });
  MAT.shade = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, emissive: 0xffc888, emissiveIntensity: .45, side: THREE.DoubleSide });
  MAT.monitor = new THREE.MeshStandardMaterial({ map: TX.screen, emissive: 0xffffff, emissiveMap: TX.screen, emissiveIntensity: .5 });
  MAT.screens = screenTextures().map(t => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }));
  const code = MAT.screens[0].map; anim.push(t => { code.offset.y = Math.floor(t * 2.5) / 20; });
  MAT.pink = new THREE.MeshStandardMaterial({ color: 0xe8a596, roughness: .7 });
  MAT.exit = std(T.exit, 0, { emissive: 0xffffff, emissiveMap: T.exit, emissiveIntensity: .15 });
  T.marble = canvasTex(32, 32, (g, W, H) => {
    noiseFill(g, W, H, palRGB(PAL.blush, 1.02), .06);   // soft rose marble, was near-black
    for (let v = 0; v < 3; v++) { let x = rnd() * W, y = 0; while (y < H) { P(g, (x | 0 + W) % W, y | 0, palRGB(PAL.stoneDeep, .85), 1 - rnd() * .3); x += (rnd() - .4) * 1.6; y += .7; } }
  });
  MAT.marble = std(T.marble, 1, { roughness: .3, metalness: .1 });
  MAT.steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: .3, metalness: .7 });
  MAT.elecSign = std(canvasTex(48, 16, g => { g.fillStyle = '#c0281c'; g.fillRect(0, 0, 48, 16); g.fillStyle = '#fff'; g.font = `600 7px ${SIGN_FONT}`; g.textBaseline = 'middle'; g.fillText('ELECTRICAL', 3, 5); g.fillText('ROOM', 3, 12); g.fillStyle = '#ffd23a'; g.fillRect(38, 4, 6, 8); }), 0);
  MAT.carrom = std(T.carrom, 0);
  MAT.greenTile = std(canvasTex(16, 16, g => { g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#2e7a5a'; g.beginPath(); g.moveTo(8, 1); g.lineTo(15, 8); g.lineTo(8, 15); g.lineTo(1, 8); g.fill(); g.fillStyle = PAL.plum; for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]]) g.fillRect(x, y, 1, 1); }, { nearest: true }), 0);
  MAT.greenTile.map.repeat.set(12, 1);
  MAT.cabinet = new THREE.MeshStandardMaterial({ color: PAL.paint, roughness: .7, metalness: 0 });
  MAT.yellowBoard = new THREE.MeshStandardMaterial({ color: 0xf2c418, roughness: .7 });
  MAT.lotusR = new THREE.MeshStandardMaterial({ map: T.lotusR, alphaTest: .5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: T.lotusR, emissiveIntensity: .3 });
  MAT.lotusB = new THREE.MeshStandardMaterial({ map: T.lotusB, alphaTest: .5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: T.lotusB, emissiveIntensity: .3 });
}

// pixel-art screens: code editor, spreadsheet, team chat, dashboard, video call, document
function screenTextures() {
  const R = decorRandom, scr = (bg, draw) => canvasTex(32, 20, g => { g.fillStyle = bg; g.fillRect(0, 0, 32, 20); draw(g); }, { nearest: true });
  const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  return [
    scr(PAL.plum, g => { for (let y = 0; y < 20; y++) { const ind = 2 + (R() * 3 | 0) * 2; px(g, '#3a4a5c', 0, y, 1); px(g, ['#7fe6ff', '#ffd27a', '#c39bff', '#8ee07a'][R() * 4 | 0], ind, y, 3 + (R() * 14 | 0)); } }),
    scr('#f4f6f2', g => { for (let y = 0; y < 20; y += 3) px(g, '#c8d2c4', 0, y, 32); for (let x = 0; x < 32; x += 8) px(g, '#c8d2c4', x, 0, 1, 20); px(g, '#2f8a4e', 0, 0, 32, 2); for (let i = 0; i < 18; i++) px(g, '#6b7a6a', 1 + (R() * 4 | 0) * 8, 4 + (R() * 5 | 0) * 3, 3 + (R() * 3 | 0)); }),
    scr('#f2f0f6', g => { px(g, PAL.plum, 0, 0, 7, 20); for (let y = 2; y < 18; y += 3) px(g, '#9a86c4', 1, y, 4); for (let y = 2; y < 18; y += 4) { px(g, ['#e08a6a', '#6ab0e0', '#8ac46a'][R() * 3 | 0], 9, y, 2, 2); px(g, '#6a6874', 12, y, 6 + (R() * 13 | 0)); px(g, '#a8a6b0', 12, y + 1, 4 + (R() * 9 | 0)); } }),
    scr(PAL.plum, g => { px(g, PAL.plum, 1, 1, 30, 18); for (let i = 0; i < 6; i++) { const h = 3 + (R() * 11 | 0); px(g, ['#5fc0b0', '#ffb347', '#7fa8ff'][i % 3], 3 + i * 4, 17 - h, 3, h); } let y = 9; for (let x = 2; x < 30; x++) { y = Math.max(3, Math.min(8, y + (R() * 3 | 0) - 1)); px(g, '#ff6f91', x, y); } }),
    scr(PAL.plum, g => { for (const [x, y, c] of [[1, 1, '#4a6a8a'], [17, 1, '#6a5a4a'], [1, 11, '#5a7a5a'], [17, 11, '#7a5a6a']]) { px(g, c, x, y, 14, 8); px(g, '#e8c8a8', x + 5, y + 2, 4, 4); px(g, PAL.plum, x + 4, y + 6, 6, 2); } px(g, '#6ee07a', 0, 0, 16, 1); px(g, '#6ee07a', 0, 0, 1, 10); }),
    scr('#fbfaf6', g => { px(g, '#2d5fa8', 4, 2, 18, 2); for (let y = 6; y < 19; y += 2) px(g, '#8a8a94', 4, y, 18 + (R() * 7 | 0) - (y % 6 === 0 ? 6 : 0)); px(g, '#e4e2dc', 26, 2, 5, 16); }),
  ];
}
let screenTurn = 0;
const nextScreen = () => MAT.screens[screenTurn++ % MAT.screens.length];
// a keyboard and mouse at a seat; `toward` is the direction the person sits (+1 / -1 along z), y the desk top
function keyboardAt(x, y, z, toward, p) {
  box(.4, .02, .13, MAT.charcoal, x, y, z, { p }); box(.36, .005, .1, MAT.chrome, x, y + .02, z, { p });
  box(.06, .02, .1, MAT.charcoal, x + .3, y, z + toward * .02, { p });
}
// lived-in desks: a sheet or two of paper, or a mug
function deskClutter(x, y, z, p) {
  const r = decorRandom();
  if (r < .3) box(.21, .006, .3, MAT.white, x, y, z, { p, ry: (decorRandom() - .5) * .6 });
  else if (r < .55) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .1, 10), [MAT.white, MAT.pink, MAT.navy3][decorRandom() * 3 | 0]), p); m.position.set(x, y + .05, z); }
}
function chandelier(x, z, y = 3.25) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 2.6, 6), MAT.chrome); rod.position.y = 1.3; g.add(rod);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.09, .05, .55, 8), MAT.chrome); g.add(hub);
  const shade = new THREE.CylinderGeometry(.08, .14, .2, 10, 1, true), cone = new THREE.ConeGeometry(.05, .16, 6);
  for (const [n, r, h] of [[8, .58, 0], [5, .3, .3]]) for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + h, sx = Math.cos(a) * r, sz = Math.sin(a) * r;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(r, .02, .02), MAT.chrome); arm.position.set(sx / 2, h - .12, sz / 2); arm.rotation.y = -a; g.add(arm);
    const s = new THREE.Mesh(shade, MAT.shade); s.position.set(sx, h + .02, sz); g.add(s);
    const c = new THREE.Mesh(cone, MAT.chrome); c.rotation.x = Math.PI; c.position.set(sx, h - .14, sz); g.add(c);
  }
  pointLight(KIT_ZONE, 0xffcf94, 1.9, 10, x, y - .5, z);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: TX.glow, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(x, .03, z); pool.userData.dyn = true; scene.add(pool);   // warm light pool on the floor
}
function chair(x, z, side, p, m = MAT.charcoal) {
  box(.5, .08, .48, m, x, .42, z, { p }); box(.48, .56, .05, m, x, .55, z + side * .24, { p });
  box(.05, .38, .05, MAT.chrome, x, .05, z, { p }); box(.56, .04, .06, MAT.charcoal, x, .02, z, { p }); box(.06, .04, .56, MAT.charcoal, x, .02, z, { p });
}
// the mesh task chair (CB 3rd floor's, from the photos), in any colours: { frame, seat, mesh (hex), meshBg, meshDot (css) } -> a chair(x, z, side, p) like the kit's.
// A fabric seat with a rounded front, a tall mesh back in a frame pinched at the waist and leaning back, T armrests, a gas column, a five-star base on twin casters.
function meshTaskChair(o) {
  const frameK = new THREE.MeshStandardMaterial({ color: o.frame, roughness: .55 }), seatK = new THREE.MeshStandardMaterial({ color: o.seat, roughness: .9 });
  const meshK = new THREE.MeshStandardMaterial({ color: o.mesh, roughness: .8, transparent: true, opacity: .88, map: canvasTex(32, 32, (g) => { g.fillStyle = o.meshBg; g.fillRect(0, 0, 32, 32); g.fillStyle = o.meshDot; for (let y = 0; y < 32; y += 3) for (let x = (y / 3 % 2) * 1.5; x < 32; x += 3) g.fillRect(x, y, 1.6, 1.6); }, { keep: true }) });
  meshK.map.wrapS = meshK.map.wrapT = THREE.RepeatWrapping; meshK.map.repeat.set(4, 5);
  const seatGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-.25, -.22); sh.lineTo(.25, -.22); sh.quadraticCurveTo(.27, .2, .2, .26); sh.lineTo(-.2, .26); sh.quadraticCurveTo(-.27, .2, -.25, -.22); const g = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 3 }); g.rotateX(Math.PI / 2); return g; })();
  const casterGeo = new THREE.CylinderGeometry(.03, .03, .035, 10);
  return (x, z, side, p) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = side > 0 ? 0 : Math.PI; (p || scene).add(g);   // built with its back on +z, like the kit chair at side +1
    // the base: five legs, twin-wheel casters, the gas column
    for (let i = 0; i < 5; i++) { const a = i * 1.2566, leg = new THREE.Mesh(new THREE.BoxGeometry(.04, .035, .3), frameK); leg.rotation.y = a; leg.position.set(Math.sin(a) * .15, .07, Math.cos(a) * .15); g.add(leg);
      for (const o of [-.012, .012]) { const c = new THREE.Mesh(casterGeo, frameK); c.rotation.z = Math.PI / 2; c.position.set(Math.sin(a) * .3 + o, .03, Math.cos(a) * .3); g.add(c); } }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .34, 8), frameK); col.position.y = .24; g.add(col);
    // the seat, soft black fabric
    const st = new THREE.Mesh(seatGeo, seatK); st.position.set(0, .5, -.02); g.add(st);
    // the back: two black side rails pinched at the waist, a top bar and a lumbar bar, the mesh between them, leaning back
    const bk = new THREE.Group(); bk.position.set(0, .5, .24); bk.rotation.x = .16; g.add(bk);
    for (const sx of [-1, 1]) {
      const lo = new THREE.Mesh(new THREE.BoxGeometry(.035, .3, .04), frameK); lo.position.set(sx * .2, .2, .02); lo.rotation.z = sx * -.12; bk.add(lo);
      const hi = new THREE.Mesh(new THREE.BoxGeometry(.035, .42, .04), frameK); hi.position.set(sx * .23, .55, 0); hi.rotation.z = sx * .06; bk.add(hi);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(.5, .045, .045), frameK); top.position.set(0, .77, 0); bk.add(top);
    const lum = new THREE.Mesh(new THREE.BoxGeometry(.38, .04, .04), frameK); lum.position.set(0, .08, .03); bk.add(lum);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.44, .66, .012), meshK); mesh.position.set(0, .44, 0); bk.add(mesh);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(.08, .2, .05), frameK); spine.position.set(0, .45, .2); spine.rotation.x = .5; g.add(spine);
    // T armrests on tall posts
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.04, .22, .07), frameK); post.position.set(sx * .27, .63, .02); g.add(post);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(.08, .03, .26), frameK); pad.position.set(sx * .27, .75, -.02); g.add(pad);
    }
  };
}
function deskPlant(x, y, z, p) {
  const pot = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .16, 8), MAT.pink), p); pot.position.set(x, y + .08, z);
  if (Greenery.on()) { const into = p ? Greenery.local() : null; Greenery.plantIn(x, y + .16, z, .42, null, into); if (into) Greenery.defer(p, into); return; }
  const l = add(new THREE.Mesh(jitterSphere(.13, 1), MAT.leafA), p); l.position.set(x, y + .24, z);
}
// two rows of benching desks facing each other across a fabric screen, centred on (cx, cz);
// ns = true turns the row to run north-south; o.pitch is the width per seat, o.tight uses real 60 cm desks; o.top and o.leg the desk tops' and legs' materials (walnut, white);
// o.hz the collider's half-depth (1.5 takes in the chairs; the desks alone are about .95, which leaves an aisle between close rows)
function deskCluster(cx, cz, cols, ns, o = {}) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz); if (ns) g.rotation.y = Math.PI / 2; scene.add(g);
  const P = o.pitch ?? 1.6, len = cols * P, x0 = -len / 2 + P / 2, dd = o.tight ? .32 : .45, cz2 = o.tight ? .9 : 1.15;
  for (const side of [-1, 1]) {
    const dz = side * dd;
    box(len, .05, o.tight ? .62 : .86, o.top || MAT.walnut, 0, .72, dz, { p: g });
    for (let i = 0; i <= cols; i++) box(.06, .72, o.tight ? .56 : .8, o.leg || MAT.white, x0 - P / 2 + i * P, 0, dz, { p: g });
    for (let i = 0; i < cols; i++) {
      const x = x0 + i * P;
      box(.42, .58, .5, MAT.white, x + .5, 0, dz, { p: g });
      box(.64, .4, .04, MAT.charcoal, x - .1, .9, side * .13, { p: g }); box(.6, .34, .02, nextScreen(), x - .1, .93, side * .155, { p: g });
      box(.06, .14, .06, MAT.charcoal, x - .1, .77, side * .1, { p: g });
      keyboardAt(x - .1, .77, side * (o.tight ? .42 : .5), side, g); deskClutter(x + .2, .77, side * (o.tight ? .55 : .7), g);
      chair(x - .1, side * cz2, side, g);
      if (rnd() < .45) deskPlant(x + .45, .77, dz + side * .1, g);
      if (rnd() < .4) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .26, 8), MAT.chrome), g); b.position.set(x + .25, .9, dz - side * .05); }
      if (rnd() < .35) box(.42, .02, .3, MAT.chrome, x - .45, .77, dz + side * .1, { p: g });
    }
  }
  box(len, .46, .05, MAT.fabric, 0, .77, 0, { p: g });
  box(len - .1, .42, .03, MAT.white, 0, .22, 0, { p: g });   // white modesty panel under the screens
  const hx = len / 2 + .1, hz = o.hz ?? (o.tight ? 1.2 : 1.5);
  if (ns) colBox(cx - hz, cz - hx, cx + hz, cz + hx); else colBox(cx - hx, cz - hz, cx + hx, cz + hz);
}
// walnut meeting room. `front` ('n', 'e' or 'w') gets the glass, door and garlands; the south wall is cut low so you can look in
// o.table 'long' or 'round', o.seats per side, o.doorAt (distance of the door along the front), o.sMat for a full-height south wall, o.sGlass for a glass one,
// o.wall the walls' and frames' material (walnut by default), o.top the table top's, o.doorW the doorway's width (1.2),
// o.table 'none' and o.tv false leave the room empty for o.dress(g) to furnish
function room(x0, z0, x1, z1, front, name, lines, o = {}) {
  const g = grp(), H = 3, czr = (z0 + z1) / 2, WM = o.wall || MAT.walnut, zn = KIT_ZONE;
  const sides = { n: [x0, z0, x1, z0], s: [x0, z1, x1, z1], w: [x0, z0, x0, z1], e: [x1, z0, x1, z1] };
  let door, plate;
  for (const k in sides) {
    const [a, b, c, d] = sides[k], horiz = b === d, len = horiz ? c - a : d - b;
    const put = (t0, t1, y, h, mat, thick, cast = true) => {
      const m = (t0 + t1) / 2, w = t1 - t0;
      if (horiz) box(w, h, thick, mat, a + m, y, b, { p: g, cast }); else box(thick, h, w, mat, a, y, b + m, { p: g, cast });
    };
    const col = (t0, t1) => horiz ? colBox(a + t0, b - .12, a + t1, b + .12) : colBox(a - .12, b + t0, a + .12, b + t1);
    if (k === front) {
      const hw = (o.doorW ?? 1.7) / 2, dm = o.doorAt ?? Math.min(len / 2 + .5, len - Math.min(.8, len * .15) - hw - .05), d0 = dm - hw, d1 = dm + hw, e = Math.min(.8, len * .15, d0 - .05, len - d1 - .05);   // the end posts never cover a door near a corner
      put(0, e, 0, H, WM, .2); put(len - e, len, 0, H, WM, .2); col(0, e); col(len - e, len);
      for (const [t0, t1] of [[e, d0], [d1, len - e]]) if (t1 - t0 > .05) { put(t0, t1, .1, H - .22, MAT.pane, .05, false); put(t0, t1, 0, .1, WM, .14); put(t0, t1, H - .12, .12, WM, .14); col(t0, t1); }
      put(d0, d1, H - .5, .5, WM, .2);
      const off = k === 'e' ? .14 : -.14;
      for (const t of [e, d0 - .08, d1 + .08, len - e]) horiz ? garlandV(a + t, b + off, .1, H - .15) : garlandV(a + off, b + t, .1, H - .15);
      door = horiz ? [a + dm, b - .9] : [a + (k === 'e' ? .9 : -.9), b + dm];
      plate = horiz ? [a + dm, H - .25, b + off * .8, 0] : [a + off * .8, H - .25, b + dm, Math.PI / 2];
    } else if (k === 's') {
      if (o.sGlass) { put(0, len, .1, H - .22, MAT.pane, .05, false); put(0, len, 0, .1, WM, .14); put(0, len, H - .12, .12, WM, .14); }
      else put(0, len, 0, o.sMat ? H : 1.1, o.sMat || WM, .2);
      col(0, len);
    }
    else { put(0, len, 0, H, WM, .2); col(0, len); }
  }
  g.add(signBoard(name, plate[0], plate[1], plate[2], 1.15, .36, plate[3], { size: 17, bg: PAL.brown, w: 160, h: 52 }));
  if (o.bare) { const kz = KIT_ZONE; makeFader(compact(g), () => hero.zone === kz && hero.x > x0 - .6 && hero.x < x1 + .6 && hero.y < z1 && hero.y > z0 - 8); INTER.push({ x: door[0], z: door[1], r: 1.4, label: name, verb: 'Read', act: () => talk(name, lines) }); return g; }   // o.bare: the walls, glass, door and sign only; the caller furnishes it
  // inside: round table, four chairs, a TV on the wall facing the door
  const tx = (x0 + x1) / 2, tz = czr;
  const W = x1 - x0, D = z1 - z0;
  if (o.table === 'none') { /* the caller furnishes it, in o.dress */ } else if (o.table ? o.table === 'long' : !o.small && Math.max(W, D) > 7 && Math.min(W, D) > 4.4) {
    // conference room: long table down the long side of the room, chairs on both sides
    const along = o.along ?? W >= D, L = (along ? W : D) * (along === (W >= D) ? .58 : .75), n = o.seats ?? Math.floor(L / .9);
    along ? box(L, .06, 1.4, o.top || MAT.walnut, tx, .72, tz, { p: g }) : box(1.4, .06, L, o.top || MAT.walnut, tx, .72, tz, { p: g });
    for (const t of [-L / 2 + .4, L / 2 - .4]) along ? box(.1, .72, 1.1, MAT.charcoal, tx + t, 0, tz, { p: g }) : box(1.1, .72, .1, MAT.charcoal, tx, 0, tz + t, { p: g });
    for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
      const t = -L / 2 + (i + .5) * L / n;
      along ? chair(tx + t, tz + sd * 1.05, sd, g) : chair(tx + sd * 1.05, tz + t, sd, g);
    }
    along ? colBox(tx - L / 2 - .2, tz - 1.4, tx + L / 2 + .2, tz + 1.4) : colBox(tx - 1.4, tz - L / 2 - .2, tx + 1.4, tz + L / 2 + .2);
  } else {
    const tr = Math.min(.75, Math.min(W, D) / 2 - .65), cr = tr + .35;
    const top = add(new THREE.Mesh(new THREE.CylinderGeometry(tr, tr, .05, 20), o.top || MAT.walnut), g); top.position.set(tx, .74, tz);
    box(.12, .72, .12, MAT.charcoal, tx, 0, tz, { p: g });
    for (let i = 0; i < 4; i++) { const an = i * 1.57 + .6; box(.42, .45, .42, MAT.fabric, tx + Math.cos(an) * cr, 0, tz + Math.sin(an) * cr, { p: g }); }
    colCirc(tx, tz, cr + .2);
  }
  const slide = std(ledTex([name, 'AI literacy · 101'], '#e8f0ff', 256, 128), 0);
  const tv = new THREE.Mesh(new THREE.BoxGeometry(2, 1.12, .06), [MAT.charcoal, MAT.charcoal, MAT.charcoal, MAT.charcoal, slide, MAT.charcoal]);
  if (front === 'w') { tv.position.set(x1 - .15, 1.65, czr); tv.rotation.y = -Math.PI / 2; } else { tv.position.set(x0 + .15, 1.65, czr); tv.rotation.y = Math.PI / 2; }
  if (o.tv !== false) g.add(tv);
  if (o.dress) o.dress(g);   // the caller's own furniture, inside the room's group so it fades with it
  makeFader(compact(g), () => hero.zone === zn && hero.x > x0 - .6 && hero.x < x1 + .6 && hero.y < z1 && hero.y > z0 - 8);
  INTER.push({ x: door[0], z: door[1], r: 1.4, label: name, verb: 'Read', act: () => talk(name, lines) });
}
function sofa(x, z, ry, s = 1, m = MAT.navy3) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.x = s; scene.add(g);
  box(2.6, .42, .9, m, 0, 0, 0, { p: g }); box(2.6, .55, .26, m, 0, .42, -.32, { p: g });
  for (const s of [-1, 1]) box(.26, .62, .9, m, s * 1.3, 0, 0, { p: g });
  for (const s of [-1, 1]) box(1.15, .12, .66, m, s * .6, .42, .1, { p: g });
  const c = Math.abs(Math.sin(ry)) > .5; const L = 1.5 * s; colBox(x - (c ? .55 : L), z - (c ? L : .55), x + (c ? .55 : L), z + (c ? L : .55));
}
function tubChair(x, z) {
  const o = add(new THREE.Mesh(new THREE.CylinderGeometry(.46, .4, .62, 16, 1, true), MAT.navy2)); o.position.set(x, .31, z);
  const s = add(new THREE.Mesh(new THREE.CylinderGeometry(.39, .39, .4, 16), MAT.navy3)); s.position.set(x, .2, z);
  colCirc(x, z, .45);
}
function bigPlant(x, z) {
  const p = add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .24, .55, 12), MAT.white)); p.position.set(x, .275, z);
  if (Greenery.on()) { for (let i = 0; i < 12; i++) rnd(); Greenery.plantIn(x, .55, z, 1.9); colCirc(x, z, .35); return; }   // High: a leafy plant of the place's own kind; the layout's random draws taken all the same
  for (let i = 0; i < 4; i++) { const l = add(new THREE.Mesh(jitterSphere(rr(.32, .45), 1), MAT.leafA)); l.position.set(x + rr(-.25, .25), .8 + i * .38, z + rr(-.2, .2)); }
  colCirc(x, z, .35);
}
function stool(x, z) {
  box(.05, .75, .05, MAT.chrome, x, 0, z); box(.4, .02, .4, MAT.charcoal, x, .02, z);
  const s = add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .07, 12), MAT.charcoal)); s.position.set(x, .8, z);
}

// every office carrom board but ABZ's plays the one game, at the HQ second floor's table (carrom-world.js draws it there): walk there under the fade, then open it
let CARROM_AT = null;   // set by office-hq.js: where you stand to play
function playCarrom() {
  if (traveling || !CARROM_AT || !TF.carrom) return;
  if (hero.zone === 'lab') return TF.carrom.open();
  travel({ to: 'lab', at: CARROM_AT, dir: 'up' });
  const w = setInterval(() => { if (!traveling && hero.zone === 'lab') { clearInterval(w); TF.carrom.open(); } }, 100);
}
