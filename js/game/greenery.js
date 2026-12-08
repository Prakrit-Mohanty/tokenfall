// TokenFall: the High setting's greenery (Settings → Graphics → High; setup.js DETAIL 2). Where Medium has smooth rounded blobs, High has foliage you
// can read leaf by leaf, in the same shapes and the same colours, so the look of each place stays its own:
//   leaves  every bush and tree canopy becomes a clump of leaf cards: small squares painted with a cluster of leaves (a canvas atlas, below), cut
//           out by their alpha, spread through the blob's own volume. Their normals are bent outward from the clump's centre and kept so on both
//           faces, so the clump lights like the soft rounded shape it replaces (sunlit on top, shaded beneath), not like a pile of flat cards. Each
//           clump takes its colour from the blob it replaces (a vertex tint over the grey-green paint), and sways a little at its tips.
//   grass   the lawns get tufts of blades, dark at the root and sunlit at the tip, leaning in a slow breeze, their normals the ground's (so they
//           shade with the lawn they grow from); thinned with distance from the lobby's middle and never on a path, a road, the plaza or water.
// Everything is made once at boot (main.js, before the static batching) and merged here into a few big meshes per material and place (each a
// draw; the static batching cannot keep the tint and sway attributes, so these stay out of it: userData.dyn).
// Classic script: shares one global scope with the other js/game files; loaded after geometry.js and effects.js (timeU), before the zone builders.
const Greenery = (() => {
  const on = () => typeof DETAIL !== 'undefined' && DETAIL >= 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---- the leaf atlas: 2 x 2 cells of 512 px. Cells 0-2: clusters of leaves in light neutral grey (the clump's tint gives the hue); cell 3: blossoms
  // in their own colours (cards of it keep a white tint). Painted back to front, darker leaves first, each with a lighter tip, a fine dark edge and a
  // pale midrib, like the game's hand-painted props ----
  let atlas = null;
  function paintLeaves(g, ox, oy, S, kind) {
    const cx = ox + S / 2, cy = oy + S / 2, R = S * .44, wob = rnd() * 9;
    const col = (v) => `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`;   // neutral: the clump's tint gives the hue, exactly the blob's
    // a solid body first: overlapping round lobes, so the card is a full cluster (a card of loose leaves reads see-through once cut out)
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2 + rnd() * .4, d = i ? R * (.38 + rnd() * .12) : 0, r = R * (i ? .42 + rnd() * .1 : .55);
      const grd = g.createRadialGradient(cx + Math.cos(a) * d - r * .25, cy + Math.sin(a) * d - r * .3, r * .1, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r);
      grd.addColorStop(0, col(.92)); grd.addColorStop(1, col(.8));
      g.fillStyle = grd; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 0, Math.PI * 2); g.fill();
    }
    // then the leaves over it: thickest round the rim (they make the silhouette leafy), a scatter across the face
    const n = kind === 'small' ? 340 : 240, leaves = [];
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, rim = rnd() < .62, rr = (rim ? .78 + rnd() * .3 : Math.sqrt(rnd()) * .85) * R * (.9 + .1 * Math.sin(a * 5 + wob));
      const len = S * (kind === 'small' ? .05 + rnd() * .03 : kind === 'long' ? .1 + rnd() * .05 : .075 + rnd() * .04);
      leaves.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, len, wid: len * (kind === 'long' ? .3 : .46 + rnd() * .1), ang: a + Math.PI / 2 + (rnd() - .5) * 1.5, v: .8 + .2 * rnd() });
    }
    leaves.sort((p, q) => p.v - q.v);
    for (const L of leaves) {
      g.save(); g.translate(L.x, L.y); g.rotate(L.ang);
      const grd = g.createLinearGradient(0, 0, 0, -L.len); grd.addColorStop(0, col(L.v * .84)); grd.addColorStop(1, col(Math.min(1, L.v * 1.08)));
      g.fillStyle = grd; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L.wid, -L.len * .45, 0, -L.len); g.quadraticCurveTo(-L.wid, -L.len * .45, 0, 0); g.fill();
      g.strokeStyle = 'rgba(16,16,16,.22)'; g.lineWidth = 1.1; g.stroke();
      g.strokeStyle = 'rgba(255,255,236,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -L.len * .12); g.lineTo(0, -L.len * .78); g.stroke();
      g.restore();
    }
  }
  function paintBlossoms(g, ox, oy, S) {
    const cx = ox + S / 2, cy = oy + S / 2, R = S * .44;
    const tones = [['#fff6f8', '#f7c6d6'], ['#ffd7e6', '#f29bbb'], ['#fff3c4', '#f6c94c'], ['#efe6ff', '#c3a8f0']];
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, r = S * (.028 + rnd() * .018), [p, e] = tones[i % tones.length], tw = rnd() * 6;
      for (let k = 0; k < 5; k++) { const t = tw + k / 5 * Math.PI * 2; g.fillStyle = p; g.strokeStyle = e; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x + Math.cos(t) * r * .62, y + Math.sin(t) * r * .62, r * .55, r * .4, t, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.fillStyle = '#f2b23a'; g.beginPath(); g.arc(x, y, r * .3, 0, Math.PI * 2); g.fill();
    }
  }
  function leafAtlas() {
    if (atlas) return atlas;
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d');
    seed = 11; paintLeaves(g, 0, 0, S, 'round'); paintLeaves(g, S, 0, S, 'small'); paintLeaves(g, 0, S, S, 'long'); paintBlossoms(g, S, S, S);
    atlas = new THREE.CanvasTexture(c); atlas.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());   // linear, like every texture in the game (no sRGB output)
    return atlas;
  }

  // ---- materials: the vertex tint, the sway (more at the tips: aSway 0 at the stem, 1 at the outer leaves) and normals kept outward on both faces ----
  const SWAY_V = `
    vec4 gWp = modelMatrix * vec4(transformed, 1.);
    float gPh = gWp.x * .35 + gWp.z * .27;
    transformed += vec3(sin(time * 1.55 + gPh) * .05, sin(time * 2.1 + gPh * 2.) * .018, cos(time * 1.27 + gPh * 1.3) * .04) * aSway * SWAY_AMP;`;
  function swayMaterial(opts, amp) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .92, metalness: 0, vertexColors: true, side: THREE.DoubleSide }, opts));
    m.onBeforeCompile = (sh) => {
      sh.uniforms.time = timeU;
      sh.vertexShader = 'uniform float time;\nattribute float aSway;\n#define SWAY_AMP ' + amp.toFixed(3) + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + SWAY_V);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', ''));   // both faces lit as the outside of the clump
    };
    m.customProgramCacheKey = () => 'greenery-sway-' + amp;
    return m;
  }
  let leafMat = null, leafDepth = null;
  const leafMaterial = () => leafMat || (leafMat = swayMaterial({ map: leafAtlas(), alphaTest: .5 }, 1));
  const leafDepthMaterial = () => leafDepth || (leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafAtlas(), alphaTest: .5, side: THREE.DoubleSide }));

  // ---- batches: geometry gathered per material and per 48 m square (so far places are culled), merged into one mesh each by flush() ----
  const batches = new Map();
  // a tree that sways and turns see-through when it hides the player (props.js tree, collide) keeps its leaves in its own mesh, in its own group's
  // space: local() makes the holder, clump(..., { into }) fills it, meshes(into) gives the meshes to add to the group
  const local = () => ({ leaf: { key: 'leaf', pos: [], nor: [], uv: [], col: [], sway: [], idx: [] }, core: { key: 'core', pos: [], nor: [], uv: [], col: [], sway: [], idx: [] } });
  const batch = (key, cx, cz, into) => {
    if (into) return into[key];
    const k = key + ':' + Math.floor(cx / 48) + ',' + Math.floor(cz / 48);
    if (!batches.has(k)) batches.set(k, { key, pos: [], nor: [], uv: [], col: [], sway: [], idx: [] });
    return batches.get(k);
  };
  // turned(build, A, B): run build() and turn every leaf it batched half a turn about (A/2, B/2), x -> A - x, z -> B - z, as pune.js turns the
  // scene objects of a block it swaps (puneTurned); a leaf crossing into another 48 m square stays in its first batch, which only matters for culling
  function turned(build, A, B) {
    const at = new Map(); for (const [k, b] of batches) at.set(k, b.pos.length);
    try { build(); } finally {
      for (const [k, b] of batches) for (let i = at.get(k) || 0; i < b.pos.length; i += 3) { b.pos[i] = A - b.pos[i]; b.pos[i + 2] = B - b.pos[i + 2]; b.nor[i] = -b.nor[i]; b.nor[i + 2] = -b.nor[i + 2]; }
    }
  }
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpN = new THREE.Vector3(), tmpC = new THREE.Vector3();
  // one leaf card: a square of side s centred at p, facing n; cell: which quarter of the atlas; tint: [r, g, b]; out: the clump's centre and radii
  // the colour a material shows: its colour times the average of its map (the game's leaf materials keep their colour in a small canvas).
  // v: sample one row only, 0 the bottom of the map .. 1 its top (the bushes' maps are gradients, light on top and dark beneath)
  const colCache = new Map();
  function colorOf(mat, v) {
    const key = mat.uuid + (v == null ? '' : ':' + v);
    if (colCache.has(key)) return colCache.get(key);
    const c = mat.color ? mat.color.clone() : new THREE.Color(1, 1, 1), img = mat.map && mat.map.image;
    if (img && img.getContext) {
      const w = img.width, h = img.height, y0 = v == null ? 0 : Math.min(h - 1, Math.max(0, Math.round((1 - v) * (h - 1)))), d = img.getContext('2d').getImageData(0, y0, w, v == null ? h : 1).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      if (n) c.multiply(new THREE.Color(r / n / 255, g / n / 255, b / n / 255));
    }
    colCache.set(key, c); return c;
  }
  // a colour for height t (0 the clump's bottom .. 1 its top): one colour, or { top, mid, under } like a bush's gradient
  const tintAt = (col, t) => {
    if (col.isColor) return col;
    return t < .5 ? col.under.clone().lerp(col.mid, t * 2) : col.mid.clone().lerp(col.top, (t - .5) * 2);
  };
  function card(b, p, n, s, cell, tint, ctr, rad, base, height) {
    tmpA.set(Math.abs(n.y) < .95 ? 0 : 1, Math.abs(n.y) < .95 ? 1 : 0, 0).cross(n).normalize();   // u: across the card
    tmpB.copy(n).cross(tmpA).normalize();                                                         // v: up the card
    const spin = rnd() * Math.PI * 2, cs = Math.cos(spin), sn = Math.sin(spin);
    const u = tmpA.clone().multiplyScalar(cs).addScaledVector(tmpB, sn), v = tmpB.clone().multiplyScalar(cs).addScaledVector(tmpA, -sn);
    const i0 = b.pos.length / 3, cu = (cell % 2) * .5, cv = cell < 2 ? .5 : 0;   // canvas row 0 is the texture's top half (flipY)
    for (const [a, c, uu, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      tmpC.copy(p).addScaledVector(u, a * s / 2).addScaledVector(v, c * s / 2);
      b.pos.push(tmpC.x, tmpC.y, tmpC.z);
      tmpN.set((tmpC.x - ctr.x) / (rad.x * rad.x), (tmpC.y - ctr.y) / (rad.y * rad.y), (tmpC.z - ctr.z) / (rad.z * rad.z)).normalize().multiplyScalar(.85).addScaledVector(n, .15).normalize();
      b.nor.push(tmpN.x, tmpN.y, tmpN.z);
      b.uv.push(cu + uu * .5, cv + vv * .5);
      const th = Math.max(0, Math.min(1, (tmpC.y - (ctr.y - rad.y)) / (2 * rad.y)));
      if (tint.isColor || tint.top) { const c = tintAt(tint, th), k = 1.14 * (tint.isColor ? .86 + .26 * th : 1); b.col.push(Math.min(1.6, c.r * k), Math.min(1.6, c.g * k), Math.min(1.6, c.b * k)); }   // the paint averages .88: a little over 1 keeps the blob's own tone
      else b.col.push(tint[0], tint[1], tint[2]);
      b.sway.push(Math.max(0, Math.min(1, (tmpC.y - base) / height)) * (.55 + .45 * Math.min(1, tmpC.distanceTo(ctr) / Math.max(rad.x, rad.z))));
    }
    b.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  // a clump of leaves filling the ellipsoid centred at (x, y, z) with radii (rx, ry, rz), in colour col (a THREE.Color or hex); blossom: a share of
  // flower cards (0 to 1); base: the height its stem starts at (the sway grows from there)
  // col: a colour (hex or THREE.Color), or { top, mid, under } (a bush's gradient). o.into: a local() holder instead of the shared batches
  function clump(x, y, z, rx, ry, rz, col, o = {}) {
    const t = col && col.top ? col : new THREE.Color(col), c = t.isColor ? t : t.mid;
    const b = batch('leaf', x, z, o.into), ctr = new THREE.Vector3(x, y, z), rad = new THREE.Vector3(rx, ry, rz);
    const vol = rx * ry * rz, n = Math.max(12, Math.min(96, Math.round((o.density || 1) * 40 * Math.pow(vol, .6)))), s0 = (rx + ry + rz) / 3;
    const base = o.base != null ? o.base : y - ry, height = Math.max(.3, y + ry - base);
    const p = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      // a point in the ellipsoid, most of them near its skin (a full silhouette with a little depth)
      nn.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (nn.lengthSq() < 1e-4) nn.set(0, 1, 0); nn.normalize();
      const r = .5 + .5 * Math.pow(rnd(), .6);
      p.set(x + nn.x * rx * r * .82, y + nn.y * ry * r * .82, z + nn.z * rz * r * .82);
      if (p.y < (o.floor != null ? o.floor : -1e9)) p.y = o.floor;
      // the card faces mostly outward, a little at random
      const face = nn.clone().multiplyScalar(.7).add(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.9)).normalize();
      const flower = o.blossom && rnd() < o.blossom;
      card(b, p, face, s0 * (flower ? .6 : 1 + rnd() * .45) * (o.cardScale || 1), flower ? 3 : o.cell != null ? o.cell : Math.floor(rnd() * 3), flower ? (o.bloom || [1.02, 1.02, 1.02]) : t, ctr, rad, base, height);
    }
    if (o.core !== false) core(x, y, z, rx * .72, ry * .72, rz * .72, c, o.into);
  }
  // the clump's heart: a plain low sphere in a shaded tone of its colour, inside the cards
  let coreGeo = null, coreMat = null;
  function core(x, y, z, rx, ry, rz, c, into) {
    if (!coreGeo) { coreGeo = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(); coreMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }); }
    const b = batch('core', x, z, into), P = coreGeo.attributes.position, N = coreGeo.attributes.normal, i0 = b.pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      b.pos.push(x + P.getX(i) * rx, y + P.getY(i) * ry, z + P.getZ(i) * rz); b.nor.push(N.getX(i), N.getY(i), N.getZ(i)); b.uv.push(0, 0);
      b.col.push(c.r * .8, c.g * .84, c.b * .8); b.sway.push(0); b.idx.push(i0 + i);
    }
  }

  // ---- grass: tufts of three bent blades; one instanced mesh per 48 m square, the tufts' colour from the lawn's own ----
  let grassMat = null;
  const grassNear = { value: new THREE.Vector3(0, 0, 22) }, grassMeshes = [];   // High's grass.glb patches: where the camera looks and how far round it they grow; their 10 m cells
  const GRASS_R = 22;
  anim.push(() => {   // each frame: the patches' centre follows the camera's target, and a cell wholly out of reach is not drawn at all
    if (!grassMeshes.length || typeof camTarget === 'undefined') return;
    grassNear.value.set(camTarget.x, camTarget.z, GRASS_R);
    for (const m of grassMeshes) { const c = m.geometry.boundingSphere; m.visible = Math.hypot(c.center.x - camTarget.x, c.center.z - camTarget.z) < GRASS_R + c.radius; }
  });
  function grassMaterial() {
    if (grassMat) return grassMat;
    const cards = !!window.GRASS_GEO;   // grass.glb's own blades (tools/grass-pack.mjs)
    grassMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
    grassMat.onBeforeCompile = (sh) => {
      sh.uniforms.time = timeU; Object.assign(sh.uniforms, GRASS_U); sh.uniforms.uNear = grassNear;
      sh.vertexShader = `uniform float time; uniform vec3 uA, uB, uShade, uBox, uNear; uniform sampler2D uEdge; varying vec3 vLawn;
        float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gv(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1., 0.)), f.x), mix(gh(i + vec2(0., 1.)), gh(i + vec2(1., 1.)), f.x), f.y); }
      ` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 gWp = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float gH = position.y / ${cards ? '.21' : '.34'}, gPh = gWp.x * .21 + gWp.z * .17;
        float gGust = sin(time * .7 + gWp.x * .045 - gWp.z * .03) * .5 + .5;   // slow waves of breeze across the lawn
        transformed.xz += vec2(sin(time * 1.9 + gPh), cos(time * 1.5 + gPh * 1.4)) * gH * gH * (.035 + .05 * gGust);
        // the lawn's colour where this tuft grows (geometry.js grassSurface: the same patches, light and shade, edge colour)
        vec2 gp = gWp.xz; float ge = texture2D(uEdge, (gp - uBox.xy) / uBox.z).r;
        float tone = smoothstep(.3, .7, gv(gp * .11 + 3.) * .7 + gv(gp * .23 + 9.) * .3);
        float val = 1. + (gv(gp * .085 + 21.) * .6 + gv(gp * .19 + 5.) * .4 - .5) * .24;
        vLawn = mix(mix(uA, uB, tone), uShade, ge * .62) * val;${cards ? `
        // the patches grow only round the camera (uNear: its target, the radius), lying down into the lawn over their last few metres, and never
        // reach onto a path or under a wall: a blade whose own spot is at the lawn's edge (the shade map's 1) folds flat
        float gk = 1. - smoothstep(uNear.z - 6., uNear.z, distance(gWp.xz, uNear.xy));
        vec4 gVp = modelMatrix * instanceMatrix * vec4(position, 1.);
        float gv0 = texture2D(uEdge, (gVp.xz - uBox.xy) / uBox.z).r;
        transformed.y *= gk * (1. - smoothstep(.8, .96, gv0));` : ''}`);
      sh.fragmentShader = 'varying vec3 vLawn;\n' + sh.fragmentShader
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', ''))
        .replace('#include <color_fragment>', cards ? '#include <color_fragment>\n diffuseColor.rgb = vLawn * vColor * vec3(.9, 1.06, .74);'   // the patch's blades: dark at the root, the lawn's own colour and sunnier at the tip
          : '#include <color_fragment>\n diffuseColor.rgb = vLawn * vColor * vec3(1.02, 1.05, .96);');   // the root a shade of the lawn, the tip a little sunnier
    };
    grassMat.customProgramCacheKey = () => 'greenery-grass' + (cards ? '-cards' : '');
    return grassMat;
  }
  let tuftGeo = null;
  // a patch of grass.glb's own blades (about .9 x 1 m, 2,300 triangles once simplified: tools/grass-pack.mjs), normals straight up (the lawn's), so
  // it shades with the lawn it grows from; each vertex darker at the root, and each blade a little lighter or darker than the next
  function patchGeometry() {
    const dec = (b, T) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
    const pos = dec(window.GRASS_GEO.pos, Float32Array), idx = dec(window.GRASS_GEO.idx, Uint16Array), n = pos.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], v = Math.sin(Math.floor(x * 40) * 12.9898 + Math.floor(z * 40) * 78.233) * 43758.5453, w = .9 + (v - Math.floor(v)) * .22;
      const c = (.32 + .58 * Math.pow(Math.min(1, y / .2), .8)) * w; nor[i * 3 + 1] = 1; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }
  function tuftGeometry() {   // three blades, each a bent, tapering strip of 2 segments; normals straight up (the lawn's)
    if (tuftGeo) return tuftGeo;
    if (window.GRASS_GEO) return (tuftGeo = patchGeometry());
    const pos = [], nor = [], col = [], idx = []; seed = 3;
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + rnd() * .8, h = .2 + rnd() * .14, w = .022 + rnd() * .01, lean = .06 + rnd() * .08, ca = Math.cos(a), sa = Math.sin(a), ox = Math.cos(a + 1.7) * .04, oz = Math.sin(a + 1.7) * .04;
      const i0 = pos.length / 3;
      for (let j = 0; j <= 2; j++) {
        const t = j / 2, ww = w * (1 - t * .92), bend = lean * t * t, y = h * t;
        for (const sd of [-1, 1]) { pos.push(ox + ca * bend - sa * ww * sd, y, oz + sa * bend + ca * ww * sd); nor.push(0, 1, 0); const v = .56 + .62 * t; col.push(v, v, v); }
      }
      for (let j = 0; j < 2; j++) { const q = i0 + j * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    }
    tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tuftGeo.setIndex(idx);
    return tuftGeo;
  }
  const grassCells = new Map();
  // a tuft at (x, y, z), scaled by s; its colour is the lawn's under it (the grass material reads the lawn's own patches and mood)
  function tuft(x, y, z, col, s = 1) {
    const k = Math.floor(x / 48) + ',' + Math.floor(z / 48);
    if (!grassCells.has(k)) grassCells.set(k, []);
    grassCells.get(k).push([x, y, z, s, rnd() * Math.PI * 2]);
  }

  // ---- make the meshes ----
  function meshOf(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(b.sway, 1)); g.setIndex(b.idx); g.computeBoundingSphere();
    const leafy = b.key === 'leaf', m = new THREE.Mesh(g, leafy ? leafMaterial() : coreMat); if (leafy) m.customDepthMaterial = leafDepthMaterial();
    m.castShadow = m.receiveShadow = true; m.userData.dyn = true;
    return m;
  }
  const meshes = (into) => [into.core, into.leaf].filter((b) => b.idx.length).map(meshOf);
  // a static tree's leaves, built in its group's own space and baked into the shared batches at flush(), where the group finally stands (the
  // office grounds lower their trees after making them: tree(...).position.y = GROUND)
  const deferred = [];
  const defer = (group, into) => deferred.push([group, into]);
  const P3 = new THREE.Vector3(), N3 = new THREE.Vector3(), NM = new THREE.Matrix3();
  function bake(group, into) {
    group.updateMatrixWorld(true); const M = group.matrixWorld; NM.getNormalMatrix(M);
    for (const src of [into.leaf, into.core]) {
      if (!src.idx.length) continue;
      P3.set(src.pos[0], src.pos[1], src.pos[2]).applyMatrix4(M);
      const b = batch(src.key, P3.x, P3.z), i0 = b.pos.length / 3;
      for (let i = 0; i < src.pos.length; i += 3) {
        P3.set(src.pos[i], src.pos[i + 1], src.pos[i + 2]).applyMatrix4(M); b.pos.push(P3.x, P3.y, P3.z);
        N3.set(src.nor[i], src.nor[i + 1], src.nor[i + 2]).applyMatrix3(NM).normalize(); b.nor.push(N3.x, N3.y, N3.z);
      }
      for (const v of src.uv) b.uv.push(v); for (const v of src.col) b.col.push(v); for (const v of src.sway) b.sway.push(v); for (const k of src.idx) b.idx.push(i0 + k);
    }
  }
  function flush() {
    for (const [g, into] of deferred) if (g.parent) bake(g, into);
    deferred.length = 0;
    for (const b of batches.values()) if (b.idx.length) scene.add(meshOf(b));
    batches.clear();
    const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    // a patch is far bigger than a tuft: about one tuft in four becomes a patch (picked by its spot, no layout random taken), about 2 a square
    // metre, overlapping so the lawn is covered; half of them along the narrow strips beside paths (the short tufts), so no strip goes bare; cells of 10 m, so the camera's frustum leaves most of the lawn undrawn
    if (window.GRASS_GEO) { const cells = new Map(), h = (x, z) => { const v = Math.sin(x * 91.7 + z * 47.3) * 43758.5453; return v - Math.floor(v); };
      for (const list of grassCells.values()) for (const t of list) { if (h(t[0], t[2]) > (t[3] < .8 ? .5 : .24)) { rnd(); continue; }   // the height draw a tuft takes below (greenery's own stream), taken all the same so each patch keeps its tuft's height
        const k = Math.floor(t[0] / 10) + ',' + Math.floor(t[2] / 10); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
      grassCells.clear(); for (const [k, v] of cells) grassCells.set(k, v); }
    for (const list of grassCells.values()) {
      // three r128 culls an instanced mesh by its one tuft's bounds: each square gets the tuft's attributes under a sphere round all its tufts
      const base = tuftGeometry(), g = new THREE.BufferGeometry(), box = new THREE.Box3();
      for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index);
      for (const [x, y, z] of list) box.expandByPoint(P.set(x, y, z));
      box.expandByScalar(.6); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingBox = box;
      const im = new THREE.InstancedMesh(g, grassMaterial(), list.length);
      list.forEach(([x, y, z, s, a], i) => { Qn.setFromAxisAngle(up, a); const hs = window.GRASS_GEO ? Math.min(s, 1) * .9 : s, vs = window.GRASS_GEO ? 1.55 : 1; M.compose(P.set(x, y, z), Qn, S.set(hs, s * vs * (.8 + rnd() * .5), hs)); im.setMatrixAt(i, M); });   // a patch never wider than itself (it would reach onto the path)
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = true; im.userData.dyn = true; scene.add(im); if (window.GRASS_GEO) grassMeshes.push(im);
    }
    grassCells.clear();
  }
  // ---- potted plants and window boxes. Each place grows its own: the lobby village terracotta pots with cottage flowers and lavender, Pune's
  // streets glazed pots with snake plants, ferns and marigolds, the offices white and charcoal planters with ferns and tall leafy plants; which pot
  // and which plant, from the spot itself (no layout random taken) ----
  const hashOf = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
  const BLOOM = { rose: [1.08, .74, .84], butter: [1.08, 1.02, .62], white: [1.05, 1.05, 1.05], lilac: [.92, .82, 1.1], marigold: [1.1, .72, .36] };
  function placeOf(x, z) {
    if (Math.abs(x) < 90 && Math.abs(z) < 90) return { pots: ['terracotta', 'terracotta', 'cream'], plants: ['flower:rose', 'lavender', 'flower:butter', 'shrub', 'flower:white'], box: ['rose', 'butter', 'white', 'lilac'] };
    if (x > 230 && x < 470 && z > -90 && z < 100) return { pots: ['glazed', 'glazed', 'cream'], plants: ['tall', 'fern', 'flower:marigold', 'tall', 'shrub'], box: ['marigold', 'rose', 'marigold', 'butter'] };
    return { pots: ['white', 'white', 'charcoal'], plants: ['fern', 'tall', 'shrub', 'tall', 'flower:white'], box: ['white', 'lilac', 'rose'] };
  }
  // a plant growing from height y (its pot's soil) at (x, z), scale s
  function grow(kind, x, y, z, s, into) {
    const [k, bloom] = kind.split(':'), A = colorOf(MAT.leafA), B = colorOf(MAT.leafB), C = colorOf(MAT.leafC);
    if (k === 'tall') { for (let i = 0; i < 3; i++) clump(x, y + (.24 + i * .3) * s, z, (.19 - i * .03) * s, .22 * s, (.19 - i * .03) * s, B, { into, cell: 2, base: y, density: 1.4, core: i === 0 }); return; }   // snake plant, dracaena: long blades, upright
    if (k === 'fern') { clump(x, y + .17 * s, z, .44 * s, .22 * s, .44 * s, C, { into, cell: 2, base: y, density: 1.5 }); return; }
    if (k === 'lavender') { clump(x, y + .25 * s, z, .3 * s, .28 * s, .3 * s, colorOf(MAT.leafLav), { into, base: y, blossom: .3, bloom: BLOOM.lilac }); return; }
    if (k === 'flower') { clump(x, y + .23 * s, z, .31 * s, .25 * s, .31 * s, A, { into, base: y, blossom: .45, bloom: BLOOM[bloom] || BLOOM.white }); return; }
    clump(x, y + .26 * s, z, .33 * s, .29 * s, .33 * s, A, { into, base: y });
  }
  // the pots: turned profiles (radius, height at s = 1), each style its own glaze
  const POTS = {
    terracotta: [0xc46d48, [[0, 0], [.24, 0], [.29, .46], [.35, .48], [.35, .58], [.29, .58]]],
    cream: [0xe6dccb, [[0, 0], [.22, 0], [.3, .2], [.32, .46], [.29, .56], [.31, .6], [.27, .6]]],
    glazed: [0x3a8784, [[0, 0], [.2, 0], [.31, .14], [.34, .34], [.28, .52], [.31, .58], [.27, .58]]],
    white: [0xf1eee7, [[0, 0], [.24, 0], [.3, .55], [.32, .58], [.28, .58]]],
    charcoal: [0x3b3e42, [[0, 0], [.27, 0], [.3, .56], [.32, .6], [.28, .6]]],
  };
  const potMats = {}, potGeos = {}, soilMat = () => potMats.soil || (potMats.soil = new THREE.MeshStandardMaterial({ color: 0x4a3628, roughness: 1, metalness: 0 }));
  function potMesh(style, x, y, z, s, parent) {
    const [col, prof] = POTS[style];
    const geo = potGeos[style] || (potGeos[style] = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 28));
    const mat = potMats[style] || (potMats[style] = new THREE.MeshStandardMaterial({ color: col, roughness: style === 'glazed' ? .35 : .85, metalness: 0 }));
    const top = prof[prof.length - 1][1], rim = prof[prof.length - 1][0];
    const m = new THREE.Mesh(geo, mat); m.scale.setScalar(s); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || scene).add(m);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(rim * .98, 20), soilMat()); soil.rotation.x = -Math.PI / 2; soil.scale.setScalar(s); soil.position.set(x, y + (top - .05) * s, z); soil.receiveShadow = true; (parent || scene).add(soil);
    return (top - .05) * s;
  }
  // a pot and its plant at (x, z) on the ground (pot() in props.js on High)
  function pottedPlant(x, z, s = 1) {
    const P = placeOf(x, z), style = P.pots[Math.floor(hashOf(x, z) * P.pots.length)], kind = P.plants[Math.floor(hashOf(z + 3.1, x) * P.plants.length)];
    const top = potMesh(style, x, 0, z, s);
    grow(kind, x, top, z, s * 1.05);
  }
  // a plant in a given pot (the offices' planters keep their own pot): kind chosen for the place unless given
  function plantIn(x, y, z, s, kind, into) { const P = placeOf(x, z); grow(kind || P.plants[Math.floor(hashOf(z + 3.1, x) * P.plants.length)], x, y, z, s, into); }
  // a window box's row of flowers: one long clump along it, in the place's own blossom colours
  function boxFlowers(x, y, z, w, into) {
    const P = placeOf(x, z), tone = P.box[Math.floor(hashOf(x * .7, z) * P.box.length)];
    clump(x, y + .2, z, w / 2 * .92, .17, .15, colorOf(MAT.leafA), { into, base: y, blossom: .4, bloom: BLOOM[tone], density: 1.3 });
  }
  return { on, turned, clump, tuft, flush, local, meshes, defer, colorOf, leafAtlas, leafMaterial, pottedPlant, plantIn, boxFlowers, potMesh };
})();
