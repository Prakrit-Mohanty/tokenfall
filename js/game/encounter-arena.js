// The glitch-battle arena: a small three.js scene drawn behind the battle screen (encounter-ui.js). A paved plaza with two stone
// platforms, the glitch and its colleague on the far one, TOKEN-1 on the near one; trees, hedges, lamps and offices around. It copies
// the world's light, fog, sky and colour grade every frame, so a battle at dusk looks like dusk. Hits flash, shake and burst.
// The stage (renderer, arena, grade, TOKEN-1) is built on the first battle and reused; each battle only adds and removes the glitch and colleague.
// Browser: window.EncounterArena.open(...). Node: require() for the rules (frameAt, lookFor, pop, PLACES).
(function () {
  const FRAME_MS = 160;
  const FALLBACK_LOOK = 'sudhanshu';
  const PLACES = { foe: [3.8, 0, -4], me: [-3, 0, 1], camFrom: [1.5, 8.5, 19], camTo: [.4, 5, 12], look: [.5, .6, -.5] };
  const TOP = .62;
  const HIT_MS = 450;
  const SHAKE = { ms: 350, size: .12 };
  const COLORS = { foeRing: 0xc7a8ff, meRing: 0x8ff0c8, aura: 0xb89cff, good: 0xffe9a8, bad: 0xff6a5a, lamp: 0xffc36a };

  const frameAt = (ms, anim) => {
    const times = anim.durations || Array(anim.frames).fill(FRAME_MS), total = times.reduce((a, b) => a + b, 0);
    let t = Math.max(0, ms) % total, i = 0;
    while (t >= times[i]) t -= times[i++];
    return anim.start + i;
  };
  const lookFor = (ch, CHARS) => (ch && Object.keys(CHARS).find((k) => CHARS[k].rects === ch.rects)) || FALLBACK_LOOK;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const pop = (x) => { const v = clamp01(x); return v === 0 ? .001 : 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2); };

  const rules = { FRAME_MS, FALLBACK_LOOK, PLACES, frameAt, lookFor, pop };
  if (typeof module === 'object' && module.exports) { module.exports = rules; return; }

  const THREE = window.THREE;
  const V = (a) => new THREE.Vector3(...a);
  const matte = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .85 }, o));
  const additive = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const tex = (w, h, draw) => { const t = canvasTex(w, h, draw); t.anisotropy = 4; return t; };
  let dotTex = null;
  const softDot = () => dotTex || (dotTex = canvasTex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }, { smooth: true }));

  // ---------- the people on the platforms ----------
  // TOKEN-1 (js/models/token1-bot.js): one copy for the arena, taken out of the world; it shares the lobby TOKEN-1's materials, so it is
  // kept, never disposed, and hidden between battles (its blink and glitch animation only runs while it is visible)
  const token1 = () => {
    const parts = token1Bot(0, 0); parts.g.parent.remove(parts.g); parts.g.visible = false;
    parts.arms[0].rotation.z = -.18; parts.arms[1].rotation.z = .18;
    return parts.g;
  };

  // the colleague: their real sprite from the game's atlas, standing behind their glitch
  const colleague = (name) => {
    const ch = (typeof chars !== 'undefined' ? chars : []).find((c) => c.name === name), look = lookFor(ch, window.CHARS), data = window.CHARS[look];
    const K = data.atlas.scale, m = 1.75 / data.standHeight, can = document.createElement('canvas'); can.width = data.cell.w * K; can.height = data.cell.h * K;
    const tex = new THREE.CanvasTexture(can), img = new Image(), anim = data.animations.idle_down, g = new THREE.Group();
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(data.cell.w * m, data.cell.h * m), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .4 }));
    plane.position.y = data.cell.h * m / 2 - (data.cell.h - data.anchor.y) * m;
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ color: 0x2a1a2a, transparent: true, opacity: .35, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .01;
    g.add(plane, shadow);
    let shown = -1;
    g.userData.tick = (ms, cam) => {
      plane.quaternion.copy(cam.quaternion);
      const n = frameAt(ms, anim); if (n === shown || !img.complete) return; shown = n;
      const [ax, ay, w, h, bx, by, bw, bh] = data.rects[n], c = can.getContext('2d');
      c.clearRect(0, 0, can.width, can.height); c.drawImage(img, ax, ay, w, h, bx * K, by * K, bw * K, bh * K); tex.needsUpdate = true;
    };
    img.src = window.CHAR_SHEETS[look];
    return g;
  };

  // ---------- the arena ----------
  const platform = (k, stone, ringColor) => {
    const g = new THREE.Group(), rim = matte(0xb89f7e);
    g.add(k.mesh(new THREE.CylinderGeometry(1.95, 2.15, .5, 64), matte(0x9c8468, { roughness: .9 }), 0, .25, 0), k.mesh(new THREE.CylinderGeometry(2.02, 2.02, .1, 64), rim, 0, .52, 0));
    g.add(k.mesh(new THREE.CylinderGeometry(1.9, 1.9, .06, 64), [rim, new THREE.MeshStandardMaterial({ map: stone, roughness: .8 }), rim], 0, .58, 0));
    const trim = k.mesh(new THREE.TorusGeometry(1.98, .045, 10, 96), new THREE.MeshStandardMaterial({ color: 0xe8b46a, metalness: .85, roughness: .28 }), 0, .6, 0); trim.rotation.x = Math.PI / 2; g.add(trim);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, s = k.mesh(new THREE.BoxGeometry(.16, .5, .1), matte(0x8a7258), Math.cos(a) * 2.08, .25, Math.sin(a) * 2.08); s.rotation.y = -a; g.add(s); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.75, 64), additive(ringColor, .45)); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; g.add(ring);
    g.userData.ring = ring;
    return g;
  };

  const stoneTop = () => tex(512, 512, (c, w) => {
      const cx = w / 2; c.fillStyle = '#d9c7a6'; c.fillRect(0, 0, w, w);
    for (let r = 40; r < 256; r += 46) for (let a = 0, n = Math.round(r / 9); a < n; a++) {
      const a0 = a / n * Math.PI * 2 + r, a1 = (a + 1) / n * Math.PI * 2 + r;
      c.fillStyle = ['#e3d3b4', '#d6c29e', '#cfba94', '#e8dbc0', '#dccaa8', '#c9b28a', '#e0cfae'][(a * 37 + r) % 7];
      c.beginPath(); c.arc(cx, cx, r + 20, a0 + .01, a1 - .01); c.arc(cx, cx, r - 20, a1 - .01, a0 + .01, true); c.closePath(); c.fill();
    }
    c.fillStyle = '#c8a878'; c.beginPath(); c.arc(cx, cx, 34, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#eab98a'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cx, 26, 0, Math.PI * 2); c.stroke();
  });

  const tree = (k, x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const leaf = k.toy(0x6fae5c, { clearcoat: .3, roughness: .7 }), leaf2 = k.toy(0x8cc46a, { clearcoat: .3, roughness: .7 });
    g.add(k.mesh(new THREE.CylinderGeometry(.12, .18, 1.2, 10), matte(0x7a5a3e), 0, .6, 0));
    [[0, 1.6, 0, .7, leaf], [-.42, 1.35, .1, .5, leaf2], [.44, 1.4, -.05, .52, leaf], [.05, 2.05, .05, .5, leaf2]].forEach(([a, b, c, r, m]) => g.add(k.sph(r, m, a, b, c)));
    return g;
  };
  const lamp = (k, x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(k.mesh(new THREE.CylinderGeometry(.05, .08, 2.2, 10), k.toy(0x3a3040, { metalness: .6 }), 0, 1.1, 0));
    g.add(k.sph(.17, new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), 0, 2.3, 0), k.sph(.38, additive(COLORS.lamp, .3), 0, 2.3, 0));
    const l = new THREE.PointLight(COLORS.lamp, .45, 6, 2); l.position.set(0, 2.2, 0); g.add(l);
    return g;
  };
  const office = (k, [x, z, w, h, d, wall]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const win = tex(128, 256, (c) => { c.fillStyle = wall; c.fillRect(0, 0, 128, 256); for (let y = 14; y < 250; y += 26) for (let i = 10; i < 120; i += 22) { c.fillStyle = (i * 7 + y * 13) % 9 < 5 ? '#ffd890' : '#4a4060'; c.fillRect(i, y, 12, 14); } });
    g.add(k.mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: win, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: .25, roughness: .8 }), 0, h / 2, 0));
    g.add(k.mesh(new THREE.BoxGeometry(w + .2, .18, d + .2), matte(0x6a5068), 0, h + .09, 0));
    return g;
  };

  // the arena: built once and kept, with the world's own sky dome (effects.js) so a night battle has the night sky
  const arena = () => {
    const k = window.ArenaModels.kit(THREE), scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf3c7b4, 16, 46);
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), sky.material));
    const hemi = new THREE.HemisphereLight(), key = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight(0xc9b6ff, .3);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 4; key.shadow.bias = -.0005;
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); rim.position.set(5, 4, -8);
    scene.add(hemi, key, rim);

    const grass = tex(512, 512, (c) => { c.fillStyle = '#86b866'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { c.fillStyle = ['#7aad5c', '#93c472', '#8bbd6a', '#76a656'][i % 4]; c.fillRect((i * 97) % 512, (i * 211 + (i >> 4)) % 512, 3, 6); } });
    grass.repeat.set(14, 14);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: grass, roughness: .95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    const paving = tex(1024, 1024, (c, w) => { c.fillStyle = '#d8c3a0'; c.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 48) for (let x = (y / 48) % 2 ? -24 : 0; x < w; x += 48) { c.fillStyle = ['#e2cfae', '#d4bd98', '#dcc6a2', '#cdb48c'][(x * 7 + y * 3) % 4 & 3]; c.fillRect(x + 2, y + 2, 44, 44); } });
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(8.5, 72), new THREE.MeshStandardMaterial({ map: paving, roughness: .85 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, .005, -.4); plaza.receiveShadow = true;
    const kerb = k.mesh(new THREE.TorusGeometry(8.5, .12, 8, 120), matte(0xb49c7c), 0, .03, -.4); kerb.rotation.x = Math.PI / 2; kerb.scale.z = .4;
    scene.add(ground, plaza, kerb);

    const hedge = [k.toy(0x7cb663, { clearcoat: .2, roughness: .75 }), k.toy(0x6aa457, { clearcoat: .2, roughness: .75 })];
    for (let i = 0; i < 18; i++) { const a = -Math.PI * .1 - i / 17 * Math.PI * .8, r = 10.2 + (i % 3) * .3; scene.add(k.sph(.7 + (i % 2) * .2, hedge[i % 2], Math.cos(a) * r, .5, Math.sin(a) * r - .4, 1.3, .9, 1)); }
    [[-9, -9, 1.3], [9.5, -8, 1.45], [-12, -3, 1.2], [12, -2, 1.1], [4, -13, 1.3], [-5, -14, 1.15], [14, -11, 1.2]].forEach(([x, z, sc]) => scene.add(tree(k, x, z, sc)));
    [[-18, -26, 5, 4, 4, '#8a6a8a'], [-11, -28, 4, 3.6, 4, '#a07a78'], [-2, -30, 6, 4, 5, '#7d6a90'], [8, -28, 5, 3.8, 4, '#9a7a8a'], [16, -26, 4, 3.4, 4, '#8a7098']].forEach((b) => scene.add(office(k, b)));
    scene.add(lamp(k, -6.2, -3.4), lamp(k, 6.8, 1.2), lamp(k, -.4, -7.6));

    const N = 140, pos = new Float32Array(N * 3), motes = new THREE.BufferGeometry();
    for (let i = 0; i < N; i++) pos.set([((i * 37) % 220) / 10 - 11, ((i * 53) % 35) / 10, ((i * 71) % 180) / 10 - 12.6], i * 3);
    motes.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sparks = new THREE.Points(motes, new THREE.PointsMaterial({ size: .12, map: softDot(), color: 0xfff0c8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const stone = stoneTop(), foePad = platform(k, stone, COLORS.foeRing), mePad = platform(k, stone, COLORS.meRing);
    foePad.position.set(...PLACES.foe); mePad.position.set(...PLACES.me);
    scene.add(sparks, foePad, mePad);

    return { scene, sparks, hemi, key, foePad, mePad };
  };

  // the world's light and fog right now (daylight.js moves them through the day)
  const followWorld = ({ scene, hemi, key }) => {
    const TF = window.TokenFall;
    hemi.color.copy(TF.hemi.color); hemi.groundColor.copy(TF.hemi.groundColor); hemi.intensity = TF.hemi.intensity;
    key.color.copy(TF.sun.color); key.intensity = TF.sun.intensity;
    key.position.copy(TF.SUN_DIR).normalize().multiplyScalar(16); key.position.y = Math.max(key.position.y, 4);
    scene.fog.color.copy(TF.scene.fog.color);
  };

  // the game's own colour grade (GRADE_TONE / GRADE_FINISH from post.js) on the world's live values
  const gradePass = () => {
    const P = window.TokenFall.post, u = { tColor: { value: null }, exposure: P.exposure, curveAmt: P.curveAmt, sat: P.sat, vig: P.vig, gradeMul: P.gradeMul, shadowTint: P.shadowTint, hiTint: P.hiTint, lift: P.lift };
    const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tColor; uniform float exposure, curveAmt, sat, vig; uniform vec3 gradeMul, shadowTint, hiTint, lift; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tColor, vUv).rgb;
${GRADE_TONE}${GRADE_FINISH}          gl_FragColor = vec4(c, 1.); }` });
    const screen = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    const RT = THREE.WebGLMultisampleRenderTarget || THREE.WebGLRenderTarget, rt = new RT(1, 1, { type: THREE.HalfFloatType });
    return {
      size: (w, h) => rt.setSize(w, h),
      render: (r, scene, camera) => { r.setRenderTarget(rt); r.render(scene, camera); r.setRenderTarget(null); u.tColor.value = rt.texture; r.render(screen, cam); },
    };
  };

  let stage = null;

  // the renderer, the arena and the grade: made on the first battle, kept for the rest of the game
  const getStage = () => {
    if (stage) return stage;
    const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.className = 'enc-3d';
    const world = arena(), t1 = token1(); world.scene.add(t1);
    stage = { r, world, grade: gradePass(), cam: new THREE.PerspectiveCamera(28, 1, .1, 200), t1 };
    return stage;
  };

  // ---------- effects ----------
  const burst = (scene, at, color) => {
    const N = 40, pos = new Float32Array(N * 3), vel = [], geo = new THREE.BufferGeometry();
    for (let i = 0; i < N; i++) { pos.set([at.x, at.y, at.z], i * 3); const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, sp = 2.5 + Math.random() * 3, xz = Math.sqrt(1 - u * u) * sp; vel.push([Math.cos(a) * xz, Math.abs(u) * sp + 1, Math.sin(a) * xz]); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: .22, map: softDot(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), pts = new THREE.Points(geo, mat); scene.add(pts);
    let age = 0;
    const end = () => { scene.remove(pts); geo.dispose(); mat.dispose(); };
    const step = (dt) => {
      age += dt;
      if (age > .9) { end(); return false; }
      for (let i = 0; i < N; i++) { vel[i][1] -= 9 * dt; for (let a = 0; a < 3; a++) pos[i * 3 + a] += vel[i][a] * dt; }
      geo.attributes.position.needsUpdate = true; mat.opacity = 1 - age / .9;
      return true;
    };
    return Object.assign(step, { end });
  };
  const aura = () => {
    const N = 26, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), seed = Array.from({ length: N }, (_, i) => [i / N * Math.PI * 2 * 3.7, .7 + (i % 5) * .1, (i * .37) % 1.6]);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .13, map: softDot(), color: COLORS.aura, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.userData.tick = (t) => { seed.forEach(([a, r, h], i) => pos.set([Math.cos(a + t * .8) * r, .2 + (h + t * .35) % 1.6, Math.sin(a + t * .8) * r], i * 3)); geo.attributes.position.needsUpdate = true; };
    return pts;
  };

  // frees what one battle made (its actors); the stage's shared textures stay
  const disposeActors = (group) => group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    [].concat(o.material || []).forEach((m) => { if (m.map && m.map !== dotTex) m.map.dispose(); m.dispose(); });
  });

  // ---------- one battle ----------
  // mount: the element to draw into (fills it); root: the battle screen (gets data-flash on a hit); shape: the glitch's model; who: the colleague's name
  const open = ({ mount, root, shape, who }) => {
    const { r, world: w, grade, cam, t1 } = getStage(), { scene, sparks, foePad, mePad } = w;
    mount.appendChild(r.domElement);
    const FOE = V(PLACES.foe), ME = V(PLACES.me), FROM = V(PLACES.camFrom), TO = V(PLACES.camTo), LOOK = V(PLACES.look);

    const actors = new THREE.Group(), foe = window.ArenaModels.glitch(THREE, shape), mate = colleague(who), glow = aura();
    foe.position.set(FOE.x + .25, TOP, FOE.z + .15); foe.rotation.y = -.35; foe.add(glow);
    t1.position.set(ME.x, TOP, ME.z); t1.rotation.y = .55; t1.scale.setScalar(pop(0)); t1.visible = true;
    mate.position.set(FOE.x - 1.05, TOP, FOE.z - .75);
    actors.add(foe, mate); scene.add(actors);

    // sized whenever the mount's box changes: the battle screen is still hidden (0 x 0) when the arena opens
    const size = () => {
      const cw = mount.clientWidth, ch = mount.clientHeight;
      if (!cw || !ch) return;
      r.setSize(cw, ch, false); grade.size(cw * r.getPixelRatio(), ch * r.getPixelRatio()); r.domElement.style.width = r.domElement.style.height = '100%';
      cam.aspect = cw / ch; cam.fov = cam.aspect < 1.3 ? 40 : 28; cam.updateProjectionMatrix();
    };
    const watchSize = new ResizeObserver(size); watchSize.observe(mount);

    const t0 = performance.now(), fx = [], prop = foe.getObjectByName('prop');
    let raf = 0, last = t0, foeHit = -1e9, meHit = -1e9, calm = false, live = true;
    const flash = (kind) => { delete root.dataset.flash; void root.offsetWidth; root.dataset.flash = kind; };
    const lift = (obj, dy) => obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0));

    const frame = (now) => {
      if (!live) return;
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
      const fh = Math.max(0, 1 - (now - foeHit) / HIT_MS), mh = Math.max(0, 1 - (now - meHit) / HIT_MS), shake = Math.max(0, 1 - (now - Math.max(foeHit, meHit)) / SHAKE.ms) * SHAKE.size;

      cam.position.lerpVectors(FROM, TO, ease(t / 1.1)); cam.position.x += Math.sin(t * .25) * .15 + (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; cam.lookAt(LOOK);
      for (let i = fx.length - 1; i >= 0; i--) if (!fx[i](dt)) fx.splice(i, 1);

      const sf = pop((t - .45) / .55), bob = calm ? Math.sin(t * 1.2) * .03 : Math.sin(t * 2.4) * .09;
      foe.scale.set(sf * (1 + fh * .25), sf * (1 - fh * .2) * (1 + Math.sin(t * 4.8) * .025), sf * (1 + fh * .25));
      foe.position.set(FOE.x + .25 + Math.sin(fh * 30) * fh * .12, TOP + (shape === 'slate' ? 0 : .12 + bob), foe.position.z);
      foe.rotation.z = calm ? 0 : Math.sin(t * 1.7) * .06;
      if (prop) prop.rotation.y = t * (calm ? 4 : 14);
      glow.userData.tick(t); glow.visible = !calm;

      t1.scale.setScalar(pop((t - .6) / .55)); t1.position.set(ME.x + Math.sin(mh * 30) * mh * .12, TOP + Math.abs(Math.sin(t * 2.2)) * .04, ME.z);

      foePad.userData.ring.material.opacity = .35 + Math.sin(t * 2) * .12 + fh * .4; mePad.userData.ring.material.opacity = .35 + Math.sin(t * 2 + 1) * .12;
      mate.userData.tick(now - t0, cam);
      sparks.rotation.y = t * .02;
      followWorld(w); grade.render(r, scene, cam);
    };
    raf = requestAnimationFrame(frame);

    return {
      hit: (side) => {
        if (side === 'foe') { foeHit = performance.now(); flash('good'); fx.push(burst(scene, lift(foe, .9), COLORS.good)); return; }
        meHit = performance.now(); flash('bad'); fx.push(burst(scene, lift(t1, 1.2), COLORS.bad));
      },
      calm: () => { calm = true; },
      // stops drawing at once (the last frame stays on the canvas while the screen fades) and frees this battle's actors
      close: () => {
        if (!live) return;
        live = false; cancelAnimationFrame(raf); watchSize.disconnect();
        fx.forEach((f) => f.end()); scene.remove(actors); disposeActors(actors); t1.visible = false;
      },
    };
  };

  window.EncounterArena = Object.assign({ open }, rules);
})();
