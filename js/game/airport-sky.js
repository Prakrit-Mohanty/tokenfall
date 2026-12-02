// TokenFall: the far view from Pune Airport's glass, on both floors: what lies beyond the airfield, and the clouds over it.
// Layers out to the horizon, nearest first: rows of copses and hedgerows over a patchwork of fields past the grass (farm and town lights in
// them after dusk); the city in clusters (the main one north-north-east, a small one behind the west pier) with lit windows after dusk and red
// lights blinking on the tallest towers; rounded green hills with a little
// temple on one top (Parvati, lit at night); and the flat-topped Sahyadri ridges at the back with Sinhagad's TV mast. All of it melts
// into the mood's haze towards its foot, and takes the mood's horizon colour, so it reads right from morning to night.
// It is a background, like the sky dome it hangs from (effects.js): drawn first, centred on the camera (scenery that far away moves with
// you, so walking or riding the escalator never slides it), and then the depth is cleared, so everything in the world is drawn in front of
// it: the jets, the planes on the runway, the circuit plane, the masts. The puffy clouds live here too, behind the ridges, drifting east.
// Cheap: three draws (the land, the clouds, the depth clear), about 40k triangles, built once at boot.
// Classic script: shares one global scope with the other js/game files;
// buildApron (airport-apron.js) calls apFarView.
function apFarView() {
  const far = new THREE.Group(); far.userData.dyn = true; far.visible = false; sky.add(far);   // sky: follows the camera (post.js render)
  anim.push(() => { far.visible = typeof zone !== 'undefined' && apZone(zone); });
  const D = Math.PI / 180, TAU = Math.PI * 2;
  let seed = 77; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // its own stream: the world's rnd() is left alone
  const P = [], UV = [], INFO = [], IDX = [];
  // azimuth a (radians, 0 = north, + towards the east), elevation e (degrees) on a ring of radius R round the camera
  const at = (R, a, e) => [R * Math.sin(a), R * Math.tan(e * D), -R * Math.cos(a)];
  // every vertex carries [kind, haze, id, the piece's full height]: uv.y is the height above its foot, so the shader knows how far below the top it is
  const quad = (R, a0, a1, e0, e1, kind, haze, id) => {   // a flat-topped piece (a building, a mast, a light)
    const n = P.length / 3, w = R * (a1 - a0), h = R * Math.tan(e1 * D) - R * Math.tan(e0 * D);
    P.push(...at(R, a0, e0), ...at(R, a1, e0), ...at(R, a1, e1), ...at(R, a0, e1));
    UV.push(0, 0, w, 0, w, h, 0, h);
    for (let k = 0; k < 4; k++) INFO.push(kind, haze, id, h);
    IDX.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  const ridge = (R, a0, a1, step, top, kind, haze, id = 0, foot = -9, idAt = null) => {   // a strip from below the horizon up to a skyline top(a) (degrees)
    const N = Math.max(2, Math.ceil((a1 - a0) / step)), n0 = P.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = a0 + (a1 - a0) * i / N, e = top(a), h = R * Math.tan(e * D) - R * Math.tan(foot * D), k = idAt ? idAt(a) : id;
      P.push(...at(R, a, foot), ...at(R, a, e)); UV.push(R * a, 0, R * a, h);
      INFO.push(kind, haze, k, h, kind, haze, k, h);
      if (i) { const k = n0 + (i - 1) * 2; IDX.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    }
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const bump = (a, c, w) => { const d = wrap(a - c) / w; return Math.exp(-d * d); };
  const mesa = (a, c, w, s) => { const d = Math.abs(wrap(a - c)); return d < w ? 1 : d > w + s ? 0 : 1 - ((d - w) / s) ** 2 * (3 - 2 * (d - w) / s); };   // a plateau with soft shoulders
  const wob = (a, f, k) => Math.sin(a * f + k) * .5 + Math.sin(a * f * 2.3 + k * 1.7) * .3 + Math.sin(a * f * 5.1 + k * .6) * .2;

  // ---- the Sahyadri ridges at the back: flat-topped forts and tablelands, one of them Sinhagad with its TV mast ----
  const FORTS = [[-.26, .1, .05, 2.9], [-1.05, .14, .07, 2.3], [-1.75, .12, .06, 3.1], [.52, .09, .06, 2.4], [1.2, .16, .08, 2.7], [2.0, .12, .06, 2.2], [2.75, .1, .07, 2.6], [-2.55, .13, .06, 2.4]];
  const backTop = (a) => { let e = 1.15 + .35 * wob(a, 3, 1.3); for (const [c, w, s, h] of FORTS) e = Math.max(e, h * mesa(a, c, w, s) + .06 * wob(a, 41, c)); return e; };
  ridge(190, -Math.PI, Math.PI, .6 * D, backTop, 0, .62);
  { const a = -.26, e = backTop(a); quad(189.6, a - .05 * D, a + .05 * D, e - .1, e + 1.5, 2, .62, 9); quad(189.5, a - .16 * D, a + .16 * D, e + 1.42, e + 1.64, 5, .3, 3); }   // Sinhagad's mast and its red light
  // ---- rounded green hills in front of them; Parvati with its temple on top, north-west ----
  const HILLS = [[-.66, .1, 1.7], [-.42, .07, .9], [-1.3, .16, 1.3], [-2.1, .12, 1.1], [.3, .09, 1.0], [.85, .13, 1.6], [1.55, .1, 1.1], [2.35, .15, 1.4], [3.0, .1, .9]];
  const hillTop = (a) => { let e = .35 + .12 * wob(a, 7, 2.1); for (const [c, w, h] of HILLS) e += h * bump(a, c, w); return e; };
  ridge(181, -Math.PI, Math.PI, .4 * D, hillTop, 1, .5);
  { const a = -.66, e = hillTop(a) - .05;   // the temple: a white hall, its tall shikhara (stepped), a little dome either side, a saffron flag
    quad(180.4, a - .32 * D, a + .32 * D, e, e + .3, 4, .4, 1);
    for (let k = 0; k < 4; k++) quad(180.3, a - (.17 - k * .035) * D, a + (.17 - k * .035) * D, e + .3 + k * .14, e + .44 + k * .14, 4, .4, 1);
    for (const s of [-1, 1]) quad(180.3, a + s * .25 * D - .06 * D, a + s * .25 * D + .06 * D, e + .3, e + .42, 4, .4, 1);
    quad(180.2, a + .02 * D, a + .13 * D, e + .86, e + .95, 6, .3, 2); }
  // a few farm and village lights on the hills, only after dusk
  for (let i = 0; i < 46; i++) { const a = -Math.PI + rand() * TAU, e = hillTop(a) * (.15 + rand() * .6), s = .08 + rand() * .05; quad(180.5, a - s * D, a + s * D, e - s, e + s, 3, .45, 10 + i); }

  // ---- the city: towers and blocks, pastel by day, windows lit after dusk, red lights on the tallest ----
  const city = (a0, a1, hMax, n) => {
    let a = a0;
    for (let i = 0; i < n && a < a1; i++) {
      const w = (.35 + rand() * .9) * D, mid = (a + w / 2 - a0) / (a1 - a0), crown = .45 + .55 * Math.sin(Math.PI * Math.min(1, Math.max(0, mid)));   // tallest in the middle of the cluster
      const h = .35 + rand() * hMax * crown, id = 20 + Math.floor(rand() * 900);
      quad(171, a, a + w, -9, h, 2, .46, id);
      if (h > hMax * .7) quad(170.6, a + w / 2 - .06 * D, a + w / 2 + .06 * D, h + .02, h + .14, 5, .3, id);   // its aviation light
      a += w + (rand() < .3 ? rand() * .4 * D : .03 * D);
    }
  };
  city(.1, .72, 2.5, 60); city(-1.24, -.92, 1.7, 30); city(1.25, 1.42, 1.1, 12); city(-2.4, -2.25, 1.0, 10);
  // ---- the land between the airfield and the hills: rows of trees with fields between them, smaller and hazier towards the horizon, a few lights at night ----
  const ROWS = [[148, -2.3, .55, .26, 58], [153, -1.05, .42, .33, 81], [158, -.25, .32, .4, 117], [163, .35, .36, .46, 64]];   // radius, the row's base line, crown height, haze, crowns round the ring
  ROWS.forEach(([R, e0, ch, hz, f], r) => {
    const clump = (a) => Math.min(1, Math.max(0, (.5 + .5 * wob(a, f / 6.5, r * 3.1) - .3) / .3));   // copses and hedgerows, open fields between: no unbroken stripes
    const top = (a) => e0 - .05 + (ch * (.55 + .45 * Math.pow(Math.abs(Math.sin(a * f + r)), .55) * (.75 + .25 * wob(a, 9, r)) + .25 * Math.pow(Math.abs(Math.sin(a * f * 2.37 + 1 + r)), .7)) + .05) * (r === 3 ? 1 : clump(a));
    ridge(R, -Math.PI, Math.PI, .16 * D, top, 7, hz, r + 1, -9, r === 3 ? null : (a) => r + 1 + clump(a) * .49);   // id: the row, and in its fraction how much of a copse stands there
    for (let i = 0; i < 26 + r * 8; i++) { const a = -Math.PI + rand() * TAU, s = (.11 - r * .016) * (.7 + rand() * .5), e = e0 - .12 - rand() * (r ? (e0 - ROWS[r - 1][1]) * .7 : 1.2); quad(R - .4, a - s * D, a + s * D, e - s * .7, e + s * .7, 3, hz, 60 + i + r * 50); }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(INFO, 4)); geo.setIndex(IDX);
  geo.computeBoundingSphere();
  const U = { horizon: skyU.horizon, sunCol: skyU.sunCol, stars: skyU.stars, time: timeU, lights: { value: 0 } };
  const land = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aInfo; varying vec2 vUv; varying vec4 vI; varying float vE;
      void main(){ vUv=uv; vI=aInfo; vE=position.y/length(position.xz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    // kinds: 0 the back ridges, 1 the hills, 2 the city (and the mast), 3 village and town lights, 4 the temple, 5 red aviation lights, 6 the temple's flag, 7 rows of trees over fields
    fragmentShader: `uniform vec3 horizon, sunCol; uniform float stars, lights, time; varying vec2 vUv; varying vec4 vI; varying float vE;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        int k=int(vI.x+.5); float haze=vI.y, id=vI.z, down=vI.w-vUv.y;   // down: metres below the piece's top
        if(k==3 && lights*step(.3,hash(vec2(id,5.)))<.03) discard;    // a farm or town light: only there once it is lit
        vec3 c = k==0 ? vec3(.5,.6,.7) : k==1 ? vec3(.44,.62,.42) : k==2 ? mix(vec3(.96,.88,.78),vec3(.78,.86,.95),hash(vec2(id,1.))) * (.84+.16*hash(vec2(id,2.)))
               : k==4 ? vec3(.98,.95,.88) : k==6 ? vec3(1.,.55,.15) : k==3 ? vec3(.44,.62,.42) : vec3(.75,.25,.22);
        if(k==7){   // a row of round crowns (dark, sunlit on top) over a patchwork of fields
          float row=floor(id+.01), copse=fract(id+.01)*2.;
          float crown=(1.-smoothstep(1.1,1.5,down*(1.+row*.12)))*(row>3.5 ? 1. : smoothstep(.15,.6,copse)), plot=hash(vec2(floor(vUv.x/(6.+row*2.)),row));
          vec3 field=mix(mix(vec3(.62,.68,.46),vec3(.7,.68,.48),step(.62,plot)),vec3(.54,.63,.44),step(.85,plot));
          c=mix(field, mix(vec3(.28,.44,.33),vec3(.42,.58,.4),smoothstep(.7,.1,down)), crown); }
        float lum=dot(horizon,vec3(.3,.59,.11));
        c *= mix(vec3(1.), sunCol, .3) * mix(.78, 1., smoothstep(.35,.8,lum));   // the sun's colour on the land, warm at dusk, dimmer as the sky dims
        float rim=(1.-smoothstep(.05,.45,down))*step(float(k),1.5);   // the ridges' and hills' skyline catches the light (the moon's at night)
        c += sunCol*rim*mix(.08,.22,stars);
        vec2 g=vUv/vec2(1.25,1.05), f=fract(g);                // windows: a grid on every block, tinted glass by day, some lit after dusk (below)
        float win=k==2 && id>9. ? step(.28,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.74) : 0., wr=hash(floor(g)+id*.37);
        c=mix(c, c*vec3(.78,.86,1.), win*.5*(1.-lights));
        c *= mix(1., .22, stars);                              // at night the land is a silhouette, darker than the glow along the horizon
        float mist=k<=2 ? 1.-smoothstep(-.07,.012,vE) : 0.;   // the far land's foot melts into the haze
        c = mix(c, horizon, clamp((haze + mist*.3)*mix(1.,.55,stars), 0., .95));
        c=mix(c, mix(vec3(1.,.78,.45),vec3(.85,.92,1.),step(.86,wr))*2.2, win*step(.55,wr)*lights);   // lit windows, after the haze so they shine through it
        if(k==3) c = mix(c, vec3(1.,.8,.48)*2., lights*step(.3,hash(vec2(id,5.))));          // farm, village and town lights
        if(k==4) c = mix(c, vec3(1.,.86,.55)*1.4, lights*.75);                              // the temple, lit up
        if(k==5) c = mix(c, vec3(1.,.16,.1)*2.4, step(.55,fract(time*.55+hash(vec2(id,7.))))*(.35+.65*lights));   // the aviation lights blink
        gl_FragColor=vec4(c,1.); }`,
  }));
  land.renderOrder = -.95; land.frustumCulled = false; far.add(land);
  anim.push(() => { U.lights.value = Math.max(0, Math.min(1, ((TF.lampK ?? .3) - .35) / .95)); });   // the hour's lamp factor (daylight.js): off by day, part lit in the evening, all at night

  // ---- the clouds: the airport's puffy ones, pushed out past the jets and the circuit, behind the ridges' tops, all round the sky, drifting east ----
  const cloudM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9aa8b4, fog: false });
  const puff = new THREE.SphereGeometry(1, 12, 8), parts = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), yAx = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 18; i++) {
    const n = 4 + (i % 4), sc = 3.4 + (i * 37 % 7) * .6, a = -Math.PI + (i + .5) / 18 * TAU + (rand() - .5) * .18, e = 4.6 + rand() * 7.5, R = 197;
    const c = new THREE.Vector3(...at(R, a, e)); q.setFromAxisAngle(yAx, -a);   // each cloud's long side across the line of sight
    for (let k = 0; k < n; k++) {
      const s = sc * (1 + ((k * 13) % 5) * .18), off = new THREE.Vector3((k - n / 2) * 1.3 * sc, (Math.sin(k * 2.1) * .4 + (k % 2) * .5) * sc * .6, Math.cos(k * 1.7) * .6 * sc * .5).applyQuaternion(q);
      const g = puff.clone(); g.applyMatrix4(m4.compose(c.clone().add(off), q, new THREE.Vector3(s, s * .6, s * .5))); parts.push(g);
    }
  }
  const cg = new THREE.BufferGeometry(); let nv = 0; for (const g of parts) nv += g.index.count;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3); let o = 0;
  for (const g of parts) { const ix = g.index.array, gp = g.attributes.position.array, gn = g.attributes.normal.array; for (let i = 0; i < ix.length; i++, o++) for (let c = 0; c < 3; c++) { pos[o * 3 + c] = gp[ix[i] * 3 + c]; nor[o * 3 + c] = gn[ix[i] * 3 + c]; } }
  cg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); cg.computeBoundingSphere();
  const clouds = new THREE.Mesh(cg, cloudM); clouds.renderOrder = -.97; clouds.frustumCulled = false; far.add(clouds);
  anim.push((t) => { if (far.visible) clouds.rotation.y = -t * .0036; });   // about the airport's old drift (.7 m/s at this distance), eastward

  // ---- then clear the depth: the world draws over all of it ----
  const clear = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  clear.renderOrder = -.5; clear.frustumCulled = false; clear.onAfterRender = (r) => r.clearDepth(); far.add(clear);
  return far;
}
