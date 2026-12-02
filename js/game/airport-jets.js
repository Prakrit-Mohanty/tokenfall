// TokenFall: fighter jets over the airport, seen from the lounge chairs at the glass. An air-show team of three (the Su-34 between two
// MiG-35s, stacked) sweeps past painting the Indian tricolour in saffron, white and green smoke and pulls up as it leaves, and between their passes the concept jet
// comes through alone, lower, with a slow roll in front of the windows. A show every 10 to 15 s; sitting down in a lounge chair cues the
// next one a couple of seconds later, so you never wait long.
// The models are Sketchfab downloads packed by tools/jets-pack.mjs into assets/models/airport-jets.glb (README credits), fetched the first
// time you walk into the airport. Classic script: shares one global scope with the other js/game files; buildApron calls apJets.
function apJets(X, Z, dynRoot) {
  const J = { jets: {}, show: null, wait: 6, ready: false };
  const root = new THREE.Group(); root.userData.dyn = true; dynRoot.add(root);
  window.__apron = window.__apron || {}; window.__apron.jets = J;

  // ---- the models: baked and settled like the airport kit (nose along +x, centred, on y = 0), scaled to the real aircraft ----
  const LEN = { su34: 23, mig35: 17.3, concept: 16 };
  // the engines' nozzles, as (back from the centre, up, out) in fractions of the length: where the afterburner glows and the smoke comes out
  const NOZ = { su34: [.5, .1, [-.055, .055]], mig35: [.5, .1, [-.05, .05]], concept: [.5, .1, [0]] };
  const look = (mt) => {   // as carriage.js look(): the texture as painted, the colour back to the scene's space, no mirror metal, no haze
    const m = mt.clone(); m.fog = false;
    if (m.color) m.color.convertLinearToSRGB();
    if (m.metalness !== undefined) m.metalness = Math.min(m.metalness, .3);
    if (m.transparent) { m.transparent = false; m.opacity = 1; m.depthWrite = true; if (/glass/i.test(m.name)) { m.color.setRGB(.16, .19, .24); m.roughness = .15; } }   // the canopy: dark glass, opaque (see-through layers trip the post pass)
    return m;
  };
  const flame = new THREE.MeshBasicMaterial({ color: 0xffb060, fog: false }), flameCore = new THREE.MeshBasicMaterial({ color: 0xfff1c8, fog: false });
  const flameGeo = new THREE.ConeGeometry(.42, 2.4, 12, 1, true).rotateZ(Math.PI / 2).translate(-1.2, 0, 0), coreGeo = new THREE.ConeGeometry(.22, 1.3, 10, 1, true).rotateZ(Math.PI / 2).translate(-.65, 0, 0);
  // meshopt's FILTER packing leaves normals and uvs as normalised integers, which this three.js (r128) neither unpacks in getX nor keeps
  // through applyMatrix4 (the normals come out zero: NaN light, black blocks): back to plain floats before the model is baked and merged
  function floatAttributes(root) {
    root.traverse((o) => {
      if (!o.isMesh) return; const g = o.geometry;
      for (const k of Object.keys(g.attributes)) {
        const at = g.attributes[k], src = at.isInterleavedBufferAttribute ? at.data.array : at.array;   // the packed ones come interleaved (padded to 4 bytes)
        if (src instanceof Float32Array && !at.isInterleavedBufferAttribute) continue;
        const max = !at.normalized ? 1 : src instanceof Int8Array ? 127 : src instanceof Uint8Array ? 255 : src instanceof Int16Array ? 32767 : src instanceof Uint16Array ? 65535 : 1;
        const n = at.itemSize, out = new Float32Array(at.count * n), get = ['getX', 'getY', 'getZ', 'getW'];
        for (let i = 0; i < at.count; i++) for (let c = 0; c < n; c++) { const v = at[get[c]](i); out[i * n + c] = at.normalized ? Math.max(-1, v / max) : v; }
        g.setAttribute(k, new THREE.BufferAttribute(out, at.itemSize));
      }
    });
  }
  function jet(name, gl) {
    const node = gl.scene.getObjectByName(name); if (!node) return null;
    const m = apMerge(apSettle(apBake(node), true)), s = LEN[name] / apLong(m);
    m.scale.setScalar(s); m.traverse((o) => { if (o.isMesh) { o.material = look(o.material); o.castShadow = false; o.receiveShadow = false; } });
    const g = new THREE.Group(); g.rotation.order = 'YZX'; g.visible = false; g.add(m); root.add(g);
    const L = LEN[name], h = m.userData.size.y * s, [back, up, outs] = NOZ[name], noz = [], fl = [];
    for (const o of outs) {
      const p = new THREE.Vector3(-back * L, up * L + h * .1, o * L); noz.push(p);
      const f = new THREE.Mesh(flameGeo, flame); f.position.copy(p); g.add(f); const c = new THREE.Mesh(coreGeo, flameCore); c.position.copy(p); g.add(c); fl.push(f, c);
    }
    return { g, noz, fl, L };
  }
  function load() {
    if (J.loading) return; J.loading = true;
    apWhenAssets(() => ModelFiles.parse('airport-jets').then((gl) => {
      floatAttributes(gl.scene); gl.scene.updateMatrixWorld(true);
      for (const n of ['su34', 'mig35', 'concept']) { const k = jet(n, gl); if (k) J.jets[n] = k; }
      // a second MiG for the V: the same geometry and materials, its own group
      if (J.jets.mig35) { const a = J.jets.mig35, g = a.g.clone(true); root.add(g); const fl = []; g.traverse((o) => { if (o.isMesh && (o.material === flame || o.material === flameCore)) fl.push(o); }); J.jets.mig35b = { g, noz: a.noz, fl, L: a.L }; }
      J.ready = !!(J.jets.su34 && J.jets.mig35 && J.jets.concept);
    }).catch((e) => console.warn('airport jets did not load', e)));
  }
  TF.on('enter', (prev, z) => { if (apZone(z)) load(); });

  // ---- smoke: a real trail. Each puff leaves the nozzle with some of the jet's speed and is slowed by drag until it drifts with the
  // breeze (east, like the clouds); the jet's wake pushes it down for a moment, then it rises a little as it cools; eddies (a smooth
  // noise field, stronger as the trail ages) curl it; it spreads like diffusion (radius ~ sqrt(age)) and thins away at the end of its life.
  // Puffs are laid down every half metre along the nozzle's path, including between frames, so the trail is one unbroken, sharp-edged
  // ribbon at the jet that billows out behind it. Opaque puffs, one instanced mesh per colour (a see-through trail would trip the post pass).
  const PUFFS = 720, SPACING = .5, WIND = new THREE.Vector3(2.4, 0, .4), DRAG = 1.3, puffGeo = new THREE.IcosahedronGeometry(1, 1), smoke = {};
  for (const [k, c, e] of [['saffron', 0xff9a3c, 0x6a3a10], ['white', 0xffffff, 0xe6e6e2], ['green', 0x2f9e48, 0x0f3a18]]) {
    const im = new THREE.InstancedMesh(puffGeo, new THREE.MeshLambertMaterial({ color: c, emissive: e, fog: false }), PUFFS);
    im.setColorAt(0, new THREE.Color(1, 1, 1));   // makes the per-puff tint buffer, sized by the count, so before the count drops to 0
    im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; root.add(im);
    smoke[k] = { im, p: Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 9, life: 1, r0: .4, sd: 0, tint: 1 })), next: 0 };
  }
  const puffM = new THREE.Matrix4(), puffQ = new THREE.Quaternion(), puffS = new THREE.Vector3(), puffP = new THREE.Vector3(), tintC = new THREE.Color();
  // puffs along the nozzle's path from `from` to `to` this frame; `vel` the jet's velocity. The ones laid down earlier in the frame start older
  function emitAlong(k, from, to, vel, dt) {
    const S = smoke[k], d = from.distanceTo(to), n = Math.min(40, Math.max(1, Math.ceil(d / SPACING)));
    for (let i = 1; i <= n; i++) {
      const f = i / n, p = S.p[S.next]; S.next = (S.next + 1) % PUFFS;
      p.x = from.x + (to.x - from.x) * f; p.y = from.y + (to.y - from.y) * f; p.z = from.z + (to.z - from.z) * f;
      const j = () => (Math.random() - .5) * 1.6;
      p.vx = vel.x * .28 + j(); p.vy = vel.y * .28 + j(); p.vz = vel.z * .28 + j();   // the exhaust carries some of the jet's speed, a little scatter
      p.age = (1 - f) * dt; p.life = 5 + Math.random() * 1.2; p.r0 = .38 + Math.random() * .12; p.sd = Math.random() * 100; p.tint = .9 + Math.random() * .12;
    }
  }
  let smokeT = 0;
  function smokeStep(dt) {
    smokeT += dt; const kd = 1 - Math.exp(-DRAG * dt), t = smokeT;
    for (const k in smoke) {
      const S = smoke[k]; let n = 0;
      for (const p of S.p) {
        if (p.age >= p.life) continue; p.age += dt; if (p.age >= p.life) continue;
        const a = p.age, eddy = 1.4 * Math.min(1, a / 1.5);
        // drag towards the breeze, then the forces: the wake's downwash early on, a gentle rise later, the eddies
        p.vx += (WIND.x - p.vx) * kd; p.vy += (WIND.y - p.vy) * kd; p.vz += (WIND.z - p.vz) * kd;
        p.vx += eddy * Math.sin(p.y * .21 + t * .8 + p.sd) * dt;
        p.vy += (.35 - 2.2 * Math.exp(-2.2 * a) + eddy * .6 * Math.sin(p.x * .17 + t * .7 + p.sd * 1.7)) * dt;
        p.vz += eddy * .5 * Math.sin(p.x * .13 + p.y * .19 + t * .9 + p.sd * 2.3) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const f = a / p.life, r = (p.r0 + 1.3 * Math.sqrt(a)) * (f > .72 ? Math.max(0, 1 - (f - .72) / .28) : 1);   // spreads like diffusion, thins at the end
        puffP.set(p.x, p.y, p.z); puffS.setScalar(Math.max(.01, r)); puffM.compose(puffP, puffQ, puffS); S.im.setMatrixAt(n, puffM);
        S.im.setColorAt(n++, tintC.setScalar(p.tint));
      }
      S.im.count = n; S.im.instanceMatrix.needsUpdate = true; if (S.im.instanceColor) S.im.instanceColor.needsUpdate = true; S.im.visible = n > 0;
    }
  }

  // ---- the shows. A path gives each jet's place along the pass; the jet faces along its own motion, rolls by the path's roll ----
  // the lounge looks north (-z) over the apron: passes run east-west across the view, out beyond the second runway (160 to 175 m), high
  // enough there to sit where they did in the window when they flew at 80 to 100 m
  const SHOWS = {
    // the team stacked one above another, the Su-34 in the middle and a MiG-35 above and below it, a little back: their saffron, white and
    // green smoke swells into the bands of the Indian flag across the sky. A pull-up and climb together as they leave
    team: (dir) => ({ dur: 12, jets: [['mig35', 'saffron', -8, 5, -1.5], ['su34', 'white', 0, 0, 0], ['mig35b', 'green', -8, -5, 1.5]].map(([n, smk, back, dy, dz]) => ({ n, smk, path: (t) => {
      const x = dir * (-280 + 48 * t + back), xr = x * dir;   // xr: along the direction of travel, 0 in front of the windows
      return [x, 23 + dy + Math.max(0, xr - 40) ** 2 * .0016, -175 + dz, 0];   // the same angle up from the lounge as at 96 m: the bands still show in the glass
    } })) }),
    // the concept jet alone: a little lower and nearer than the team (still past the second runway), a slow roll in front of the glass, white smoke
    solo: (dir) => ({ dur: 11, jets: [{ n: 'concept', smk: 'white', path: (t) => {
      const x = dir * (-260 + 50 * t), xr = x * dir, k = Math.min(1, Math.max(0, (xr + 45) / 90));
      return [x, 20.5 + Math.max(0, xr - 70) ** 2 * .0012, -160, dir * Math.PI * 2 * k * k * (3 - 2 * k)];
    } }] }),
  };
  let order = 0;
  const startShow = () => { const kind = order++ % 3 === 2 ? 'solo' : 'team', dir = Math.random() < .5 ? 1 : -1; J.show = { ...SHOWS[kind](dir), t: 0, kind, dir }; };
  J.cue = (s = 2) => { if (!J.show) J.wait = Math.min(J.wait, s); };   // the lounge chairs ask for the next show soon
  J.start = (kind = 'team', dir = 1) => { J.show = { ...SHOWS[kind](dir), t: 0, kind, dir }; };   // for tools/polish-shots.mjs

  const a = new THREE.Vector3(), b = new THREE.Vector3(), w = new THREE.Vector3();
  let last = null;
  anim.push((T) => {
    const dt = last == null ? 0 : Math.min(.1, Math.max(0, T - last)); last = T;
    if (typeof zone !== 'undefined' && !apZone(zone)) return;
    smokeStep(dt);
    if (!J.ready) return;
    if (!J.show) { if ((J.wait -= dt) <= 0) startShow(); else return; }
    const S = J.show; S.t += dt;
    for (const s of S.jets) {
      const j = J.jets[s.n]; if (!j) continue;
      if (S.t > S.dur) { j.g.visible = false; continue; }
      const p = s.path(S.t), q = s.path(S.t + .05);
      a.set(X(p[0]), p[1], Z(p[2])); b.set(X(q[0]), q[1], Z(q[2])); w.subVectors(b, a);
      j.g.visible = true; j.g.position.copy(a);
      j.g.rotation.y = Math.atan2(-w.z, w.x); j.g.rotation.z = Math.atan2(w.y, Math.hypot(w.x, w.z)); j.g.rotation.x = p[3];
      const fk = .8 + Math.random() * .4; for (const f of j.fl) f.scale.set(fk, 1, 1);   // the afterburner flickers
      j.g.updateMatrixWorld(true);
      w.set(0, 0, 0); for (const n of j.noz) w.add(n); w.divideScalar(j.noz.length).applyMatrix4(j.g.matrixWorld);   // one trail per jet, from between its engines
      if (s.last && dt > 0) { b.subVectors(w, s.last).divideScalar(dt); emitAlong(s.smk, s.last, w, b, dt); }
      s.last = (s.last || new THREE.Vector3()).copy(w);
    }
    if (S.t > S.dur) { J.show = null; J.wait = 10 + Math.random() * 5; }
  });
  return J;
}
