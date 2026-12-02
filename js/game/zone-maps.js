// TokenFall: the map of wherever you are (M, away from the lobby; world-map.js draws the lobby's own). Pune shows the street with Calfus HQ
// (Crescent Bay) and ABZ and how far apart they are; Calfus HQ shows its three floors side by side; the airport its ground floor and 1st floor
// (tabs); the ABZ, Bengaluru and US offices and the walk-in carriage their own floor. Every map is the place as built: at boot, before the static
// batch merges thousands of meshes into a few (effects.js mergeStatic), capture() keeps each mesh's footprint, height and material, and a map is
// drawn from those the first time it opens: the floor plate as a little slab, floors and rugs flat, everything that stands up as a block, a round
// pot or a leafy ball seen from the south and above like the game's camera, cut off at hip height indoors so walls read as a plan and the
// ceiling never hides the room. Names, exits and "you are here" go on an SVG over it, from the live registries (INTER, PORTALS, WALK), so a
// moved desk or room moves on the map too. On your own floor a click on a name or the floor runs you there (walk-to.js walkStartAt).
// Classic script: shares one global scope with the other js/game files.
(() => {
  // ---------------------------------------------------------------- what each map shows
  // rect: the slab, in the zone's own metres (else the zone's walkable rects); mode 'in' cuts everything at cut m over the floor, 'out' squeezes tall
  // things (towers stay towers, without hiding the street); el: the view's elevation in degrees (90 = straight down)
  const VIEWS = {
    pune: { zone: 'pune', mode: 'out', rect: [-44, -26, 134, 64], el: 58, tab: 'Pune' },
    lab: { zone: 'lab', mode: 'in', tab: 'Floor 2', cut: 1.7 },
    cb3: { zone: 'cb3', mode: 'in', tab: 'Floor 3', cut: 1.7 },
    lab4: { zone: 'lab4', mode: 'in', tab: 'Floor 4', cut: 1.7 },
    airport: { zone: 'airport', mode: 'in', rect: [-17, -26, 17, 11.5], tab: 'Ground floor', cut: 1.9 },
    airport1: { zone: 'airport1', mode: 'in', rect: [-17, -11, 21.5, 11.5], tab: '1st floor', cut: 1.9, base: () => (typeof AP_UP !== 'undefined' ? AP_UP.H : 8) },
    abz: { zone: 'abz', mode: 'in', tab: '15th floor', cut: 1.7 },
    blr: { zone: 'blr', mode: 'in', tab: 'Bengaluru', cut: 1.7 },
    us: { zone: 'us', mode: 'in', tab: 'Pleasanton', cut: 1.7 },
    carriage: { zone: 'carriage', mode: 'in', tab: 'Carriage', cut: 1.5 },
    // the lobby has its own map (world-map.js); it is captured only for the minimap. Its river and pond are shaders, so they are painted in
    lobby: { zone: 'lobby', mode: 'out', rect: [-58, -58, 58, 58], minimapOnly: true, water: (ctx, Pj) => {
      ctx.fillStyle = '#5fb8e8';
      if (typeof V_RIVER !== 'undefined') { const [a, b, c, d] = V_RIVER; ctx.fillRect(Pj.X(a), Pj.Y(b), Pj.X(c) - Pj.X(a), Pj.Y(d) - Pj.Y(b)); }
      if (typeof V_POND !== 'undefined') { const [x, z, r] = V_POND; ctx.beginPath(); ctx.ellipse(Pj.X(x), Pj.Y(z), r * Pj.s, r * Pj.s * Pj.CZ, 0, 0, Math.PI * 2); ctx.fill(); } } },
  };
  // layout 'side': every floor at once, side by side; 'tabs': one at a time, the floor you are on first
  const GROUPS = [
    { title: 'Pune', sub: 'Calfus HQ at Crescent Bay, and ABZ down the road', views: ['pune'], zones: ['pune'] },
    { title: 'Calfus HQ', sub: 'Crescent Bay, Balewadi · the lift and the fire stairs join every floor', views: ['lab', 'cb3', 'lab4'], zones: ['lab', 'cb3', 'lab4', 'stairs'], layout: 'side' },
    { title: 'Pune Airport', sub: 'The escalators and the glass lift join the two floors', views: ['airport', 'airport1'], zones: ['airport', 'airport1'], layout: 'tabs' },
    { title: 'ABZ Office', sub: 'Calfus on the 15th floor', views: ['abz'], zones: ['abz'] },
    { title: 'Calfus Bengaluru', sub: 'The Bengaluru office', views: ['blr'], zones: ['blr'] },
    { title: 'Calfus US', sub: 'Pleasanton, California', views: ['us'], zones: ['us'] },
    { title: 'Bengaluru Express', sub: 'The walk-in carriage at Platform 1', views: ['carriage'], zones: ['carriage'] },
  ];
  // what gets a name on the map. Indoors every interactable does, less seats; in Pune only these (label match → icon, shown as)
  const PUNE_TAGS = [['Bike taxi', 'bike', 'Bike taxi'], ['Fuel station', 'fuel', 'Fuel station'], ['Bus Stop', 'bus', 'Bus stop'], ['Skyline Tower', 'hq', 'Skyline Tower'], ['Tech Park', 'hq', 'Tech Park'],
    ['Amruttulya Chai', 'food', 'Khau galli'], ['Peepal katta', 'tree', 'Peepal katta'], ['Fruit Cart', 'food', 'Fruit cart'], ['Flower Stall', 'shop', 'Flower stall'], ['Two-wheeler parking', 'bike', 'Bikes'], ['Stack parker', 'car', 'Car park'],
    ['TokenRide scooters', 'bike', 'Scooters'], ['Coconut Water', 'cup', 'Coconut water']];
  const SKIP = /^(Sofa|Club chair|Lounge chair|Chair|Seat|Name plate|Electrical Duct|DG set|OWC|Waste bins|Service lift)$/;
  const ICON = [[/lift/i, 'lift'], [/stair|fire exit|emergency exit|fire door/i, 'stairs'], [/toilet|washroom/i, 'wc'], [/pantry|kitchen|chai|coffee|café|cafe/i, 'cup'],
    [/carrom|token tower|glass bridge|chess/i, 'game'], [/server|electrical/i, 'server'], [/front desk|biometric|escape plan|reception/i, 'info'], [/printer/i, 'print'],
    [/check-in|bag drop|priority/i, 'bag'], [/^gate|^board ·|^fly/i, 'plane'], [/duty free|shop/i, 'shop'], [/buffet|fruit|food/i, 'food'], [/view|window/i, 'view'], [/tree|atrium/i, 'tree'],
    [/compartment/i, 'sofa'], [/door/i, 'exit'], [/leaving/i, 'train'], [/whiteboard/i, 'board'], [/workspace|collab|waiting/i, 'desk'], [/storage/i, 'box']];
  const CAT = { lift: '#7fb0e8', stairs: '#e88a7a', wc: '#9ec7e8', cup: '#ffc46b', food: '#ffb07a', game: '#8ed67a', server: '#b8b8d8', info: '#ffd96b', print: '#cfcfcf', bag: '#ffcf5a',
    plane: '#ffb347', shop: '#f2a6c8', view: '#9fe0f0', tree: '#8fd06a', sofa: '#d6b48a', exit: '#ff8f80', train: '#e8766a', board: '#c8d6e0', desk: '#c9b8f0', box: '#d8c8a8',
    meet: '#c9a8f0', bike: '#7ad6c8', fuel: '#ff9a6a', bus: '#8fc4ff', car: '#a8c0e0', hq: '#9fd8a0', portal: '#b28cf0', dot: '#e0e0e0' };
  const GLYPHS = {
    lift: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path fill="#fff" d="M8 10.5l4-4 4 4zM8 13.5h8l-4 4z"/>',
    stairs: '<path d="M3 20.5V16h4.5v-4.5H12V7h4.5V2.5H21v18z"/>',
    wc: '<circle cx="7" cy="4.5" r="2.3"/><path d="M4.5 8h5l1 7H9v6.5H5V15H3.5z"/><circle cx="17" cy="4.5" r="2.3"/><path d="M15 8h4l2.5 8.5h-2.6v5h-3.8v-5h-2.6z"/>',
    meet: '<rect x="5" y="9" width="14" height="6" rx="3"/><circle cx="4" cy="5.5" r="2.2"/><circle cx="12" cy="4.5" r="2.2"/><circle cx="20" cy="5.5" r="2.2"/><circle cx="4" cy="18.5" r="2.2"/><circle cx="12" cy="19.5" r="2.2"/><circle cx="20" cy="18.5" r="2.2"/>',
    game: '<path d="M7 7h10a5 5 0 0 1 4.8 6.4l-1.3 4.6a2.8 2.8 0 0 1-4.8 1.1L13.6 17h-3.2l-2.1 2.1a2.8 2.8 0 0 1-4.8-1.1l-1.3-4.6A5 5 0 0 1 7 7z"/><path fill="#fff" d="M7 10h1.6v1.6h1.6v1.6H8.6v1.6H7v-1.6H5.4v-1.6H7z"/><circle cx="16" cy="11" r="1.2" fill="#fff"/><circle cx="18.2" cy="13.6" r="1.2" fill="#fff"/>',
    server: '<rect x="4" y="3" width="16" height="5.5" rx="1.5"/><rect x="4" y="9.5" width="16" height="5.5" rx="1.5"/><rect x="4" y="16" width="16" height="5.5" rx="1.5"/><g fill="#fff"><circle cx="7.5" cy="5.75" r="1"/><circle cx="7.5" cy="12.25" r="1"/><circle cx="7.5" cy="18.75" r="1"/></g>',
    info: '<circle cx="12" cy="12" r="9.5"/><path fill="#fff" d="M10.8 10h2.4v7.5h-2.4z"/><circle cx="12" cy="7" r="1.5" fill="#fff"/>',
    print: '<path d="M6 3h12v5H6z"/><rect x="2.5" y="8.5" width="19" height="8.5" rx="2"/><path fill="#fff" d="M7 13.5h10v7H7z"/><path d="M8.5 15.5h7v1.2h-7zM8.5 18h5v1.2h-5z"/>',
    bag: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V4.5h6V7" fill="none" stroke="#222" stroke-width="2"/><path fill="#fff" d="M7.5 9.5h1.6v8H7.5zM14.9 9.5h1.6v8h-1.6z"/>',
    plane: '<path d="M21.5 12c0-.9-.7-1.5-1.6-1.5H15L10 3H7.8l2.6 7.5H5.2L3.5 8H2l1 4-1 4h1.5l1.7-2.5h5.2L7.8 21H10l5-7.5h4.9c.9 0 1.6-.6 1.6-1.5z"/>',
    shop: '<path d="M4 8h16l-1.2 13H5.2z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" fill="none" stroke="#222" stroke-width="2"/>',
    view: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="4" fill="#fff"/><circle cx="12" cy="12" r="2"/>',
    bike: '<circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M5.5 17.5L9 11h6l3.5 6.5M15 11l-2-5h3" fill="none" stroke="#222" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M8 9h5v2H8z"/>',
    fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16z"/><path fill="#fff" d="M6.5 5.5h6v5h-6z"/><path d="M15 9h2.5l1.5 2v7a1.5 1.5 0 0 0 3 0V9l-3-3" fill="none" stroke="#222" stroke-width="1.8" stroke-linejoin="round"/>',
    bus: '<rect x="4" y="2.5" width="16" height="16" rx="3"/><path fill="#fff" d="M6.5 5.5h11v6h-11z"/><circle cx="8" cy="15" r="1.3" fill="#fff"/><circle cx="16" cy="15" r="1.3" fill="#fff"/><path d="M6 18.5h3v3H6zM15 18.5h3v3h-3z"/>',
    car: '<path d="M3 16v-4l2.5-5.5h13L21 12v4z"/><path fill="#fff" d="M7 8.5h10l1.5 3.5h-13z"/><circle cx="7.5" cy="17" r="2.4"/><circle cx="16.5" cy="17" r="2.4"/>',
    tree: '<circle cx="12" cy="9" r="7"/><path d="M10.8 14h2.4v8h-2.4z"/>',
    desk: '<path d="M2.5 9h19v3h-19z"/><path d="M4 12h2.2v9H4zM17.8 12H20v9h-2.2z"/><rect x="8" y="2.5" width="8" height="5.5" rx="1"/>',
    exit: '<path d="M5 2.5h11v19H5z"/><circle cx="13" cy="12" r="1.2" fill="#fff"/><path d="M17.5 12h4.5M19.5 9.5l2.5 2.5-2.5 2.5" fill="none" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    sofa: '<path d="M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v7H3z"/><path d="M6 8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4H6z"/><path d="M5 18h2v3H5zM17 18h2v3h-2z"/>',
    box: '<path d="M12 2.5l9 4.5v10l-9 4.5-9-4.5V7z"/><path d="M3 7l9 4.5L21 7M12 11.5v10" fill="none" stroke="#fff" stroke-width="1.4"/>',
    dot: '<circle cx="12" cy="12" r="5"/>',
  };
  const iconFor = (label, verb) => { for (const [re, k] of ICON) if (re.test(label)) return k; return /read|knock|look/i.test(verb || '') ? 'meet' : 'dot'; };

  // ---------------------------------------------------------------- the capture: every mesh's footprint, before the static batch merges them
  const REC = [];   // { k: 'b' block | 'c' upright round | 's' ball | 'f' flat, P: hull [x, z, ...] | [x, z, r], y0, y1, m: top material, ms: side material }
  let captured = false;
  const area = (k) => AREAS[VIEWS[k].zone] || { cx: 0, cz: 0 };
  const walkRects = (k) => { const a = area(k); return WALK.filter((w) => Math.abs((w[0] + w[2]) / 2 - a.cx) < 45 && Math.abs((w[1] + w[3]) / 2 - a.cz) < 45); };
  // the slab: the view's rect, or the zone's walkable rects a little wider (walls stand just outside them)
  function slabOf(k) {
    const v = VIEWS[k], a = area(k);
    if (v.rect) return { rects: [[a.cx + v.rect[0], a.cz + v.rect[1], a.cx + v.rect[2], a.cz + v.rect[3]]], round: true };
    const rs = walkRects(k).map((w) => [w[0] - .7, w[1] - .7, w[2] + .7, w[3] + .7]);
    return { rects: rs.length ? rs : [[a.cx - 10, a.cz - 10, a.cx + 10, a.cz + 10]], round: false };
  }
  const boundsOf = (rs) => rs.reduce((b, r) => [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])], [1e9, 1e9, -1e9, -1e9]);
  const inRects = (rs, x, z, m = 0) => rs.some((r) => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
  const skipMat = (m) => !m || m.visible === false || m.colorWrite === false || m.isShaderMaterial || m.isRawShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isLineBasicMaterial ||
    m.blending === THREE.AdditiveBlending || (m.transparent && (m.opacity < .1 || (m.depthWrite === false && m.isMeshBasicMaterial)));
  function hull(px, pz) {   // convex hull (monotone chain) of a few points, as [x, z, x, z, ...], counter-clockwise with z down
    const idx = px.map((_, i) => i).sort((a, b) => px[a] - px[b] || pz[a] - pz[b]);
    const cr = (o, a, b) => (px[a] - px[o]) * (pz[b] - pz[o]) - (pz[a] - pz[o]) * (px[b] - px[o]);
    const lo = [], up = [];
    for (const i of idx) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], i) <= 1e-6) lo.pop(); lo.push(i); }
    for (let j = idx.length - 1; j >= 0; j--) { const i = idx[j]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], i) <= 1e-6) up.pop(); up.push(i); }
    const h = lo.slice(0, -1).concat(up.slice(0, -1)), out = []; for (const i of h) out.push(px[i], pz[i]); return out;
  }
  const ROUND = new Set(['CylinderGeometry', 'ConeGeometry', 'LatheGeometry']), BALL = new Set(['SphereGeometry', 'IcosahedronGeometry', 'OctahedronGeometry', 'DodecahedronGeometry']), DISC = new Set(['CircleGeometry', 'RingGeometry']);
  const XS = new Array(8), ZS = new Array(8);
  function addMesh(o, g, bb, e, mat, regions) {
    const mx = (bb.min.x + bb.max.x) / 2, my = (bb.min.y + bb.max.y) / 2, mz = (bb.min.z + bb.max.z) / 2;
    const wx = e[0] * mx + e[4] * my + e[8] * mz + e[12], wz = e[2] * mx + e[6] * my + e[10] * mz + e[14];
    if (!inRects(regions, wx, wz)) return;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const lx = i & 1 ? bb.max.x : bb.min.x, ly = i & 2 ? bb.max.y : bb.min.y, lz = i & 4 ? bb.max.z : bb.min.z;
      XS[i] = e[0] * lx + e[4] * ly + e[8] * lz + e[12]; ZS[i] = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
      const Y = e[1] * lx + e[5] * ly + e[9] * lz + e[13]; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    const t = g.type, sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]), up = Math.abs(e[5]) / (Math.hypot(e[4], e[5], e[6]) || 1);
    const multi = Array.isArray(mat), m = multi ? (t === 'BoxGeometry' ? mat[2] : mat[0]) || mat[0] : mat, ms = multi ? (t === 'BoxGeometry' ? mat[4] : mat[0]) || mat[0] : mat;
    if (BALL.has(t)) { REC.push({ k: 's', P: [wx, wz, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * Math.max(sx, sz)], y0, y1, m, ms }); return; }
    if (y1 - y0 < .05 && DISC.has(t)) { REC.push({ k: 'd', P: [wx, wz, Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) / 2 * Math.max(sx, sz)], y0, y1, m, ms }); return; }
    if (ROUND.has(t) && up > .95) { REC.push({ k: 'c', P: [wx, wz, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * Math.max(sx, sz)], y0, y1, m, ms }); return; }
    const P = hull(XS, ZS);
    // a room's walls built as one mesh (or a glass box) would read as a solid block: keep only its sides, each a thin wall
    if (y1 - y0 > .9 && (t !== 'BoxGeometry' || (m && m.transparent)) && polyArea(P) > 2.5) {
      const n = P.length / 2;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1, ix = -(bz - az) / L * .12, iz = (bx - ax) / L * .12;
        REC.push({ k: 'b', P: hull([ax, bx, bx + ix, ax + ix], [az, bz, bz + iz, az + iz]), y0, y1, m, ms }); }
      return;
    }
    REC.push({ k: y1 - y0 < .05 ? 'f' : 'b', P, y0, y1, m, ms });
  }
  const polyArea = (P) => { let a = 0; const n = P.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } return Math.abs(a) / 2; };
  const M4 = new THREE.Matrix4();
  function capture() {
    if (captured) return; captured = true;
    const t0 = performance.now();
    const regions = Object.keys(VIEWS).filter((k) => AREAS[VIEWS[k].zone] || VIEWS[k].zone === 'lobby').map((k) => { const b = boundsOf(slabOf(k).rects); return [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3]; });
    scene.updateMatrixWorld(true);
    const moving = new Set(typeof traffic !== 'undefined' && traffic.lanes ? traffic.lanes.flatMap((L) => L.cars.map((v) => v.g)) : []);   // the traffic (city.js) drives off: not on the map
    scene.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      for (let p = o; p; p = p.parent) if (!p.visible || moving.has(p)) return;
      const mat = o.material; if (Array.isArray(mat) ? mat.every(skipMat) : skipMat(mat)) return;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (bb.isEmpty()) return;
      if (o.isInstancedMesh) { if (o.count > 400) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); M4.premultiply(o.matrixWorld); addMesh(o, g, bb, M4.elements, mat, regions); } }
      else addMesh(o, g, bb, o.matrixWorld.elements, mat, regions);
    });
    ZoneMaps.stats = { meshes: REC.length, ms: Math.round(performance.now() - t0) };
  }

  // ---------------------------------------------------------------- colours: a material's colour times its picture's average, its glow mixed in
  const MC = new Map(), AVG = new WeakMap();
  const avgCan = document.createElement('canvas'); avgCan.width = avgCan.height = 8; const avgCtx = avgCan.getContext('2d', { willReadFrequently: true });
  function avgImage(im) {
    if (!im) return null;
    if (AVG.has(im)) return AVG.get(im);
    let r = 0, g = 0, b = 0, n = 0;
    try {
      if (im.data && im.width) { const d = im.data, st = Math.max(4, ((d.length / 4 / 256) | 0) * 4); for (let i = 0; i < d.length; i += st) { if (d.length % 4 === 0 && d[i + 3] === 0) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } }
      else { const w = im.naturalWidth || im.videoWidth || im.width; if (!w || (im.complete === false)) return null;
        avgCtx.clearRect(0, 0, 8, 8); avgCtx.drawImage(im, 0, 0, 8, 8); const d = avgCtx.getImageData(0, 0, 8, 8).data;
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 30) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } }
    } catch (e) { return null; }
    const c = n ? [r / n / 255, g / n / 255, b / n / 255] : [1, 1, 1]; AVG.set(im, c); return c;
  }
  function rgbOf(m) {
    if (MC.has(m)) return MC.get(m);
    let c = m.color ? [m.color.r, m.color.g, m.color.b] : [.85, .85, .85], ok = true;
    if (m.map) { const a = avgImage(m.map.image); if (a) c = c.map((v, i) => v * a[i]); else ok = false; }
    if (m.emissive && (m.emissiveIntensity || 0) > .35) {
      let e = [m.emissive.r, m.emissive.g, m.emissive.b]; if (m.emissiveMap) { const a = avgImage(m.emissiveMap.image); if (a) e = e.map((v, i) => v * a[i]); }
      if (Math.max(...e) > .25) { const k = Math.min(.7, .3 * m.emissiveIntensity); c = c.map((v, i) => v * (1 - k) + e[i] * k); }
    }
    const out = { c, a: m.transparent ? Math.max(.18, Math.min(1, m.opacity)) : 1 };
    if (ok) MC.set(m, out); return out;
  }
  const css = (c, f = 1, a = 1) => `rgba(${Math.round(Math.min(1, c[0] * f) * 255)},${Math.round(Math.min(1, c[1] * f) * 255)},${Math.round(Math.min(1, c[2] * f) * 255)},${a})`;

  // ---------------------------------------------------------------- one view's projection: x across, z down the page, y up it
  function project(k, box) {
    const v = VIEWS[k], a = area(k), sl = slabOf(k), [x0, z0, x1, z1] = boundsOf(sl.rects);
    const el = (v.el || (v.mode === 'in' ? 64 : 58)) * Math.PI / 180, CZ = Math.sin(el), CY = Math.cos(el);
    const base = v.base ? v.base() : 0, cut = v.cut || 2, HMAX = v.mode === 'in' ? cut : 15;
    const hm = v.mode === 'in' ? (y) => Math.max(0, Math.min(cut, y - base)) : (y) => { const h = y - base; return h <= 0 ? 0 : h <= 4 ? h : Math.min(HMAX, 4 + Math.sqrt(h - 4) * 1.9); };
    const TH = 16;   // the slab's edge, in map px
    const s = Math.min(box.w / (x1 - x0), (box.h - TH) / ((z1 - z0) * CZ + HMAX * CY * .55), v.mode === 'in' ? 46 : 99);
    const w = (x1 - x0) * s, h = (z1 - z0) * s * CZ + HMAX * CY * .55 * s;
    const ox = box.x + (box.w - w) / 2, oy = box.y + (box.h - TH - h) / 2 + HMAX * CY * .55 * s;
    const X = (x) => ox + (x - x0) * s, Y = (z, hh = 0) => oy + (z - z0) * s * CZ - hh * s * CY;
    const toWorld = (px, py) => [x0 + (px - ox) / s, z0 + (py - oy) / (s * CZ)];
    return { k, v, a, sl, x0, z0, x1, z1, s, CZ, CY, base, cut, hm, X, Y, toWorld, TH, ox, oy, w, h, zone: v.zone };
  }

  // ---------------------------------------------------------------- drawing a view onto the canvas
  const slabPath = (ctx, Pj, lift = 0) => {
    ctx.beginPath();
    for (const r of Pj.sl.rects) {
      const ax = Pj.X(r[0]), bx = Pj.X(r[2]), ay = Pj.Y(r[1]) + lift, by = Pj.Y(r[3]) + lift;
      if (Pj.sl.round) { const rr = Math.min(18, (bx - ax) / 6, (by - ay) / 6); ctx.moveTo(ax + rr, ay); ctx.arcTo(bx, ay, bx, by, rr); ctx.arcTo(bx, by, ax, by, rr); ctx.arcTo(ax, by, ax, ay, rr); ctx.arcTo(ax, ay, bx, ay, rr); ctx.closePath(); }
      else ctx.rect(ax, ay, bx - ax, by - ay);
    }
  };
  function drawView(ctx, Pj) {
    const { sl, hm, X, Y, s, CZ, CY, base, v } = Pj, inside = v.mode === 'in';
    const T = Pj.TH;
    // the slab: a soft shadow on the sea, its layered edge, its top
    if (!Pj.plan) { ctx.save(); ctx.filter = 'blur(10px)'; ctx.fillStyle = 'rgba(20,60,90,.28)'; ctx.translate(10, T + 14); slabPath(ctx, Pj); ctx.fill(); ctx.restore();
    const edge = inside ? ['#6e6a78', '#8a8494', '#a7a0ae', '#c8c0c8'] : ['#5a3b22', '#7a5130', '#9a6a3c', '#b8854c'];
    edge.forEach((c, i) => { ctx.fillStyle = c; slabPath(ctx, Pj, T - i * T / 4); ctx.fill(); }); }
    ctx.fillStyle = inside ? '#efe9df' : '#9ccf5e'; slabPath(ctx, Pj); ctx.fill();
    // what this view holds: inside the slab, at this floor's height
    const ymin = base - .35, ymax = inside ? base + Pj.cut : Infinity;
    const list = REC.filter((r) => r.y1 > ymin && r.y0 < ymax && !(inside && r.k !== 'd' && r.k !== 'f' && r.k !== 'b' && r.P[2] > 5) && inRects(sl.rects, r.k === 'b' || r.k === 'f' ? cx(r) : r.P[0], r.k === 'b' || r.k === 'f' ? cz(r) : r.P[1], .3));
    const flats = [], solids = [];
    for (const r of list) { const h1 = hm(r.y1); if (r.k === 's' && h1 >= .12) solids.push(r); else if (h1 < .22 || r.k === 'f' || r.k === 'd') flats.push(r); else solids.push(r); }   // anything that tops out at floor level is floor
    // flats: lowest first, bigger under smaller, clipped to the slab
    ctx.save(); slabPath(ctx, Pj); ctx.clip();
    flats.sort((a, b) => a.y1 - b.y1 || areaOf(b) - areaOf(a));
    for (const r of flats) { const c = rgbOf(r.m); ctx.fillStyle = css(c.c, 1, c.a); pathOf(ctx, Pj, r, hm(r.y1)); ctx.fill(); }
    if (v.water) v.water(ctx, Pj);
    // soft shadows of what stands on the floor, all in one path so they never stack
    ctx.fillStyle = 'rgba(40,40,70,.16)'; ctx.beginPath();
    for (const r of solids) { const h = hm(r.y1) - hm(r.y0); if (hm(r.y0) > .25 || h < .3) continue; const dx = Math.min(1.2, h * .32) * s, dy = Math.min(.8, h * .2) * s;
      if (r.k === 'b') { const P = r.P; for (let i = 0; i < P.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, X(P[i]) + dx, Y(P[i + 1]) + dy); ctx.closePath(); }
      else { ctx.moveTo(X(r.P[0]) + dx + r.P[2] * s, Y(r.P[1]) + dy); ctx.ellipse(X(r.P[0]) + dx, Y(r.P[1]) + dy, r.P[2] * s, r.P[2] * s * CZ, 0, 0, Math.PI * 2); } }
    ctx.fill(); ctx.restore();
    // everything that stands up, far and low first (the camera's depth: up the page and toward the viewer)
    for (const r of solids) r.d = hm((r.y0 + r.y1) / 2) * CZ + (r.k === 'b' ? cz(r) : r.P[1]) * CY;
    solids.sort((a, b) => a.d - b.d);
    ctx.lineJoin = 'round'; ctx.lineWidth = .6;
    for (const r of solids) {
      const tc = rgbOf(r.m), sc = r.ms === r.m ? tc : rgbOf(r.ms), h0 = hm(r.y0), h1 = hm(r.y1), cutTop = inside && r.y1 > base + Pj.cut + .01;
      const top = cutTop ? css(tc.c, .62, Math.max(.85, tc.a)) : css(tc.c, 1.04, tc.a), line = tc.a < 1 ? 'rgba(255,255,255,.55)' : 'rgba(45,35,30,.28)';
      if (r.k === 'b') {
        const P = r.P, n = P.length / 2;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez) || 1, nx = ez / L, nz = -ex / L;
          if (nz <= .02 || h1 - h0 < .01) continue;   // only the faces that look at the viewer
          ctx.beginPath(); ctx.moveTo(X(ax), Y(az, h0)); ctx.lineTo(X(bx), Y(bz, h0)); ctx.lineTo(X(bx), Y(bz, h1)); ctx.lineTo(X(ax), Y(az, h1)); ctx.closePath();
          ctx.fillStyle = css(sc.c, .74 - nx * .1, sc.a); ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
        }
        pathOf(ctx, Pj, r, h1); ctx.fillStyle = top; ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
      } else if (r.k === 'c') {
        const x = X(r.P[0]), rx = r.P[2] * s, ry = rx * CZ, yb = Y(r.P[1], h0), yt = Y(r.P[1], h1);
        ctx.beginPath(); ctx.moveTo(x - rx, yt); ctx.lineTo(x - rx, yb); ctx.ellipse(x, yb, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(x + rx, yt); ctx.closePath();
        ctx.fillStyle = css(sc.c, .76, sc.a); ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, yt, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = top; ctx.fill(); ctx.stroke();
      } else if (r.k === 's') {
        const x = X(r.P[0]), y = Y(r.P[1], (h0 + h1) / 2), rad = Math.max(.6, r.P[2] * s);
        const gr = ctx.createRadialGradient(x - rad * .35, y - rad * .4, rad * .1, x, y, rad); gr.addColorStop(0, css(tc.c, 1.22, tc.a)); gr.addColorStop(1, css(tc.c, .8, tc.a));
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
      } else { pathOf(ctx, Pj, r, h1); ctx.fillStyle = top; ctx.fill(); }
    }
  }
  const cx = (r) => { if (r.cx !== undefined) return r.cx; let a = 0; for (let i = 0; i < r.P.length; i += 2) a += r.P[i]; return (r.cx = a / (r.P.length / 2)); };
  const cz = (r) => { if (r.cz !== undefined) return r.cz; let a = 0; for (let i = 1; i < r.P.length; i += 2) a += r.P[i]; return (r.cz = a / (r.P.length / 2)); };
  const areaOf = (r) => { if (r.ar !== undefined) return r.ar; if (r.k === 'd' || r.k === 's' || r.k === 'c') return (r.ar = Math.PI * r.P[2] * r.P[2]); let a = 0; const P = r.P, n = P.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } return (r.ar = Math.abs(a) / 2); };
  function pathOf(ctx, Pj, r, h) {
    ctx.beginPath();
    if (r.k === 'd' || r.k === 's' || r.k === 'c') { ctx.ellipse(Pj.X(r.P[0]), Pj.Y(r.P[1], h), r.P[2] * Pj.s, r.P[2] * Pj.s * Pj.CZ, 0, 0, Math.PI * 2); return; }
    const P = r.P; for (let i = 0; i < P.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, Pj.X(P[i]), Pj.Y(P[i + 1], h)); ctx.closePath();
  }

  // ---------------------------------------------------------------- the overlay: names, exits, you are here
  const f1 = (v) => +v.toFixed(1);
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const textW = (t, px) => t.length * px * .56 + 2;
  function tagsOf(Pj) {
    const { a, v, base } = Pj, rs = Pj.sl.rects, out = [], seen = new Map();
    const onFloor = (i) => (base > 3 ? (i.y || 0) > base - 1 : !((i.y || 0) > 4));
    if (Pj.k === 'pune') {
      for (const [m, icon, name] of PUNE_TAGS) INTER.filter((i) => i.label === m && inRects(rs, i.x, i.z)).forEach((i) => out.push({ name, icon, x: i.x, z: i.z, pri: 2 }));
    } else for (const i of INTER) {
      if (!inRects(rs, i.x, i.z, .5) || !onFloor(i) || SKIP.test(i.label) || /^sit$/i.test(i.verb || '')) continue;
      const key = i.label + '|' + Math.round(i.x / 4) + ',' + Math.round(i.z / 4); if (seen.has(key)) continue; seen.set(key, 1);
      if (PORTALS.some((p) => p.label === i.label && Math.hypot(p.x - i.x, p.z - i.z) < 4)) continue;
      const icon = iconFor(i.label, i.verb); out.push({ name: i.label, icon, x: i.x, z: i.z, pri: icon === 'meet' || icon === 'dot' ? 1 : 2 });
    }
    // the ways out of this floor (PORTALS), and the lift / stairs already among the tags
    for (const p of PORTALS) if (p.zone === v.zone && inRects(rs, p.x, p.z, 1)) out.push({ name: p.label.replace(/^Board · /, 'Fly to ').replace(/^TokenFall Lobby$/, 'Lobby portal'), icon: 'portal', x: p.x, z: p.z, pri: 3, portal: p });
    return out;
  }
  function overlay(Pj, here, svg) {
    let s = '';
    const { X, Y, a } = Pj, placed = [], hot = [];
    // the floor's name over it, on the side-by-side layout
    if (Pj.title) s += `<g transform="translate(${f1(Pj.ox + Pj.w / 2)},${f1(Pj.oy - Pj.cut * Pj.s * Pj.CY - 22)})"><rect x="${f1(-textW(Pj.title, 17) / 2 - 16)}" y="-15" width="${f1(textW(Pj.title, 17) + 32)}" height="30" rx="15" fill="${here ? '#3f6a1a' : '#fff'}" stroke="#fff" stroke-width="3"/>` +
      `<text y="6" text-anchor="middle" font-size="17" font-weight="700" fill="${here ? '#fff' : '#3f6a1a'}">${esc(Pj.title)}</text></g>`;
    const tags = tagsOf(Pj).sort((p, q) => q.pri - p.pri);
    const hits = (b) => placed.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    if (here && typeof hero !== 'undefined' && hero) { const hx = X(hero.x), hy = Y(hero.y, .2); placed.push([hx - 52, hy - 74, hx + 52, hy + 6]); }   // the pin and its "You are here" keep their spot
    for (const t of tags) {
      const px = X(t.x), py = Y(t.z, .2), tw = textW(t.name, 12.5), w = tw + 34, col = CAT[t.icon] || CAT.dot;
      let at = null;
      for (const [dx, dy] of [[0, -22], [0, 20], [w / 2 + 8, 0], [-w / 2 - 8, 0], [0, -46], [0, 44]]) { const b = [px + dx - w / 2, py + dy - 13, px + dx + w / 2, py + dy + 13]; if (!hits(b)) { at = [dx, dy, b]; break; } }
      const dot = `<circle cx="${f1(px)}" cy="${f1(py)}" r="3.4" fill="${t.portal ? '#8f6ad8' : '#2b2b33'}" stroke="#fff" stroke-width="1.6"/>`;
      if (!at) { s += dot; hot.push({ px, py, r: 10, label: t.name, x: t.x, z: t.z, portal: t.portal }); continue; }
      const [dx, dy, b] = at; placed.push(b);
      const gx = px + dx - w / 2 + 13, gy = py + dy;
      s += (dx || dy ? `<path d="M${f1(px)} ${f1(py)}L${f1(px + dx * .7)} ${f1(py + dy * .7)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` : '') + dot +
        `<g class="zm-tag"><rect x="${f1(b[0])}" y="${f1(b[1])}" width="${f1(w)}" height="26" rx="13" fill="#fff" stroke="${t.portal ? '#8f6ad8' : 'rgba(43,43,51,.18)'}" stroke-width="${t.portal ? 2.4 : 1.2}"/>` +
        `<circle cx="${f1(gx)}" cy="${f1(gy)}" r="10" fill="${col}"/><use href="#zg-${t.icon === 'portal' ? 'portal' : t.icon}" x="${f1(gx - 7)}" y="${f1(gy - 7)}" width="14" height="14"/>` +
        `<text x="${f1(gx + 15)}" y="${f1(gy + 4.5)}" font-size="12.5" font-weight="700" fill="#2f2a26">${esc(t.name)}</text></g>`;
      hot.push({ px: (b[0] + b[2]) / 2, py: gy, w: w / 2, h: 13, label: t.name, x: t.x, z: t.z, portal: t.portal });
    }
    return { s, hot, used: [...new Set(tags.map((t) => t.icon))] };
  }
  // Pune: the two offices named over their buildings, the distance between their doors, the bike taxi's run
  function puneExtras(Pj) {
    const { X, Y, a } = Pj; let s = '';
    const lift = INTER.find((i) => i.label === 'Lift' && Math.abs(i.x - a.cx) < 40 && Math.abs(i.z - a.cz) < 40);
    const cb = lift ? [lift.x, lift.z] : [a.cx - 2, a.cz - 6.5];
    const abzP = PORTALS.find((p) => p.zone === 'pune' && p.to === 'abz'), abz = abzP ? [abzP.x, abzP.z] : [a.cx + 92, a.cz - 3];
    const ride = INTER.filter((i) => /^Bike taxi$/.test(i.label) && Math.abs(i.z - a.cz) < 40).map((i) => [i.x, i.z]).sort((p, q) => p[0] - q[0]);
    const big = (x, z, h, t, sub, col) => { const px = X(x), py = Y(z, h), w = Math.max(textW(t, 19), textW(sub, 12)) + 34;
      return `<g transform="translate(${f1(px)},${f1(py)})"><path d="M-7 18L0 27L7 18z" fill="#fff"/><rect x="${f1(-w / 2)}" y="-24" width="${f1(w)}" height="44" rx="14" fill="${col}" stroke="#fff" stroke-width="3.5"/>` +
        `<text y="-4" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${esc(t)}</text><text y="13" text-anchor="middle" font-size="12" font-weight="600" fill="rgba(255,255,255,.9)">${esc(sub)}</text></g>`; };
    // the road between the doors, measured
    const d = Math.round(Math.hypot(abz[0] - cb[0], abz[1] - cb[1]) / 5) * 5, ry = a.cz + 16;
    const p0 = [X(cb[0]), Y(ry)], p1 = [X(abz[0]), Y(ry)];
    s += `<path d="M${f1(p0[0])} ${f1(p0[1])}H${f1(p1[0])}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><path d="M${f1(p0[0])} ${f1(p0[1])}H${f1(p1[0])}" stroke="#e8322a" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" class="wm-flow"/>`;
    for (const p of [p0, p1]) s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="6" fill="#e8322a" stroke="#fff" stroke-width="2.5"/>`;
    { const mx = (p0[0] + p1[0]) / 2, t = `${d} m apart · about a minute's walk`, w = textW(t, 13.5) + 28;
      s += `<g transform="translate(${f1(mx)},${f1(p0[1])})"><rect x="${f1(-w / 2)}" y="-14" width="${f1(w)}" height="28" rx="14" fill="#2b2b33"/><text y="5" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fff">${esc(t)}</text></g>`; }
    if (ride.length > 1) { const [r0, r1] = [ride[0], ride[ride.length - 1]]; s += `<path d="M${f1(X(r0[0]))} ${f1(Y(r0[1]))}C${f1(X(r0[0]) + 60)} ${f1(Y(r0[1]) + 26)} ${f1(X(r1[0]) - 60)} ${f1(Y(r1[1]) + 26)} ${f1(X(r1[0]))} ${f1(Y(r1[1]))}" fill="none" stroke="#2fa89a" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round" opacity=".9"/>`; }
    const ret = { s: '', hot: [] };
    ret.s = s + big(cb[0] - 6, cb[1] - 4, 15, 'Calfus HQ', 'Crescent Bay · take the lift up', '#3fae55') + big(abz[0], abz[1] - 3, 15, 'ABZ', 'Calfus on the 15th floor', '#4f7fd0');
    ret.hot.push({ px: X(cb[0] - 6), py: Y(cb[1] - 4, 15), w: 90, h: 24, label: 'Calfus HQ', x: cb[0], z: cb[1] }, { px: X(abz[0]), py: Y(abz[1] - 3, 15), w: 90, h: 24, label: 'ABZ', x: abz[0], z: abz[1] });
    return ret;
  }

  // ---------------------------------------------------------------- the dialog
  const W = 1280, H = 800;
  const el = document.createElement('div'); el.className = 'wm-back zm-back'; el.hidden = true;
  el.innerHTML = `<div class="wm-card zm-card" role="dialog" aria-label="Map"><div class="wm-head"><h2></h2><span class="wm-sub"></span><button type="button" class="wm-x">Close <kbd>M</kbd></button></div>` +
    `<div class="wm-map zm-map"><div class="zm-stage"><canvas></canvas><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Fredoka, 'Baloo 2', sans-serif"></svg></div></div></div>`;
  document.getElementById('ui').appendChild(el);
  const cv = el.querySelector('canvas'), svgEl = el.querySelector('svg');
  let cur = null;   // { g, tab, panels, hot, here }
  const groupOf = (z) => GROUPS.find((g) => g.zones.includes(z));
  const CACHE = new Map();
  function defs(used) {
    let d = `<style>.wm-flow{animation:wmflow 3s linear infinite}.zm-ring{transform-box:fill-box;transform-origin:center;animation:wmring 1.6s ease-out infinite}.zm-tab{cursor:pointer}@keyframes wmflow{to{stroke-dashoffset:-40}}@keyframes wmring{from{transform:scale(.6);opacity:.9}to{transform:scale(1.8);opacity:0}}</style>`;
    const all = Object.assign({}, GLYPHS, { portal: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="#222" stroke-width="2.2"/><path d="M12 5.8a6.2 6.2 0 0 1 6.2 6.2 4 4 0 0 1-4 4 2.6 2.6 0 0 1-2.6-2.6 1.3 1.3 0 0 1 1.3-1.3" fill="none" stroke="#222" stroke-width="2" stroke-linecap="round"/>',
      hq: '<path d="M4 21V5l8-3v19zM13 21V8h7v13z"/><path fill="#fff" d="M6 6.5h1.7v1.7H6zM9 6.5h1.7v1.7H9zM6 10.5h1.7v1.7H6zM9 10.5h1.7v1.7H9zM6 14.5h1.7v1.7H6zM9 14.5h1.7v1.7H9zM15 10.5h1.7v1.7H15zM15 14.5h1.7v1.7H15z"/>',
      cup: '<path d="M4 9h13v4.5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10.5h1.2a2.6 2.6 0 0 1 0 5.2H16.4" fill="none" stroke="#222" stroke-width="2"/><path d="M8.5 2.5c-1.2 1.5 1.2 2.2 0 4M12.5 2.5c-1.2 1.5 1.2 2.2 0 4" fill="none" stroke="#222" stroke-width="1.6" stroke-linecap="round"/>',
      food: '<path d="M2.5 11h19a9.5 8 0 0 1-19 0z"/><path d="M6 20.5h12" stroke="#222" stroke-width="2" stroke-linecap="round"/><path d="M8 3c-1.2 1.6 1.2 2.4 0 4.2M12 2c-1.2 1.6 1.2 2.4 0 4.2M16 3c-1.2 1.6 1.2 2.4 0 4.2" fill="none" stroke="#222" stroke-width="1.6" stroke-linecap="round"/>',
      train: '<path d="M3 17V9h3V6h5v3h6l4 3v5z"/><circle cx="7" cy="19" r="2.2"/><circle cx="13" cy="19" r="2.2"/><circle cx="18.5" cy="19" r="1.6"/>',
      board: '<path d="M2.5 3.5h19v12h-19z"/><path d="M6 17h2v5H6zM16 17h2v5h-2z"/>' });
    for (const k in all) d += `<symbol id="zg-${k}" viewBox="0 0 24 24"><g fill="#222">${all[k]}</g></symbol>`;
    return `<defs>${d}</defs>`;
  }
  function layout(g, tab) {
    const keys = g.layout === 'side' ? g.views : [g.views[tab] || g.views[0]];
    const top = g.layout === 'tabs' ? 58 : g.layout === 'side' ? 58 : 18, bottom = 62, n = keys.length, gap = 26;
    const bw = (W - 40 - gap * (n - 1)) / n;
    return keys.filter((k) => AREAS[VIEWS[k].zone]).map((k, i) => { const Pj = project(k, { x: 20 + i * (bw + gap), y: top, w: bw, h: H - top - bottom }); if (g.layout === 'side') Pj.title = VIEWS[k].tab; return Pj; });
  }
  function render(g, tab) {
    const dpr = Math.min(2.5, Math.max(1.25, (window.devicePixelRatio || 1) * Math.min(innerWidth - 32, 1180) / W));
    const key = g.title + '|' + tab, hit = CACHE.get(key);
    const panels = layout(g, tab);
    if (!hit || hit.k < dpr - .01) {
      const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // the sea the floors float in: the lobby map's blue, faint waves
      const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c6ecf9'); gr.addColorStop(1, '#86cdec'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (let y = 18; y < H; y += 34) for (let x = (y / 34 % 2) * 30 + 6; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 5, y - 4, x + 10, y); ctx.quadraticCurveTo(x + 15, y + 4, x + 20, y); ctx.stroke(); }
      for (const Pj of panels) drawView(ctx, Pj);
      CACHE.set(key, { c, k: dpr }); if (CACHE.size > 3) CACHE.delete(CACHE.keys().next().value);
    }
    const im = CACHE.get(key).c; cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0);
    // the overlay
    let s = '', hot = [], used = new Set();
    if (g.layout === 'tabs') {
      let x = 20; g.views.forEach((k, i) => { const t = VIEWS[k].tab + (k === zone ? ' · you are here' : ''), w = textW(t, 15) + 34, on = i === tab;
        s += `<g class="zm-tab" data-tab="${i}"><rect x="${x}" y="14" width="${f1(w)}" height="32" rx="16" fill="${on ? '#3f6a1a' : '#fff'}" stroke="${on ? '#fff' : 'rgba(63,106,26,.35)'}" stroke-width="2.5"/><text x="${f1(x + w / 2)}" y="35" text-anchor="middle" font-size="15" font-weight="700" fill="${on ? '#fff' : '#3f6a1a'}">${esc(t)}</text></g>`;
        hot.push({ px: x + w / 2, py: 30, w: w / 2, h: 16, tab: i }); x += w + 10; });
    }
    for (const Pj of panels) {
      const here = Pj.zone === zone, o = overlay(Pj, here);
      s += o.s; hot.push(...o.hot.map((h) => Object.assign(h, { Pj }))); o.used.forEach((u) => used.add(u));
      if (Pj.k === 'pune') { const e = puneExtras(Pj); s += e.s; hot.push(...e.hot.map((h) => Object.assign(h, { Pj }))); }
      if (here && hero) { const px = Pj.X(hero.x), py = Pj.Y(hero.y, .2);
        s += `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="16" ry="${f1(16 * Pj.CZ)}" fill="#e8322a" opacity=".5" class="zm-ring"/><g transform="translate(${f1(px)},${f1(py)})"><path d="M0 0c-3-6-13-13-13-23a13 13 0 0 1 26 0c0 10-10 17-13 23z" fill="#e8322a" stroke="#fff" stroke-width="3"/><circle cy="-23" r="5" fill="#fff"/>` +
          `<g transform="translate(-48,-60)"><rect x="0" y="-12" width="96" height="24" rx="12" fill="#2b2b33"/><text x="48" y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">You are here</text></g></g>`; }
    }
    // the key, a compass and a scale along the foot
    { const items = [...used].filter((u) => u !== 'dot').slice(0, 9).map((u) => [u, LEG[u] || u]); items.push(['pin', 'You are here']);
      let x = 20; const y = H - 46; let k = '';
      for (const [u, t] of items) { const w = textW(t, 12.5) + 36; if (x + w > W - 190) break;
        k += u === 'pin' ? `<path transform="translate(${x + 10},${y + 24}) scale(.7)" d="M0 0c-3-6-13-13-13-23a13 13 0 0 1 26 0c0 10-10 17-13 23z" fill="#e8322a"/>` : `<circle cx="${x + 11}" cy="${y + 15}" r="10" fill="${CAT[u] || CAT.dot}"/><use href="#zg-${u}" x="${x + 4}" y="${y + 8}" width="14" height="14"/>`;
        k += `<text x="${x + 26}" y="${y + 19.5}" font-size="12.5" font-weight="600" fill="#33302a">${esc(t)}</text>`; x += w; }
      s += `<rect x="12" y="${y - 6}" width="${x - 2}" height="42" rx="21" fill="rgba(255,255,255,.92)"/>` + k;
      const P0 = panels[0], m = P0.s * (P0.s > 30 ? 2 : P0.s > 12 ? 5 : 20), lab = P0.s > 30 ? '2 m' : P0.s > 12 ? '5 m' : '20 m', sx = W - 70 - m, sy = H - 26;
      s += `<g><rect x="${f1(sx - 14)}" y="${sy - 20}" width="${f1(m + 66)}" height="34" rx="17" fill="rgba(255,255,255,.92)"/><path d="M${sx} ${sy}h${f1(m)}" stroke="#2b2b33" stroke-width="3"/><path d="M${sx} ${sy - 5}v10M${f1(sx + m)} ${sy - 5}v10" stroke="#2b2b33" stroke-width="2"/><text x="${f1(sx + m + 10)}" y="${sy + 5}" font-size="13" font-weight="700" fill="#2b2b33">${lab}</text></g>`;
      s += `<g transform="translate(${f1(sx - 42)},${sy - 3})"><circle r="17" fill="#fffaf0" stroke="#3b4a5a" stroke-width="2"/><path d="M0 -13L4 0L0 13L-4 0z" fill="#3b4a5a"/><path d="M0 -13L4 0L-4 0z" fill="#e8322a"/><text x="-26" y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#e8322a">N</text></g>`; }
    svgEl.innerHTML = defs() + s + '<g class="zm-aim"></g>';
    cur = { g, tab, panels, hot };
  }
  const LEG = { lift: 'Lift', stairs: 'Stairs', wc: 'Toilets', cup: 'Pantry / café', food: 'Food', game: 'Games', server: 'Servers', info: 'Help desk', print: 'Printer', bag: 'Check-in', plane: 'Gate',
    shop: 'Shop', view: 'View', tree: 'Green spot', sofa: 'Seats', exit: 'Door', train: 'Train', board: 'Board', desk: 'Desks', box: 'Storage', meet: 'Meeting room', bike: 'Bikes', fuel: 'Fuel', bus: 'Bus', car: 'Cars', hq: 'Building', portal: 'Portal: travel' };

  // ---------------------------------------------------------------- pointing and clicking
  const toSvg = (e) => { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); };
  function pick(e) {
    if (!cur) return null; const p = toSvg(e);
    for (const h of cur.hot) if (Math.abs(p.x - h.px) < (h.w || h.r || 12) && Math.abs(p.y - h.py) < (h.h || h.r || 12)) return h.tab !== undefined ? { tab: h.tab } : { label: h.label, x: h.x, z: h.z, Pj: h.Pj, hot: true, portal: h.portal };
    for (const Pj of cur.panels) { if (Pj.zone !== zone) continue; const [x, z] = Pj.toWorld(p.x, p.y); if (inRects(Pj.sl.rects, x, z) && walkable(x, z)) return { label: 'there', x, z, Pj, hot: false }; }
    return null;
  }
  const aim = (t) => {
    const g = svgEl.querySelector('.zm-aim'); if (!g) return;
    if (!t || t.tab !== undefined || t.Pj.zone !== zone) { g.innerHTML = ''; svgEl.style.cursor = t && t.tab !== undefined ? 'pointer' : 'default'; return; }
    svgEl.style.cursor = 'pointer';
    const px = t.Pj.X(t.x), py = t.Pj.Y(t.z, .2), text = t.hot ? `Go to ${t.label}` : 'Run here', w = textW(text, 13) + 26;
    g.innerHTML = `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="14" ry="${f1(14 * t.Pj.CZ)}" fill="rgba(255,210,122,.35)" stroke="#ffb02e" stroke-width="3"/><g transform="translate(${f1(px)},${f1(py - 30)})"><rect x="${f1(-w / 2)}" y="-13" width="${f1(w)}" height="26" rx="13" fill="#2b2b33"/><text y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${esc(text)}</text></g>`;
  };
  svgEl.addEventListener('mousemove', (e) => aim(pick(e)));
  svgEl.addEventListener('mouseleave', () => aim(null));
  svgEl.addEventListener('click', (e) => {
    const t = pick(e); if (!t) return; e.stopPropagation();
    if (t.tab !== undefined) { render(cur.g, t.tab); return; }
    if (t.Pj.zone !== zone) return;
    close();
    if (!walkStartAt(t.x, t.z, t.hot ? t.label : 'that spot')) log('', "Can't get there from here.", true);
  });

  function open() {
    const g = groupOf(zone); if (!g) return false;
    capture();
    const tab = Math.max(0, g.views.indexOf(zone));
    el.querySelector('h2').textContent = g.title;
    el.querySelector('.wm-sub').textContent = zone === 'stairs' ? 'You are in the fire stairs: every floor has a door onto them' : g.sub;
    el.hidden = false; render(g, g.layout === 'tabs' ? tab : 0);
    window.TokenFall.lockPlayer(true); return true;
  }
  function close() { if (el.hidden) return; el.hidden = true; aim(null); window.TokenFall.lockPlayer(false); }
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.wm-x')) close(); });
  addEventListener('keydown', (e) => { if (el.hidden) return; if (!e.repeat && ['KeyM', 'KeyE', 'Escape', 'Enter', 'Space'].includes(e.code)) close(); e.stopImmediatePropagation(); e.preventDefault(); }, true);
  // ================================================================ the minimap, bottom left: where you are, north up, and the way to the next mission
  // The nearest mission you have not finished (by trips: portals, lifts, the lift-up escalator side, the train) picks the step: in its own place the
  // mission itself, else the way out of this place toward it (the lift, a portal, a gate). A pink line runs there along the path you would walk
  // (walk-to.js walkPath); a pink disc at the foot says when the step is a floor up or down. A click opens the full map (M).
  const MISSIONS = [   // in the order a newcomer meets them; done when its minigame ends completed (game-events.js), kept with the other progress
    { id: 'gallery', zone: 'lobby', label: 'Spot Shot', name: 'Spot Shot' },
    { id: 'kitchen', zone: 'lobby', label: 'Token Brew Kitchen', name: 'Token Brew Kitchen' },
    { id: 'carrom', zone: 'lab', label: 'Carrom Board', name: 'Carrom at Calfus HQ' },
    { id: 'bridge', zone: 'abz', label: 'The Glass Bridge', name: 'The Glass Bridge at ABZ' },
    { id: 'jenga', zone: 'blr', label: 'Token Tower', name: 'Token Tower in Bengaluru' },
  ];
  const FLOOR = { pune: 0, lab: 2, cb3: 3, lab4: 4, airport: 0, airport1: 1 };
  const DONE_KEY = 'tokenfall.missions.v1';
  const done = new Set((() => { try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch (e) { return []; } })());
  const zoneOfPoint = (x, z, y = 0) => {
    if (Math.abs(x) < 120 && Math.abs(z) < 120) return 'lobby';
    let best = null, bd = 1e9; for (const k in AREAS) { const d = Math.hypot(x - AREAS[k].cx, z - AREAS[k].cz); if (d < bd) { bd = d; best = k; } }
    if (best === 'airport' || best === 'airport1') return y > 4 ? 'airport1' : 'airport';
    return best;
  };
  const interIn = (z, label, verb) => INTER.find((i) => i.label === label && zoneOfPoint(i.x, i.z, i.y) === z && (!verb || verb.test(i.verb || '')));
  let EDGES = null;
  function edges() {
    if (EDGES) return EDGES; EDGES = [];
    const SAY = { 'lobby>airport': 'Airport gate', 'lobby>pune': 'Pune gate', 'pune>lobby': 'Lobby portal', 'pune>abz': 'ABZ entrance', 'abz>pune': 'Down to the street', 'airport>us': 'Board at Gate 7',
      'airport>lobby': 'Lobby portal', 'us>airport': 'Fly back to Pune', 'blr>lobby': 'Leaving Bengaluru', 'airport1>blr': 'Board at Gate 12' };
    for (const p of PORTALS) EDGES.push({ from: p.zone, to: p.to, x: p.x, z: p.z, say: SAY[p.zone + '>' + p.to] || p.label });
    const cb = ['pune', 'lab', 'cb3', 'lab4'];
    for (const a of cb) { const L = interIn(a, 'Lift'); if (!L) continue;
      for (const b of cb) if (b !== a) EDGES.push({ from: a, to: b, x: L.x, z: L.z, floor: Math.sign(FLOOR[b] - FLOOR[a]), say: b === 'pune' ? 'Lift down to the street' : `Lift ${FLOOR[b] > FLOOR[a] ? 'up' : 'down'} to ${VIEWS[b].tab}` }); }
    const up = interIn('airport', 'Lift', /up/i), dn = interIn('airport1', 'Lift', /down/i);
    if (up) EDGES.push({ from: 'airport', to: 'airport1', x: up.x, z: up.z, floor: 1, say: 'Up to the 1st floor' });
    if (dn) EDGES.push({ from: 'airport1', to: 'airport', x: dn.x, z: dn.z, floor: -1, say: 'Down to the ground floor' });
    const tr = interIn('lobby', 'Bengaluru Express'); if (tr) EDGES.push({ from: 'lobby', to: 'blr', x: tr.x, z: tr.z, say: 'Board the Bengaluru Express' });
    return EDGES;
  }
  // where the map leads: the next stop on the ID card's route (route.js), at its minigame; a stop with no game yet, to its office
  function routeTarget() {
    const R = window.Route; if (!R) return null;
    let won = []; try { won = R.loadWon(localStorage.getItem(R.STORE_WON)); } catch (e) { won = []; }
    const stop = R.progress(won).next; if (!stop) return null;
    return MISSIONS.find((m) => m.id === stop.game) || { id: stop.id, zone: stop.zone, label: null, name: stop.name };
  }
  // the next step: { say, x, z, floor, mission } or null when the route is done (or its next stop cannot be reached from here)
  function nextStep() {
    const E = edges(), dist = { [zone]: 0 }, first = {}, q = [zone];
    while (q.length) { const z = q.shift(); for (const e of E) if (e.from === z && dist[e.to] === undefined) { dist[e.to] = dist[z] + 1; first[e.to] = z === zone ? e : first[z]; q.push(e.to); } }
    const best = routeTarget();
    if (!best || dist[best.zone] === undefined) return null;
    if (best.zone === zone) { const i = best.label && interIn(zone, best.label); return i ? { say: best.name, x: i.x, z: i.z, mission: best, here: true } : null; }
    const e = first[best.zone]; return { say: e.say, x: e.x, z: e.z, floor: e.floor || 0, mission: best };
  }
  // the next step and the walking route to it, worked out once for both the minimap and the light ribbon (guide-path.js): the step at most
  // once a second (at once on a new place or a finished mission), the route when the step moves or every 0.7 s
  let wayStep = null, wayStepT = -Infinity, wayZone = null, wayPath = null, wayPathT = -Infinity, wayFor = '';
  function way(now = performance.now(), withPath = true) {
    if (typeof hero === 'undefined' || !hero) return { step: null, path: null };
    if (zone !== wayZone || now - wayStepT > 1000) { wayZone = zone; wayStepT = now; wayStep = nextStep(); }
    if (!wayStep) { wayPath = null; return { step: null, path: null }; }
    const key = wayStep.x.toFixed(1) + ',' + wayStep.z.toFixed(1), d = Math.hypot(wayStep.x - hero.x, wayStep.z - hero.y);
    if (!withPath) return { step: wayStep, path: null };
    if (key !== wayFor || now - wayPathT > 700) { wayFor = key; wayPathT = now; wayPath = d < 140 && typeof walkPath === 'function' ? walkPath(hero.x, hero.y, wayStep.x, wayStep.z) : [[wayStep.x, wayStep.z]]; }
    return { step: wayStep, path: wayPath };
  }
  const PLANS = new Map();
  const viewFor = (z) => Object.keys(VIEWS).find((k) => VIEWS[k].zone === z);
  function planOf(k) {
    if (PLANS.has(k)) return PLANS.get(k);
    PLANS.set(k, null);
    (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => {
      capture();
      const v = VIEWS[k], sl = slabOf(k), [x0, z0, x1, z1] = boundsOf(sl.rects), ppm = 7 * Math.min(2, window.devicePixelRatio || 1);
      const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * ppm); c.height = Math.ceil((z1 - z0) * ppm);
      const base = v.base ? v.base() : 0, cut = v.cut || 2;
      const hm = v.mode === 'in' ? (y) => Math.max(0, Math.min(cut, y - base)) : (y) => { const h = y - base; return h <= 0 ? 0 : h <= 4 ? h : Math.min(15, 4 + Math.sqrt(h - 4) * 1.9); };
      const Pj = { k, v, a: area(k), sl, x0, z0, x1, z1, s: ppm, CZ: 1, CY: 0, base, cut, hm, X: (x) => (x - x0) * ppm, Y: (z) => (z - z0) * ppm, TH: 0, plan: true, zone: v.zone };
      const ctx = c.getContext('2d'); ctx.fillStyle = '#cfe6ee'; ctx.fillRect(0, 0, c.width, c.height);
      drawView(ctx, Pj);
      PLANS.set(k, { c, x0, z0, ppm });
      if (PLANS.size > 4) for (const key of PLANS.keys()) if (key !== k && PLANS.get(key)) { PLANS.delete(key); break; }
    }, { timeout: 1500 });
    return null;
  }
  const mm = document.createElement('div'); mm.id = 'minimap'; mm.hidden = true; mm.title = 'Open the map (M)';
  mm.innerHTML = `<canvas></canvas><div class="mm-step"><b></b><small></small></div><div class="mm-floor" hidden></div><div class="mm-n">N↑</div>`;
  document.getElementById('ui').appendChild(mm);
  mm.addEventListener('click', () => { if (window.WorldMap && !traveling && !playerLocked) WorldMap.open(); });
  const mmC = mm.querySelector('canvas'), mmX = mmC.getContext('2d'), mmStep = mm.querySelector('.mm-step'), mmFloor = mm.querySelector('.mm-floor');
  let mmHooked = false, face = -Math.PI / 2, lastP = null, shownStep = '';
  function mmFrame(now) {
    requestAnimationFrame(mmFrame);
    if (!mmHooked && window.TokenFall && TokenFall.on) { mmHooked = true; TokenFall.on('game', (e) => { if (e && e.phase === 'end' && (e.completed || e.stars > 0) && e.game) { done.add(e.game); try { localStorage.setItem(DONE_KEY, JSON.stringify([...done])); } catch (er) {} wayStepT = -Infinity; } }); }
    const k = typeof hero !== 'undefined' && hero ? viewFor(zone) : null, busy = typeof traveling !== 'undefined' && traveling || typeof playerLocked !== 'undefined' && playerLocked || typeof dialog !== 'undefined' && dialog;
    const show = !!k && !busy && !document.getElementById('launcher')?.offsetParent;
    if (mm.hidden === show) mm.hidden = !show;
    if (!show) return;
    const plan = planOf(k), W = 208, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (mmC.width !== W * dpr) { mmC.width = mmC.height = W * dpr; }
    // which way the hero faces: the way she last moved
    if (lastP && Math.hypot(hero.x - lastP[0], hero.y - lastP[1]) > .02) face = Math.atan2(hero.y - lastP[1], hero.x - lastP[0]);
    lastP = [hero.x, hero.y];
    const showPath = !!(window.TokenFall && TokenFall.guide && TokenFall.guide.state === 'on');   // the pink line only while the path button is on
    const { step, path } = way(now, showPath);
    const zoom = VIEWS[k].mode === 'in' ? 7 : 4.2, cx = W / 2, cy = W / 2 + 22, sx = (x) => cx + (x - hero.x) * zoom, sy = (z) => cy + (z - hero.y) * zoom;
    const g = mmX; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#cfe6ee'; g.fillRect(0, 0, W, W);
    if (plan) { g.save(); g.translate(cx, cy); g.scale(zoom / plan.ppm, zoom / plan.ppm); g.translate(-(hero.x - plan.x0) * plan.ppm, -(hero.y - plan.z0) * plan.ppm); g.drawImage(plan.c, 0, 0); g.restore(); }
    g.fillStyle = 'rgba(255,250,240,.12)'; g.fillRect(0, 0, W, W);
    // the route
    if (step) {
      const d = Math.hypot(step.x - hero.x, step.z - hero.y);
      const pts = [[hero.x, hero.y], ...(path || [])];
      g.lineCap = g.lineJoin = 'round';
      if (showPath) for (const [w, c] of [[9, 'rgba(255,255,255,.85)'], [5, '#ff5fa2']]) { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sy(z)) : g.moveTo(sx(x), sy(z)))); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
      // the goal: on the square, or held at its edge pointing the way
      let tx = sx(step.x), ty = sy(step.z); const M = 14, out = tx < M || tx > W - M || ty < 52 || ty > W - M;
      if (out) { const a = Math.atan2(ty - cy, tx - cx), r = Math.min((W / 2 - M) / Math.abs(Math.cos(a) || 1e-6), (W / 2 - M) / Math.abs(Math.sin(a) || 1e-6)); tx = cx + Math.cos(a) * r; ty = Math.max(52, Math.min(W - M, cy + Math.sin(a) * r)); }
      g.beginPath(); g.arc(tx, ty, 9, 0, Math.PI * 2); g.fillStyle = step.here ? '#ffb02e' : '#8f6ad8'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.font = '700 11px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(step.here ? '★' : '›', tx, ty + 4);
      const label = step.say + (step.here ? '' : ''), sub = (step.here ? 'Mission' : 'Next: ' + step.mission.name) + ' · ' + Math.round(d) + ' m';
      if (label + sub !== shownStep) { shownStep = label + sub; mmStep.querySelector('b').textContent = label; mmStep.querySelector('small').textContent = sub; }
      mmStep.hidden = false;
      const fl = step.floor || 0; mmFloor.hidden = !fl; if (fl) mmFloor.textContent = fl > 0 ? '▲' : '▼';
    } else { const fin = !routeTarget(); mmStep.querySelector('b').textContent = fin ? 'Route complete!' : 'You are here'; mmStep.querySelector('small').textContent = fin ? 'Explore anywhere you like' : 'Look round the office'; shownStep = ''; mmFloor.hidden = true; }
    // you: an arrow the way you face
    g.save(); g.translate(cx, cy); g.rotate(face + Math.PI / 2);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3.5); g.lineTo(-7, 7); g.closePath(); g.fillStyle = '#2b2b33'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  }
  requestAnimationFrame(mmFrame);

  window.ZoneMaps = { capture, open, close, has: (z) => !!groupOf(z), stats: null, _rec: REC, _views: VIEWS, nextStep, way, missions: MISSIONS };
})();
