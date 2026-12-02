// The light ribbon: the minimap's pink route drawn on the ground, from your feet to the next mission step (zone-maps.js way(), the same search).
// On/off via TOKEN-1's question, the path button by the ID card, or Settings. Browser: window.GuidePath.install(TF) exposes TF.guide.
(function () {
  const SAMPLE = .25, WIDTH = .55, LIFT = .04, STRAIGHTEN = .35, REDRAW_MOVE = .3;
  const RIBBON_HUE = [.36, .84, 1];
  const ICON = '<svg viewBox="0 0 30 22" aria-hidden="true"><path d="M3 18c5 0 5-6 10-6s4-7 10-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 4.2"/><circle cx="25" cy="5" r="3" fill="currentColor"/></svg>';

  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (err) { console.warn('Guide could not save', k, err); } };

  const ribbonMaterial = (TF) => new TF.THREE.ShaderMaterial({
    uniforms: { uT: TF.timeU, uL: { value: 1 }, uMove: { value: REDUCED_MOTION ? 0 : 1 } },
    transparent: true, depthWrite: false, blending: TF.THREE.AdditiveBlending,
    vertexShader: 'attribute float aS, aV; varying float vS, vV; void main(){ vS=aS; vV=aV; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT, uL, uMove; varying float vS, vV;
      void main(){ float core=exp(-vV*vV*14.), soft=exp(-vV*vV*3.)*.35;
        float pulse=uMove*pow(.5+.5*sin((vS-uT*2.4)*1.1),12.);
        float ends=smoothstep(.2,1.4,vS)*smoothstep(uL,uL-1.2,vS);
        float a=(core*(.2+.7*pulse)+soft*(.1+.28*pulse))*ends;
        gl_FragColor=vec4(vec3(${RIBBON_HUE.join(',')})*a,1.); }`,
  });

  // the course straightened where the way is clear (walk-to.js walkSimplify), then a smooth curve sampled every SAMPLE m
  const smoothRoute = (TF, pts) => {
    const ctrl = typeof walkSimplify === 'function' ? walkSimplify(pts, STRAIGHTEN) : pts;
    const curve = new TF.THREE.CatmullRomCurve3(ctrl.map((p) => new TF.THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), len = curve.getLength();
    if (len < .05) return null;
    const n = Math.max(2, Math.ceil(len / SAMPLE)), out = [];
    for (let k = 0; k <= n; k++) { const p = curve.getPointAt(k / n); out.push({ x: p.x, z: p.z, y: floorAt(p.x, p.z), s: k / n * len }); }
    return { pts: out, len };
  };

  // a flat strip along the route: aS the distance along it, aV -1..1 across it
  const stripGeometry = (TF, route) => {
    const pos = [], sA = [], vA = [], idx = [];
    route.pts.forEach((p, i) => {
      const q = route.pts[Math.min(route.pts.length - 1, i + 1)], o = route.pts[Math.max(0, i - 1)], a = Math.atan2(q.z - o.z, q.x - o.x);
      const nx = -Math.sin(a), nz = Math.cos(a);
      for (const v of [-1, 1]) { pos.push(p.x + nx * v * WIDTH / 2, p.y + LIFT, p.z + nz * v * WIDTH / 2); sA.push(p.s); vA.push(v); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new TF.THREE.BufferGeometry();
    g.setAttribute('position', new TF.THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aS', new TF.THREE.Float32BufferAttribute(sA, 1));
    g.setAttribute('aV', new TF.THREE.Float32BufferAttribute(vA, 1));
    g.setIndex(idx);
    return g;
  };

  const makeToggle = (ui, onClick) => {
    const btn = document.createElement('button'); btn.id = 'guide-btn'; btn.type = 'button'; btn.innerHTML = ICON;
    ui.append(btn);
    btn.addEventListener('click', () => { onClick(); btn.blur(); });
    return (on) => {
      btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Hide the path to the next mission' : 'Show the path to the next mission');
      btn.title = on ? 'Path on: click to hide it' : 'Path off: click to show the way';
    };
  };

  // the ribbon mesh, redrawn when the shared route changes or you have walked on a little (so it always starts at your feet)
  const makeRibbon = (TF) => {
    const mesh = new TF.THREE.Mesh(new TF.THREE.BufferGeometry(), ribbonMaterial(TF));
    mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; TF.scene.add(mesh);
    let drawnPath = null, drawnAt = null, drawn = false;
    const clear = () => { mesh.geometry.dispose(); mesh.geometry = new TF.THREE.BufferGeometry(); drawnPath = null; drawnAt = null; drawn = false; };
    const show = (path) => {
      const hero = TF.hero, moved = !drawnAt || Math.hypot(hero.x - drawnAt[0], hero.y - drawnAt[1]) > REDRAW_MOVE;
      if (path === drawnPath && !moved) return drawn;
      const pts = window.Guide.course({ x: hero.x, z: hero.y }, path), route = pts && smoothRoute(TF, pts);
      mesh.geometry.dispose();
      mesh.geometry = route ? stripGeometry(TF, route) : new TF.THREE.BufferGeometry();
      mesh.material.uniforms.uL.value = route ? route.len : 1;
      drawnPath = path; drawnAt = [hero.x, hero.y]; drawn = !!route;
      return drawn;
    };
    return { mesh, show, clear };
  };

  const install = (TF) => {
    const G = window.Guide, ui = document.getElementById('ui');
    let setting = G.readSetting(read(G.STORE));
    const listeners = [], ribbon = makeRibbon(TF);
    const set = (on) => { setting = on ? 'on' : 'off'; write(G.STORE, G.writeSetting(on)); paint(on); listeners.forEach((f) => f(setting)); };
    const paint = makeToggle(ui, () => set(setting !== 'on'));
    paint(setting === 'on');
    TF.guide = { get state() { return setting; }, set, onChange: (f) => listeners.push(f) };

    const riding = () => typeof PUNE_TAXI !== 'undefined' && PUNE_TAXI && PUNE_TAXI.mode === 'ride';
    const busy = () => TF.traveling || TF.talking || TF.locked || (typeof playerLocked !== 'undefined' && playerLocked) || ui.dataset.play === '1' || riding();
    TF.on('enter', ribbon.clear);

    TF.life.push(() => {
      if (!TF.hero || setting !== 'on' || busy() || !window.ZoneMaps || !ZoneMaps.way) { ribbon.mesh.visible = false; return; }
      ribbon.mesh.visible = ribbon.show(ZoneMaps.way().path);
    });
  };

  window.GuidePath = { install };
})();
