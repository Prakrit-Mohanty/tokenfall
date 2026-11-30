// TokenFall: the far country north of the railway. From the platform you used to look over the line into an empty sky; now, across a
// misty gap below the far platform, there is a picture-book countryside: a patchwork of fields (wheat, lavender, sage and fresh green)
// edged with hedgerows, a branch line on a low embankment with its telegraph poles, a little village of pastel cottages round a church,
// a water tower, orchards and copses, and three layers of hills rising behind into lilac mountains, each one hazier than the last.
// Telegraph poles also follow the main line out over the viaducts.
//   farCountry()   from stationBuild (station.js), in the lobby. Draws from its own random numbers, so the lobby's layout never shifts.
// Cost: everything is baked into a handful of vertex-coloured meshes (about ten draws); nothing far casts a shadow, and the whole
// country is hidden outside the lobby. Haze: these materials take the fog at about half strength over distance (FC.fogK), so each
// ridge comes out paler than the one in front of it, like a painted backdrop, and the fog's colour (daylight.js) tints them by the hour.
// Classic script: shares one global scope with the other js/game files, loaded after station.js.

const FC = {
  z0: -61.5,           // the country's near edge, just behind the far platform's buildings
  track: -73.5,        // the branch line (the passing goods train runs here: farTrain)
  bank: 5.2,           // the height of its embankment
  x: [-250, 250],
  z1: -222,
  fogK: .4,            // fog distance multiplier for the backdrop's materials
  fogMax: .72,         // and the most fog they take: the mountains stay a lilac silhouette instead of vanishing into the sky
  group: null,
};

// the height of the land at (x, z): flat fields near the line, then three ridges of hills and the mountains behind
function fcHeight(x, z) {
  const d = -z, s = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bump = (c, w) => Math.exp(-(((d - c) / w) ** 2));
  let h = .35 * Math.sin(x * .031 + 1) * Math.sin(z * .045) + .22 * Math.sin(x * .071 + z * .05);
  h += s(88, 210, d) * 9;                                                            // the land climbs away from the line
  h += bump(122, 15) * (8 + 5 * Math.sin(x * .023 + .7) + 2.5 * Math.sin(x * .061 + 2));       // the first ridge, green
  h += bump(160, 18) * (17 + 8 * Math.sin(x * .017 - 1.1) + 4 * Math.sin(x * .049 + .3));       // the second, bluer
  h += s(178, 215, d) * (30 + 14 * Math.sin(x * .013 + 2.2) + 7 * Math.sin(x * .037 - .4) + 4 * Math.abs(Math.sin(x * .09)));   // the mountains
  h = Math.max(h, FC.bank * (1 - s(2.4, 10, Math.abs(z - FC.track))));               // the branch line runs along a high embankment, so its trains show over the far platform's roofs
  const lip = s(-FC.z0 - .5, -FC.z0 + 2.5, d);                                       // the near edge rolls down into the clouds
  return h * lip - (1 - lip) * 9;
}

function farCountry() {
  let sd = 77; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + r() * (b - a);
  const g = FC.group = new THREE.Group(); g.userData.dyn = true; g.name = 'farCountry'; scene.add(g);
  const col = new THREE.Color(), tmp = new THREE.Color();
  const hex = (h) => new THREE.Color(h);

  // ---- a little mesh builder: positions, normals and vertex colours, baked into one geometry per material ----
  const bake = () => ({ pos: [], nor: [], colr: [] });
  const B = { land: bake(), leaf: bake(), wood: bake(), house: bake(), lit: bake(), rail: bake() };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), n3 = new THREE.Matrix3();
  // put a (non-indexed) geometry into a bucket at (x, y, z) with rotation ry and scale, in one colour (or a colour per vertex from fn)
  const put = (b, geo, x, y, z, ry, sx, sy, sz, c, fn) => {
    const G = geo.index ? geo.toNonIndexed() : geo, P = G.attributes.position, N = G.attributes.normal;
    m4.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(sx, sy, sz)); n3.getNormalMatrix(m4);
    const p = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m4); n.fromBufferAttribute(N, i).applyMatrix3(n3).normalize();
      b.pos.push(p.x, p.y, p.z); b.nor.push(n.x, n.y, n.z);
      const cc = fn ? fn(p, n, i) : c; b.colr.push(cc.r, cc.g, cc.b);
    }
  };
  const fogMat = (o) => {   // vertex-coloured, matte, with the backdrop's thinner fog
    const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 0 }, o));
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
      float fcF = smoothstep( fogNear, fogFar, fogDepth * ${FC.fogK.toFixed(3)} );
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fcF * ${FC.fogMax.toFixed(3)} );
      #endif`); };
    return m;
  };
  const finish = (b, mat, o = {}) => {
    if (!b.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.colr, 3));
    geo.computeBoundingSphere();
    const me = new THREE.Mesh(geo, mat); me.castShadow = !!o.cast; me.receiveShadow = !!o.receive; g.add(me); return me;
  };

  // ---- the land: a height field from the gap behind the far platform to the mountains, painted as it goes ----
  const H = fcHeight, [X0, X1] = FC.x, Z0 = FC.z0 - 4, Z1 = FC.z1;
  const FIELDS = ['#a9c99d', '#bcd88f', '#e9d48f', '#c9b6e0', '#d9c48a', '#9fc488', '#e5c6a0', '#b7d4a0', '#e9d48f', '#a9c99d'];
  const fieldAt = (x, z) => {   // a patchwork, its seams a little wavy, its fields long east-west
    const u = (x + 7 * Math.sin(z * .09)) / 26, w = (z + 3 * Math.sin(x * .05)) / 11, i = Math.floor(u), j = Math.floor(w);
    const k = Math.abs((i * 73856093) ^ (j * 19349663)) % FIELDS.length, fu = u - i, fw = w - j;
    return { c: FIELDS[k], edge: Math.min(fu, 1 - fu) * 26 < .9 || Math.min(fw, 1 - fw) * 11 < .7, lav: FIELDS[k] === '#c9b6e0', fu, fw };
  };
  const landColour = (x, y, z, ny, out) => {
    const d = -z, f = fieldAt(x, z);
    out.set(f.c);
    if (f.lav && (Math.sin(z * 3.2) > .3)) out.lerp(tmp.set('#a996cf'), .45);      // lavender in rows
    if (f.edge) out.lerp(tmp.set('#8fb27e'), .5);                                     // grass verges between the fields
    const hill = Math.min(1, Math.max(0, (d - 92) / 40));
    out.lerp(tmp.set(d < 150 ? '#98bb88' : '#a3b994'), hill * .85);                    // the hills: grass, then a bluer green
    out.lerp(tmp.set('#a99ccf'), Math.min(1, Math.max(0, (d - 150) / 40)) * .9);       // the far ridge and the mountains: lilac
    out.lerp(tmp.set('#f3eef4'), Math.min(1, Math.max(0, (y - 44) / 12)));            // soft snow on the high tops
    out.lerp(tmp.set('#8a7a9a'), Math.max(0, .55 - ny) * .45);                         // plum in the steep shade
    if (Math.abs(z - FC.track) < 2.3) out.set('#c9bda8');                             // the embankment's gravel top
    else if (Math.abs(z - FC.track) < 10) out.lerp(tmp.set('#9cbf86'), .7);             // and its grassy sides
    if (z > FC.z0 - 1.5) out.lerp(tmp.set('#e8dcea'), Math.min(1, (z - FC.z0 + 1.5) / 3));   // fading into the cloud at the lip
    return out;
  };
  { const xs = [], zs = [];
    for (let x = X0; x <= X1 + .01; x += 2.5) xs.push(x);
    for (let z = Z0, st = .9; z >= Z1; z -= st, st = Math.min(6, st * 1.045)) zs.push(z);
    const W = xs.length, Hn = zs.length, P = new Float32Array(W * Hn * 3);
    for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 3; P[k] = xs[i]; P[k + 1] = H(xs[i], zs[j]); P[k + 2] = zs[j]; }
    const idx = []; for (let j = 0; j < Hn - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const N = geo.attributes.normal, C = new Float32Array(W * Hn * 3);
    for (let i = 0; i < W * Hn; i++) { landColour(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N.getY(i), col); C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.computeBoundingSphere();
    const land = new THREE.Mesh(geo, fogMat()); land.receiveShadow = false; g.add(land);
  }

  // ---- the shapes everything is built from ----
  // (setup.js rounds any cylinder of 6+ sides up to 28 and geometry.js rounds every box's edges: right for props you walk past, far too many
  // triangles for a thousand trees 100 m away. So the far things are five-sided and plain-edged, which nobody can tell at this distance.)
  const blob = new THREE.IcosahedronGeometry(1, 1), blob0 = new THREE.IcosahedronGeometry(1, 0), trunkG = new THREE.CylinderGeometry(.5, .7, 1, 5, 1, true).translate(0, .5, 0);
  const boxG = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), plainG = new PlainBox(1, 1, 1).translate(0, .5, 0);
  const cyl8 = new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, .5, 0), tankG = new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, .5, 0), cone8 = new THREE.ConeGeometry(1, 1, 10).translate(0, .5, 0);
  const roofG = (() => {   // a gable roof prism, 1 x 1 x 1, the ridge along x
    const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]);
    return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2);
  })();
  const LEAVES = ['#7ea888', '#6c9476', '#a6be80', '#8cb27a', '#b6a6d6', '#e8b0c4', '#7ea888'];
  const tree = (x, z, s, leafHex) => {
    const y = H(x, z) - .15, c = hex(leafHex || LEAVES[r() * LEAVES.length | 0]);
    put(B.wood, trunkG, x, y, z, 0, .32 * s, 1.6 * s, .32 * s, hex('#8a6448'));
    const n = 2 + (r() * 2 | 0);
    for (let i = 0; i < n; i++) {
      const rad = (i ? rr(.7, 1) : 1.15) * s * 1.1, a = r() * 6.28, dd = i ? rr(.4, .8) * s : 0;
      put(B.leaf, z > -100 ? blob : blob0, x + Math.cos(a) * dd, y + (i ? rr(1.9, 2.7) : 2.5) * s, z + Math.sin(a) * dd, r() * 6, rad, rad * .88, rad,
        null, (p, nn) => tmp.copy(c).multiplyScalar(.86 + .2 * Math.max(0, nn.y)));   // lighter on top, a shade darker underneath
    }
  };
  const poplar = (x, z, s) => { const y = H(x, z) - .1; put(B.wood, trunkG, x, y, z, 0, .25 * s, 1 * s, .25 * s, hex('#8a6448')); put(B.leaf, blob, x, y + 3 * s, z, 0, .9 * s, 3 * s, .9 * s, hex('#7a9e7e')); };

  // ---- hedgerows along some field seams, and trees in them ----
  for (let z = FC.z0 - 5; z > -98; z -= 11) {
    for (let x = X0 + 6; x < X1 - 6; x += 1.6) {
      if (Math.abs(z - FC.track) < 10) continue;
      const zz = z + 3 * Math.sin(x * .05);
      if (((Math.floor((x + 7 * Math.sin(zz * .09)) / 26) * 7 + Math.floor(z / 11) * 3) & 3) === 0) continue;   // gaps: not every seam has a hedge
      if (r() < .12) continue;
      const y = H(x, zz);
      put(B.leaf, blob0, x, y + .45, zz, r() * 6, rr(.7, 1), rr(.55, .75), rr(.7, 1), null, (p, nn) => tmp.set('#76a07e').multiplyScalar(.85 + .22 * Math.max(0, nn.y)));
      if (r() < .05) tree(x, zz + .4, rr(.9, 1.3));
    }
  }
  // copses and woods on the hills, orchards by the village, poplars along the lane
  for (let i = 0; i < 110; i++) {
    const cx = rr(X0 + 10, X1 - 10), cz = rr(-104, -170), n = 3 + (r() * 5 | 0), leaf = LEAVES[r() * 4 | 0];
    if (Math.abs(cx + 6) < 42 && cz > -128) continue;   // the village's own patch
    for (let k = 0; k < n; k++) tree(cx + rr(-6, 6), cz + rr(-4, 4), rr(1.2, 1.9), leaf);
  }
  for (let i = 0; i < 26; i++) if (r() < .75) poplar(-120 + i * 9 + rr(-2, 2), -97 + Math.sin(i * 1.7) * 1.5, rr(.9, 1.2));   // a lane of poplars, with gaps
  for (let i = 0; i < 40; i++) { const x = rr(X0 + 10, X1 - 10), z = rr(FC.z0 - 6, -100); if (Math.abs(z - FC.track) > 10) tree(x, z, rr(.9, 1.4)); }

  // ---- the village: pastel cottages with gable roofs round a green, a church with a spire, a water tower by the line ----
  const WALLS = [PAL.cream, PAL.peach, PAL.butter, PAL.mint, PAL.sky, PAL.blush, PAL.lilac, PAL.cream, PAL.sand], ROOFS = ['#c97a5c', '#b8684e', '#7d6a86', '#9a7060', '#c98a5a'];
  const cottage = (x, z, w, d, h, ry) => {
    const y = H(x, z) - .2, wall = hex(WALLS[r() * WALLS.length | 0]), roof = hex(ROOFS[r() * ROOFS.length | 0]);
    put(B.house, boxG, x, y, z, ry, w, h, d, wall);
    put(B.house, roofG, x, y + h, z, ry, w + .5, h * .55, d + .5, roof);
    const cs = Math.cos(ry), sn = Math.sin(ry);
    if (r() < .7) put(B.house, boxG, x + cs * w * .28, y + h + .2, z - sn * w * .28, ry, .45, h * .6, .45, hex('#b0a090'));   // a chimney
    // windows and a door on the front (facing the line, +z), lit after dark
    for (const fx of [-.28, .28]) put(B.lit, plainG, x + cs * fx * w + sn * (d / 2 + .02), y + h * .42, z - sn * fx * w + cs * (d / 2 + .02), ry, .55, .6, .06, hex('#ffe2b0'));
    put(B.house, boxG, x + sn * (d / 2 + .03), y, z + cs * (d / 2 + .03), ry, .6, 1.25, .06, hex('#8a6448'));
  };
  const VX = -6, VZ = -112;   // the village green
  { const spots = [];   // cottages scattered round the green, along two lanes, never overlapping
    for (let tries = 0; spots.length < 30 && tries < 900; tries++) {
      const a = r() * 6.28, rad = Math.sqrt(r()), x = VX + Math.cos(a) * rad * 40, z = VZ + Math.sin(a) * rad * 13 + (r() < .3 ? 7 : 0);
      if (Math.hypot((x - VX) / 9, (z - VZ) / 4) < 1 || Math.hypot(x - VX - 3, z - VZ + 9) < 9) continue;   // the green and the churchyard stay open
      if (spots.some(([px, pz]) => Math.abs(px - x) < 6.5 && Math.abs(pz - z) < 5)) continue;
      spots.push([x, z]); cottage(x, z, rr(3.4, 5.2), rr(3, 3.8), rr(2.4, 3.4), rr(-.3, .3));
    }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; tree(VX + Math.cos(a) * 7, VZ + Math.sin(a) * 3, rr(1, 1.3), '#7ea888'); }   // trees round the green
  }
  { // the church: a nave, a square tower and its spire, on the village's north side
    const x = VX + 3, z = VZ - 9, y = H(x, z) - .3, stone = hex('#e6d8bf'), slate = hex('#7d6a86');
    put(B.house, boxG, x, y, z, 0, 10, 4.6, 5, stone); put(B.house, roofG, x, y + 4.6, z, 0, 10.6, 2.8, 5.6, slate);
    put(B.house, boxG, x - 6, y, z, 0, 3.2, 9.5, 3.2, stone); put(B.house, cone8, x - 6, y + 9.5, z, Math.PI / 10, 2.4, 7, 2.4, slate);
    put(B.lit, plainG, x - 6, y + 6.5, z + 1.62, 0, .9, 1.4, .06, hex('#ffe2b0'));
    for (const dx of [-2.5, 0, 2.5]) put(B.lit, plainG, x + dx, y + 1.6, z + 2.53, 0, .8, 1.8, .06, hex('#ffe2b0'));
  }
  { // the water tower by the branch line: a timber tank on a red-painted steel frame, a spout towards the track
    const x = 38, z = FC.track - 11, y = H(x, z) - .1, red = hex('#b8473f'), timber = hex('#a87650');
    for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) put(B.house, plainG, x + dx, y, z + dz, 0, .28, 6.5, .28, red);
    put(B.house, boxG, x, y + 3.2, z, 0, 3.2, .2, 3.2, red); put(B.house, boxG, x, y + 6.4, z, 0, 3.6, .25, 3.6, red);
    put(B.house, tankG, x, y + 6.6, z, 0, 2, 3.2, 2, timber); put(B.house, cone8, x, y + 9.8, z, 0, 2.2, 1.2, 2.2, hex('#7d6a86'));
    put(B.house, boxG, x, y + 7, z + 2.4, 0, .3, .3, 1.6, hex('#5a4256'));
    // a little signal box beside it
    put(B.house, boxG, x + 9, y, z + 1, 0, 3, 3.2, 2.4, hex(PAL.cream)); put(B.house, roofG, x + 9, y + 3.2, z + 1, 0, 3.5, 1.3, 2.9, hex('#b8473f'));
    put(B.lit, plainG, x + 9, y + 1.9, z + 2.22, 0, 2.2, .8, .06, hex('#ffe2b0'));
  }
  // a few farmsteads out in the fields
  for (const [x, z] of [[-118, -84], [96, -88], [-190, -92], [170, -80], [-70, -86], [130, -100]]) { cottage(x, z, 5, 3.6, 3, rr(-.3, .3)); put(B.house, boxG, x + 6, H(x + 6, z) - .2, z - 1, 0, 4.5, 3.6, 4, hex('#c97a5c')); put(B.house, roofG, x + 6, H(x + 6, z) + 3.4, z - 1, 0, 5, 1.6, 4.5, hex('#9a7060')); tree(x - 5, z - 3, 1.3); }

  // ---- the branch line: ballast, sleepers and two rails on the embankment, east-west across the whole country ----
  { const z = FC.track, y = H(0, z);
    put(B.rail, plainG, 0, y - .05, z, 0, X1 - X0, .2, 3.4, hex('#b5a995'));
    for (let x = X0; x < X1; x += .8) put(B.rail, plainG, x, y + .15, z, 0, .22, .1, 2.4, hex('#8a6448'));
    for (const s of [-1, 1]) put(B.rail, plainG, 0, y + .25, z + s * .72, 0, X1 - X0, .12, .1, hex('#8e8a92'));
  }

  // ---- telegraph poles: along the branch line, and along the main line beyond the platforms and out over the viaducts ----
  const poleTops = [];
  const pole = (x, z, y, h = 6.4) => {
    const wood = hex('#7e5a44');
    put(B.wood, cyl8, x, y, z, 0, .11, h, .11, wood);
    put(B.wood, plainG, x, y + h - .45, z, 0, .12, .12, 1.5, wood);
    for (const dz of [-.6, 0, .6]) put(B.wood, cyl8, x, y + h - .33, z + dz, 0, .05, .14, .05, hex('#efe6d8'));
    poleTops.push([x, y + h - .2, z]);
  };
  const branchPoles = [], mainW = [], mainE = [];
  for (let x = X0 + 4; x < X1; x += 26) { pole(x, FC.track + 2.3, H(x, FC.track + 2.3)); branchPoles.push(poleTops.length - 1); }
  for (let x = -94; x <= -34; x += 12) { pole(x, STATION.z - 1.72, Math.abs(x) > 53.1 ? .22 : 0, 6.2); mainW.push(poleTops.length - 1); }
  for (let x = 22; x <= 94; x += 12) { pole(x, STATION.z - 1.72, Math.abs(x) > 53.1 ? .22 : 0, 6.2); mainE.push(poleTops.length - 1); }
  { // the wires: three per run, sagging between the poles; drawn as lines (one draw for all of them)
    const pts = [];
    for (const run of [branchPoles, mainW, mainE]) for (let i = 0; i + 1 < run.length; i++) {
      const [ax, ay, az] = poleTops[run[i]], [bx, by, bz] = poleTops[run[i + 1]];
      for (const dz of [-.6, 0, .6]) for (let k = 0; k < 8; k++) {
        const t0 = k / 8, t1 = (k + 1) / 8, sag = (t) => -4 * t * (1 - t) * .55;
        pts.push(ax + (bx - ax) * t0, ay + (by - ay) * t0 + sag(t0), az + dz + (bz - az) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1 + sag(t1), az + dz + (bz - az) * t1);
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const wires = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x5a4256, transparent: true, opacity: .6 })); g.add(wires);
  }

  // ---- bake ----
  finish(B.leaf, fogMat()); finish(B.wood, fogMat(), { cast: true }); finish(B.house, fogMat()); finish(B.rail, fogMat());
  const lit = finish(B.lit, fogMat({ emissive: 0xffc888, emissiveIntensity: 0 }));
  for (const k in B) B[k] = null;   // the build arrays (millions of numbers) are not kept alive by the closure below
  // the windows glow as the lamps do: off by day, warm after dark (daylight.js's lamp level)
  // ---- a soft cloud bank in the gap under the far platform, so the island's edge and the country's meet in mist ----
  const puffTex = canvasTex(128, 64, (c) => { for (const [x, y, rad, a] of [[40, 40, 26, .9], [64, 32, 30, .95], [90, 40, 24, .9], [64, 46, 34, .5]]) { const gr = c.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 64); } }, { keep: true, smooth: true });
  const bank = [];
  for (let x = X0 + 10; x < X1; x += rr(9, 14)) bank.push(x, rr(-6.5, -3.2), rr(FC.z0 - 1, FC.z0 + 3.5));
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bank, 3));
  const bm = new THREE.PointsMaterial({ map: puffTex, size: 16, transparent: true, opacity: .85, depthWrite: false });
  const clouds = new THREE.Points(bg, bm); clouds.frustumCulled = false; g.add(clouds);

  try { farTrain(g); } catch (e) { console.warn('far country: the goods train', e); }   // a moving extra never stops the lobby from building
  try { skyPlane(); } catch (e) { console.warn('far country: the sky plane', e); }

  life.push(() => {
    const here = zone === 'lobby'; if (g.visible !== here) g.visible = here; if (!here) return;
    const dl = window.daylight && window.daylight.state.p, u = Math.min(1, Math.max(0, ((dl ? dl.eLamp : 0) - .45) / .85));
    if (lit) lit.material.emissiveIntensity = .9 * u * u * (3 - 2 * u);
    bm.color.copy(scene.fog.color).lerp(tmp.set(0xffffff), .45);
  });
}

// ---- the goods train: every minute or so, while you are in the lobby, a little steam engine pulls a string of wagons along the branch line,
// east or west, puffing as it goes. The engine and wagons are Kenney's Train Kit (CC0: assets/models/kenney-train.glb, tools/kenney-pack.mjs),
// fetched once you are in the lobby and baked into one mesh (one draw); hidden between runs ----
const FAR_TRAIN = { speed: 15, gap: [42, 75], wagons: ['train-carriage-container-red', 'train-carriage-tank', 'train-carriage-lumber', 'train-carriage-container-blue', 'train-carriage-coal', 'train-carriage-container-green', 'train-carriage-box', 'train-carriage-tank', 'train-carriage-container-red'] };
function kenneyLook(mat) {   // as carriage.js look(): the texture as painted, the colour factor back to the scene's space, no mirror metal
  if (mat.userData.looked) return mat; mat.userData.looked = true;
  if (mat.map) { mat.map.encoding = THREE.LinearEncoding; mat.map.needsUpdate = true; }
  mat.color.convertLinearToSRGB(); mat.metalness = Math.min(mat.metalness, .3); mat.roughness = Math.max(mat.roughness, .55); mat.needsUpdate = true;
  return mat;
}
// a packed model's normalised integer attributes (meshopt's FILTER packs normals as int8 and may pack UVs as int16) as plain floats: three
// r128's applyMatrix4, which compact() and mergeSiblings() use, writes packed normals back as zeros (NaN light: black blocks through the bloom),
// and the merge copies raw arrays
function floatAttributes(geo) {
  for (const k of Object.keys(geo.attributes)) {
    const a = geo.attributes[k]; if (!a.normalized && !(a.array instanceof Int8Array || a.array instanceof Int16Array || a.array instanceof Uint8Array || a.array instanceof Uint16Array)) continue;
    const arr = a.array, div = !a.normalized ? 1 : arr instanceof Int8Array ? 127 : arr instanceof Uint8Array ? 255 : arr instanceof Int16Array ? 32767 : arr instanceof Uint16Array ? 65535 : 1;
    const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = Math.max(-1, arr[(a.isInterleavedBufferAttribute ? i * a.data.stride + a.offset : i * a.itemSize) + c] / div);
    geo.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
  }
  return geo;
}
function farTrain(parent) {
  const T = { g: new THREE.Group(), state: 'wait', wait: 8, dir: 1, len: 0, puffs: null, chim: null };
  T.g.visible = false; parent.add(T.g);
  const y = fcHeight(0, FC.track) + .3, K = [2.6, 2.5, 3.3];   // the kit's toys made long and low enough to read as a real goods train
  ModelFiles.when(parent).then(() => ModelFiles.parse('kenney-train', window.KENNEY_MODELS && window.KENNEY_MODELS['kenney-train'])).then((gl) => {
    const lib = {}; for (const c of gl.scene.children) lib[c.name] = c;
    const consist = new THREE.Group(); let at = 0;
    for (const name of ['train-locomotive-b', ...FAR_TRAIN.wagons]) {
      const src = lib[name]; if (!src) continue;
      const m = src.clone(true), b = new THREE.Box3().setFromObject(src), l = (b.max.z - b.min.z) * K[2];
      m.scale.set(K[0], K[1], K[2]); m.rotation.y = Math.PI / 2; m.position.x = at - l / 2;   // nose to the east (+x), each one coupled behind the last
      consist.add(m); at -= l + .35;
      m.traverse((o) => { if (o.isMesh) { kenneyLook(o.material); o.geometry = floatAttributes(o.geometry.clone()); } });
    }
    T.len = -at;
    const meshes = compact(consist); for (const o of meshes) { o.castShadow = false; o.receiveShadow = true; }
    T.g.add(consist); consist.position.y = y;
    T.chim = new THREE.Vector3(-2, y + 1.66 * K[1] + .1, 0);   // the chimney, near the engine's front (the train's frame: its nose at x 0)
  }).catch((e) => console.warn('far country: the goods train did not load', e));
  const puffTex = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(236,236,242,.7)'); gr.addColorStop(1, 'rgba(220,220,230,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }, { keep: true, smooth: true });
  T.puffs = fwParticles(parent, 90, puffTex, 3.2, .9);
  let puffT = 0;
  const tint = new THREE.Color();
  life.push((t, dt) => {
    if (zone !== 'lobby' || !T.len) return;
    if (T.state === 'wait') {
      if ((T.wait -= dt) > 0) return;
      T.state = 'run'; T.dir = Math.random() < .5 ? 1 : -1; T.x = -T.dir * (FC.x[1] + 20); T.g.rotation.y = T.dir > 0 ? 0 : Math.PI; T.g.visible = true;
    }
    T.x += T.dir * FAR_TRAIN.speed * dt;
    T.g.position.set(T.x, 0, FC.track);
    if (REDUCED_MOTION) T.puffs.step(dt);
    else {
      if ((puffT -= dt) <= 0) { puffT = .16 + Math.random() * .08; T.puffs.emit(T.x + T.dir * T.chim.x, T.chim.y, FC.track + (Math.random() - .5) * .2, -T.dir * FAR_TRAIN.speed * .35, 1.6 + Math.random() * .8, (Math.random() - .5) * .4, 2.6 + Math.random(), 1.1 + Math.random() * .6, 0); }
      tint.copy(scene.fog.color).lerp(tmp0.set(0xffffff), .55); T.puffs.material.color.copy(tint);
      T.puffs.step(dt);
    }
    const tail = T.x - T.dir * T.len;
    if (T.dir > 0 ? tail > FC.x[1] + 10 : tail < FC.x[0] - 10) { T.state = 'wait'; T.wait = FAR_TRAIN.gap[0] + Math.random() * (FAR_TRAIN.gap[1] - FAR_TRAIN.gap[0]); T.g.visible = false; }
  });
  window.farTrainState = T;
  return T;
}
const tmp0 = new THREE.Color();
// ---- the sky plane: every minute or so a little pastel prop plane flies over the lobby trailing a TOKENFALL banner, its propeller a blur,
// and its shadow sweeps across the ground (from the player's camera the sky is mostly out of view, the shadow is how you notice it).
// Built from simple shapes, one mesh per paint (compact), hidden between passes and outside the lobby ----
function skyPlane() {
  const P = { g: new THREE.Group(), t: 14, run: false, from: new THREE.Vector3(), to: new THREE.Vector3(), dur: 1, k: 0 };
  P.g.visible = false; P.g.userData.dyn = true; scene.add(P.g);
  const body = new THREE.Group(); P.g.add(body);
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55 }, o));
  const coral = mat(PAL.coral), cream = mat(PAL.cream), plum = mat(PAL.plum, { roughness: .7 }), sky = mat(PAL.sky, { roughness: .2 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); body.add(k); return k; };
  // nose along +x: a rounded fuselage, a high wing with struts, a tailplane and fin, wheels, a cockpit window
  add(new THREE.CylinderGeometry(.55, .5, 3.2, 16), coral, 0, 0, 0, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(.55, 16, 12), coral, 1.6, 0, 0);
  add(new THREE.ConeGeometry(.5, 1.6, 14), coral, -2.6, .12, 0, 0, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(1.5, .14, 9.5), cream, .3, .62, 0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.08, 1, .08), plum, .3, .1, s * 2.4, s * .5, 0, 0);
  add(new THREE.BoxGeometry(.8, .1, 3.2), cream, -3.1, .2, 0); add(new THREE.BoxGeometry(.9, 1.1, .1), cream, -3.2, .7, 0, 0, 0, -.2);
  add(new THREE.BoxGeometry(.7, .45, 1.02), sky, .9, .45, 0);
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.06, .7, .06), plum, .6, -.6, s * .6, s * .4); add(new THREE.CylinderGeometry(.2, .2, .12, 16), plum, .6, -.95, s * .78, Math.PI / 2); }
  add(new THREE.CylinderGeometry(.18, .18, .25, 16), plum, 2.15, 0, 0, 0, 0, Math.PI / 2);
  compact(body);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(.08, 2, .18), plum); prop.position.set(2.3, 0, 0); P.g.add(prop);
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide })); blur.rotation.y = Math.PI / 2; blur.position.set(2.32, 0, 0); P.g.add(blur);
  // the banner on its towline
  const bannerTex = canvasTex(512, 96, (c) => {
    c.fillStyle = PAL.cream; c.fillRect(0, 0, 512, 96); c.strokeStyle = PAL.coral; c.lineWidth = 8; c.strokeRect(4, 4, 504, 88);
    c.fillStyle = PAL.plum; c.font = '700 58px "Baloo 2", "Poppins", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TOKENFALL  \u2726', 256, 52);
  }, { keep: true, smooth: true });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9, 12, 1), new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: .9 }));
  banner.position.set(-12, -.6, 0); P.g.add(banner);
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3.4, 0, 0), new THREE.Vector3(-7, -.6, 0)]), new THREE.LineBasicMaterial({ color: 0x5a4256 })); P.g.add(rope);
  const bp = banner.geometry.attributes.position, b0 = Float32Array.from(bp.array);
  // its shadow: a soft plum smudge on the ground under the sun
  // drawn as the contact shadows are (grounding.js): white with a plum smudge, multiplied onto whatever is under it (a normal see-through
  // layer writes alpha into the frame, which the post pass reads as something else)
  const shTex = canvasTex(128, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 64); const gr = c.createRadialGradient(64, 32, 2, 64, 32, 31); gr.addColorStop(0, '#9a88a0'); gr.addColorStop(.55, '#c9bccb'); gr.addColorStop(1, '#ffffff'); c.save(); c.translate(64, 32); c.scale(2, 1); c.translate(-64, -32); c.fillStyle = gr; c.fillRect(0, 0, 128, 64); c.restore(); }, { keep: true, smooth: true });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  shadow.scale.set(11, 1, 8); shadow.visible = false; shadow.renderOrder = 3; shadow.userData.dyn = true; scene.add(shadow);
  const sunD = new THREE.Vector3(), q = new THREE.Vector3();
  life.push((t, dt) => {
    if (zone !== 'lobby') { P.g.visible = shadow.visible = false; return; }
    if (!P.run) {
      if ((P.t -= dt) > 0) return;
      if (demo && P.flypast()) return;
      // a pass: in from one side of the island, out the other, 24-30 m up, on a heading of its own
      const a = Math.random() * Math.PI * 2, off = (Math.random() - .5) * 50, y = 24 + Math.random() * 6, dx = Math.cos(a), dz = Math.sin(a);
      P.from.set(-dx * 190 - dz * off, y, -dz * 190 + dx * off); P.to.set(dx * 190 - dz * off, y + 3, dz * 190 + dx * off);
      P.dur = 380 / 21; P.k = 0; P.run = true; P.g.visible = true; P.g.rotation.set(0, Math.atan2(-dz, dx), 0);
    }
    P.k += dt / P.dur;
    const TF = window.TokenFall;
    if (P.watch === 1 && P.k > .18 && TF && !TF.locked && !TF.cameraHeld) {   // the flypast: look up from beside the hero as it comes in
      const e = P.eye; TF.cameraTo(new THREE.Vector3(e.x, e.y + 2.2, e.z + 5.5), new THREE.Vector3(e.x, 14.5, e.z - 38), 1400, 54); P.watch = 2;
    }
    if (P.watch === 2 && P.k > .8 && TF) { TF.cameraRestore(1300); P.watch = 0; }
    if (P.k >= 1) { P.run = false; P.watch = 0; P.t = demo ? 20 : 50 + Math.random() * 25; P.g.visible = shadow.visible = false; return; }
    P.g.position.lerpVectors(P.from, P.to, P.k); P.g.position.y += Math.sin(t * .9) * .4; P.g.rotation.x = Math.sin(t * .7) * .06;   // a gentle bob and rock
    prop.rotation.x = t * 40;
    for (let i = 0; i < bp.count; i++) { const x = b0[i * 3]; bp.setZ(i, Math.sin(t * 6 + x * .9) * .25 * (5 - x) / 10); } bp.needsUpdate = true;   // the banner ripples, more at its tail
    // the shadow: straight down the sun's rays onto the ground
    sunD.copy(SUN_DIR).normalize(); const p = P.g.position, s = p.y / sunD.y; q.set(p.x - sunD.x * s, 0, p.z - sunD.z * s); q.y = (typeof floorAt === 'function' ? Math.max(0, floorAt(q.x, q.z)) : 0) + .14;   // just above the paving (its stones stand proud of 0)
    shadow.visible = Math.abs(q.x) < 60 && Math.abs(q.z) < 60; shadow.position.copy(q); shadow.rotation.y = P.g.rotation.y;
    if (sun.intensity < .35) shadow.visible = false;   // no sun, no shadow
  });
  // a flypast to show it off: the follow camera looks down and never sees the sky, so TokenFall.flypast() (from the console) sends the plane
  // across 38 m in front of the hero and tilts the camera up to watch it go by, then hands the camera back. ?plane on the URL does it 3 s
  // after load and every 20 s or so after that. Normal play is unchanged: the plane passes on its own and only its shadow is seen.
  const demo = new URLSearchParams(location.search).has('plane');
  if (demo) P.t = 3;
  P.flypast = () => {
    if (zone !== 'lobby' || typeof hero === 'undefined' || !hero) return false;
    const x = hero.x, z = hero.y, y = 19;
    P.eye = new THREE.Vector3(x, (typeof floorAt === 'function' ? Math.max(0, floorAt(x, z)) : 0) + 1.35, z);
    P.from.set(x - 130, y, z - 38); P.to.set(x + 130, y + 1, z - 38); P.dur = 260 / 21; P.k = 0; P.run = true; P.g.visible = true; P.g.rotation.set(0, 0, 0);
    P.watch = 1; return true;
  };
  const tf = () => { if (window.TokenFall) window.TokenFall.flypast = P.flypast; else setTimeout(tf, 300); }; tf();
  window.skyPlaneState = P;
  return P;
}


if (typeof module === 'object' && module.exports) module.exports = { FC, fcHeight };
