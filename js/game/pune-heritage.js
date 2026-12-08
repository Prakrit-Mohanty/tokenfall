// TokenFall: Pune's heritage, for the people who have never been and a nod to the ones who live here.
//   Shaniwar Wada (south of the main road, x -41..-7, z 25.32..50.5): the Delhi Darwaza facing the main road, its great teak doors studded with
//   iron spikes against elephants (one leaf shut with its little wicket door, the other swung in so you can walk through), the two eight-sided
//   bastions (buruj) close either side, the arcaded gallery and the teak nagarkhana over the gate, the fort wall running on to a corner bastion
//   each side; inside, the garden as it is today: lawns, a stone path, two of the palace's burnt-out plinths you can step up onto, and the
//   Hazari Karanje, the lotus fountain, its jets playing.
//   High graphics (DETAIL 2) builds it as it is in the photographs, in the same places with the same colliders (wadaHiMaterials and below):
//   ashlar and brick painted with bump maps, the pointed arch with its rosettes and blue name board, the nagarkhana as a wooden arcade of
//   cusped arches under a flat roof, round bastions with arcaded parapets and loopholes, the railed fountain pits and topiary in the garden.
//   puneHeritage(cx, cz)   from buildPune (pune.js)
// Classic script: shares one global scope with the other js/game files; loaded after pune.js and pune-city.js.

const PUNE_WADA = { x: -24, wall: 31, t: 1.6, lot: [-41, 25.32, -7, 50.5], fountain: [-24, 42.4] };

const hOnce = (k, make) => pOnce('her_' + k, make);
const hMat = (k, color, o = {}) => hOnce(k, () => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .85, metalness: 0 }, o)));
function heritageMaterials() {
  let s = 4242; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // the teak doors: vertical planks, iron straps across, brass studs in rows
  const teak = hOnce('teak', () => std(canvasTex(32, 64, (g) => {
    g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, 32, 64);
    for (let x = 0; x < 32; x += 8) { g.fillStyle = ['#835232', '#74462a', '#8a5a36', '#6e4226'][x / 8]; g.fillRect(x, 0, 7, 64); g.fillStyle = '#4e2e1a'; g.fillRect(x + 7, 0, 1, 64); }
    for (let y = 6; y < 64; y += 14) { g.fillStyle = '#3a3634'; g.fillRect(0, y, 32, 3); }
    g.fillStyle = '#e8c062'; for (let y = 3; y < 64; y += 7) for (let x = 3; x < 32; x += 8) g.fillRect(x, y, 2, 2);
  }, { nearest: true }), 0, { roughness: .75 }));
  // the fort: dark basalt blocks below, warm small bricks above (the walls are stone to the waist, brick to the top)
  const basalt = hOnce('basalt', () => std(canvasTex(32, 32, (g) => {
    g.fillStyle = '#6a625c'; g.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 8) for (let x = (y / 8) % 2 * 6; x < 40; x += 12) { const v = 96 + (r() * 26 | 0); g.fillStyle = `rgb(${v + 8},${v},${v - 6})`; g.fillRect(x - 6, y + 1, 11, 6); }
  }, { nearest: true }), 1.6, { roughness: .95 }));
  const brick = hOnce('brick', () => std(canvasTex(32, 32, (g) => {
    g.fillStyle = '#b98a6a'; g.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 4) for (let x = (y / 4) % 2 * 4; x < 36; x += 8) { const v = r(); g.fillStyle = v < .3 ? '#c99a78' : v < .6 ? '#d4a684' : '#c08e6c'; g.fillRect(x - 4, y, 7, 3); }
  }, { nearest: true }), 1.2, { roughness: .95 }));
  const iron = hMat('iron', 0x34343a, { roughness: .45, metalness: .6 });
  const pale = hMat('paleStone', 0xeedcd0, { roughness: .8 });
  const petal = hMat('petal', 0xf2b6c4, { roughness: .6 });
  const petal2 = hMat('petal2', 0xf8d8de, { roughness: .6 });
  const water = hMat('water', 0x7cc4d8, { roughness: .15, metalness: .1 });
  const gold = hMat('gold', 0xf0c050, { roughness: .4, metalness: .2, emissive: 0x3a2a08 });   // the nagarkhana's finial
  const glow = hOnce('glow', () => new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb040, emissiveIntensity: 1.6, roughness: .6 }));
  // the Delhi Darwaza's upper storeys: dark openings, the nagarkhana's red band, its coppery tiled roof
  const slit = hMat('slit', 0x1e1a18, { roughness: 1 });
  const red = hMat('wadaRed', 0x9a2e24, { roughness: .8 });
  const roof = hMat('wadaRoof', 0x7e5038, { roughness: .7, metalness: .15 });
  return { teak, basalt, brick, iron, pale, petal, petal2, water, gold, glow, slit, red, roof, r };
}

function puneHeritage(cx, cz) {
  const H = heritageMaterials();
  puneShaniwarWada(cx, cz, H);
}

// a row of little pointed merlons (kangura) along a wall top, or round a bastion (High: its bricks on the block, their colour on the point)
function wadaMerlons(H, pts, y, ry0 = 0, M = { block: H.brick, point: H.brick }) {
  const cone = hOnce('merlonCone', () => new THREE.ConeGeometry(.32, .5, 4));
  for (const [x, z, ry] of pts) {
    box(.5, .55, .32, M.block, x, y, z, { ry: (ry ?? ry0) || 1e-4 });
    const c = add(new THREE.Mesh(cone, M.point)); c.position.set(x, y + .8, z); c.rotation.y = (ry ?? ry0) + Math.PI / 4;
  }
}

// ---------------------------------------------------------------- High (setup.js DETAIL 2): the Wada as it is in the photographs
// Medium keeps the look below. High builds the same fort in the same places, with the same colliders and interactables, out of these: weathered
// basalt ashlar with lime pointing, pale sandstone, small red bricks and studded teak, each painted on a canvas with a bump map for its relief
function wadaHiMaterials() {
  return hOnce('hi', () => {
    let seed = 9091; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // a stone's own random numbers, so the colour and the relief paint it alike (and so do its two copies, when it runs off the tile's edge)
    const sub = (k) => { let s = 1 + Math.floor(k * 2147483000); return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    const col = (c, f = 1, a = 1) => `rgba(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0},${a})`;
    const grey = (v) => { const c = Math.max(0, Math.min(255, v)) | 0; return `rgb(${c},${c},${c})`; };
    // courses of squared stones that add up to the tile both ways (so it repeats without a seam), each course starting at random
    const courses = (N, rows, w0, w1) => {
      const hs = []; for (let i = 0; i < rows; i++) hs.push(.8 + r() * .45);
      const ht = hs.reduce((a, b) => a + b, 0), L = []; let y = 0;
      for (const h0 of hs) {
        const h = h0 / ht * N, ws = []; let wt = 0;
        while (wt < N * .999) { const w = (w0 + r() * (w1 - w0)) * N; ws.push(w); wt += w; }
        const blocks = []; let x = r() * N;
        for (const w of ws) { blocks.push({ x, w: w * N / wt, k: r() }); x += w * N / wt; }
        L.push({ y, h, blocks }); y += h;
      }
      return L;
    };
    const eachStone = (L, N, fn) => { for (const c of L) for (const b of c.blocks) { const x = b.x % N; fn(x, c.y, b.w, c.h, b.k); if (x + b.w > N) fn(x - N, c.y, b.w, c.h, b.k); } };
    // a wall of stones (or bricks): each lit along its top arris and shaded along its foot, flecked, here and there stained dark or patched
    // with lime; rain streaks run down across them. The relief: joints sunk, faces domed a little, a corner chipped now and then
    const stoneTex = (N, L, o) => ({
      colour: canvasTex(N, N, (g) => {
        g.fillStyle = o.joint; g.fillRect(0, 0, N, N);
        eachStone(L, N, (x, y, w, h, k) => {
          const q = sub(k), j = o.j, base = o.tone(q(), q);
          g.save(); g.beginPath(); g.rect(x + j, y + j, w - 2 * j, h - 2 * j); g.clip();
          const gr = g.createLinearGradient(x, y, x + w * .25, y + h); gr.addColorStop(0, col(base, 1.1)); gr.addColorStop(.55, col(base)); gr.addColorStop(1, col(base, .86));
          g.fillStyle = gr; g.fillRect(x, y, w, h);
          for (let i = 0, n = w * h / 18; i < n; i++) { g.fillStyle = q() < .5 ? col(base, .78, .5) : col(base, 1.22, .45); g.fillRect(x + q() * w, y + q() * h, 1 + q() * 1.6, 1 + q() * 1.6); }
          for (let i = 0, n = 1 + q() * 3 | 0; i < n; i++) {
            const bx = x + q() * w, by = y + q() * h, br = 4 + q() * Math.min(w, h) * .5, pale = q() < o.lime;
            const rg = g.createRadialGradient(bx, by, 0, bx, by, br); rg.addColorStop(0, pale ? `rgba(226,221,206,${.16 + q() * .2})` : `rgba(20,18,16,${.08 + q() * .14})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = rg; g.fillRect(bx - br, by - br, br * 2, br * 2);
          }
          g.fillStyle = col(base, 1.3, .5); g.fillRect(x + j, y + j, w - 2 * j, 1.5);
          g.fillStyle = col(base, .6, .55); g.fillRect(x + j, y + h - j - 2, w - 2 * j, 2);
          g.restore();
        });
        for (let i = 0; i < o.streaks; i++) {
          const x = r() * N, y0 = r() * N, len = 30 + r() * N * .45, w = 1 + r() * 4, a = .05 + r() * .12;
          for (const oy of [0, -N]) { const gr = g.createLinearGradient(0, y0 + oy, 0, y0 + oy + len); gr.addColorStop(0, `rgba(12,10,9,${a})`); gr.addColorStop(1, 'rgba(12,10,9,0)'); g.fillStyle = gr; g.fillRect(x, y0 + oy, w, len); }
        }
      }),
      bump: canvasTex(N, N, (g) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
        eachStone(L, N, (x, y, w, h, k) => {
          const q = sub(k * .5 + .25), j = o.j, v = 150 + q() * 50, e = Math.min(5, (h - 2 * j) * .2);
          g.fillStyle = grey(v * .55); g.fillRect(x + j, y + j, w - 2 * j, h - 2 * j);
          g.fillStyle = grey(v * .8); g.fillRect(x + j + e * .5, y + j + e * .5, w - 2 * j - e, h - 2 * j - e);
          g.fillStyle = grey(v); g.fillRect(x + j + e, y + j + e, w - 2 * j - 2 * e, h - 2 * j - 2 * e);
          for (let i = 0, n = w * h / 30; i < n; i++) { g.fillStyle = grey(v + q() * 60 - 30); g.fillRect(x + q() * w, y + q() * h, 1 + q() * 2, 1 + q() * 2); }
          if (q() < .35) { const cx = q() < .5 ? x + j : x + w - j, cy = q() < .5 ? y + j : y + h - j, s = 3 + q() * 7; g.fillStyle = '#202020'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx > x + w / 2 ? -s : s), cy); g.lineTo(cx, cy + (cy > y + h / 2 ? -s : s)); g.fill(); }
        });
      }),
    });
    const tilt = (q) => q() - .5;
    const B = stoneTex(512, courses(512, 10, .11, .26), { joint: '#8d877d', j: 1.4, streaks: 55, lime: .35, tone: (t, q) => { const w = tilt(q); return [80 + t * 50 + w * 10, 77 + t * 46, 73 + t * 42 - w * 8]; } });
    const S = stoneTex(512, courses(512, 8, .14, .3), { joint: '#a39883', j: 1.3, streaks: 30, lime: 0, tone: (t, q) => { const w = tilt(q); return [190 + t * 28 + w * 10, 181 + t * 26, 161 + t * 24 - w * 8]; } });
    const K = (() => {   // stretcher bond: 22 courses of 7 bricks, every other course half a brick along
      const N = 512, rh = N / 22, bw = N / 7, L = [];
      for (let i = 0; i < 22; i++) { const blocks = []; for (let k = 0; k < 7; k++) blocks.push({ x: k * bw + (i % 2) * bw / 2, w: bw, k: r() }); L.push({ y: i * rh, h: rh, blocks }); }
      return stoneTex(N, L, { joint: '#b3a593', j: 1.6, streaks: 26, lime: .5, tone: (t, q) => q() < .12 ? [118 + t * 22, 70 + t * 12, 52 + t * 10] : [160 + t * 42, 98 + t * 26, 72 + t * 18] });
    })();
    // teak planks, the grain running down them in long waves; the doors' also studded with iron bosses
    const teakTex = (studs) => {
      const N = 256, P = 4, pw = N / P;
      const draw = (bump) => (g) => {
        const q = sub(studs ? .37 : .61);
        g.fillStyle = bump ? '#000' : '#26170e'; g.fillRect(0, 0, N, N);
        for (let p = 0; p < P; p++) {
          const x0 = p * pw + 1, base = [88 + q() * 22, 55 + q() * 12, 34 + q() * 8];
          g.fillStyle = bump ? '#a0a0a0' : col(base); g.fillRect(x0, 0, pw - 2, N);
          for (let i = 0; i < 26; i++) {
            const gx = x0 + q() * (pw - 2), a = q() * 6.28, f = .02 + q() * .03, amp = 1 + q() * 3, dark = q() < .6;
            g.strokeStyle = bump ? (dark ? 'rgba(60,60,60,.5)' : 'rgba(205,205,205,.4)') : dark ? col(base, .7, .45) : col(base, 1.25, .35); g.lineWidth = .6 + q() * 1.4;
            g.beginPath(); for (let y = 0; y <= N; y += 8) { const xx = gx + Math.sin(y * f + a) * amp; if (y) g.lineTo(xx, y); else g.moveTo(xx, y); } g.stroke();
          }
          if (studs) for (let y = 32; y < N; y += 64) {
            const sx = x0 + pw / 2 - 1, rg = g.createRadialGradient(sx - 2, y - 2, 1, sx, y, 7);
            rg.addColorStop(0, bump ? '#fff' : '#8a8680'); rg.addColorStop(.7, bump ? '#d0d0d0' : '#3c3a38'); rg.addColorStop(1, bump ? '#909090' : '#211c18');
            g.fillStyle = rg; g.beginPath(); g.arc(sx, y, 7, 0, Math.PI * 2); g.fill();
          }
        }
      };
      return { colour: canvasTex(N, N, draw(false)), bump: canvasTex(N, N, draw(true)) };
    };
    const D = teakTex(true), W = teakTex(false);
    // the rosettes in the arch's spandrels: a carved lotus, sixteen petals round eight, a boss in the middle, in a ring moulding
    const R = (() => {
      const N = 256, c = N / 2;
      const draw = (bump) => (g) => {
        const tone = (f) => bump ? grey(f * 255) : col([214, 204, 186], f * 1.05);
        g.fillStyle = tone(.55); g.fillRect(0, 0, N, N);
        g.fillStyle = tone(.92); g.beginPath(); g.arc(c, c, 124, 0, Math.PI * 2); g.fill();
        g.fillStyle = tone(.6); g.beginPath(); g.arc(c, c, 111, 0, Math.PI * 2); g.fill();
        for (const [n, R0, R1, wd, off] of [[16, 46, 106, 15, 0], [8, 22, 66, 18, .5]]) for (let i = 0; i < n; i++) {
          g.save(); g.translate(c, c); g.rotate((i + off) / n * Math.PI * 2);
          g.fillStyle = tone(.95); g.beginPath(); g.moveTo(R0, 0); g.quadraticCurveTo((R0 + R1) / 2, -wd, R1, 0); g.quadraticCurveTo((R0 + R1) / 2, wd, R0, 0); g.fill();
          g.strokeStyle = tone(.42); g.lineWidth = 2; g.beginPath(); g.moveTo(R0 + 4, 0); g.lineTo(R1 - 8, 0); g.stroke();
          g.restore();
        }
        const rg = g.createRadialGradient(c - 6, c - 6, 2, c, c, 22); rg.addColorStop(0, tone(1)); rg.addColorStop(1, tone(.68));
        g.fillStyle = rg; g.beginPath(); g.arc(c, c, 22, 0, Math.PI * 2); g.fill();
      };
      return { colour: canvasTex(N, N, draw(false)), bump: canvasTex(N, N, draw(true)) };
    })();
    // the name board over the arch, blue with white Devanagari, as at the gate today
    const sign = canvasTex(512, 128, (g) => {
      g.fillStyle = '#1d4c95'; g.fillRect(0, 0, 512, 128);
      g.strokeStyle = '#e8eef8'; g.lineWidth = 4; g.strokeRect(9, 9, 494, 110);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 64px "Kohinoor Devanagari", "Devanagari Sangam MN", "Devanagari MT", "Nirmala UI", "Mangal", "Noto Sans Devanagari", "Lohit Devanagari", sans-serif';
      g.fillText('शनिवार वाडा', 256, 70);
    });
    const mat = (t, s, o = {}) => std(t.colour, s, Object.assign({ bumpMap: t.bump, bumpScale: .03, roughness: .92 }, o));
    const plain = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .9, metalness: 0 }, o));
    const signMat = std(sign, 0, { roughness: .5 }); signMat.emissiveMap = sign; signMat.emissive.setScalar(.3);   // like the game's other signs: lit a little, so it reads at night
    return {
      basalt: mat(B, 4.4), sand: mat(S, 2.6, { bumpScale: .025, roughness: .88 }), trim: mat(S, 1.3, { color: 0xfff8ee, bumpScale: .015, roughness: .85 }),
      brick: mat(K, 1.7, { bumpScale: .02 }), roof: mat(S, 2.6, { color: 0x938a7e, bumpScale: .02 }),
      teak: mat(D, 1.2, { bumpScale: .02, roughness: .7 }), wood: mat(W, 1.2, { bumpScale: .015, roughness: .75 }), woodDark: mat(W, 1.2, { color: 0x6e6058, bumpScale: .015, roughness: .8 }),
      rosette: mat(R, 0, { bumpScale: .04, roughness: .85 }), sign: signMat,
      cornice: plain(0x57524c), dressed: mat(S, 1.1, { color: 0xa8a198, bumpScale: .02 }), brickPlain: plain(0xa86f55), blackWood: plain(0x1e1a17, { roughness: .7 }),
    };
  });
}

// UVs in metres from a geometry's own x and y (an extruded panel's faces and its cut edges), so its texture tiles as on a box
function wadaUV(g, s) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / s, uv.getY(i) / s); return g; }
// the curve of a pointed (two-centred) arch, from its left springing to its right: span w, springing at height sp, apex at ap. K cusps: the
// curve broken into K lobes whose points bite c into the opening (the nagarkhana's arches)
function wadaArch(w, sp, ap, n = 12, K = 0, c = 0) {
  const h = w / 2, rise = Math.max(ap - sp, h * 1.001), r = (h * h + rise * rise) / (2 * h), cxL = r - h, phi = Math.atan2(rise, -cxL), pts = [];
  for (let i = 0; i <= 2 * n; i++) {
    const left = i <= n, th = Math.PI + (phi - Math.PI) * (left ? i : 2 * n - i) / n;
    let x = cxL + r * Math.cos(th), y = sp + r * Math.sin(th), nx = (cxL - x) / r;
    const ny = (sp - y) / r;
    if (!left) { x = -x; nx = -nx; }
    if (K) { const o = c * (1 - Math.abs(Math.sin(K * Math.PI * i / (2 * n)))); x += nx * o; y += ny * o; }
    pts.push([x, y]);
  }
  return pts;
}
// a flat panel w wide and h tall, standing on the origin, extruded `depth` (centred on z = 0), with pointed-arch openings: { x, w, sp, ap } runs
// down to the panel's foot (a doorway, a bay of an arcade); one with a sill (y0 > 0) is a window cut through it. n: points per side; K, c: cusps
function wadaPanel(w, h, open, depth, s) {
  const V = (p) => new THREE.Vector2(p[0], p[1]), P = [[-w / 2, 0]];
  for (const o of open.filter((o) => !o.y0).sort((a, b) => a.x - b.x)) {
    P.push([o.x - o.w / 2, 0]); if (o.K) P.push([o.x - o.w / 2, o.sp]);
    for (const [x, y] of wadaArch(o.w, o.sp, o.ap, o.n || 12, o.K, o.c)) P.push([o.x + x, y]);
    if (o.K) P.push([o.x + o.w / 2, o.sp]); P.push([o.x + o.w / 2, 0]);
  }
  P.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
  const S = new THREE.Shape(P.map(V));
  for (const o of open.filter((o) => o.y0)) S.holes.push(new THREE.Path([[o.x - o.w / 2, o.y0], ...wadaArch(o.w, o.sp, o.ap, o.n || 8, o.K, o.c).map(([x, y]) => [o.x + x, y]), [o.x + o.w / 2, o.y0]].map(V)));
  const g = new THREE.ExtrudeGeometry(S, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return wadaUV(g, s);
}

// ---------------------------------------------------------------- Shaniwar Wada
function puneShaniwarWada(cx, cz, H) {
  const { x: gx0, wall: wz0, t: T, lot: [lx0, lz0, lx1, lz1], fountain: [fx0, fz0] } = PUNE_WADA;
  const GX = cx + gx0, WZ = cz + wz0, X0 = cx + lx0 + .2, X1 = cx + lx1 - .2, Z0 = cz + lz0, Z1 = cz + lz1 - .2, IZ = WZ + T;
  const WH = 6.2, SH = 2.6;   // the wall's height, and where its stone base gives way to brick
  const HI = typeof DETAIL !== 'undefined' && DETAIL === 2, X = HI ? wadaHiMaterials() : null;   // High: the Wada after the photographs (wadaHiMaterials)
  const stoneM = HI ? X.basalt : H.basalt;
  // the forecourt in flagstones, the garden's lawns and stone paths
  plane(X1 - X0, WZ - Z0, MAT.flag, (X0 + X1) / 2, .02, (Z0 + WZ) / 2, 2.5);
  plane(X1 - X0 - .8, Z1 - IZ, MAT.darkGrass, (X0 + X1) / 2, .018, (IZ + Z1) / 2, 2);
  plane(3, Z1 - IZ - .6, MAT.flag, GX, .024, (IZ + Z1) / 2, 2.5);
  plane(X1 - X0 - 1.4, 2.6, MAT.flag, (X0 + X1) / 2, .023, cz + fz0, 2.5);
  // the wall: a stone base and a brick top, merlons along it, each side of the gate out to the corner bastions (High: a dressed course where
  // the stone gives way to brick, and a plinth along its foot)
  const wallRun = (a, b) => {
    box(b - a, SH, T, stoneM, (a + b) / 2, 0, WZ + T / 2); box(b - a, WH - SH, T - .2, HI ? X.brick : H.brick, (a + b) / 2, SH, WZ + T / 2);
    if (HI) { box(b - a, .14, T + .06, X.cornice, (a + b) / 2, SH - .04, WZ + T / 2); box(b - a, .28, .3, X.basalt, (a + b) / 2, 0, WZ - .12); }
    const pts = []; for (let x = a + .6; x < b - .3; x += 1.1) pts.push([x, WZ + .25]); wadaMerlons(H, pts, WH, 0, HI ? { block: X.brick, point: X.brickPlain } : undefined);
    colBox(a, WZ - .1, b, WZ + T + .1);
  };
  wallRun(X0, GX - 6.6); wallRun(GX + 6.6, X1);
  // the bastions (buruj), after the Delhi Darwaza's own: eight-sided and battered (narrower at the top), dark stone with pale string courses,
  // loopholes on the faces to the street, and a parapet with a square opening in every face round the flat top. The gate's pair stand close
  // in on either side of it, pushed out toward the street; the corner ones are smaller
  const drum = (r, h, s) => new THREE.CylinderGeometry(r, r, h, s, 1);
  const oct = (rb, rt, h) => { const g = new THREE.CylinderGeometry(rt, rb, h, 8, 1).toNonIndexed(); g.rotateY(Math.PI / 8); g.computeVertexNormals(); return g; };   // a flat face to the street, its edges crisp (flat normals)
  const C8 = Math.cos(Math.PI / 8), T8 = Math.tan(Math.PI / 8);
  // High: as in the photographs, a drum of dark ashlar on a stepped plinth, no pale bands; near the top a bead, then a cornice carrying the
  // parapet, a pointed arch through every face of it under a coping; loopholes in staggered rows on the street side. Same collider
  const bastionHi = (bx, bz, R, h, slits) => {
    // the drum 32-sided (setup.js rounds any cylinder of 6 to 27 sides up to 28; 32 it leaves be, so the faces are where the loopholes expect
    // them); the parapet its own 16 or 12 panels, their corners flush with the cornice's edge
    const n = 32, np = R > 2.5 ? 16 : 12, rt = R * .93, at = (y) => R + (rt - R) * y / h, cs = Math.cos(Math.PI / n), tn = Math.tan(Math.PI / np);
    // a band of the drum (its faces lined up with the parapet's), the stone wrapped round it a whole number of times so its courses close
    const band = (rb, r1, y0, hh, m, s = m.userData.s || 3.2) => {
      const g = new THREE.CylinderGeometry(r1, rb, hh, n, 1, true); g.rotateY(Math.PI / n);
      const k = Math.max(1, Math.round(Math.PI * (rb + r1) / s)), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * hh / s);
      const me = add(new THREE.Mesh(g, m)); me.position.set(bx, y0 + hh / 2, bz); return me;
    };
    // a flat ring (a step's tread) or disc (the roof), tiled in metres like the paving
    const flat = (r0, r1, y, m, s) => {
      const g = r0 > 0 ? new THREE.RingGeometry(r0, r1, n, 1) : new THREE.CircleGeometry(r1, n), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, P.getX(i) / s, P.getY(i) / s);
      g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / n);
      const me = add(new THREE.Mesh(g, m)); me.position.set(bx, y, bz); return me;
    };
    band(R + .28, R + .28, 0, .2, X.basalt); flat(R + .14, R + .28, .2, X.basalt, 4.4);   // the plinth, two steps
    band(R + .14, R + .14, .2, .2, X.basalt); flat(R * .99, R + .14, .4, X.basalt, 4.4);
    band(R, rt, 0, h, X.basalt);
    band(rt + .09, rt + .09, h - .44, .12, X.cornice);   // the bead
    const top = h + .26; band(rt + .2, rt + .2, h, .26, X.cornice); flat(0, rt + .2, top, X.roof, 2.6);   // the cornice, and the roof's paving
    const d = .3, ap = (rt + .2) * cs - .06 - d / 2, L = 2 * (ap + d / 2) * tn + .02, Hp = 1.05;
    const face = wadaPanel(L, Hp, [{ x: 0, w: Math.min(.44, L * .38), y0: .2, sp: .55, ap: .84, n: 8 }], d, 4.4);
    for (let i = 0; i < np; i++) {
      const t = i * 2 * Math.PI / np, nx = Math.sin(t), nz = Math.cos(t);
      const p = add(new THREE.Mesh(face, X.basalt)); p.position.set(bx + nx * ap, top, bz + nz * ap); p.rotation.y = t;
      box(L + .06, .1, d + .08, X.cornice, bx + nx * ap, top + Hp, bz + nz * ap, { ry: t || 1e-4 });
    }
    // loopholes, each a dark slit in a dressed surround: rows on the faces toward the street, every third face, the rows staggered
    (slits ? [SH + .9, SH + 2.7, h - 1.8] : [h * .55]).forEach((y, k) => {
      for (let i = 0; i < n; i++) {
        const t = i * 2 * Math.PI / n; if (Math.cos(t) > -.3 || (i + k) % 3) continue;
        const ra = at(y) * cs, nx = Math.sin(t), nz = Math.cos(t);
        box(.34, .86, .05, X.dressed, bx + nx * ra, y - .14, bz + nz * ra, { ry: t || 1e-4, cast: false });
        box(.13, .62, .05, H.slit, bx + nx * (ra + .02), y - .02, bz + nz * (ra + .02), { ry: t || 1e-4, cast: false });
      }
    });
    colCirc(bx, bz, R * C8 + .2);
  };
  const bastion = (bx, bz, R, h, slits) => {
    if (HI) return bastionHi(bx, bz, R, h, slits);
    const rt = R * .93, at = (y) => R + (rt - R) * y / h;   // the radius at a height
    const d = add(new THREE.Mesh(oct(R, rt, h), H.basalt)); d.position.set(bx, h / 2, bz);
    const p = add(new THREE.Mesh(oct(R + .22, R + .18, .45), H.basalt)); p.position.set(bx, .225, bz);   // the plinth
    for (const y of [SH, h * .64, h - .1]) { const b = add(new THREE.Mesh(oct(at(y) + .09, at(y) + .09, .2), H.pale)); b.position.set(bx, y, bz); }
    // the parapet: each face a sill, two posts either side of its opening and a coping over them
    const ap = rt * C8 - .16, L = 2 * ap * T8 + .14, w = (L - .55) / 2;
    for (let i = 0; i < 8; i++) {
      const t = i * Math.PI / 4, nx = Math.sin(t), nz = Math.cos(t), ux = Math.cos(t), uz = -Math.sin(t), px = bx + nx * ap, pz = bz + nz * ap;
      box(L, .36, .3, H.basalt, px, h, pz, { ry: t || 1e-4 });
      for (const s of [-1, 1]) box(w, .5, .3, H.basalt, px + ux * s * (L - w) / 2, h + .36, pz + uz * s * (L - w) / 2, { ry: t || 1e-4 });
      box(L + .04, .2, .36, H.pale, px, h + .86, pz, { ry: t || 1e-4 });
      // loopholes: the three faces toward the street, two rows
      if (slits && Math.cos(t) < -.5) for (const y of [SH + 1.2, h * .64 + 1]) box(.2, .55, .06, H.slit, bx + nx * (at(y) * C8 + .01), y, bz + nz * (at(y) * C8 + .01), { ry: t || 1e-4, cast: false });
    }
    colCirc(bx, bz, R * C8 + .2);
  };
  bastion(GX - 6.9, WZ + .4, 3.4, 8.6, true); bastion(GX + 6.9, WZ + .4, 3.4, 8.6, true);
  bastion(X0 + 1.6, WZ + .6, 1.8, 7); bastion(X1 - 1.6, WZ + .6, 1.8, 7);
  // the Delhi Darwaza: two stone piers and a pointed-arch frame round the tall doors, a carved panel over the arch, string courses; above, the
  // arcaded gallery, then the teak nagarkhana (the drum house) with its red band, under a deep two-tier roof, lamps glowing under the eaves
  const TZ0 = WZ - .4, TZ1 = WZ + T + 1.2, TD = TZ1 - TZ0, tz = (TZ0 + TZ1) / 2, OW = 2.3, OH = 6.4, TH = 9, GW = 2 * OW + 3.8;
  const DZ = WZ + .9, ASP = 3.2;   // the doors' plane; where High's pointed arch springs
  for (const s of [-1, 1]) {
    box(1.9, TH, TD, HI ? X.sand : H.basalt, GX + s * (OW + .95), 0, tz);
    colBox(GX + s * OW - (s < 0 ? 1.9 : 0), TZ0, GX + s * OW + (s > 0 ? 1.9 : 0), TZ1);
  }
  box(2 * OW, TH - OH, TD - .1, HI ? X.sand : H.basalt, GX, OH, tz);
  const paleM = HI ? X.trim : H.pale;
  if (HI) {
    // the facade as it is: the pointed arch cut in a raised sandstone panel (the arch's section carried back through the passage to the doors),
    // a moulding round the arch and a frame round the panel, a carved rosette in each spandrel, the blue name board, a frieze of little arches
    const sl = DZ - .2 - (TZ0 - .12);
    { const m = add(new THREE.Mesh(wadaPanel(2 * OW + 1.1, OH + .55, [{ x: 0, w: 2 * OW, sp: ASP, ap: OH, n: 16 }], sl, 2.6), X.sand)); m.position.set(GX, 0, TZ0 - .12 + sl / 2); }
    { const out = wadaArch(2 * OW + .44, ASP, OH + .3, 16), inn = wadaArch(2 * OW, ASP, OH, 16).reverse();
      const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-OW - .22, 0], ...out, [OW + .22, 0], [OW, 0], ...inn, [-OW, 0]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: .12, bevelEnabled: false });
      const m = add(new THREE.Mesh(wadaUV(g, 1.3), X.trim)); m.position.set(GX, 0, TZ0 - .24); }
    for (const s of [-1, 1]) box(.16, OH + .55, .1, X.trim, GX + s * (OW + .47), 0, TZ0 - .17);
    box(2 * OW + 1.1, .16, .1, X.trim, GX, OH + .39, TZ0 - .17);
    box(2 * OW + 1.4, .14, .34, X.trim, GX, OH + .55, TZ0 - .07);   // the ledge over the panel
    const ros = hOnce('rosetteGeo', () => { const g = new THREE.CylinderGeometry(.42, .42, .1, 28); g.rotateX(Math.PI / 2); return g; });
    for (const s of [-1, 1]) { const m = add(new THREE.Mesh(ros, X.rosette)); m.position.set(GX + s * 1.85, 6.15, TZ0 - .17); }
    box(2.66, .76, .06, MAT.darkWood, GX, 7.08, TZ0 + .02, { cast: false });
    { const g = new THREE.PlaneGeometry(2.5, .62); g.rotateY(Math.PI); const m = add(new THREE.Mesh(g, X.sign), null, false); m.position.set(GX, 7.46, TZ0 - .015); }   // turned to face the street, its words reading left to right from there
    { const n = 14, sp = .54, open = []; for (let i = 0; i < n; i++) open.push({ x: (i - (n - 1) / 2) * sp, w: .3, y0: .1, sp: .3, ap: .52, n: 6 });
      const m = add(new THREE.Mesh(wadaPanel(n * sp + .1, .64, open, .2, 1.3), X.trim)); m.position.set(GX, 8.08, TZ0 - .1);
      box(n * sp + .3, .08, .3, X.trim, GX, 8, TZ0 - .05); }
  } else {
    for (const s of [-1, 1]) { const a = box(2.7, .22, .22, H.pale, GX + s * 1.15, OH + .55, TZ0 - .05); a.rotation.z = -s * .48; }   // the arch's two sides, meeting at a point over the doors
    box(2 * OW + .4, .22, .26, H.pale, GX, OH - .1, TZ0 - .05);
    box(1.7, .62, .1, H.pale, GX, 7.85, TZ0 - .06, { cast: false }); box(1.4, .4, .04, H.teak, GX, 7.96, TZ0 - .12, { cast: false });   // the carved panel
  }
  for (const s of [-1, 1]) box(2.06, .2, TD + .18, paleM, GX + s * (OW + .98), SH + .6, tz);   // string courses: the lower one on the piers only (it would shelf across the doorway)
  box(GW + .16, .2, TD + .18, paleM, GX, TH - .22, tz);
  if (HI) {
    // the nagarkhana as it is: a wooden arcade of cusped arches across the front and down the sides, a lantern hung in each bay, and a flat
    // roof over it on deep eaves and carved brackets
    const NW = GW - 1, NZ0 = TZ0 + .2, NZ1 = TZ1 - .3, ND = NZ1 - NZ0, nz = (NZ0 + NZ1) / 2, AH = 2.4;
    const bays = (w, k, ow) => { const o = []; for (let i = 0; i < k; i++) o.push({ x: (i - (k - 1) / 2) * w / k, w: ow, sp: 1.05, ap: 1.95, n: 22, K: 5, c: .085 }); return o; };
    { const m = add(new THREE.Mesh(wadaPanel(NW, AH, bays(NW, 5, 1.12), .18, 1.2), X.wood)); m.position.set(GX, TH, NZ0 + .09); }
    for (const s of [-1, 1]) { const m = add(new THREE.Mesh(wadaPanel(ND, AH, bays(ND, 2, 1), .18, 1.2), X.wood)); m.position.set(GX + s * (NW / 2 - .09), TH, nz); m.rotation.y = Math.PI / 2; }
    box(NW, AH, .2, X.woodDark, GX, TH, NZ1 - .1);
    { const m = add(new THREE.Mesh(wadaPanel(NW, AH, bays(NW, 5, 1.12), .12, 1.2), X.wood)); m.position.set(GX, TH, NZ1 + .06); }   // its back: the same arcade, blind against the wall (the garden's view of it)
    box(NW - .3, .05, ND - .3, X.woodDark, GX, TH, nz, { cast: false });
    for (let i = 0; i < 5; i++) { const x = GX + (i - 2) * NW / 5; box(.05, .5, .05, H.iron, x, TH + AH - .5, NZ0 + .62, { cast: false }); box(.2, .26, .2, H.glow, x, TH + AH - .76, NZ0 + .62, { cast: false }); }
    box(NW + 1.4, .18, ND + 1.3, X.roof, GX, TH + AH, nz);
    box(NW + 1.46, .1, ND + 1.36, X.woodDark, GX, TH + AH - .06, nz, { cast: false });
    for (let i = 0; i <= 5; i++) { const b = box(.14, .8, .14, X.wood, GX - NW / 2 + .09 + i * (NW - .18) / 5, TH + AH - .7, NZ0 - .27); b.rotation.x = -.74; }
  }
  else {
    // the gallery: six arched openings between pale pilasters, a sill and a cornice
    const G0 = TH, GH = 1.9;
    box(GW - .5, GH, TD - .4, H.basalt, GX, G0, tz);
    box(GW - .3, .22, TD - .2, H.pale, GX, G0 + .2, tz);
    for (let i = 0; i < 6; i++) { const x = GX + (i - 2.5) * 1.22; box(.84, 1.1, .06, H.slit, x, G0 + .48, TZ0 + .17, { cast: false }); box(.2, .2, .06, H.pale, x, G0 + 1.5, TZ0 + .16, { ry: Math.PI / 4, cast: false }); }
    for (let i = 0; i <= 6; i++) box(.22, 1.2, .14, H.pale, GX + (i - 3) * 1.22, G0 + .42, TZ0 + .16);
    box(GW + .1, .24, TD + .1, H.pale, GX, G0 + GH, tz);
    // the nagarkhana: teak walls and window bays, a red band, the eaves' warm lamps
    const N0 = G0 + GH + .24, NW = GW - 1.8, ND = TD - .7;
    box(NW, 1.45, ND, H.teak, GX, N0, tz);
    for (let i = -2; i <= 2; i++) box(.62, .8, .06, H.slit, GX + i * 1.18, N0 + .32, tz - ND / 2 - .02, { cast: false });
    box(NW + .12, .26, ND + .12, H.red, GX, N0 + 1.45, tz);
    box(NW + .4, .07, .07, H.glow, GX, N0 + 1.6, tz - ND / 2 - .55, { cast: false });
    // its roof: a deep lower tier, a small teak drum, the upper tier and a finial (four-sided frusta and a pyramid, turned square to the walls)
    const hip = (hw, hd, top, h, y) => { const g = new THREE.CylinderGeometry(Math.SQRT2 * top, Math.SQRT2, h, 4, 1); g.rotateY(Math.PI / 4); const m = add(new THREE.Mesh(g, H.roof)); m.scale.set(hw, 1, hd); m.position.set(GX, y + h / 2, tz); m.castShadow = true; return m; };
    hip(NW / 2 + .75, ND / 2 + .75, .62, .7, N0 + 1.71);
    box(NW * .55, .5, ND * .6, H.teak, GX, N0 + 2.41, tz);
    hip(NW * .3 + .45, ND * .3 + .45, .08, 1, N0 + 2.91);
    { const f = add(new THREE.Mesh(drum(.07, .5, 6), H.gold)); f.position.set(GX, N0 + 4.1, tz); }
  }
  // the doors, set back in the opening: the west leaf shut, with its wicket; the east one swung in. Iron spikes at an elephant's head height and up
  const spike = hOnce('spike', () => { const g = new THREE.ConeGeometry(.07, .42, 6); g.rotateX(-Math.PI / 2); return g; });
  // High: each leaf's head follows its half of the arch, low at the hinge and rising to the point where the two meet; iron straps across it
  // under the spikes, and only the spikes that fit under the head
  const dr = (OW * OW + (OH - .05 - ASP) ** 2) / (2 * OW), dc = dr - OW;   // the door arch's radius, and its left centre's x from the middle
  const headAt = (xl) => ASP + Math.sqrt(Math.max(0, dr * dr - (xl - OW - dc) ** 2));   // xl: from the hinge
  const headX = (y) => y <= ASP ? 0 : Math.max(0, dc - Math.sqrt(Math.max(0, dr * dr - (y - ASP) ** 2)) + OW);
  const leaf = (hingeX, dir, angle) => {
    const g = new THREE.Group(); g.position.set(hingeX, 0, DZ); g.rotation.y = angle; scene.add(g);
    if (HI) {
      const pts = [[0, 0], [OW, 0]]; for (let i = 0; i <= 16; i++) { const xl = OW * (1 - i / 16); pts.push([xl, headAt(xl)]); }
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(dir * (.02 + x * (OW - .04) / OW), y))), { depth: .3, bevelEnabled: false });
      geo.translate(0, 0, -.15); add(new THREE.Mesh(wadaUV(geo, 1.2), X.teak), g);
      for (let y = 1.9; y < OH - .4; y += .62) {
        const x0 = headX(y + .15), len = OW - .12 - x0;
        if (len > .2) box(len, .1, .05, H.iron, dir * (x0 + .05 + len / 2), y - .05, -.17, { p: g, cast: false });
        for (let k = 0; k < 4; k++) { const xl = .32 + k * .55; if (xl < x0 + .2) continue; const m = add(new THREE.Mesh(spike, H.iron), g); m.position.set(dir * xl, y, -.36); }
      }
      return g;
    }
    const lx = dir * OW / 2;
    box(OW - .04, OH - .1, .3, H.teak, lx, 0, 0, { p: g });
    for (let y = 1.9; y < OH - .4; y += .62) for (let k = 0; k < 4; k++) { const m = add(new THREE.Mesh(spike, H.iron), g); m.position.set(dir * (.32 + k * .55), y, -.36); }
    return g;
  };
  leaf(GX - OW, 1, 0);
  box(1.05, 1.75, .06, H.iron, GX - OW / 2 - .1, 0, DZ - .17, { cast: false }); box(.95, 1.65, .05, HI ? X.teak : H.teak, GX - OW / 2 - .1, .02, DZ - .2, { cast: false });   // the wicket door, shut
  colBox(GX - OW, DZ - .6, GX, DZ + .2);
  leaf(GX + OW, -1, 1.38);   // swung in: it lies along the east pier's inner face
  colBox(GX + OW - .55, DZ - .1, GX + OW + .05, DZ + OW + .2);
  // the plaque by the gate, and the gate's own lamp
  box(1.8, .9, .5, stoneM, GX - 4.6, 0, WZ - 3.75); colBox(GX - 5.5, WZ - 4, GX - 3.7, WZ - 3.5);   // clear of the bastion's plinth
  signBoard('SHANIWAR WADA · 1732', GX - 4.6, 1.3, WZ - 4.03, 2.4, .5, Math.PI, { size: 18, bg: '#3a2a1e', color: '#f2d48a', w: 260, h: 54 });
  pointLight('pune', 0xffd8a0, 1.1, 14, GX, 5.2, WZ - 3);
  INTER.push({ x: GX - 1, z: WZ - 1.6, r: 2.2, label: 'Shaniwar Wada', verb: 'Look', act: () => talk('Shaniwar Wada', [
    'The Delhi Darwaza of Shaniwar Wada, the Peshwas\' fortified palace. Bajirao I laid its first stone in 1732, and Pune grew up round it.',
    'Those iron spikes on the doors are there to stop war elephants from ramming them. The little wicket door is how people actually got in.',
    'The gate faces north, toward Delhi: the Peshwas\' ambitions pointed that way too.']) });
  INTER.push({ x: GX - 4.6, z: WZ - 4.65, r: 1.5, label: 'Plaque', verb: 'Read', act: () => talk('Shaniwar Wada', [
    'Built 1730–32. In 1828 a great fire burned the palace inside for seven days; only the walls, the gates and the plinths survived.',
    'Every evening there is a light-and-sound show on the lawns. Bring a jacket in December.']) });
  // the palace plinths: low stone floors you can step onto, stubs of the old teak columns on them
  const stub = hOnce('stubGeo', () => new THREE.CylinderGeometry(.26, .3, .7, 8));
  for (const [a, b, c, d] of [[lx0 + 2.6, 36, lx0 + 11.6, 44.5], [lx1 - 11.6, 36, lx1 - 2.6, 44.5]]) {   // either side of the fountain
    box(c - a, .32, d - b, stoneM, cx + (a + c) / 2, 0, cz + (b + d) / 2);
    for (let x = a + 1.2; x < c - .8; x += 2.2) for (const z of [b + 1, d - 1]) { const m = add(new THREE.Mesh(stub, paleM)); m.position.set(cx + x, .67, cz + z); colCirc(cx + x, cz + z, .32); }
  }
  INTER.push({ x: cx + lx0 + 7.1, z: cz + 45.6, r: 2, label: 'Palace ruins', verb: 'Look', act: () => talk('Palace ruins', [
    'These plinths are all that is left of the halls: the Thorlya Rayancha Diwankhana, the mirror hall, the dancing hall. Seven storeys once stood here.',
    'Locals will tell you, quietly, that on full-moon nights a boy\'s voice cries "Kaka, mala vachva!" (Uncle, save me!): young Narayanrao Peshwa, killed here in 1773.',
    'The guards say it is just the wind in the bastions. Mostly.']) });
  // the Hazari Karanje: a sixteen-petal lotus in a round basin, three rings of petals, jets arcing in from the petals' tips
  const FX = cx + fx0, FZ = cz + fz0;
  { const a = add(new THREE.Mesh(drum(3.7, .55, 32), H.pale)); a.position.set(FX, .275, FZ);
    const w = add(new THREE.Mesh(drum(3.35, .08, 32), H.water)); w.position.set(FX, .52, FZ);
    const pg = hOnce('petalGeo', () => new THREE.SphereGeometry(1, 10, 6));
    for (const [n, R, L, W, tilt, m, off] of [[16, 2.45, .9, .42, .55, H.petal, 0], [16, 1.75, .75, .36, .75, H.petal2, .5], [8, 1.05, .6, .32, .95, H.petal, .25]]) for (let i = 0; i < n; i++) {
      const t = (i + off) / n * Math.PI * 2, p = add(new THREE.Mesh(pg, m)); p.scale.set(W, .14, L);
      p.position.set(FX + Math.cos(t) * R, .62 + (2.45 - R) * .22, FZ + Math.sin(t) * R); p.rotation.set(0, Math.PI / 2 - t, 0); p.rotateX(-tilt);
    }
    const bud = add(new THREE.Mesh(drum(.42, .7, 12), H.petal2)); bud.position.set(FX, 1.05, FZ);
    colCirc(FX, FZ, 3.8);
    // the jets: points riding parabolas from each outer petal's tip in toward the bud, and one straight up from it
    const J = 16, PER = 7, C = 10, N = J * PER + C, pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const spray = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeaf8ff, size: .14, transparent: true, opacity: .85, depthWrite: false }));
    spray.frustumCulled = false; spray.userData.dyn = true; scene.add(spray);
    const step = (t) => {
      for (let j = 0; j < J; j++) { const a = j / J * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        for (let k = 0; k < PER; k++) { const u = (t * .55 + k / PER + j * .13) % 1, rr = 2.7 - 1.9 * u, y = .95 + 2.2 * u * (1 - u) * 1.6, i = (j * PER + k) * 3; pos[i] = FX + ca * rr; pos[i + 1] = y; pos[i + 2] = FZ + sa * rr; } }
      for (let k = 0; k < C; k++) { const u = (t * .7 + k / C) % 1, i = (J * PER + k) * 3; pos[i] = FX + Math.sin(k * 2.4) * .08 * u; pos[i + 1] = 1.4 + 2.4 * Math.sin(u * Math.PI) * (1 - u * .3); pos[i + 2] = FZ + Math.cos(k * 2.4) * .08 * u; }
      geo.attributes.position.needsUpdate = true;
    };
    step(0);
    anim.push((t) => { if (typeof zone !== 'undefined' && zone !== 'pune') return; step(t); });
  }
  INTER.push({ x: FX, z: FZ - 4.6, r: 2, label: 'Hazari Karanje', verb: 'Look', act: () => talk('Hazari Karanje', [
    'The "thousand-jet fountain", built for the little Peshwa Sawai Madhavrao: a sixteen-petal lotus, its jets arcing in from every petal.',
    'In its day it was the finest fountain in India, they say. Today it plays for school trips and very patient pigeons.']) });
  // benches and trees round the lawns
  for (const [x, z, ry] of [[gx0 - 2.6, 35, Math.PI / 2], [gx0 + 2.6, 35, -Math.PI / 2]]) bench(cx + x, cz + z, ry);   // beside the path in from the gate
  for (const [x, z, s] of [[lx0 + 2.2, 47.8, 1.2], [lx1 - 2.2, 47.8, 1.1], [gx0 - 8, 48, 1.3], [gx0 + 8, 48, 1.2]]) tree(cx + x, cz + z, s, [MAT.leafA, MAT.leafB, MAT.leafC][Math.abs(x | 0) % 3]);
  // the garden's other three sides: a low ruined wall in the same stone (only the street front stands full height)
  for (const [x0, z0, x1, z1] of [[X0, IZ, X0 + .7, Z1], [X1 - .7, IZ, X1, Z1], [X0, Z1 - .7, X1, Z1]]) { box(x1 - x0, 1.4, z1 - z0, stoneM, (x0 + x1) / 2, 0, (z0 + z1) / 2); colBox(x0 - .05, z0, x1 + .05, z1); }
  // High, as in the photographs: a square fountain pit in each plinth behind a black wooden railing, and clipped topiary on the lawns
  if (HI) {
    for (const [a, b, c, d] of [[lx0 + 2.6, 36, lx0 + 11.6, 44.5], [lx1 - 11.6, 36, lx1 - 2.6, 44.5]]) {
      const px = cx + (a + c) / 2, pz = cz + (b + d) / 2, y0 = .32, P = 1, Q = 1.55;
      for (const [w, dd, dx, dz] of [[2 * P + .3, .3, 0, -P], [2 * P + .3, .3, 0, P], [.3, 2 * P - .3, -P, 0], [.3, 2 * P - .3, P, 0]]) box(w, .2, dd, X.trim, px + dx, y0, pz + dz);
      plane(2 * P - .3, 2 * P - .3, H.water, px, y0 + .12, pz);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const u = -Q + k * Q / 2, [x, z] = [[u, -Q], [Q, u], [-u, Q], [-Q, -u]][i]; box(.14, .95, .14, X.blackWood, px + x, y0, pz + z); }
      for (const h of [.45, .86]) for (const s of [-1, 1]) { box(2 * Q + .1, .08, .08, X.blackWood, px, y0 + h, pz + s * Q); box(.08, .08, 2 * Q + .1, X.blackWood, px + s * Q, y0 + h, pz); }
      colBox(px - Q - .12, pz - Q - .12, px + Q + .12, pz + Q + .12);
    }
    const green = Greenery.colorOf(MAT.hedge);
    for (const [x, z, r] of [[gx0 - 2.5, 33.4, .5], [gx0 + 2.5, 33.4, .5], [gx0 - 2.5, 36.9, .5], [gx0 + 2.5, 36.9, .5], [lx0 + 7.1, 34.4, .55], [lx1 - 7.1, 34.4, .55], [gx0 - 4, 48, .6], [gx0 + 4, 48, .6]]) {
      Greenery.clump(cx + x, r * .92, cz + z, r, r * .92, r, green, { base: 0, density: 1.8, cardScale: .7 });
      colCirc(cx + x, cz + z, r * .85);
    }
  }
}
