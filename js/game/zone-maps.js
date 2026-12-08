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
    pune: { zone: 'pune', mode: 'out', rect: [-63, -31, 141.2, 51.6], tab: 'Pune', mmBg: '#8d8a84' },   // the walkable patch out to its compound wall (pune-city.js)
    lab: { zone: 'lab', mode: 'in', tab: 'Floor 2', cut: 1.7 },
    cb3: { zone: 'cb3', mode: 'in', tab: 'Floor 3', cut: 1.7 },
    lab4: { zone: 'lab4', mode: 'in', tab: 'Floor 4', cut: 1.7 },
    airport: { zone: 'airport', mode: 'in', rect: [-17, -11, 17, 11.5], tab: 'Ground floor', cut: 1.9 },
    airport1: { zone: 'airport1', mode: 'in', rect: [-17, -11, 21.5, 11.5], tab: '1st floor', cut: 1.9, base: () => (typeof AP_UP !== 'undefined' ? AP_UP.H : 8) },
    abz: { zone: 'abz', mode: 'in', tab: '15th floor', cut: 1.7 },
    blr: { zone: 'blr', mode: 'in', tab: 'Bengaluru', cut: 1.7 },
    us: { zone: 'us', mode: 'in', tab: 'Pleasanton', cut: 1.7 },
    carriage: { zone: 'carriage', mode: 'in', tab: 'Carriage', cut: 1.5 },
    // the lobby has its own map (world-map.js); it is captured only for the minimap. Its river and pond are shaders, so they are painted in
    lobby: { zone: 'lobby', mode: 'out', rect: [-56, -72, 56, 56], tab: 'Lobby', ground: lobbyGround, top: lobbyFountain },
  };
  // the lobby's paving is one shader mesh (paving.js): every stone is drawn here from its layout (paving-layout.js, kept by lobby-village.js);
  // its river, pond and fountain water are shaders too, painted in
  const PAVE = ['#dccfb3', '#e9dfca', '#c9bb9b', '#b5c1a1', '#b0bcc6', '#e6c3b8', '#d8c8ac'];
  function lobbyGround(ctx, Pj) {
    const { X, Y, s } = Pj, L = window.LOBBY_PAVING;
    ctx.fillStyle = '#5fb8e8';
    if (typeof V_RIVER !== 'undefined') { const [a, b, c, d] = V_RIVER; ctx.fillStyle = '#d9d2c2'; ctx.fillRect(X(a), Y(b) - .5 * s, X(c) - X(a), Y(d) - Y(b) + s); ctx.fillStyle = '#4aa8e0'; ctx.fillRect(X(a), Y(b), X(c) - X(a), Y(d) - Y(b));
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, s * .12); ctx.setLineDash([s * 1.4, s * 3]); for (const z of [b + 1.6, d - 1.6]) { ctx.beginPath(); ctx.moveTo(X(a), Y(z)); ctx.lineTo(X(c), Y(z)); ctx.stroke(); } ctx.setLineDash([]); }
    if (typeof V_POND !== 'undefined') { const [x, z, r] = V_POND; ctx.beginPath(); ctx.arc(X(x), Y(z), (r + .5) * s, 0, Math.PI * 2); ctx.fillStyle = '#e8d6a0'; ctx.fill();
      ctx.beginPath(); ctx.arc(X(x), Y(z), r * s, 0, Math.PI * 2); ctx.fillStyle = '#4aa8e0'; ctx.fill(); ctx.beginPath(); ctx.arc(X(x), Y(z), r * .72 * s, 0, Math.PI * 2); ctx.fillStyle = '#5fbdf0'; ctx.fill(); }
    if (!L) return;
    ctx.fillStyle = '#b8a888'; for (const R of L.areas) ctx.fillRect(X(R[0]), Y(R[1]), X(R[2]) - X(R[0]), Y(R[3]) - Y(R[1]));   // the grout every stone sits on
    const gap = Math.min(.09 * s, 1.2), col = (c) => { const h = typeof plHash === 'function' ? plHash(c.id[0], c.id[1]) : .5; return c.role ? '#d2c3a4' : PAVE[Math.floor(h * PAVE.length) % PAVE.length]; };
    for (const c of L.cells) {
      ctx.fillStyle = col(c); ctx.beginPath();
      if (c.k === 'r') { const x0 = X(c.x0) + gap / 2, y0 = Y(c.z0) + gap / 2, w = X(c.x1) - X(c.x0) - gap, h = Y(c.z1) - Y(c.z0) - gap; if (w <= 0 || h <= 0) continue; const r = Math.min(.15 * s, w / 3, h / 3);
        ctx.moveTo(x0 + r, y0); ctx.arcTo(x0 + w, y0, x0 + w, y0 + h, r); ctx.arcTo(x0 + w, y0 + h, x0, y0 + h, r); ctx.arcTo(x0, y0 + h, x0, y0, r); ctx.arcTo(x0, y0, x0 + w, y0, r); }
      else { const g = gap / 2 / Math.max(c.r1 * s, 1); ctx.arc(X(c.cx), Y(c.cz), c.r1 * s - gap / 2, c.t0 + g, c.t1 - g); ctx.arc(X(c.cx), Y(c.cz), Math.max(0, c.r0 * s + gap / 2), c.t1 - g, c.t0 + g, true); }
      ctx.closePath(); ctx.fill();
    }
    // the fountain's own rings of stone (the shader lays them: 18, then 24 stones round)
    for (const [r0, r1, n, c] of [[3.72, 4.56, 18, '#e9dfca'], [4.56, 5.4, 24, '#dccfb3'], [5.4, 6.5, 24, '#b0bcc6'], [6.5, 6.95, 72, '#d2c3a4']]) for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, g = gap / 2 / (r1 * s); ctx.beginPath(); ctx.arc(X(0), Y(0), r1 * s - gap / 2, a0 + g, a1 - g); ctx.arc(X(0), Y(0), r0 * s + gap / 2, a1 - g, a0 + g, true); ctx.closePath(); ctx.fillStyle = i % 2 ? c : PAVE[(i * 7) % PAVE.length]; ctx.fill(); }
  }
  // the fountain from above: the marble rim, the water, two bowls on their stem, the golden Token hovering over it
  function lobbyFountain(ctx, Pj) {
    const x = Pj.X(0), y = Pj.Y(0), s = Pj.s, disc = (r, c) => { ctx.beginPath(); ctx.arc(x, y, r * s, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); };
    disc(3.75, '#bdb8aa'); disc(3.55, '#f2efe8'); disc(3.15, '#3f9fde'); disc(2.4, '#5fbdf0');
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1, s * .1); for (const r of [1.9, 2.7]) { ctx.beginPath(); ctx.arc(x, y, r * s, .3, 2.2); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * s, 3.4, 5.3); ctx.stroke(); }
    disc(1.5, '#d8d3c6'); disc(1.35, '#f2efe8'); disc(1.15, '#4fb0e6'); disc(.9, '#f2efe8'); disc(.7, '#4fb0e6');
    disc(.55, '#b8863a'); disc(.45, '#efc062');
  }
  // layout 'side': every floor at once, side by side; 'tabs': one at a time, the floor you are on first
  const GROUPS = [
    { title: 'TokenFall Lobby', sub: 'The plaza, the river and the ways out', views: ['lobby'], zones: ['lobby'] },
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
    ['TokenRide scooters', 'bike', 'Scooters'], ['Coconut Water', 'cup', 'Coconut water'],
    ['Shaniwar Wada', 'hq', 'Shaniwar Wada'],
    ['Irani café', 'cup', 'Irani café'], ['Sweet shop', 'shop', 'Bakarwadi'], ['Sunday mandai', 'food', 'Sunday mandai']];
  const SKIP = /^(Calfus|Lobby map|Sofa|Club chair|Lounge chair|Chair|Seat|Name plate|Electrical Duct|DG set|OWC|Waste bins|Service lift)$/;
  const ICON = [[/^pond$/i, 'duck'], [/token brew kitchen/i, 'game'], [/token brew/i, 'cup'], [/booking office|footbridge/i, 'skip'], [/the token|fountain/i, 'fountain'], [/express/i, 'train'], [/leaderboard/i, 'board'], [/^stage$/i, 'star'], [/prompt lab/i, 'lab'],
    [/neural|model servers/i, 'server'], [/daylight|signpost|ai tips/i, 'info'], [/spot shot/i, 'target'], [/^home$/i, 'home'], [/sleepy pup/i, 'star'], [/token-1/i, 'bot'], [/vada|dosa|tapri/i, 'food'], [/lift/i, 'lift'], [/stair|fire exit|emergency exit|fire door/i, 'stairs'], [/toilet|washroom/i, 'wc'], [/pantry|kitchen|chai|coffee|café|cafe/i, 'cup'],
    [/carrom|token tower|glass bridge|chess/i, 'game'], [/server|electrical/i, 'server'], [/front desk|biometric|escape plan|reception/i, 'info'], [/printer/i, 'print'],
    [/check-in|bag drop|priority/i, 'bag'], [/^gate \d|^board ·|^fly/i, 'plane'], [/duty free|shop/i, 'shop'], [/buffet|fruit|food/i, 'food'], [/view|window/i, 'view'], [/tree|atrium/i, 'tree'],
    [/compartment/i, 'sofa'], [/door/i, 'exit'], [/leaving/i, 'train'], [/whiteboard/i, 'board'], [/workspace|collab|waiting/i, 'desk'], [/storage/i, 'box']];
  const CAT = { duck: '#9fe0f0', fountain: '#9fd0f5', home: '#f2c6a0', lab: '#bfe8f5', bot: '#c8f0e8', target: '#ffb0a0', star: '#ffe08a', lift: '#7fb0e8', stairs: '#e88a7a', wc: '#9ec7e8', cup: '#ffc46b', food: '#ffb07a', game: '#8ed67a', server: '#b8b8d8', info: '#ffd96b', print: '#cfcfcf', bag: '#ffcf5a',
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
    duck: '<circle cx="8" cy="7" r="3.6"/><path d="M1.6 7.6l3.2-1.4v2.8z"/><path d="M4.5 13.5c0-2 2-3.3 4-3.3h3c3 0 5.5-1 8.5-3.3 1.2 6.5-3 13-9.5 13-4 0-6-3-6-6.4z"/><circle cx="7" cy="6.2" r="1" fill="#fff"/>',
    fountain: '<path d="M2.5 15h19l-2 5.5h-15z"/><path d="M11 15V9.5h2V15z"/><path d="M6.5 9h11l-1.8 2.2H8.3z"/><path d="M12 2.5C9 4 8 5.5 7.6 7.5M12 2.5c3 1.5 4 3 4.4 5" fill="none" stroke="#222" stroke-width="1.7" stroke-linecap="round"/>',
    home: '<path d="M12 2.8l9.5 8.4h-2.8v10H5.3v-10H2.5z"/><path fill="#fff" d="M10 14.5h4v6.7h-4z"/>',
    lab: '<path d="M9 2.5h6v2h-1v5l6 10a1.6 1.6 0 0 1-1.4 2.4H5.4A1.6 1.6 0 0 1 4 19.5l6-10v-5H9z"/><path fill="#fff" d="M7.6 15.5h8.8l2 3.6H5.6z"/>',
    bot: '<rect x="4" y="6" width="16" height="12" rx="5"/><path d="M12 6V2.5" stroke="#222" stroke-width="2"/><circle cx="12" cy="2.5" r="1.8"/><rect x="6.5" y="9.5" width="11" height="5" rx="2.5" fill="#fff"/><circle cx="9.5" cy="12" r="1.3"/><circle cx="14.5" cy="12" r="1.3"/>',
    target: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="#222" stroke-width="2.2"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="#222" stroke-width="2.2"/><circle cx="12" cy="12" r="2"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
  };
  // what gets a name on a map: the ways on (portals, lifts, stairs, gates, the train), the missions, food and coffee, TOKEN-1, toilets and, in the
  // offices, the meeting rooms. Desks, counters, signs, consoles and the rest stay unnamed: the map shows them, it does not read them out
  const KEEP = new Set(['portal', 'lift', 'stairs', 'plane', 'train', 'game', 'target', 'cup', 'food', 'bot', 'wc', 'meet']);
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
  const overlaps = (rs, P) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < P.length; i += 2) { a = Math.min(a, P[i]); c = Math.max(c, P[i]); b = Math.min(b, P[i + 1]); d = Math.max(d, P[i + 1]); } return rs.some((r) => a < r[2] && c > r[0] && b < r[3] && d > r[1]); };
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
  function addFoliage(g, e, regions) {
    const pa = g.attributes.position, ca = g.attributes.color, cells = new Map(), C = 1.6;
    for (let i = 0; i < pa.count; i += 3) {
      const lx = pa.getX(i), ly = pa.getY(i), lz = pa.getZ(i), x = e[0] * lx + e[4] * ly + e[8] * lz + e[12], y = e[1] * lx + e[5] * ly + e[9] * lz + e[13], z = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
      const k = Math.floor(x / C) + ',' + Math.floor(z / C); let c = cells.get(k); if (!c) cells.set(k, c = { n: 0, x: 0, z: 0, y0: 1e9, y1: -1e9, r: 0, g: 0, b: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
      c.n++; c.x += x; c.z += z; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (z < c.z0) c.z0 = z; if (z > c.z1) c.z1 = z; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; if (ca) { c.r += ca.getX(i); c.g += ca.getY(i); c.b += ca.getZ(i); }
    }
    for (const c of cells.values()) { if (c.n < 6) continue; const x = c.x / c.n, z = c.z / c.n; if (!inRects(regions, x, z)) continue;
      const m = { color: { r: ca ? c.r / c.n : .45, g: ca ? c.g / c.n : .7, b: ca ? c.b / c.n : .35 }, transparent: false };
      REC.push({ k: 's', P: [x, z, Math.max(.18, Math.min(C * .62, Math.max(c.x1 - c.x0, c.z1 - c.z0) * .55))], y0: c.y0, y1: c.y1, m, ms: m }); }
  }
  function addMesh(o, g, bb, e, mat, regions) {
    const mx = (bb.min.x + bb.max.x) / 2, my = (bb.min.y + bb.max.y) / 2, mz = (bb.min.z + bb.max.z) / 2;
    const wx = e[0] * mx + e[4] * my + e[8] * mz + e[12], wz = e[2] * mx + e[6] * my + e[10] * mz + e[14];
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const lx = i & 1 ? bb.max.x : bb.min.x, ly = i & 2 ? bb.max.y : bb.min.y, lz = i & 4 ? bb.max.z : bb.min.z;
      XS[i] = e[0] * lx + e[4] * ly + e[8] * lz + e[12]; ZS[i] = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
      const Y = e[1] * lx + e[5] * ly + e[9] * lz + e[13]; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    // in a map's patch if any of it is: a long street strip runs out past the patch, its middle outside it, and was left off (the town looked roadless)
    { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < 8; i++) { a = Math.min(a, XS[i]); b = Math.min(b, ZS[i]); c = Math.max(c, XS[i]); d = Math.max(d, ZS[i]); }
      if (!regions.some((R) => a < R[2] && c > R[0] && b < R[3] && d > R[1])) return; }
    if (y0 < -5) return;   // scenery below the floor: the cloud sea, cliffs, far country
    if (Math.hypot(wx, wz) < 4 && y1 < 5) return;   // the lobby fountain, basin to Token: drawn whole from above (lobbyFountain)
    const t = g.type, sx = Math.hypot(e[0], e[1], e[2]), sz = Math.hypot(e[8], e[9], e[10]), up = Math.abs(e[5]) / (Math.hypot(e[4], e[5], e[6]) || 1);
    const multi = Array.isArray(mat), m = multi ? (t === 'BoxGeometry' ? mat[2] : mat[0]) || mat[0] : mat, ms = multi ? (t === 'BoxGeometry' ? mat[4] : mat[0]) || mat[0] : mat;
    if (BALL.has(t)) { REC.push({ k: 's', P: [wx, wz, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * Math.max(sx, sz)], y0, y1, m, ms }); return; }
    if (y1 - y0 < .05 && DISC.has(t)) { REC.push({ k: 'd', P: [wx, wz, Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) / 2 * Math.max(sx, sz)], y0, y1, m, ms }); return; }
    const bw = (bb.max.x - bb.min.x) * sx, bd = (bb.max.z - bb.min.z) * sz;
    // a true round only (a squashed or partial one, like a vaulted roof, takes the hull below)
    if (ROUND.has(t) && up > .95 && Math.abs(bw - bd) < .15 * Math.max(bw, bd)) { REC.push({ k: 'c', P: [wx, wz, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * Math.max(sx, sz)], y0, y1, m, ms }); return; }
    let P;
    const pa = g.attributes.position;
    if (t !== 'BoxGeometry' && pa && pa.count > 8) {
      const st = Math.max(1, Math.floor(pa.count / 160)), hx = [], hz = [];
      for (let i = 0; i < pa.count; i += st) { const lx = pa.getX(i), ly = pa.getY(i), lz = pa.getZ(i); hx.push(e[0] * lx + e[4] * ly + e[8] * lz + e[12]); hz.push(e[2] * lx + e[6] * ly + e[10] * lz + e[14]); }
      P = hull(hx, hz);
    } else P = hull(XS, ZS);
    // a room's walls built as one mesh (or a glass box) would read as a solid block: keep only its sides, each a thin wall
    if (m && m.transparent && m.opacity < .3 && y1 - y0 > .9 && polyArea(P) > 2.5) return;
    if (y1 - y0 > .9 && (t !== 'BoxGeometry' || (m && m.transparent)) && polyArea(P) > 2.5 && polyArea(P) < 400) {
      P = hull(XS, ZS);   // a room's shell: its walls run round its box, never across a diagonal of its outline
      const n = P.length / 2;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1, ix = -(bz - az) / L * .12, iz = (bx - ax) / L * .12;
        REC.push({ k: 'b', P: hull([ax, bx, bx + ix, ax + ix], [az, bz, bz + iz, az + iz]), y0, y1, m, ms }); }
      return;
    }
    REC.push({ k: y1 - y0 < .05 ? 'f' : 'b', P, y0, y1, m, ms, gt: t });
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
      if (o.userData.mapLawn) return;   // the meadow past the railway: the map's own lawn colour, like the island's
      if (mat === MAT.paverLobby || (o.isInstancedMesh && mat.vertexColors) || (typeof TX !== 'undefined' && mat.map && mat.map === TX.contact)) return;   // drawn from its layout (lobbyGround); High's grass tufts; the soft contact shades   // drawn from its layout (lobbyGround); High's grass tufts
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (bb.isEmpty()) return;
      if (!o.isInstancedMesh && mat.vertexColors && g.attributes.color && g.attributes.position.count > 200) { addFoliage(g, o.matrixWorld.elements, regions); return; }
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
    if (typeof MAT !== 'undefined' && (m === MAT.grass || m === MAT.darkGrass) && typeof GRASS_U !== 'undefined') { const A = GRASS_U.uA.value, B = GRASS_U.uB.value, o = { c: [(A.r + B.r) / 2, (A.g + B.g) / 2, (A.b + B.b) / 2].map((v) => Math.min(1, v * 1.08)), a: 1 }; MC.set(m, o); return o; }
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
    const el = (v.el || 90) * Math.PI / 180, CZ = Math.sin(el), CY = Math.abs(Math.cos(el)) < 1e-6 ? 0 : Math.cos(el);   // 90: straight down, like the minimap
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
    const list = REC.filter((r) => r.y1 > ymin && r.y0 < ymax && !(inside && r.k !== 'd' && r.k !== 'f' && r.k !== 'b' && r.P[2] > 5) && (r.k === 'b' || r.k === 'f' ? overlaps(sl.rects, r.P) : inRects(sl.rects, r.P[0], r.P[1], .3)));   // a hull counts if any of it is on the slab (a long street's middle can be off it)
    const flats = [], solids = [];
    for (const r of list) { const h1 = hm(r.y1); if (r.k === 's' && h1 >= .12) solids.push(r); else if (h1 < .22 || r.k === 'f' || r.k === 'd') flats.push(r); else solids.push(r); }   // anything that tops out at floor level is floor
    // flats: lowest first, bigger under smaller, clipped to the slab
    ctx.save(); slabPath(ctx, Pj); ctx.clip();
    flats.sort((a, b) => a.y1 - b.y1 || areaOf(b) - areaOf(a));
    for (const r of flats) { const c = rgbOf(r.m); ctx.fillStyle = css(c.c, 1, c.a); pathOf(ctx, Pj, r, hm(r.y1)); ctx.fill(); }
    if (v.ground) v.ground(ctx, Pj);
    // soft shadows of what stands on the floor, all in one path so they never stack
    ctx.fillStyle = inside ? 'rgba(40,40,70,.17)' : 'rgba(30,50,40,.2)'; ctx.beginPath();
    for (const r of solids) { const h = hm(r.y1), lo = hm(r.y0); if (h - lo < .25 || (r.k === 's' && lo > 1.5 && r.P[2] < .3)) continue; const dx = Math.min(inside ? 1.1 : 3.2, h * .3) * s, dy = Math.min(inside ? .9 : 2.6, h * .24) * s;
      if (r.k === 'b') { const P = r.P; for (let i = 0; i < P.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, X(P[i]) + dx, Y(P[i + 1]) + dy); ctx.closePath(); }
      else { ctx.moveTo(X(r.P[0]) + dx + r.P[2] * s, Y(r.P[1]) + dy); ctx.ellipse(X(r.P[0]) + dx, Y(r.P[1]) + dy, r.P[2] * s, r.P[2] * s * CZ, 0, 0, Math.PI * 2); } }
    ctx.fill(); ctx.restore();
    // everything that stands up, far and low first (the camera's depth: up the page and toward the viewer)
    ctx.save(); if (!CY) { slabPath(ctx, Pj); ctx.clip(); }   // straight down, the floor's outline is exact: nothing is drawn past it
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
          if (nz <= .02 || h1 - h0 < .01 || !CY) continue;   // only the faces that look at the viewer
          ctx.beginPath(); ctx.moveTo(X(ax), Y(az, h0)); ctx.lineTo(X(bx), Y(bz, h0)); ctx.lineTo(X(bx), Y(bz, h1)); ctx.lineTo(X(ax), Y(az, h1)); ctx.closePath();
          ctx.fillStyle = css(sc.c, .74 - nx * .1, sc.a); ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
        }
        pathOf(ctx, Pj, r, h1); ctx.fillStyle = top; ctx.fill();
        // from straight above a roof needs help to read as one: a pitched roof (anything not a plain box) gets its ridge and a shaded slope,
        // and every big top a darker rim just inside its edge, like a parapet or an eave
        const ar = areaOf(r);
        if (!CY && ar * s * s > 900 && tc.a === 1 && !cutTop) {
          ctx.save(); ctx.clip();
          if (r.gt && r.gt !== 'BoxGeometry' && !inside) {   // the ridge along the long side; the south-east slope in shade
            const P = r.P; let bx = 0, bz = 0, bl = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, ex = P[j] - P[i], ez = P[j + 1] - P[i + 1], l = Math.hypot(ex, ez); if (l > bl) { bl = l; bx = ex / l; bz = ez / l; } }
            const mx = X(cx(r)), my = Y(cz(r)), nx = -bz, nz = bx, side = nx + nz > 0 ? 1 : -1, R = 2000;
            ctx.beginPath(); ctx.moveTo(mx - bx * R, my - bz * R); ctx.lineTo(mx + bx * R, my + bz * R); ctx.lineTo(mx + bx * R + side * nx * R, my + bz * R + side * nz * R); ctx.lineTo(mx - bx * R + side * nx * R, my - bz * R + side * nz * R); ctx.closePath();
            ctx.fillStyle = 'rgba(60,30,20,.16)'; ctx.fill();
            ctx.beginPath(); ctx.moveTo(mx - bx * R, my - bz * R); ctx.lineTo(mx + bx * R, my + bz * R); ctx.strokeStyle = css(tc.c, .72); ctx.lineWidth = Math.max(1.2, s * .14); ctx.stroke();
          }
          pathOf(ctx, Pj, r, h1); ctx.strokeStyle = css(tc.c, .82); ctx.lineWidth = Math.max(2, Math.min(7, s * .5)); ctx.stroke();
          ctx.restore();
        }
        pathOf(ctx, Pj, r, h1); ctx.strokeStyle = line; ctx.stroke();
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
    if (v.top) v.top(ctx, Pj);
    ctx.restore();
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
      const icon = iconFor(i.label, i.verb); if (!KEEP.has(icon) || (icon === 'meet' && v.zone === 'lobby')) continue;
      if (v.zone === 'lobby' && icon === 'food') { if (seen.has('food')) continue; seen.set('food', 1); out.push({ name: 'Food stalls', icon, x: i.x, z: i.z, pri: 2 }); continue; }
      if (seen.has('L|' + i.label) && (icon === 'train' || v.zone === 'lobby')) continue; seen.set('L|' + i.label, 1);   // one Bengaluru Express, however many doors it has
      out.push({ name: i.label, icon, x: i.mapAt ? i.mapAt[0] : i.x, z: i.mapAt ? i.mapAt[1] : i.z, pri: icon === 'meet' ? 1 : 2, room: !!i.mapAt });   // mapAt: a room's middle, where it sits on the map (its door is where you read it)
    }
    // the ways out of this floor (PORTALS), and the lift / stairs already among the tags
    for (const p of PORTALS) if (p.zone === v.zone && inRects(rs, p.x, p.z, 1)) out.push({ name: v.zone === 'lobby' ? 'To ' + p.label : p.label.replace(/^Board · /, 'Fly to ').replace(/^TokenFall Lobby$/, 'Lobby portal'), icon: 'portal', x: p.x, z: p.z, pri: 3, portal: p });
    return out;
  }
  function overlay(Pj, here, svg) {
    let s = '', under = '';   // under: the leader lines and the dots, so no tag ever has a dot over its words
    const { X, Y, a } = Pj, placed = [], hot = [];
    // the floor's name over it, on the side-by-side layout
    if (Pj.title) s += `<g transform="translate(${f1(Pj.ox + Pj.w / 2)},${f1(Pj.oy - Pj.cut * Pj.s * Pj.CY - 22)})"><rect x="${f1(-textW(Pj.title, 17) / 2 - 16)}" y="-15" width="${f1(textW(Pj.title, 17) + 32)}" height="30" rx="15" fill="${here ? '#3f6a1a' : '#fff'}" stroke="#fff" stroke-width="3"/>` +
      `<text y="6" text-anchor="middle" font-size="17" font-weight="700" fill="${here ? '#fff' : '#3f6a1a'}">${esc(Pj.title)}</text></g>`;
    const tags = tagsOf(Pj).sort((p, q) => (q.room - p.room) || q.pri - p.pri);   // rooms first: each name has its room's middle to itself
    const hits = (b) => placed.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    if (here && typeof hero !== 'undefined' && hero) { const hx = X(hero.x), hy = Y(hero.y, .2); placed.push([hx - 52, hy - 74, hx + 52, hy + 6]); }   // the pin and its "You are here" keep their spot
    for (const t of tags) {
      const px = X(t.x), py = Y(t.z, .2), tw = textW(t.name, 12.5), w = tw + 34, col = CAT[t.icon] || CAT.dot;
      let at = null;
      // a name always sits straight over its place (never beside it): right above, then higher up the same line, then below as a last resort
      // a room's name sits right on its middle, its dot under the name
      for (const [dx, dy] of t.room ? [[0, 0], [0, -16], [0, 16]] : [[0, -22], [0, -46], [0, -70], [0, 20], [0, 44]]) { const b = [px + dx - w / 2, py + dy - 13, px + dx + w / 2, py + dy + 13]; if (!hits(b)) { at = [dx, dy, b]; break; } }
      if (!at) at = [0, -22, [px - w / 2, py - 35, px + w / 2, py - 9]];   // crowded: still over it, even if it touches a neighbour
      const dot = `<circle cx="${f1(px)}" cy="${f1(py)}" r="3.4" fill="${t.portal ? '#8f6ad8' : '#2b2b33'}" stroke="#fff" stroke-width="1.6"/>`;
      if (!at) { under += dot; hot.push({ px, py, r: 10, label: t.name, x: t.x, z: t.z, portal: t.portal }); continue; }
      const [dx, dy, b] = at; placed.push(b);
      const gx = px + dx - w / 2 + 13, gy = py + dy;
      under += (dx || dy ? `<path d="M${f1(px)} ${f1(py)}L${f1(px + dx * .7)} ${f1(py + dy * .7)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` : '') + dot;
      s +=
        `<g class="zm-tag"><rect x="${f1(b[0])}" y="${f1(b[1])}" width="${f1(w)}" height="26" rx="13" fill="#fff" stroke="${t.portal ? '#8f6ad8' : 'rgba(43,43,51,.18)'}" stroke-width="${t.portal ? 2.4 : 1.2}"/>` +
        `<circle cx="${f1(gx)}" cy="${f1(gy)}" r="10" fill="${col}"/><use href="#zg-${t.icon === 'portal' ? 'portal' : t.icon}" x="${f1(gx - 7)}" y="${f1(gy - 7)}" width="14" height="14"/>` +
        `<text x="${f1(gx + 15)}" y="${f1(gy + 4.5)}" font-size="12.5" font-weight="700" fill="#2f2a26">${esc(t.name)}</text></g>`;
      hot.push({ px: (b[0] + b[2]) / 2, py: gy, w: w / 2, h: 13, label: t.name, x: t.x, z: t.z, portal: t.portal });
    }
    return { s: under + s, hot, used: [...new Set(tags.map((t) => t.icon))] };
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
    // the roads out of town, closed: a striped bar at each metro-works barricade (pune-city.js), thick enough to read at this scale
    if (typeof PUNE_BARRICADES !== 'undefined') for (const [x, z, len, acrossX] of PUNE_BARRICADES) {
      const h = len / 2, [x0, y0, x1, y1] = acrossX ? [X(x - h), Y(z), X(x + h), Y(z)] : [X(x), Y(z - h), X(x), Y(z + h)];
      s += `<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke="#2f5fb0" stroke-width="8" stroke-linecap="round"/><path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke="#f2c418" stroke-width="4" stroke-dasharray="5 4"/>`;
    }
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
    return keys.filter((k) => AREAS[VIEWS[k].zone] || VIEWS[k].zone === 'lobby').map((k, i) => { const Pj = project(k, { x: 20 + i * (bw + gap), y: top, w: bw, h: H - top - bottom }); if (g.layout === 'side') Pj.title = VIEWS[k].tab; return Pj; });
  }
  function render(g, tab) {
    const dpr = Math.min(2.5, Math.max(1.25, (window.devicePixelRatio || 1) * Math.min(innerWidth - 32, 1180) / W));
    const key = g.title + '|' + tab, hit = CACHE.get(key);
    const panels = layout(g, tab);
    if (!hit || hit.k < dpr - .01) {
      const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // the sea the floors float in: the lobby map's blue, faint waves
      ctx.clearRect(0, 0, W, H);   // the sea is the stage's own moving background (world-map.css)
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
    { const t = 'Click: mark a place · Double-click: run there', w = textW(t, 12.5) + 28; s += `<g pointer-events="none"><rect x="${f1(W - 20 - w)}" y="14" width="${f1(w)}" height="28" rx="14" fill="rgba(255,255,255,.92)"/><text x="${f1(W - 20 - w / 2)}" y="32.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#6b5b45">${esc(t)}</text></g>`; }
    svgEl.innerHTML = defs() + s + '<g class="zm-wp"></g><g class="zm-aim"></g>'; setTimeout(drawWP);
    cur = { g, tab, panels, hot };
  }
  const LEG = { duck: 'Pond', fountain: 'Fountain', home: 'Homes', lab: 'Prompt Lab', bot: 'TOKEN-1', target: 'Spot Shot', star: 'Stage & stories', lift: 'Lift', stairs: 'Stairs', wc: 'Toilets', cup: 'Pantry / café', food: 'Food', game: 'Games', server: 'Servers', info: 'Help desk', print: 'Printer', bag: 'Check-in', plane: 'Gate',
    shop: 'Shop', view: 'View', tree: 'Green spot', sofa: 'Seats', exit: 'Door', train: 'Train', board: 'Board', desk: 'Desks', box: 'Storage', meet: 'Meeting room', bike: 'Bikes', fuel: 'Fuel', bus: 'Bus', car: 'Cars', hq: 'Building', portal: 'Portal: travel' };

  // ---------------------------------------------------------------- pointing and clicking
  const toSvg = (e) => { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); };
  let WP = null;   // the player's own marker: { zone, x, z, label }; the minimap draws a gold route to it, beside the mission's pink one
  function drawWP() {
    const g = svgEl.querySelector('.zm-wp'); if (!g || !cur) return;
    const Pj = WP && cur.panels.find((P) => P.zone === WP.zone); if (!Pj) { g.innerHTML = ''; return; }
    const px = Pj.X(WP.x), py = Pj.Y(WP.z);
    g.innerHTML = `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="13" ry="${f1(13 * Pj.CZ)}" fill="rgba(255,176,46,.35)" stroke="#ffb02e" stroke-width="2.5"/>` +
      `<g transform="translate(${f1(px)},${f1(py)})"><path d="M0 0V-30" stroke="#5a4636" stroke-width="2.6" stroke-linecap="round"/><path d="M1 -30h17l-5 6 5 6H1z" fill="#ffb02e" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></g>`;
  }
  function pick(e) {
    if (!cur) return null; const p = toSvg(e);
    for (const h of cur.hot) if (Math.abs(p.x - h.px) < (h.w || h.r || 12) && Math.abs(p.y - h.py) < (h.h || h.r || 12)) return h.tab !== undefined ? { tab: h.tab } : { label: h.label, x: h.x, z: h.z, Pj: h.Pj, hot: true, portal: h.portal };
    for (const Pj of cur.panels) { const [x, z] = Pj.toWorld(p.x, p.y); if (inRects(Pj.sl.rects, x, z) && walkable(x, z)) return { label: 'there', x, z, Pj, hot: false }; }
    return null;
  }
  const aim = (t) => {
    const g = svgEl.querySelector('.zm-aim'); if (!g) return;
    if (!t || t.tab !== undefined) { g.innerHTML = ''; svgEl.style.cursor = t && t.tab !== undefined ? 'pointer' : 'default'; return; }
    svgEl.style.cursor = 'pointer';
    const px = t.Pj.X(t.x), py = t.Pj.Y(t.z, .2), name = t.hot ? t.label : 'here', text = t.Pj.zone === zone ? `Click: mark ${name} · double-click: run` : `Click: mark ${name}`, w = textW(text, 13) + 26;
    g.innerHTML = `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="14" ry="${f1(14 * t.Pj.CZ)}" fill="rgba(255,210,122,.35)" stroke="#ffb02e" stroke-width="3"/><g transform="translate(${f1(px)},${f1(py - 30)})"><rect x="${f1(-w / 2)}" y="-13" width="${f1(w)}" height="26" rx="13" fill="#2b2b33"/><text y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${esc(text)}</text></g>`;
  };
  svgEl.addEventListener('mousemove', (e) => aim(pick(e)));
  svgEl.addEventListener('mouseleave', () => aim(null));
  const freeNear = (x, z) => {
    if (!blocked(x, z, .45)) return [x, z];
    for (let r = .5; r <= 6; r += .5) for (let a = 0; a < 16; a++) { const ax = x + Math.cos(a / 16 * Math.PI * 2) * r, az = z + Math.sin(a / 16 * Math.PI * 2) * r; if (!blocked(ax, az, .45)) return [ax, az]; }
    return [x, z];
  };
  const markOf = (t) => { const [x, z] = freeNear(t.x, t.z); return { zone: t.Pj.zone, x, z, label: t.hot ? t.label : 'Your marker' }; };
  svgEl.addEventListener('click', (e) => {
    const t = pick(e); if (!t) return; e.stopPropagation();
    if (t.tab !== undefined) { render(cur.g, t.tab); return; }
    WP = WP && WP.zone === t.Pj.zone && Math.hypot(WP.x - t.x, WP.z - t.z) < 1.2 ? null : markOf(t);   // the same spot again takes the marker off
    drawWP();
  });
  // a double click: the marker, and off you go at a run along the way (never a jump: a portal is walked into, the train is run to and boarded)
  svgEl.addEventListener('dblclick', (e) => {
    const t = pick(e); if (!t || t.tab !== undefined) return; e.stopPropagation();
    WP = markOf(t); close();
    if (t.Pj.zone !== zone) { walkNote(`📍 Marker set: ${WP.label}. Follow the gold line`); return; }
    if (zone === 'lobby' && /Bengaluru Express/.test(t.label) && window.lobbyStation && lobbyStation.ride()) return;
    if (!walkStartAt(WP.x, WP.z, t.hot ? t.label : 'your marker')) walkNote("Can't get there from here.", true);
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
  // the first step toward zone tz from here: in tz itself the spot; else the way out of this place that leads there soonest
  function stepToward(tz, x, z, say) {
    if (tz === zone) return { say, x, z, here: true };
    const E = edges(), seen = { [zone]: 1 }, first = {}, q = [zone];
    while (q.length) { const zz = q.shift(); for (const e of E) if (e.from === zz && !seen[e.to]) { seen[e.to] = 1; first[e.to] = zz === zone ? e : first[zz]; q.push(e.to); } }
    const e = first[tz]; return e ? { say: e.say, x: e.x, z: e.z, floor: e.floor || 0 } : null;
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
  // the minimap's plan of a place, drawn once: capture() walks the whole scene the first time and drawView paints every mesh, 50-100 ms together.
  // prepare(zone) draws it while the player can't see the game (under a trip's cover, at boot behind the loading card); planOf's idle callback
  // is only the fallback, since a busy 120 Hz loop leaves no idle time and its timeout then ran it on a visible frame.
  function prepare(z) { const k = viewFor(z); if (k && !PLANS.get(k)) buildPlan(k); }
  function planOf(k) {
    if (PLANS.has(k)) return PLANS.get(k);
    PLANS.set(k, null);
    (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => { if (!PLANS.get(k)) buildPlan(k); }, { timeout: 1500 });
    return null;
  }
  function buildPlan(k) {
    {
      capture();
      const v = VIEWS[k], sl = slabOf(k), [x0, z0, x1, z1] = boundsOf(sl.rects), ppm = 7 * Math.min(2, window.devicePixelRatio || 1);
      const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * ppm); c.height = Math.ceil((z1 - z0) * ppm);
      const base = v.base ? v.base() : 0, cut = v.cut || 2;
      const hm = v.mode === 'in' ? (y) => Math.max(0, Math.min(cut, y - base)) : (y) => { const h = y - base; return h <= 0 ? 0 : h <= 4 ? h : Math.min(15, 4 + Math.sqrt(h - 4) * 1.9); };
      const Pj = { k, v, a: area(k), sl, x0, z0, x1, z1, s: ppm, CZ: 1, CY: 0, base, cut, hm, X: (x) => (x - x0) * ppm, Y: (z) => (z - z0) * ppm, TH: 0, plan: true, zone: v.zone };
      const ctx = c.getContext('2d'); ctx.fillStyle = v.mmBg || '#cfe6ee'; ctx.fillRect(0, 0, c.width, c.height);
      drawView(ctx, Pj);
      PLANS.set(k, { c, x0, z0, ppm });
      if (PLANS.size > 4) for (const key of PLANS.keys()) if (key !== k && PLANS.get(key)) { PLANS.delete(key); break; }
    }
  }
  const mm = document.createElement('div'); mm.id = 'minimap'; mm.hidden = true; mm.title = 'Open the map (M)';
  mm.innerHTML = `<canvas></canvas><div class="mm-step"><b></b><small></small></div><div class="mm-floor" hidden></div><div class="mm-n">N↑</div>`;
  document.getElementById('ui').appendChild(mm);
  mm.addEventListener('click', () => { if (window.WorldMap && !traveling && !playerLocked) WorldMap.open(); });
  const mmC = mm.querySelector('canvas'), mmX = mmC.getContext('2d'), mmStep = mm.querySelector('.mm-step'), mmFloor = mm.querySelector('.mm-floor');
  const RW = {}; let mmHooked = false, face = -Math.PI / 2, lastP = null, shownStep = '';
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
    const g = mmX; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = VIEWS[k].mmBg || '#cfe6ee'; g.fillRect(0, 0, W, W);
    if (plan) { g.save(); g.translate(cx, cy); g.scale(zoom / plan.ppm, zoom / plan.ppm); g.translate(-(hero.x - plan.x0) * plan.ppm, -(hero.y - plan.z0) * plan.ppm); g.drawImage(plan.c, 0, 0); g.restore(); }
    g.fillStyle = 'rgba(255,250,240,.12)'; g.fillRect(0, 0, W, W);
    g.lineCap = g.lineJoin = 'round';
    const M = 14, edgeAt = (x, z) => { let tx = sx(x), ty = sy(z); if (tx < M || tx > W - M || ty < 52 || ty > W - M) { const a = Math.atan2(ty - cy, tx - cx), r = Math.min((W / 2 - M) / Math.abs(Math.cos(a) || 1e-6), (W / 2 - M) / Math.abs(Math.sin(a) || 1e-6)); tx = cx + Math.cos(a) * r; ty = Math.max(52, Math.min(W - M, cy + Math.sin(a) * r)); } return [tx, ty]; };
    const line = (pts, col) => { for (const [w, c] of [[9, 'rgba(255,255,255,.85)'], [5, col]]) { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(sx(x), sy(z)) : g.moveTo(sx(x), sy(z)))); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
    const route = (st, R, col) => {   // a route along the path you would walk, cached per target for 0.7 s; R holds its cache
      const key = st.x.toFixed(1) + ',' + st.z.toFixed(1), d = Math.hypot(st.x - hero.x, st.z - hero.y);
      // worked out again only for a new target, once you have walked 2.5 m from where it was last worked out, or every 4 s (a path search over
      // a 140 m grid tests tens of thousands of points: run every 0.7 s it was a sixth of the main thread in Pune)
      if (key !== R.for || Math.hypot(hero.x - R.hx, hero.y - R.hz) > 2.5 || now - R.t > 4000) { R.for = key; R.t = now; R.hx = hero.x; R.hz = hero.y; R.path = d < 140 && typeof walkPath === 'function' ? walkPath(hero.x, hero.y, st.x, st.z) : [[st.x, st.z]]; }
      const pts = [[hero.x, hero.y], ...(R.path || [])];
      line(pts, col);
      return d;
    };
    // the player's own marker: reached, it comes off
    if (WP && WP.zone === zone && (Math.hypot(WP.x - hero.x, WP.z - hero.y) < 2 || (!walkTo && RW.ran && Math.hypot(WP.x - hero.x, WP.z - hero.y) < 3.6))) { WP = null; }
    if (WP && walkTo) RW.ran = true; if (!WP) RW.ran = false;
    const wstep = WP && stepToward(WP.zone, WP.x, WP.z, WP.label);
    let dM = 0, dW = 0;
    if (step) { dM = Math.hypot(step.x - hero.x, step.z - hero.y); if (showPath) line([[hero.x, hero.y], ...(path || [])], '#ff5fa2'); }   // the mission's route comes from way() (shared with the light ribbon), drawn only while the path button is on
    if (wstep) dW = route(wstep, RW, '#ffb02e');
    if (step) { const [tx, ty] = edgeAt(step.x, step.z); g.beginPath(); g.arc(tx, ty, 9, 0, Math.PI * 2); g.fillStyle = step.here ? '#ff5fa2' : '#8f6ad8'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '700 11px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(step.here ? '★' : '›', tx, ty + 4); }
    if (wstep) { const [tx, ty] = edgeAt(wstep.x, wstep.z); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx, ty - 16); g.strokeStyle = '#5a4636'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(tx + 1, ty - 16); g.lineTo(tx + 12, ty - 16); g.lineTo(tx + 8, ty - 12); g.lineTo(tx + 12, ty - 8); g.lineTo(tx + 1, ty - 8); g.closePath(); g.fillStyle = '#ffb02e'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); }
    // the card: your marker first when you set one, the mission under it
    let b, sub, fl = 0;
    if (wstep) { b = (wstep.here ? '📍 ' : '') + wstep.say; sub = (wstep.here ? 'Your marker' : 'To your marker: ' + WP.label) + ' · ' + Math.round(dW) + ' m'; fl = wstep.floor || 0; }
    else if (step) { b = step.say; sub = (step.here ? 'Mission' : 'Next: ' + step.mission.name) + ' · ' + Math.round(dM) + ' m'; fl = step.floor || 0; }
    else { const fin = !routeTarget(); b = fin ? 'Route complete!' : 'You are here'; sub = fin ? 'Click the map to mark a place' : 'Look round the office'; }
    if (b + sub !== shownStep) { shownStep = b + sub; mmStep.querySelector('b').textContent = b; mmStep.querySelector('small').textContent = sub; mmStep.classList.toggle('mine', !!wstep); }
    mmFloor.hidden = !fl; if (fl) mmFloor.textContent = fl > 0 ? '▲' : '▼';
    // you: an arrow the way you face
    g.save(); g.translate(cx, cy); g.rotate(face + Math.PI / 2);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3.5); g.lineTo(-7, 7); g.closePath(); g.fillStyle = '#2b2b33'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  }
  requestAnimationFrame(mmFrame);

  // the lobby's map board (lobby-village.js vLobbyMap) shows this same top-down lobby: the picture, where the ways out are and where the board stands, in its pixels
  function boardArt() {
    capture();
    const k = 'lobby', v = VIEWS[k], sl = slabOf(k), [x0, z0, x1, z1] = boundsOf(sl.rects), ppm = 8;
    const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * ppm); c.height = Math.ceil((z1 - z0) * ppm);
    const hm = (y) => { const h = y; return h <= 0 ? 0 : h <= 4 ? h : Math.min(15, 4 + Math.sqrt(h - 4) * 1.9); };
    const Pj = { k, v, a: area(k), sl, x0, z0, x1, z1, s: ppm, CZ: 1, CY: 0, base: 0, cut: 2, hm, X: (x) => (x - x0) * ppm, Y: (z) => (z - z0) * ppm, TH: 0, plan: true, zone: 'lobby' };
    const ctx = c.getContext('2d'); ctx.fillStyle = '#9fd8f0'; ctx.fillRect(0, 0, c.width, c.height); drawView(ctx, Pj);
    const at = (x, z) => [Pj.X(x), Pj.Y(z)], marks = [];
    for (const p of PORTALS) if (p.zone === 'lobby') marks.push([p.label, at(p.x, p.z - 3), p.to === 'airport' ? '#f0a030' : p.to === 'pune' ? '#3fae55' : '#8f6ad8']);
    const st = INTER.find((i) => i.label === 'Booking office' && Math.abs(i.x) < 80); if (st) marks.push(['Station', at(st.x, st.z - 2), '#e04a5a']);
    const b = INTER.find((i) => i.label === 'Lobby map' && Math.abs(i.x) < 80);
    return { img: c, plan: true, marks, here: b ? at(b.x, b.z - 1.3) : at(0, 0), focus: at(0, -3) };
  }
  window.ZoneMaps = { get marker() { return WP; }, get _cur() { return cur; }, capture, prepare, open, close, has: (z) => !!groupOf(z), stats: null, _rec: REC, _views: VIEWS, nextStep, way, missions: MISSIONS, boardArt };
})();
