// TokenFall: ABZ office (zone "abz"), from its floor plan, on the 15th floor.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

// ================= ABZ office (Calfus), from its floor plan =================
// Plan coordinates in metres: x 0 → 20 west to east, y -1.46 → 16.8 north to south, the lobby sticks out west (x -4 → 0).
// Scaled up by S like the HQ office so there's room to walk; furniture stays real size.
// Everything is laid out in plan orientation, then turned a quarter so the lobby is at the south and you walk in facing north.
function buildABZ(a) {
  const S = 1.4, { cx, cz } = a, X = x => cx + (x - 10) * S, Z = y => cz + (y - 7.7) * S, L = v => v * S;
  const n0 = scene.children.length, c0 = COL.length, w0 = WALK.length, i0 = INTER.length, b0 = BEADS.length, fades = [];
  // solid that fades when it would hide the player (anything tall that ends up between the camera and the floor)
  const solidF = (x0, y0, x1, y1, h, m, extra) => { const g = grp(), [x, z, w, d] = span(x0, y0, x1, y1); box(w, h, d, m, x, 0, z, { p: g }); colBox(X(x0), Z(y0), X(x1), Z(y1)); if (extra) extra(g); fades.push(g); return g; };
  const span = (x0, y0, x1, y1) => [(X(x0) + X(x1)) / 2, (Z(y0) + Z(y1)) / 2, X(x1) - X(x0), Z(y1) - Z(y0)];
  const floor = (x0, y0, x1, y1, m, y, s) => { const [x, z, w, d] = span(x0, y0, x1, y1); plane(w, d, m, x, y, z, s); };
  const solid = (x0, y0, x1, y1, h, m) => { const [x, z, w, d] = span(x0, y0, x1, y1); box(w, h, d, m, x, 0, z); colBox(X(x0), Z(y0), X(x1), Z(y1)); };
  // materials
  const wood = std(canvasTex(32, 32, (g, W, H) => {
    const tones = [[212, 194, 166], [200, 181, 152], [218, 202, 176], [194, 174, 146]];
    for (let x = 0; x < W; x++) { const k = x >> 3; for (let y = 0; y < H; y++) P(g, x, y, tones[k % 4], x % 8 === 0 || (y + k * 11) % 32 === 0 ? .82 : 1 + (rnd() - .5) * .05); }
  }), 1, { roughness: 1 });
  const tile = (base, n) => canvasTex(32, 32, (g, W, H) => { noiseFill(g, W, H, base, .04); g.fillStyle = rgb(base, .8); for (let i = 0; i < 32; i += 32 / n) { g.fillRect(i, 0, 1, 32); g.fillRect(0, i, 32, 1); } });
  const carpet = std(TX.concrete, 1.5, { roughness: 1 }); carpet.color.setRGB(.42, .43, .47);
  const grey = std(tile([150, 152, 156], 2), 1, { roughness: 1 }), beige = std(tile([214, 208, 196], 2), 1, { roughness: 1 });
  const wallM = std(TX.plaster, 1); wallM.color.setRGB(.82, .82, .8);
  const black = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: .35 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xe9e1cd, roughness: .6 });
  const brown = new THREE.MeshStandardMaterial({ color: 0x6b2e1c, roughness: .55, side: THREE.DoubleSide });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: .8, side: THREE.DoubleSide });
  const H = 3.2;

  // floors: wood everywhere, carpet under the desks, tiles in the pantry and lobby, dark in the bathrooms
  floor(0, -1.46, 20, 16.8, wood, .012, 1.6);
  for (const r of [[5.81, -1.46, 10.5, 5.16], [7, 6.68, 15.1, 12.63], [6.97, 13.67, 15.95, 16.8], [0, 13.67, 6.97, 16.8], [10.5, -1.46, 15.95, 1.85], [15.95, -1.46, 20, 4.95], [15.95, 10.86, 20, 16.8], [10.5, 2.6, 15.6, 6.68]]) floor(...r, carpet, .016, 1.5);
  floor(0, 5.16, 4.32, 11.48, grey, .016, 1.2); floor(4.32, -1.46, 5.81, 5.16, grey, .016, 1.2);
  floor(-4, 9.6, 0, 16, beige, .012, 1.4);
  // this floor is the 15th: the tower's glass drops away below the slab, with the city far beneath
  const G = -42, facade = [MAT.glass, MAT.glass, MAT.concrete, MAT.concrete, MAT.glass, MAT.glass];
  for (const [x0, y0, x1, y1] of [[0, -1.46, 20, 16.8], [-4, 9.6, 0, 16]]) {
    const [x, z, w, d] = span(x0, y0, x1, y1);
    box(w + .5, .4, d + .5, MAT.concrete, x, -.4, z); faceBox(w + .3, -G - .45, d + .3, facade, x, G, z);
  }
  plane(420, 420, MAT.concrete, cx, G, cz, 6);
  for (let k = -200; k <= 200; k += 34) { plane(9, 420, MAT.flag, cx + k, G + .02, cz, 4); plane(420, 9, MAT.flag, cx, G + .03, cz + k, 4); }
  for (let i = -170; i <= 170; i += 34) for (let j = -170; j <= 170; j += 34) {
    if (Math.abs(i) < 30 && Math.abs(j) < 30) continue;   // our own tower
    const h = rr(4, 26), w = rr(12, 22), d = rr(12, 22);
    if (rnd() < .2) { plane(24, 24, MAT.darkGrass, cx + i + 17, G + .04, cz + j + 17, 2); for (let t = 0; t < 4; t++) tree(cx + i + 17 + rr(-8, 8), cz + j + 17 + rr(-8, 8), rr(1.6, 2.4), MAT.leafB, false).position.y = G; continue; }
    faceBox(w, h, d, [MAT.glass, MAT.glass, MAT.roofFlat, MAT.concrete, MAT.glass, MAT.glass], cx + i + 17, G, cz + j + 17);
  }
  WALK.push([X(0) + .2, Z(-1.46) + .2, X(20) - .2, Z(16.8) - .2], [X(-4) + .2, Z(9.6) + .2, X(0) + .6, Z(16) - .2]);

  // outer walls: full height north, east and west; low along the south so the camera can see in
  solid(-.12, -1.58, 20.12, -1.46, H, wallM);
  // the back (plan east) wall is one long window from end to end
  {
    const zc = (Z(-1.46) + Z(16.8)) / 2, len = Z(16.8) - Z(-1.46), wx = X(20.06);
    box(.3, .55, len, MAT.plaster, wx, 0, zc); box(.06, H - .85, len, MAT.paneGlass, wx, .55, zc, { cast: false }); box(.3, .3, len, MAT.plaster, wx, H - .3, zc);
    for (let t = 0; t <= len + .01; t += len / 7) box(.32, H, .14, MAT.paneFrame, wx, 0, Z(-1.46) + t);
    // roller blinds inside the glass, one per window bay (frame post to frame post): pulled down in front of the meeting rooms (Black Diamond, Yorker,
    // Half Dome), rolled up into a neat band under the header everywhere else
    const BLIND = new THREE.MeshStandardMaterial({ map: canvasTex(16, 32, (g) => { for (let y = 0; y < 32; y++) { g.fillStyle = y % 4 === 3 ? '#cdc5b4' : '#e6dfd0'; g.fillRect(0, y, 16, 1); } }, { smooth: true }), roughness: .9 });
    const rooms = [[Z(-1.46), Z(4.95)], [Z(10.86), Z(16.8)]], n = 7, pw = len / n, top = H - .3, bx = wx - .14;
    for (let i = 0; i < n; i++) {
      const z0 = Z(-1.46) + i * pw, zm = z0 + pw / 2, meeting = rooms.some(([a, b]) => zm > a && zm < b);
      const h = meeting ? top - .6 : .32;
      box(.03, h, pw - .2, BLIND, bx, top - h, zm, { cast: false });
      box(.05, .05, pw - .2, MAT.paneFrame, bx, top - h - .05, zm, { cast: false });   // the weighted bottom rail
    }
    colBox(X(20), Z(-1.46), X(20.12), Z(16.8));
    // the view out of the window: the city below, in 3D (abz-city.js), built in the window's frame (+x out of the glass)
    const city = abzCity(); city.name = 'abzCity'; city.position.set(wx, 0, zc); scene.add(city);
    anim.push(() => { city.visible = hero.zone === 'abz'; });   // only while you are in ABZ: the window faces the lobby, and the city runs far out over it
  }
  // the wall between the lobby and the office (south once turned): door with garlands, the Calfus logo on the lobby side
  const lobbyWall = solidF(-.12, -1.46, 0, 11.95, H, wallM, g => {
    box(.14, H, Z(16.8) - Z(13.25), wallM, X(-.06), 0, (Z(13.25) + Z(16.8)) / 2, { p: g });
    box(.14, H - 2.4, L(1.3), wallM, X(-.06), 2.4, Z(12.6), { p: g });
    for (const y of [11.95, 13.25]) box(.12, 2.4, .12, black, X(-.06), 0, Z(y), { p: g });
  });
  colBox(X(-.12), Z(13.25), X(0), Z(16.8));
  for (const y of [11.95, 13.25]) garlandV(X(-.2), Z(y), .1, 2.35);
  solid(0, 16.8, 20, 16.92, H, wallM);
  // the lobby, sticking out to the west (south once turned): low outer wall where the camera looks in
  solid(-4.12, 9.48, 0, 9.6, H, wallM); solid(-4.12, 9.6, -4, 16, 1.1, wallM); solid(-4.12, 16, 0, 16.12, H, wallM);

  // glass partitions: black frames, glass panes, marigold garlands on the door posts
  const gwall = (xa, za, xb, zb, doors = []) => {
    const horiz = za === zb, len = horiz ? xb - xa : zb - za, GH = 2.9;
    const at = t => horiz ? [xa + t, za] : [xa, za + t];
    const seg = (t0, t1, y, h, m, th) => { const [x, z] = at((t0 + t1) / 2); horiz ? box(t1 - t0, h, th, m, x, y, z, { cast: m !== MAT.pane }) : box(th, h, t1 - t0, m, x, y, z, { cast: m !== MAT.pane }); };
    const spans = []; let t = 0;
    for (const [d0, d1] of doors) { if (d0 > t) spans.push([t, d0]); t = d1; }
    if (t < len) spans.push([t, len]);
    for (const [t0, t1] of spans) {
      seg(t0, t1, .06, GH - .12, MAT.pane, .04); seg(t0, t1, 0, .06, black, .08);
      const [x0, z0] = at(t0), [x1, z1] = at(t1); colBox(Math.min(x0, x1) - .08, Math.min(z0, z1) - .08, Math.max(x0, x1) + .08, Math.max(z0, z1) + .08);
    }
    seg(0, len, GH - .06, .08, black, .08);
    const inDoor = (u) => doors.some(([d0, d1]) => u > d0 - .35 && u < d1 + .35);   // a mullion never stands in a doorway (Half Dome's had one dead centre) or crowds its posts
    const posts = new Set([0, len]); for (let u = 1.4; u < len - .4; u += 1.4) if (!inDoor(u)) posts.add(u);
    for (const [d0, d1] of doors) { posts.add(d0); posts.add(d1); }
    for (const u of posts) { const [x, z] = at(u); box(.07, GH, .07, black, x, 0, z); }
    for (const [d0, d1] of doors) for (const u of [d0, d1]) { const [x, z] = at(u); garlandV(x + (horiz ? 0 : -.07), z + (horiz ? .07 : 0), .1, GH - .1); }
  };
  // a glass wall along plan coordinates, with one door centred at plan position `door`
  const glass = (x0, y0, x1, y1, door) => {
    const horiz = y0 === y1, a0 = horiz ? X(x0) : Z(y0), dc = door == null ? null : (horiz ? X(door) : Z(door)) - a0;
    gwall(X(x0), Z(y0), X(x1), Z(y1), dc == null ? [] : [[dc - .6, dc + .6]]);
  };
  const plate = (name, x, y, z, ry) => signBoard(name, x, y, z, 1.3, .32, ry, { size: 16, bg: PAL.plum, w: 170, h: 42 });
  // the chairs, from the office photos: CB's mesh task chair in white, a white frame and mesh with a warm beige seat
  const whiteChair = meshTaskChair({ frame: 0xf2f1ee, seat: 0xcdb99a, mesh: 0xf4f3f0, meshBg: '#f4f3f0', meshDot: '#c9c6c0' });
  const sitAt = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); whiteChair(0, 0, 1, g); };
  // meeting table: long (along z or x) with chairs down both sides, or round with four chairs
  const mtable = (x, z, len, alongZ, per) => {
    alongZ ? box(1.1, .05, len, cream, x, .72, z) : box(len, .05, 1.1, cream, x, .72, z);
    for (const s2 of [-1, 1]) alongZ ? box(.9, .72, .06, black, x, 0, z + s2 * (len / 2 - .15)) : box(.06, .72, .9, black, x + s2 * (len / 2 - .15), 0, z);
    for (let i = 0; i < per; i++) for (const s2 of [-1, 1]) {
      const t = -len / 2 + (i + .5) * len / per;
      alongZ ? sitAt(x + s2 * 1, z + t, s2 > 0 ? Math.PI / 2 : -Math.PI / 2) : sitAt(x + t, z + s2 * 1, s2 > 0 ? 0 : Math.PI);
    }
    alongZ ? colBox(x - .6, z - len / 2, x + .6, z + len / 2) : colBox(x - len / 2, z - .6, x + len / 2, z + .6);
  };
  const rtable = (x, z, r = .55) => {
    const top = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .05, 20), cream)); top.position.set(x, .74, z);
    box(.1, .72, .1, black, x, 0, z);
    for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + .4; sitAt(x + Math.cos(an) * (r + .45), z + Math.sin(an) * (r + .45), Math.PI / 2 - an); }
    colCirc(x, z, r + .1);
  };
  const tv = (x, z, ry) => box(1.6, .9, .06, black, x, 1.2, z, { ry });
  // at: the room's own [x0, y0, x1, y1] on the plan; its middle is where the map puts the room's dot and name (mapAt, zone-maps.js), not the door's plate
  const room = (name, lines, px, pz, ry, at) => { plate(name, px, 2.6, pz, ry); INTER.push({ x: px + Math.sin(ry) * 1.1, z: pz + Math.cos(ry) * 1.1, r: 1.3, label: name, verb: 'Read', act: () => talk(name, lines), mapAt: at && [X((at[0] + at[2]) / 2), Z((at[1] + at[3]) / 2)] }); };

  // ---- north-west: bathrooms, the corridor beside them, the server room ----
  solidF(0, -1.46, 4.32, 2.57, H, black); solidF(0, 2.57, 4.32, 5.16, H, black);
  box(.06, 2.2, .9, MAT.slat, X(4.32) + .03, 0, Z(.6)); box(.06, 2.2, .9, MAT.slat, X(4.32) + .03, 0, Z(3.8));
  plate('Bathrooms', X(4.32) + .1, 2.6, Z(2.2), Math.PI / 2);
  solidF(5.75, -1.46, 5.81, 5.16, H, wallM);
  box(.4, .6, .25, new THREE.MeshStandardMaterial({ color: 0xc0281c }), X(5.3), .9, Z(-1.3));
  const bin = add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .18, .6, 12), black)); bin.position.set(X(4.8), .3, Z(-.9));
  solidF(2.84, 5.16, 4.32, 8.35, H, wallM);
  box(.06, 2.2, .9, MAT.slat, X(4.32) + .03, 0, Z(6.8)); plate('Server', X(4.32) + .1, 2.6, Z(6.8), Math.PI / 2);

  // ---- pantry: counter along the north wall, two wooden tables, a painting ----
  // the pantry is glass on the workspace side, with its door there, and glass on the entrance side too
  glass(4.29, 8.35, 4.29, 11.48, 9.9);
  glass(0, 11.48, 4.32, 11.48);
  // the kitchenette, from the photos: an L of beige base cabinets (doors and a bank of three drawers, steel bar handles) under a black granite top,
  // the tall steel fridge-freezer at the left end, white wall cabinets above, the return on the right with a steel sink and a mixer tap; on the
  // counter a white microwave with the green tea box on it, a toaster, a steel kettle, the Tata coffee machine and a stack of paper cups;
  // a split AC high on the back wall with a pendant lamp in front of it, a black towel dispenser on the right wall, a steel pedal bin by the return
  {
    const WZ = Z(5.16), xa = X(.05), xb = X(2.8), D = .6, TOPY = .9, pfx = 'abzK';
    const cabM = pOnce(pfx + 'cab', () => new THREE.MeshStandardMaterial({ color: 0xd8ccae, roughness: .55 }));
    const granite = pOnce(pfx + 'gran', () => new THREE.MeshStandardMaterial({ color: 0x121214, roughness: .22, metalness: .1 }));
    const wcab = pOnce(pfx + 'wcab', () => new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: .28 }));
    const steel = pOnce(pfx + 'steel', () => new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: .75, roughness: .32 }));
    const gap = pOnce(pfx + 'gap', () => new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: .8 }));
    const handle = (x, y, z, vert, alongZ) => box(vert ? .02 : (alongZ ? .02 : .14), vert ? .14 : .02, alongZ ? (vert ? .02 : .14) : .02, MAT.chrome, x, y, z, { cast: false });
    // fronts on the face of a run: kinds 'door' (a vertical handle by its edge) or 'drawers' (three drawers, horizontal handles)
    const fronts = (x0, x1, z, kinds, alongZ = false, fz = 1) => {
      const n = kinds.length, w = (x1 - x0) / n;
      kinds.forEach((k, i) => {
        const c = x0 + w * (i + .5);
        const at = (u, y, h, ww) => alongZ ? box(.02, h, ww, cabM, z + fz * .01, y, u, { cast: false }) : box(ww, h, .02, cabM, u, y, z + fz * .01, { cast: false });
        if (k === 'door') { at(c, .1, .72, w - .03); const hx = c + (i % 2 ? -1 : 1) * (w / 2 - .07); alongZ ? handle(z + fz * .03, .62, hx, true, true) : handle(hx, .62, z + fz * .03, true, false); }
        else for (const [y, h] of [[.1, .3], [.43, .2], [.66, .16]]) { at(c, y, h - .025, w - .03); alongZ ? handle(z + fz * .03, y + h - .1, c, false, true) : handle(c, y + h - .1, z + fz * .03, false, false); }
      });
    };
    // the fridge at the left end, then the main run
    const FW = .74, fx = xa + FW / 2, k0 = xa + FW + .03;
    box(FW, 1.85, .7, steel, fx, 0, WZ + .36); box(FW + .004, .012, .704, gap, fx, 1.18, WZ + .36, { cast: false });   // its freezer-line
    box(.02, .34, .03, MAT.chrome, fx + FW / 2 - .08, 1.3, WZ + .72, { cast: false }); box(.02, .5, .03, MAT.chrome, fx + FW / 2 - .08, .55, WZ + .72, { cast: false });
    box(.14, .2, .01, black, fx + .12, 1.42, WZ + .715, { cast: false });   // the water dispenser panel in the door
    const RW = 1.25, xr = xb - D;   // the return: 1.25 m out from the wall along the right end
    box(xb - k0, TOPY - .04, D, cabM, (k0 + xb) / 2, 0, WZ + D / 2); box(xb - k0 + .02, .04, D + .03, granite, (k0 + xb) / 2, TOPY - .04, WZ + D / 2 + .01);
    fronts(k0, xr, WZ + D, ['door', 'drawers', 'door', 'door', 'drawers', 'door'].slice(0, Math.max(2, Math.round((xr - k0) / .45))));
    box(D, TOPY - .04, RW - D, cabM, xr + D / 2, 0, WZ + D + (RW - D) / 2); box(D + .03, .04, RW - D + .02, granite, xr + D / 2, TOPY - .04, WZ + D + (RW - D) / 2);
    fronts(WZ + D, WZ + RW, xr, ['door', 'door'], true, -1);
    box(.06, TOPY - .04, .04, cabM, xr, 0, WZ + RW - .02, { cast: false });   // its end panel
    // the sink in the return and its tap
    box(.4, .015, .44, steel, xr + D / 2, TOPY - .005, WZ + D + .35, { cast: false }); box(.36, .02, .4, pOnce(pfx + 'basin', () => new THREE.MeshStandardMaterial({ color: 0x6d7074, metalness: .7, roughness: .4 })), xr + D / 2, TOPY - .01, WZ + D + .35, { cast: false });
    box(.03, .3, .03, MAT.chrome, xb - .1, TOPY, WZ + D + .35); box(.2, .025, .025, MAT.chrome, xb - .2, TOPY + .28, WZ + D + .35);
    // wall cabinets: four white doors over the run (not over the fridge), handles at the bottom inside edges
    const wy = 1.55, wh = .72, wd = .34, wn = 4, ww = (xb - k0) / wn;
    box(xb - k0, wh, wd, wcab, (k0 + xb) / 2, wy, WZ + wd / 2);
    for (let i = 0; i < wn; i++) { const c = k0 + ww * (i + .5); box(.006, wh - .02, .005, gap, k0 + ww * i, wy + .01, WZ + wd + .002, { cast: false }); box(.02, .13, .02, MAT.chrome, c + (i % 2 ? -1 : 1) * (ww / 2 - .06), wy + .06, WZ + wd + .02, { cast: false }); }
    // on the counter
    const cy = TOPY, cz = WZ + .32;
    box(.48, .28, .36, MAT.white, k0 + .4, cy, cz); box(.3, .2, .01, black, k0 + .34, cy + .04, cz + .181, { cast: false }); box(.06, .2, .01, pOnce(pfx + 'dial', () => new THREE.MeshStandardMaterial({ color: 0xd9d9d6 })), k0 + .58, cy + .04, cz + .181, { cast: false });   // the microwave, door and dial panel
    const tea = pOnce(pfx + 'tea', () => new THREE.MeshStandardMaterial({ color: 0x3f9a3c, roughness: .6 }));
    box(.36, .1, .26, tea, k0 + .4, cy + .28, cz); box(.36, .2, .02, tea, k0 + .4, cy + .38, cz - .12);   // the tea box, lid up
    box(.2, .17, .14, black, k0 + .85, cy, cz + .02);   // the toaster
    const kt = add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .22, 14), steel)); kt.position.set(k0 + 1.1, cy + .11, cz + .04);
    const cmx = Math.min(xr - .3, k0 + 1.5);
    box(.32, .42, .38, black, cmx, cy, cz - .02); box(.12, .07, .01, pOnce(pfx + 'scr', () => new THREE.MeshBasicMaterial({ color: 0xd8463a })), cmx + .06, cy + .3, cz + .171, { cast: false }); box(.2, .05, .16, black, cmx, cy + .42, cz - .02);   // the coffee machine, its little red screen
    const cups = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .26, 10), MAT.white)); cups.position.set(cmx + .26, cy + .13, cz + .08);
    const jar = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .22, 12), pOnce(pfx + 'jar', () => new THREE.MeshStandardMaterial({ color: 0xe8ecef, transparent: true, opacity: .75, roughness: .2 })))); jar.position.set(xr + .25, cy + .11, WZ + .25);
    // up on the wall: the split AC, and a pendant lamp hanging in front of it
    box(1.0, .3, .22, MAT.white, (k0 + xb) / 2 - .2, 2.5, WZ + .11); box(.9, .02, .02, pOnce(pfx + 'vent', () => new THREE.MeshStandardMaterial({ color: 0xc9cbcd })), (k0 + xb) / 2 - .2, 2.53, WZ + .225, { cast: false });
    const lx = (k0 + xb) / 2 + .1;
    box(.012, .5, .012, black, lx, H - .5, WZ + .7, { cast: false });
    const shade = add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .13, .2, 16, 1, true), black)); shade.position.set(lx, H - .6, WZ + .7);
    const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1cc }))); bulb.position.set(lx, H - .68, WZ + .7);
    // the black towel dispenser on the right wall, and the steel pedal bin by the return
    box(.1, .4, .3, black, X(2.84) - .05, 1.5, WZ + RW + .5);   // on the face of the wall block beside the nook
    const bin = add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .15, .6, 18), steel)); bin.position.set(xb - .2, .3, WZ + RW + .35); colCirc(xb - .2, WZ + RW + .35, .2);
    const lid = add(new THREE.Mesh(new THREE.SphereGeometry(.16, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel)); lid.position.set(xb - .2, .6, WZ + RW + .35); lid.scale.y = .35;
    colBox(xa, WZ, xb, WZ + D + .05); colBox(xr, WZ, xb, WZ + RW + .05);
  }
  const plank = new THREE.MeshStandardMaterial({ color: 0xc08a4c, roughness: .7 });
  for (const tx of [.75, 2.8]) {
    const x = X(tx), z = Z(9.95);
    box(1.3, .05, .85, plank, x, .74, z); for (const [dx, dz] of [[-.58, -.35], [.58, -.35], [-.58, .35], [.58, .35]]) box(.06, .74, .06, plank, x + dx, 0, z + dz);
    for (const dx of [-.35, .35]) { box(.44, .05, .42, plank, x + dx, .45, z + .7); box(.44, .5, .05, plank, x + dx, .45, z + .9); for (const [lx, lz] of [[-.19, .52], [.19, .52], [-.19, .88], [.19, .88]]) box(.04, .45, .04, plank, x + dx + lx, 0, z + lz); }
    colBox(x - .7, z - .45, x + .7, z + 1);
  }
  const art = canvasTex(32, 40, (g, W, Hh) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, W, Hh); for (let i = 0; i < 14; i++) { g.fillStyle = ['#3a8fb8', '#c83a3a', PAL.plum, '#6ab06a', '#8a4ab0'][i % 5]; g.globalAlpha = .7; g.beginPath(); g.arc(6 + rnd() * 20, 8 + rnd() * 24, 2 + rnd() * 5, 0, 6.3); g.fill(); } g.globalAlpha = 1; });
  const artM = new THREE.MeshStandardMaterial({ map: art });
  const pic = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.1, .9), [artM, black, black, black, black, black]); pic.position.set(X(0) + .04, 1.8, Z(9.6)); add(pic);
  plate('Pantry', X(4.29) + .1, 2.6, Z(9.9), Math.PI / 2);
  INTER.push({ x: X(1.8), z: Z(8), r: 1.6, label: 'Pantry', verb: 'Look', act: () => talk('Pantry', ['The ABZ pantry: the fridge, the coffee machine, a kettle and a stack of paper cups, the tea box on the microwave.', 'Someone has labelled the milk. Twice.']) });

  // egg chairs (brown shells on thin legs), used in the entrance and the lounge
  const egg = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const shell = add(new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 10, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55), brown), g); shell.position.y = .82; shell.rotation.x = -.35;
    for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const l = add(new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), black), g); l.position.set(dx, .25, dz); }
    colCirc(x, z, .45);
  };
  // ---- entrance: egg chairs, a small white table, a water dispenser ----
  egg(X(1.4), Z(12.1), 0); egg(X(3.1), Z(12.1), 0);
  const st = add(new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .5, 16), MAT.white)); st.position.set(X(2.25), .25, Z(12.1)); colCirc(X(2.25), Z(12.1), .3);
  box(.36, .9, .36, MAT.white, X(.35), 0, Z(11.75)); const jug2 = add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .4, 12), new THREE.MeshStandardMaterial({ color: 0x2f4f9e, roughness: .3 }))); jug2.position.set(X(.35), 1.1, Z(11.75)); colCirc(X(.35), Z(11.75), .3);

  // ---- meeting rooms ----
  glass(0, 13.67, 3.47, 13.67, 2.6); glass(3.47, 13.67, 6.97, 13.67, 5.9); glass(3.47, 13.67, 3.47, 16.8); glass(6.97, 13.67, 6.97, 16.8);
  rtable(X(1.7), Z(15.3)); room('ACE', ['ACE.'], X(1.2), Z(13.67) + .1, 0, [0, 13.67, 3.47, 16.8]);
  mtable(X(5.2), Z(15.3), 1.8, false, 2); tv(X(3.47) + .1, Z(15.3), Math.PI / 2); room('ARENA', ['ARENA.'], X(4.6), Z(13.67) + .1, 0, [3.47, 13.67, 6.97, 16.8]);
  glass(15.95, 10.86, 20, 10.86); glass(15.95, 10.86, 15.95, 16.8, 11.9);
  mtable(X(18), Z(14.1), 5.4, true, 5); tv(X(18), Z(16.8) - .2, 0); room('Half Dome', ['Half Dome.'], X(15.95) - .1, Z(13.4), -Math.PI / 2, [15.95, 10.86, 20, 16.8]);
  glass(15.95, -1.46, 15.95, 2.57, 1.7); glass(15.95, 2.57, 20, 2.57); glass(15.95, 2.57, 15.95, 4.95, 3.75); glass(15.95, 4.95, 20, 4.95);
  mtable(X(18.1), Z(.55), 4.2, true, 4); tv(X(18.1), Z(-1.46) + .2, 0); room('Black Diamond', ['Black Diamond.'], X(15.95) - .1, Z(.3), -Math.PI / 2, [15.95, -1.46, 20, 2.57]);
  mtable(X(17.6), Z(3.76), 1.6, false, 2); box(.6, .9, L(1.4), MAT.white, X(20) - .4, 0, Z(3.76)); room('Yorker', ['Yorker.'], X(15.95) - .1, Z(2.8), -Math.PI / 2, [15.95, 2.57, 20, 4.95]);
  glass(10.5, 1.85, 13.25, 1.85, 11.9); glass(13.25, 1.85, 15.95, 1.85, 14.6); glass(13.25, -1.46, 13.25, 1.85); glass(10.5, -1.46, 10.5, 1.85);
  mtable(X(11.9), Z(.1), 1.4, false, 1); tv(X(11.9), Z(-1.46) + .2, 0); room('Center Court', ['Center Court.'], X(11.2), Z(1.85) + .1, 0, [10.5, -1.46, 13.25, 1.85]);
  mtable(X(14.6), Z(.1), 1.4, false, 1); box(.8, 1.5, .4, MAT.white, X(15.2), 0, Z(-1.1)); room('Minecraft', ['Minecraft.'], X(13.9), Z(1.85) + .1, 0, [13.25, -1.46, 15.95, 1.85]);

  // ---- desks: cream benches running north-south, black monitors, grey chairs ----
  // sides: -1 seats on the west side, 1 on the east; a double bench has both
  const bench = (x, y0, y1, sides) => {
    const xc = X(x), z0 = Z(y0), z1 = Z(y1), len = z1 - z0, W = sides.length > 1 ? 1.5 : .75, n = Math.max(1, Math.floor(len / 1.35)), p = len / n;
    box(W, .04, len, cream, xc, .72, (z0 + z1) / 2);
    for (const t of [.1, len / 2, len - .1]) box(W - .1, .72, .05, black, xc, 0, z0 + t);
    if (sides.length > 1) box(.03, .32, len - .1, MAT.fabric, xc, .76, (z0 + z1) / 2);
    for (let i = 0; i < n; i++) {
      const z = z0 + (i + .5) * p;
      for (const s2 of sides) {
        const mx = xc + s2 * (sides.length > 1 ? .22 : -.12);
        box(.05, .34, .58, black, mx, .9, z); box(.02, .3, .54, nextScreen(), mx + s2 * .03, .92, z); box(.2, .14, .2, black, mx, .76, z);
        box(.14, .02, .4, black, xc + s2 * (W / 2 - .2), .76, z);
        sitAt(xc + s2 * (W / 2 + .42), z, s2 > 0 ? Math.PI / 2 : -Math.PI / 2);
      }
    }
    colBox(xc - W / 2, z0, xc + W / 2, z1);
  };
  bench(6.27, -.9, 4.6, [1]); bench(8.9, -.9, 4.6, [-1, 1]);
  box(X(10.2) - X(6.6), .9, .45, MAT.white, (X(6.6) + X(10.2)) / 2, 0, Z(-1.46) + .3); colBox(X(6.6), Z(-1.46), X(10.2), Z(-1.46) + .55);
  bench(12.1, 3.2, 5.6, [-1, 1]); bench(14.6, 3.2, 5.6, [-1]);   // nudged .6 towards Center Court and Minecraft
  bench(7.4, 7.1, 12.2, [1]); bench(10, 7.1, 12.2, [-1, 1]); bench(13.6, 7.1, 12.2, [-1]);
  bench(7.3, 14.1, 16.5, [1]); bench(10.3, 14.1, 16.5, [-1, 1]); bench(13, 14.1, 16.5, [-1, 1]);

  // ---- lounge: egg chairs on a blue rug, carrom with four chairs, teal sofa, stools and a counter by the east wall ----
  const rugDraw = (q) => (g, W, Hh) => { for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) P(g, x, y, ((x >> q) + (y >> q)) % 2 ? [52, 92, 150] : [226, 230, 236], 1 + ((x + y * 3) % 7 === 0 ? -.06 : 0)); };
  const rug = std(refineTexture(canvasTex(16, 16, rugDraw(2), { nearest: true }), 32, 32, rugDraw(3)), 1);
  floor(16.3, 4.95, 18.6, 6.05, rug, .02, 1);
  egg(X(16.9), Z(5.5), Math.PI); egg(X(18), Z(5.5), Math.PI);
  const ctx = X(17.6), ctz = Z(9.05);
  for (const [dx, dz] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) box(.06, .6, .06, black, ctx + dx, 0, ctz + dz);
  box(1, .07, 1, MAT.carrom, ctx, .6, ctz, { s: 0 }); colCirc(ctx, ctz, .6);
  for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; sitAt(ctx + Math.cos(an) * 1, ctz + Math.sin(an) * 1, Math.PI / 2 - an, MAT.white); }
  INTER.push({ x: ctx, z: ctz + 1.8, r: 1.4, label: 'Carrom Board', verb: 'Play', act: () => talk('Carrom Board', ['A carrom board in the ABZ lounge.']) });
  sofa(X(17.6), Z(10.4), Math.PI, 1, new THREE.MeshStandardMaterial({ color: 0x1f6b66, roughness: .8 }));
  // a wooden bar counter along the window, with stools in front (the same walnut-on-white-legs bar as the HQ)
  const BX = X(20) - .4, bz0 = Z(4.95) + .12, bz1 = Z(10.86) - .12;   // the full window between the meeting rooms
  box(.5, .06, bz1 - bz0, MAT.walnut, BX, 1.05, (bz0 + bz1) / 2);
  for (let z = bz0 + .2; z < bz1; z += 1.9) box(.05, 1.05, .05, MAT.white, BX, 0, z);
  colBox(BX - .3, bz0, X(20), bz1);
  for (let z = bz0 + .7; z < bz1 - .4; z += 1.3) { stool(X(20) - 1.05, z); colCirc(X(20) - 1.05, z, .25); }

  // ---- plants in black pots ----
  // a rounded cream pot with a gold band, dark soil and a leafy bush of soft rounded leaves on arching stems, in three greens
  const potM = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: .55 }), bandM = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: .5 }), soilM = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  const leafMs = [0x5f9e4f, 0x77b35c, 0x4c8a45].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .6 })), stemM = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: .8 });
  const potGeo = new THREE.LatheGeometry([[0, 0], [.19, 0], [.22, .04], [.26, .4], [.28, .46], [.27, .5], [.24, .5], [.22, .44], [0, .44]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  const leafGeo = new THREE.SphereGeometry(1, 16, 10), stemGeo = new THREE.CylinderGeometry(.012, .016, 1, 6);
  let seed = 7; const pr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plant = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(new THREE.Mesh(potGeo, potM), g);
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(.245, .018, 8, 32), bandM), g, false); band.rotation.x = Math.PI / 2; band.position.y = .3;
    const soil = add(new THREE.Mesh(new THREE.CircleGeometry(.235, 24), soilM), g, false); soil.rotation.x = -Math.PI / 2; soil.position.y = .45;
    for (let i = 0; i < 20; i++) {
      const a = i * 2.399 + pr() * .4, tall = i < 7, h = tall ? .55 + pr() * .3 : .3 + pr() * .25, out = tall ? .1 + pr() * .08 : .2 + pr() * .1, tilt = tall ? .35 : .9 + pr() * .3;
      const arm = new THREE.Group(); arm.position.y = .45; arm.rotation.y = a; g.add(arm);
      const st = add(new THREE.Mesh(stemGeo, stemM), arm, false); st.scale.y = h; st.position.set(out / 2, h / 2, 0); st.rotation.z = -Math.atan2(out, h);
      const lf = add(new THREE.Mesh(leafGeo, leafMs[i % 3]), arm); lf.position.set(out + Math.sin(tilt) * .1, h + Math.cos(tilt) * .06, 0); lf.scale.set(.17, .024, .1); lf.rotation.z = -tilt * .8; lf.rotation.x = (pr() - .5) * .4;
    }
    colCirc(x, z, .32);
  };
  // plants out of the walkways: each is tucked into the nearest corner within ~2 m (a free spot with the most walls and furniture round it)
  const hitCol = (x, z, pad) => COL.some((c) => (c.r !== undefined ? (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2 : c.ex === undefined && x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad));
  const tuck = (x, z) => {
    let best = [x, z], bs = -1;
    for (let dx = -2; dx <= 2; dx += .25) for (let dz = -2; dz <= 2; dz += .25) {
      const px = x + dx, pz = z + dz; if (Math.hypot(dx, dz) > 2 || hitCol(px, pz, .36)) continue;
      let sc = 0; for (let k = 0; k < 8; k++) if (hitCol(px + Math.cos(k * .785) * .62, pz + Math.sin(k * .785) * .62, 0)) sc++;
      const v = sc * 10 - Math.hypot(dx, dz); if (v > bs) { bs = v; best = [px, pz]; }
    }
    return best;
  };
  for (const [x, y] of [[9.95, -.4], [15.2, 10.3], [14.3, 12.5], [7.3, 13.35], [15.5, 14.8]]) plant(...tuck(X(x), Z(y)));

  // ---- lobby: plants, the Calfus logo on the wall, the garlanded door into the office, a standee ----
  for (const y of [10.1, 10.75, 11.4]) plant(X(-.55), Z(y));
  // the Calfus wordmark, drawn big (the real C with its teal dot, from js/models/calfus-c.js, then "alfus") so it stays sharp up close
  const logoCv = document.createElement('canvas'); logoCv.width = 1024; logoCv.height = 300;
  const logo = new THREE.CanvasTexture(logoCv); logo.anisotropy = 8;
  const drawLogo = (C) => {
    const g = logoCv.getContext('2d'), Hh = 300; g.clearRect(0, 0, 1024, Hh); g.font = '700 236px "Poppins", "Montserrat", "Helvetica Neue", Arial, sans-serif'; g.textBaseline = 'alphabetic';
    const ch = 196, cw = C ? ch * C.width / C.height : g.measureText('C').width, tw = g.measureText('alfus').width, x0 = (1024 - cw - tw - 8) / 2, base = 248;
    if (C) g.drawImage(C, x0, base - ch, cw, ch); else { g.fillStyle = '#1d1d22'; g.fillText('C', x0, base); }
    g.fillStyle = '#1d1d22'; g.fillText('alfus', x0 + cw + 8, base); logo.needsUpdate = true;
  };
  drawLogo(null); if (window.calfusLogo) calfusLogo(drawLogo); if (document.fonts) document.fonts.ready.then(() => (window.calfusLogo ? window.calfusLogo(drawLogo) : drawLogo(null)));
  const lg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .76), new THREE.MeshStandardMaterial({ map: logo, transparent: true, roughness: .6 }));
  lg.position.set(X(-.12) - .03, 2.1, Z(10.7)); lg.rotation.y = -Math.PI / 2; lobbyWall.add(lg);
  box(.06, 1.1, .7, black, X(-.5), 1.1, Z(14.4)); box(.04, 1.1, .04, black, X(-.5), 0, Z(14.4)); colCirc(X(-.5), Z(14.4), .3);
  const lbin = add(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .6, 12), new THREE.MeshStandardMaterial({ color: 0x2a2116 }))); lbin.position.set(X(-.45), .3, Z(13.65));
  INTER.push({ x: X(-.9), z: Z(12.6), r: 1.4, label: 'ABZ Office', verb: 'Read', act: () => talk('ABZ Office', ['Welcome to the Calfus office at ABZ.', 'Through this door: the pantry on your left, the desks ahead, the meeting rooms around the edges.']) });
  // lights
  for (const [x, y] of [[8, 2], [11, 9.5], [11, 15], [17.5, 8], [2, 8], [-2, 12.6]]) pointLight('abz', 0xfff0dc, 1.2, 14, X(x), 2.8, Z(y));

  // turn the whole floor a quarter (plan west → south, plan north → west), colliders and all
  const rot = (x, z) => [cx + (z - cz), cz - (x - cx)], UPY = new THREE.Vector3(0, 1, 0);
  for (const o of scene.children.slice(n0)) { [o.position.x, o.position.z] = rot(o.position.x, o.position.z); o.rotateOnWorldAxis(UPY, Math.PI / 2); }
  const rect = (x0, z0, x1, z1) => { const [ax, az] = rot(x0, z0), [bx, bz] = rot(x1, z1); return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]; };
  for (const c of COL.slice(c0)) {
    if (c.r !== undefined) [c.x, c.z] = rot(c.x, c.z);
    else if (c.ex !== undefined) { [c.ex, c.ez] = rot(c.ex, c.ez); [c.rx, c.rz] = [c.rz, c.rx]; }
    else [c.x0, c.z0, c.x1, c.z1] = rect(c.x0, c.z0, c.x1, c.z1);
  }
  for (let i = w0; i < WALK.length; i++) WALK[i] = rect(...WALK[i]);
  for (const it of INTER.slice(i0)) [it.x, it.z] = rot(it.x, it.z);
  for (const b of BEADS.slice(b0)) [b[0], b[2]] = rot(b[0], b[2]);
  for (const g of fades) {
    const bb = new THREE.Box3().setFromObject(g);
    makeFader(compact(g), () => hero.zone === 'abz' && hero.x > bb.min.x - .6 && hero.x < bb.max.x + .6 && hero.y < bb.max.z && hero.y > bb.min.z - 8);
  }
  // the Glass Bridge terminal (bridge-world.js) on the open floor by the lounge's carrom table; built after the turn so its screen faces the camera
  if (TF.officeEntrance) { const [kx, kz] = rot(ctx - 3, ctz + 2.2); TF.officeEntrance({ x: kx, z: kz, zone: 'abz', label: 'Calfus · ABZ Office', near: [kx, kz + 1.3] }); sparkles(kx, kz + .7, 0xffd27a, 22, .6, 2.4); }
  const [px, pz] = rot(X(-2.5), Z(15.1));
  portal(px, pz, 0x7dff8a, 'abz', 'pune', 'Pune', { at: [AREAS.pune.cx + PUNE_ABZ[0], AREAS.pune.cz + PUNE_ABZ[1] + 3.8] });
}
