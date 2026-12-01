// TokenFall: the Crescent Bay fire stairs (zone "stairs"), seen side-on as a cut-away: the front wall is gone, so the whole stair tower
// stands in front of you like an elevation drawing. Built from photos of the real Crescent Bay stairs: solid dark-granite flights with pale
// anti-slip strips zigzag up between granite floor landings (G, 2, 3, 4) and half landings, grey steel balustrades with horizontal bars and
// a wall rail, beige plaster walls and white soffits. Each floor: the grey steel fire door, the red call point and green LEVEL sign to its
// left, the steel FLOOR plate and an extinguisher to its right, a tube light, a CCTV dome, the red sprinkler main. Each half landing: a tall
// dark-framed window onto the street in the end wall, the red HOSE BOX with its hose reel on the back wall, the fire riser in the corner.
// Walk right up the front flight to the half landing, step back and walk left up the rear flight to the next floor's landing (and the
// reverse to go down). E at a landing's door steps out onto that floor. The climb is a path, not a heightmap: the landings of every floor
// share the same x and z, so the storey you are on is tracked as you pass from a flight to a landing. Classic script; after crescent-bay.js.

const STAIRS = (() => {
  const ORDER = ['G', '1', '2', '3', '4'];   // the 1st floor is the staff cafeteria: its door is kept locked between meals (cafeNote)
  const EXITS = {
    // (no '1': the cafeteria floor, see cafeNote)
    G: { zone: 'pune', at: () => [AREAS.pune.cx + CB.X0 + CB.LOB[0] + 1.32, AREAS.pune.cz + CB.Z0 + CB.LOB[3] + 1.0], name: 'Ground Floor' },
    2: { zone: 'lab', at: () => [AREAS.lab.cx + 1.44 * 1.4 - .9, AREAS.lab.cz + 7.05 * 1.4], name: 'Calfus HQ · 2nd Floor' },
    3: { zone: 'cb3', at: () => [AREAS.cb3.cx + 1.4 * 1.4 - .9, AREAS.cb3.cz + 7.4 * 1.4], name: 'Calfus HQ · 3rd Floor' },
    4: { zone: 'lab4', at: () => [AREAS.lab4.cx + 1.6 * 1.4 - .6, AREAS.lab4.cz + 7.3 * 1.4], name: 'Calfus HQ · 4th Floor' },
  };
  // the 1st floor's door: the cafeteria behind it only opens at mealtimes (and is not built yet), so the door says when the next meal is
  const MEALS = [[8, 10, 'Breakfast', '8:00 to 10:00 am'], [12.5, 14.5, 'Lunch', '12:30 to 2:30 pm'], [16.5, 17.5, 'Evening chai', '4:30 to 5:30 pm'], [19.5, 21.5, 'Dinner', '7:30 to 9:30 pm']];
  function cafeNote() {
    const h = TF.daylight ? TF.daylight.state.hour : 14, now = MEALS.find(([a, b]) => h >= a && h < b), next = MEALS.find(([a]) => a > h) || MEALS[0];
    if (now) return [`The cafeteria door is locked. A note on it: "${now[2]} is being set up. Doors open in a few minutes!"`, 'Someone is clattering plates behind it.'];
    return ['The cafeteria door is locked. A sign on it: "CAFETERIA · 1st FLOOR"', `It's not mealtime. ${next[2]} is ${next[3]}. Come back then!`];
  }
  // the tower, in local metres: floor landings on the left, half landings on the right, flights between; two lanes deep (front, rear)
  const H = 3.6, HALF = H / 2, N = 11, L0 = -4.6, L1 = -1.6, R0 = 1.6, R1 = 3.6, RUN = (R0 - L1) / N, DX = -3.1;
  let s = 0, prevReg = 'L', rear = false, cx = 0, cz = 0;
  const S = { floor: () => ORDER[s] };

  const region = () => { const x = hero.x - cx; return x < L1 ? 'L' : x > R0 ? 'R' : 'F'; };
  function heightAt() {
    const x = hero.x - cx, yb = s * H, reg = region();
    if (reg === 'L') return yb;
    if (reg === 'R') return yb + HALF;
    if (!rear) return yb + Math.min(N, Math.floor((x - L1) / RUN) + 1) * HALF / N;
    return yb + HALF + Math.min(N, Math.floor((R0 - x) / RUN) + 1) * HALF / N;
  }
  function tick() {
    const reg = region();
    if (reg !== 'F') rear = hero.y < cz;
    if (prevReg === 'L' && reg === 'F') {
      if (rear) { if (s === 0) hero.x = cx + L1 - .01; else s--; }      // down from this floor (none below the ground floor)
      else if (s === ORDER.length - 1) hero.x = cx + L1 - .01;          // up from here (the 4th is the top)
    } else if (prevReg === 'F' && reg === 'L' && rear) s++;             // off the rear flight onto the next floor's landing
    if (region() === 'F') hero.y = rear ? Math.min(hero.y, cz - .42) : Math.max(hero.y, cz + .42);   // stay in your flight's lane
    prevReg = region();
    const h = heightAt(); if (Math.abs((hero.fy || 0) - h) > 1) { hero.fy = h; snapCamera(); }
  }

  // signs, as in the photos: the brushed-steel FLOOR plate, the green LEVEL sign, the red photoluminescent fire signs, the HOSE BOX lid
  function plateTex(n) { return canvasTex(128, 192, (g) => { const gr = g.createLinearGradient(0, 0, 128, 192); gr.addColorStop(0, '#b9bcbf'); gr.addColorStop(1, '#8f9396'); g.fillStyle = gr; g.fillRect(0, 0, 128, 192); g.fillStyle = '#1e1e1e'; g.font = '700 20px Arial'; g.textAlign = 'center'; g.fillText('FLOOR', 64, 38); g.font = '800 112px Arial'; g.fillText(n, 64, 164); }, { keep: true }); }
  function levelTex(n) { return canvasTex(256, 64, (g) => { g.fillStyle = '#138a4a'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(4, 4, 248, 56); g.fillStyle = '#fff'; g.font = '700 38px Arial'; g.textAlign = 'center'; g.fillText(n === 'G' ? 'GROUND' : 'LEVEL ' + n, 128, 46); }, { keep: true }); }
  const redSign = (lines) => canvasTex(128, 128, (g) => { g.fillStyle = '#c8201e'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#f6d36a'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 118); g.fillStyle = '#f6d36a'; g.font = '700 17px Arial'; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, 64, 98 + i * 18 - (lines.length - 1) * 18)); g.beginPath(); g.moveTo(64, 18); g.lineTo(80, 58); g.lineTo(48, 58); g.closePath(); g.fill(); }, { keep: true });
  // dark speckled granite (the treads, landings and skirting), the warm beige plaster, the view out of the half-landing windows
  const graniteTex = () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#4d545c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { const v = Math.random(); g.fillStyle = v < .45 ? '#30353b' : v < .8 ? '#5e666f' : v < .96 ? '#7c858e' : '#d3d8dc'; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.2, 1 + Math.random() * 2.2); }
    g.strokeStyle = 'rgba(200,205,210,.18)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(Math.random() * 256, 0); g.bezierCurveTo(Math.random() * 256, 90, Math.random() * 256, 170, Math.random() * 256, 256); g.stroke(); }
  }, { keep: true });
  const plasterTex = () => canvasTex(256, 256, (g) => {
    g.fillStyle = '#e6d9c1'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 10 + Math.random() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, Math.random() < .5 ? 'rgba(205,190,165,.12)' : 'rgba(246,238,222,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  }, { keep: true });
  const viewTex = () => canvasTex(128, 192, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 120); sky.addColorStop(0, '#7fb6ea'); sky.addColorStop(1, '#d7e8f4'); g.fillStyle = sky; g.fillRect(0, 0, 128, 192);
    g.fillStyle = '#d9d4cc'; g.fillRect(40, 70, 70, 122); g.fillStyle = '#b07a6a'; g.fillRect(0, 96, 46, 96);
    g.fillStyle = '#8c949c'; for (let y = 80; y < 190; y += 14) for (let x = 46; x < 108; x += 14) g.fillRect(x, y, 7, 8);
    g.fillStyle = '#5f7f4a'; g.beginPath(); g.arc(22, 150, 26, 0, 7); g.arc(52, 168, 22, 0, 7); g.fill();
  }, { keep: true });

  function build(a) {
    cx = a.cx; cz = a.cz;
    const X = (v) => cx + v, Z = (v) => cz + v, ZN = 'stairs';
    const granite = std(graniteTex(), 1.2, { roughness: .32, metalness: .05 }), plaster = std(plasterTex(), 2.5), ceilingM = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: .95 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb7bec4, metalness: .35, roughness: .4 }), stripM = new THREE.MeshStandardMaterial({ color: 0xb9bcbc, roughness: .8 });
    const red = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: .4 });
    const frameM = new THREE.MeshStandardMaterial({ color: 0x3a3e43, metalness: .4, roughness: .45 }), blackM = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: .6 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: .5 }), tube = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e6, emissiveIntensity: .9 });
    const view = new THREE.MeshBasicMaterial({ map: viewTex() }), fireSign = std(redSign(['FIRE', 'ALARM']), 0), extSign = std(redSign(['FIRE', 'EXTINGUISHER']), 0), hoseSign = std(redSign(['HOSE BOX']), 0);
    // a solid step: granite on top and on its riser, plaster on the side you see (the zig-zag cut of a concrete flight) and the back
    const stepM = [granite, granite, granite, plaster, plaster, plaster];
    const TOP = ORDER.length * H, WB = -1.6;   // WB: the back wall's face
    // a bar from (x0,y0) to (x1,y1) at depth z: rails, skirting and the flights' sloping soffits
    const bar = (x0, y0, x1, y1, z, t, h, m) => { const L = Math.hypot(x1 - x0, y1 - y0), b = new THREE.Mesh(new THREE.BoxGeometry(L, h, t), m); b.position.set(X((x0 + x1) / 2), (y0 + y1) / 2, Z(z)); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); b.castShadow = true; b.receiveShadow = true; scene.add(b); return b; };
    const cyl = (r, len, m, x, y, z, axis) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m); if (axis === 'x') c.rotation.z = Math.PI / 2; if (axis === 'z') c.rotation.x = Math.PI / 2; c.position.set(X(x), y, Z(z)); c.castShadow = true; scene.add(c); return c; };
    // a grey steel balustrade along a flight or a landing edge: round top rail, five horizontal bars below it, posts
    const balustrade = (xa, ya, xb, yb2, z) => {
      bar(xa, ya + .95, xb, yb2 + .95, z, .05, .05, steel);
      for (let k = 1; k <= 5; k++) bar(xa, ya + k * .16, xb, yb2 + k * .16, z, .025, .025, steel);
      const n = Math.max(2, Math.round(Math.abs(xb - xa) / 1.5) + 1);
      for (let i = 0; i < n; i++) { const t = i / (n - 1); box(.05, .97, .05, steel, X(xa + (xb - xa) * t), ya + (yb2 - ya) * t, Z(z), { p: scene }); }
    };
    // ---- the fire doors (one per floor), and how they swing: open as you go out, already open when you come in and closing behind you ----
    const DW = 1.05, DH = 2.15, doorW = new THREE.MeshStandardMaterial({ color: 0xf3f2ee, roughness: .55 }), archW = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: .6 });
    const silver = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: .3, roughness: .32 }), glassD = new THREE.MeshStandardMaterial({ color: 0x3b3440, metalness: .1, roughness: .12, emissive: 0x2a2026, emissiveIntensity: .25 });
    const pushSign = std(canvasTex(512, 80, (g) => {
      g.fillStyle = '#0f7a52'; g.fillRect(0, 0, 512, 80); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(84, 8); g.lineTo(84, 72); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(24, 42); g.lineTo(40, 58); g.lineTo(64, 20); g.stroke();
      g.fillStyle = '#fff'; g.font = '600 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Push bar to open', 298, 42);
    }, { smooth: true }), 0);
    // what you see through the open door: the floor's bright corridor (a warm wall, a pale floor going away, the ceiling light)
    const beyond = new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (g) => {
      const w = g.createLinearGradient(0, 0, 0, 256); w.addColorStop(0, '#fbf4e6'); w.addColorStop(.62, '#efe2c8'); w.addColorStop(1, '#d9c7a6'); g.fillStyle = w; g.fillRect(0, 0, 128, 256);
      g.fillStyle = '#c9b48f'; g.beginPath(); g.moveTo(0, 256); g.lineTo(34, 170); g.lineTo(94, 170); g.lineTo(128, 256); g.fill();
      g.fillStyle = '#e8dcc4'; g.fillRect(34, 60, 60, 110); g.fillStyle = '#fffdf6'; g.fillRect(48, 22, 32, 8);
      const l = g.createRadialGradient(64, 40, 4, 64, 60, 120); l.addColorStop(0, 'rgba(255,248,226,.75)'); l.addColorStop(1, 'rgba(255,248,226,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 256);
    }, { smooth: true, keep: true }) });
    const doors = [];
    function fireDoor(k, yb) {
      // the architrave (two jambs, a head) and the opening behind the door
      for (const sx of [-1, 1]) box(.09, DH + .09, .06, archW, X(DX + sx * (DW / 2 + .045)), yb, Z(WB + .03), { p: scene, cast: false });
      box(DW + .18, .09, .06, archW, X(DX), yb + DH, Z(WB + .03), { p: scene, cast: false });
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), beyond); hole.position.set(X(DX), yb + DH / 2, Z(WB + .006)); scene.add(hole);
      // the leaf, hung from its left edge
      const g = new THREE.Group(); g.position.set(X(DX - DW / 2), yb, Z(WB + .035)); g.userData.dyn = true; scene.add(g);
      const o = { p: g, cast: false }, cx0 = DW / 2;
      box(DW - .02, DH - .02, .05, doorW, cx0, .01, 0, { p: g });
      box(.3, .42, .012, archW, cx0, 1.3, .03, o); box(.21, .33, .014, glassD, cx0, 1.345, .034, o);   // the vision panel in its white bead
      for (const x of [.13, DW - .13]) box(.08, .15, .08, silver, x, .92, .07, o);   // the push bar: its two end boxes, the bar between them
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, DW - .3, 12), silver); rod.rotation.z = Math.PI / 2; rod.position.set(cx0, .95, .13); g.add(rod);
      for (const x of [.17, DW - .17]) box(.03, .03, .07, silver, x, .935, .1, o);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(.58, .09), pushSign); sign.position.set(cx0 + .03, .8, .027); g.add(sign);
      for (const y of [.25, 1.1, 1.9]) box(.025, .12, .03, silver, .005, y, .03, o);   // hinges
      box(.32, .05, .06, silver, .3, DH - .12, .05, o);   // the closer at the top
      doors[k] = { g, a: 0, to: 0, hole };
    }
    const DOOR_OPEN = -1.45;
    life.push((t, dt) => {
      if (zone !== ZN) return;
      for (const d of doors) if (d && d.a !== d.to) {
        const sp = d.to ? 4.2 : 2.2; d.a += Math.sign(d.to - d.a) * Math.min(Math.abs(d.to - d.a), sp * dt);
        const k = Math.abs(d.a / DOOR_OPEN), e = k * k * (3 - 2 * k); d.g.rotation.y = DOOR_OPEN * e;
      }
    });
    S.openDoor = (k) => { const d = doors[k]; if (d) d.to = DOOR_OPEN; };
    S.closeBehind = (k) => { const d = doors[k]; if (!d) return; d.a = d.to = DOOR_OPEN; d.g.rotation.y = DOOR_OPEN; setTimeout(() => { d.to = 0; }, 900); };
    S.shutAll = () => { for (const d of doors) if (d) { d.a = d.to = 0; d.g.rotation.y = 0; } };
    // the shaft: beige plaster back wall and ends, a dark floor far below; no front wall, so you see in
    box(R1 - L0 + .6, TOP + 1, .2, plaster, X((L0 + R1) / 2), -.5, Z(WB - .1), { p: scene, s: 2.5 });
    for (const x of [L0 - .2, R1 + .2]) box(.2, TOP + 1, 3.4, plaster, X(x), -.5, Z(-.1), { p: scene, s: 2.5 });
    plane(60, 60, MAT.charcoal, X(0), -.5, Z(0), 4);
    WALK.push([X(L0) + .3, Z(-1.3), X(R1) - .3, Z(1.3)]);
    // the red fire riser in the back corner of the half landings, floor to roof
    cyl(.07, TOP + .5, red, R1 - .14, TOP / 2, WB + .14);
    for (let k = 0; k < ORDER.length; k++) {
      const yb = k * H, n = ORDER[k];
      // the floor landing: granite, a granite skirting along the walls, a grey balustrade along the open front
      box(L1 - L0, .2, 2.9, granite, X((L0 + L1) / 2), yb - .2, Z(0), { p: scene, s: 1.2 });
      if (k) box(L1 - L0, .22, 2.9, ceilingM, X((L0 + L1) / 2), yb - .42, Z(0), { p: scene });   // its white plaster soffit
      box(L1 - L0, .1, .02, granite, X((L0 + L1) / 2), yb, Z(WB + .01), { p: scene, cast: false });
      box(.02, .1, 2.9, granite, X(L0 + .01), yb, Z(0), { p: scene, cast: false });
      balustrade(L0, yb, L1, yb, 1.38);
      // the fire door: a white door in a white architrave, its framed vision panel, a silver push bar on two end boxes and the green
      // "Push bar to open" sign under it, as in the photo. It hangs on its left edge (a group at the hinge) so it swings open when you go through
      fireDoor(k, yb);
      // left of the door: the red manual call point with its sign, its red cable running up to the ceiling, the green LEVEL sign under it
      box(.13, .17, .05, red, X(DX - .85), yb + 1.42, Z(WB + .03), { p: scene }); box(.07, .05, .02, white, X(DX - .85), yb + 1.5, Z(WB + .06), { p: scene, cast: false });
      box(.14, .14, .01, fireSign, X(DX - .63), yb + 1.44, Z(WB + .01), { s: 0, p: scene, cast: false });
      box(.015, H - 1.6, .015, red, X(DX - .85), yb + 1.59, Z(WB + .02), { p: scene, cast: false });
      box(.6, .15, .01, std(levelTex(n), 0), X(DX - .85), yb + 1.15, Z(WB + .01), { s: 0, p: scene, cast: false });
      // right of the door: the brushed-steel FLOOR plate, the extinguisher on its bracket under its red sign
      box(.4, .6, .015, std(plateTex(n), 0), X(DX + .86), yb + 1.25, Z(WB + .01), { s: 0, p: scene, cast: false });
      cyl(.08, .5, red, -1.84, yb + .7, WB + .12); box(.05, .1, .05, blackM, X(-1.84), yb + .95, Z(WB + .12), { p: scene, cast: false });
      box(.16, .16, .01, extSign, X(-1.84), yb + 1.2, Z(WB + .01), { s: 0, p: scene, cast: false });
      // up top: a tube light over the door, the white CCTV dome in the corner, the red sprinkler main with its drop, a black conduit beside it
      box(.9, .05, .06, tube, X(DX - .5), yb + 2.75, Z(WB + .05), { p: scene, cast: false });
      { const d = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), white); d.rotation.x = Math.PI; d.position.set(X(DX + .7), yb + H - .62, Z(WB + .12)); scene.add(d); }
      cyl(.06, L1 - L0 + .4, red, (L0 + L1 + .4) / 2, yb + H - .5, WB + .3, 'x'); cyl(.06, .35, red, DX + .95, yb + H - .67, WB + .3);
      cyl(.025, L1 - L0 + .4, blackM, (L0 + L1 + .4) / 2, yb + H - .5, WB + .45, 'x');
      pointLight(ZN, 0xfff2dc, 1.3, 9, X(-3), yb + 2.8, Z(.3));
      if (k === ORDER.length - 1) { box(R1 - L0, .2, 3.2, ceilingM, X((L0 + R1) / 2), yb + H - .1, Z(-.1), { p: scene }); break; }
      // the half landing: granite, a white soffit; the tall dark-framed window is on the end wall, side-on to the flights as in the photos
      // (a fixed pane over a top-hung one, a granite sill), and the hose station is on the back wall
      const yh = yb + HALF, WE = R1 + .1, wz = -.05;   // WE: the end wall's face
      box(R1 - R0, .2, 2.9, granite, X((R0 + R1) / 2), yh - .2, Z(0), { p: scene, s: 1.2 });
      box(R1 - R0, .22, 2.9, ceilingM, X((R0 + R1) / 2), yh - .42, Z(0), { p: scene });
      box(R1 - R0, .1, .02, granite, X((R0 + R1) / 2), yh, Z(WB + .01), { p: scene, cast: false });
      box(.02, .1, 2.9, granite, X(WE - .01), yh, Z(0), { p: scene, cast: false });
      balustrade(R0, yh, R1, yh, 1.38);
      box(.01, 2.0, 1.0, view, X(WE - .005), yh + .75, Z(wz), { s: 0, p: scene, cast: false });
      box(.02, 2.0, 1.0, MAT.paneGlass, X(WE - .03), yh + .75, Z(wz), { p: scene, cast: false });
      for (const dz of [-.53, .53]) box(.1, 2.1, .07, frameM, X(WE - .05), yh + .7, Z(wz + dz), { p: scene, cast: false });
      for (const y of [.7, 2.76]) box(.1, .07, 1.13, frameM, X(WE - .05), yh + y, Z(wz), { p: scene, cast: false });
      box(.08, .05, 1.0, steel, X(WE - .06), yh + 1.5, Z(wz), { p: scene, cast: false });   // the vent's frame, the top-hung pane below it
      box(.18, .05, 1.13, granite, X(WE - .09), yh + .66, Z(wz), { p: scene, cast: false });
      // the hose station on the back wall: the red HOSE BOX, the round hose reel above it, an extinguisher beside it, a steel bin
      const hx = 2.35;
      box(.7, .55, .12, red, X(hx), yh + .85, Z(WB + .06), { p: scene }); box(.4, .2, .01, hoseSign, X(hx), yh + 1.12, Z(WB + .125), { s: 0, p: scene, cast: false });
      box(.18, .18, .01, MAT.paneGlass, X(hx), yh + .92, Z(WB + .125), { p: scene, cast: false });
      cyl(.26, .1, red, hx, yh + 1.85, WB + .12, 'z'); cyl(.08, .14, steel, hx, yh + 1.85, WB + .2, 'z');
      cyl(.08, .5, red, hx + .6, yh + .3, WB + .12); box(.16, .16, .01, extSign, X(hx + .6), yh + .85, Z(WB + .01), { s: 0, p: scene, cast: false });
      cyl(.15, .55, steel, 1.95, yh + .275, WB + .25);
      pointLight(ZN, 0xdfeaff, .9, 7, X(2.6), yh + 2.4, Z(.3));
      // the two flights: solid granite steps (a pale anti-slip strip near each nosing) over a white sloping soffit; the front one climbs right, the rear one climbs left
      for (const [zc, up] of [[.7, true], [-.7, false]]) {
        const y0 = up ? yb : yh, rise = HALF / N, xa = up ? L1 : R0, xb = up ? R0 : L1;
        const under = (x) => y0 - .3 + (up ? x - L1 : R0 - x) / (R0 - L1) * HALF;   // the soffit's top at x
        for (let i = 0; i < N; i++) {
          const x = up ? L1 + (i + .5) * RUN : R0 - (i + .5) * RUN, top = y0 + (i + 1) * rise, base = Math.min(under(x - RUN / 2), under(x + RUN / 2));
          box(RUN + .005, top - base, 1.2, stepM, X(x), base, Z(zc), { p: scene, s: [1.2, 1.2, 1.2, 2.5, 2.5, 2.5] });
          box(.05, .006, 1.1, stripM, X(x + (up ? -RUN / 2 + .06 : RUN / 2 - .06)), top, Z(zc), { p: scene, cast: false });
        }
        bar(xa, y0 - .3, xb, y0 + HALF - .3, zc, 1.2, .22, ceilingM);   // the flight's plaster underside, seen from the flight below
        // a balustrade on the open side (the front flight's front, the rear flight's middle), a wall rail on brackets for the rear flight
        balustrade(xa, y0, xb, y0 + HALF, up ? zc + .64 : zc + .64);
        if (!up) { bar(xa, y0 + .9, xb, y0 + HALF + .9, WB + .07, .045, .045, steel); for (const t of [.15, .5, .85]) box(.03, .03, .07, steel, X(xa + (xb - xa) * t), y0 + HALF * t + .87, Z(WB + .035), { p: scene, cast: false }); bar(xa, y0 - .02, xb, y0 + HALF - .02, WB + .01, .02, .14, granite); }
      }
    }
    TF.heroFloor[ZN] = heightAt; TF.zoneTick[ZN] = tick;
    INTER.push({ x: X(DX), z: Z(-.9), r: 1.1, get y() { return s * H + 2.3; }, label: 'Fire Door', get verb() { return EXITS[ORDER[s]] ? 'Go out' : 'Try the door'; }, pickAt: () => [X(DX), s * H + 1.1, Z(WB)], act: () => {
      if (traveling || S.going) return; const e = EXITS[ORDER[s]]; if (!e) { talk('1st Floor · Cafeteria', cafeNote()); return; }
      S.going = true; S.openDoor(s); hero.dir = 'up';
      setTimeout(() => { S.going = false; travel({ to: e.zone, zone: 'stairs', label: e.name, kind: 'door', at: e.at() }); setTimeout(() => S.shutAll && S.shutAll(), 2500); }, 420);
    } });
    NPC_BOUNDS.stairs = [X(0), Z(3), X(0), Z(3)];
  }
  // from a floor's fire-exit door onto that floor's landing in the stairwell
  function enter(f, fromZone) { if (traveling) return; s = ORDER.indexOf(f); prevReg = 'L'; rear = true; if (S.closeBehind) S.closeBehind(s); travel({ to: 'stairs', zone: fromZone, kind: 'door', label: EXITS[f].name + ' · Stairs', at: [cx + DX, cz - .6], dir: 'down' }); }
  return Object.assign(S, { build, enter });
})();
