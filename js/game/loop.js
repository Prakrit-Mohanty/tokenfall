// TokenFall: zones and travel, the follow camera, and the main frame loop.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

// ================= zones & travel =================
let zone = 'lobby', traveling = false, armed = true;
const locName = document.getElementById('locName'), locSub = document.getElementById('locSub');
function setZone(z) {
  const prevZone = zone; zone = z;
  ModelFiles.enter(z);   // the cars, bikes and robot dog standing in this zone start loading (js/model-files.js)
  zoneLook(z);
  TF.enter(prevZone, z);
  const a = AREAS[z];
  locName.textContent = a ? a.name : 'TokenFall Lobby'; locSub.textContent = a ? a.sub : 'Main Plaza';
  const here = [hero.name, ...npcs.filter(c => c.zone === z).map(c => c.name)];
  document.querySelector('#party h4 span').textContent = a ? a.name.toUpperCase() : 'LOBBY';
  document.getElementById('count').textContent = `${here.length} / 20`;
  document.getElementById('plist').innerHTML = here.map((n, i) => `<div class="${i ? 'pl-go' : 'me'}"${i ? ` data-who="${esc(n)}" tabindex="0" role="button"` : ''}><i></i>${esc(n)}${i ? '' : ' (you)'}</div>`).join('');
}
// how zone z looks: its own lamps lit and every other zone's off, fog, sun and sky light, depth of field. setZone does this and then tells everyone;
// main.js also does it on its own before the hero exists, to link the start zone's shader programs behind the start menus (the light count is in them)
function zoneLook(z) {
  zoneShow(z);   // only this place's things are drawn (effects.js)
  for (const k in ZONE_LIGHTS) for (const l of ZONE_LIGHTS[k]) { l.intensity = k === z ? l.userData.base : 0; l.visible = k === z; }
  capLamps();   // low tier: trims to the nearest lamps straight away
  padLights();   // and the dark lamps that keep the lit count the same everywhere (main.js links the start zone's programs right after this)
  const indoor = z === 'lab' || z === 'lab4' || z === 'abz' || z === 'us' || z === 'airport' || z === 'airport1' || z === 'blr' || z === 'cb3' || z === 'stairs' || z === 'carriage';
  scene.fog.near = z === 'abz' ? 50 : 34; scene.fog.far = z === 'abz' ? 190 : 95;   // up on the 15th floor you can see the city below
  sun.intensity = indoor ? .42 : 1.1; hemi.intensity = indoor ? .6 : .6;
  hemi.color.set(indoor ? 0xf0dcc4 : 0xf2dfc6);
  if (z === 'lab4') { sun.intensity = .3; hemi.intensity = .44; hemi.color.set(0xd9d6d0); }   // the HQ's fourth floor: open grey ceiling, a dimmer, cooler room than downstairs
  const dof = (z === 'lobby' && LOBBY.dof) || (z === 'pune' && PUNE_DOF) || DOF_DEFAULT;
  final.u.farStart.value = dof.farStart; final.u.farRange.value = dof.farRange; final.u.edgeBlur.value = dof.edgeBlur;
  zoneWarm(z);   // its first time: all of it to the GPU now, behind the trip's cover, not block by block as you walk (effects.js)
}
// The trip's cover (transit.js: an iris, lift doors or a train's rush) closes while the camera pushes in on the hero; the destination is made ready
// behind it: its people's sprite sheets go up one per frame, its models arrive, then the zone is switched and the loop runs a few frames before the
// cover opens: each zone lights a different number of lamps, so a zone not seen yet compiles its shader programs on its first frames, and the player
// should not be looking at them. The cover then opens out from the hero as the camera eases back to its usual distance.
const PUSH_IN = .62;   // how close the camera gets while the cover closes (a share of the view's offset)
function travel(p) {
  traveling = true;
  const dest = AREAS[p.to];
  const covered = Transit.cover({ kind: p.kind, color: dest ? dest.color : null, name: p.card || ((p.kind === 'lift' || p.kind === 'door' || p.kind === 'carriage') && p.label) || (dest ? dest.name : 'TokenFall Lobby'), kicker: p.kicker, at: heroOnScreen });   // p.card: the name on the cover's card, for any kind of trip (the airport's escalators)
  const off = CAM_VIEWS[camView].off;
  tween(CAM_OFF, { x: off.x * PUSH_IN, y: off.y * PUSH_IN, z: off.z * PUSH_IN }, Transit.ms(p.kind), { ease: 'in(2)' });
  ModelFiles.enter(p.to);   // start fetching the destination's models during the cover, not after it
  const toAirport = apZone(p.to);   // either floor of the airport
  if (toAirport) apLoadAssets();   // the airport's 21 MB of real models: loaded and swapped in under the cover, not a second after the reveal
  // the heavy part (the minimap's plan of the place, zone-maps.js; the destination's character atlases going to the GPU, 100-350 ms each the first time, and its model files arriving) waits until the screen is covered: run alongside the closing it froze the picture mid-way
  covered.then(() => { if (window.ZoneMaps) ZoneMaps.prepare(p.to); return yieldFrame(); }).then(() => uploadSheets(p.to)).catch(() => {}).then(() => ModelFiles.settled(4000)).then(() => toAirport && Promise.race([new Promise((r) => apWhenAssets(r)), new Promise((r) => setTimeout(r, 8000))])).then(async () => {
    const to = p.to;
    if (p.at) { hero.x = p.at[0]; hero.y = p.at[1]; hero.dir = p.dir || 'down'; }
    else if (to === 'lobby') { const r = AREAS[p.zone].ret; hero.x = r[0]; hero.y = r[1]; hero.dir = AREAS[p.zone].retDir || (p.zone === 'lab' ? 'down' : p.zone === 'airport' ? 'right' : 'left'); }
    else { const a = AREAS[to], sp = a.spawn || [0, 4.6]; hero.x = a.cx + sp[0]; hero.y = a.cz + sp[1]; hero.dir = 'up'; }
    setZone(to); hero.zone = to; armed = false;
    releaseSheets(to);   // the sheets of people not here and not in the home set leave the GPU (main.js)
    liveTweens.get(CAM_OFF)?.cancel();   // cancel any push still running
    // let the real loop draw a few frames of the new zone while the screen is still covered: anything that compiles or uploads on the first frame
    // (including what the zone's own animation callbacks switch on) stalls one the player does not see. They are drawn from the full view the
    // reveal eases out to, not the pushed-in one: pushed in, the camera sees little more than the hero, and everything that came into view as it
    // eased out compiled and uploaded mid-reveal (20-120 ms frames on screen). Then back to the pushed-in start. The cap keeps a dead loop from holding the cover.
    CAM_OFF.copy(off); snapCamera();
    for (let n = frames, i = 0; frames < n + 2 && i < 40; i++) await yieldFrame();
    CAM_OFF.copy(off).multiplyScalar(PUSH_IN); snapCamera();
    for (let n = frames, i = 0; frames < n + 1 && i < 40; i++) await yieldFrame();
    const a = AREAS[to];
    if (!p.quiet) { showBanner(a ? a.name : 'TokenFall Lobby', a ? a.sub : 'Main Plaza'); log('', `You travelled to ${a ? a.name : 'the Lobby'}.`, true); }   // quiet: a cut within a trip (the train's departure, station.js)
    revealTrip();
  }).catch((e) => { console.error(e); revealTrip(); });   // a failure on the way never leaves the player under the cover
}
function revealTrip() {
  const off = CAM_VIEWS[camView].off;
  traveling = false;
  Transit.reveal({ at: heroOnScreen });   // the function: the circle follows the face as the camera eases back out
  tween(CAM_OFF, { x: off.x, y: off.y, z: off.z }, 900, { ease: 'out(3)' });
}

// ================= camera =================
const camTarget = new THREE.Vector3(), tmp = new THREE.Vector3();
function snapCamera() { camTarget.set(hero.x, CAM_VIEWS[camView].y + (TF.heroFloor[zone] ? hero.fy || 0 : 0), hero.y); camera.position.copy(camTarget).add(CAM_OFF); camera.lookAt(camTarget); }

// V: ease between the two views (offset and field of view) instead of cutting; held cameras (a minigame's) and reduced motion cut at once
function setCamView(i) {
  camView = i; const v = CAM_VIEWS[i], ms = camFx.on ? 0 : 520;
  tween(CAM_OFF, { x: v.off.x, y: v.off.y, z: v.off.z }, ms);
  tween(camera, { fov: v.fov }, ms, { onUpdate: () => camera.updateProjectionMatrix() });
}

// ================= quality: lamp cap, tier step-down, F3 overlay =================
// every tier keeps only the zone's Q.lamps nearest lamps lit; the count stays fixed, so swapping which ones are lit never recompiles a shader
function capLamps() {
  const ls = ZONE_LIGHTS[zone]; if (!ls || ls.length <= Q.lamps || apZone(zone)) return;   // the airport keeps all its lamps (both floors', a fixed count): a lamp trimmed here switches off with a visible pop as you walk
  const d = l => (l.position.x - camTarget.x) ** 2 + (l.position.z - camTarget.z) ** 2;
  const keep = new Set(ls.slice().sort((a, b) => d(a) - d(b)).slice(0, Q.lamps));
  for (const l of ls) l.visible = keep.has(l);
}
// The number of point lights lit is part of every lit material's shader program (three r128), and each place lights a different number, so every
// trip swapped every material to another program and freed the old ones: the whole scene recompiled on each arrival, even back in a place already
// seen (0.1-1.2 s under the cover, and the tail of it in the first frames of the reveal). So the count never changes: dark lamps, no brightness and
// no reach, make up the difference to the most any place lights on this tier. They still cost a little light maths per pixel in the places with few
// lamps, which are the cheap ones. Counted every frame (a hundred-odd flags), so a lamp any module switches on its own is caught too.
const PAD_LIGHTS = [];
let padTarget = -1, padTier = -1;
function padLights() {
  if (padTier !== tier) {   // the most any place lights at this tier: its own lamps up to the cap; the airport keeps both floors' (capLamps, airport-upper.js)
    padTier = tier; padTarget = 0;
    for (const k in ZONE_LIGHTS) {
      const n = ZONE_LIGHTS[k].filter((l) => l.isPointLight).length;
      padTarget = Math.max(padTarget, apZone(k) ? ZONE_LIGHTS.airport.concat(ZONE_LIGHTS.airport1 || []).filter((l) => l.isPointLight).length : Math.min(n, Q.lamps));
    }
  }
  let lit = 0;
  for (const k in ZONE_LIGHTS) for (const l of ZONE_LIGHTS[k]) if (l.isPointLight && l.visible) lit++;
  const want = Math.max(0, padTarget - lit);
  while (PAD_LIGHTS.length < want) { const l = new THREE.PointLight(0x000000, 0, .001, 2); l.position.set(0, -500, 0); scene.add(l); PAD_LIGHTS.push(l); }
  for (let i = 0; i < PAD_LIGHTS.length; i++) PAD_LIGHTS[i].visible = i < want;
}
// frames still slow at the lowest resolution: one tier down (shadow map, blur taps, halo, lamps)
function stepTierDown() {
  Q = QUALITY[--tier]; RES_MAX = 1;
  sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.radius = 3.2 * Q.shadow / 3072;
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  applyPostQuality(); capLamps();
}
const perfEl = Object.assign(document.createElement('pre'), { id: 'perf' });
perfEl.style.cssText = 'position:fixed;top:8px;left:8px;z-index:9999;margin:0;padding:6px 9px;background:rgba(0,0,0,.65);color:#9f9;font:12px/1.35 monospace;pointer-events:none;display:none';
document.body.appendChild(perfEl);
addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); perfEl.style.display = perfEl.style.display === 'none' ? 'block' : 'none'; } });
let perfT = 0, perfN = 0, perfMax = 0;
function perfFrame(raw) {
  perfT += raw; perfN++; if (raw > perfMax) perfMax = raw;
  if (perfT < 500) return;
  if (perfEl.style.display !== 'none') {
    const i = renderer.info.render, m = renderer.info.memory;
    perfEl.textContent = `${(perfN * 1000 / perfT).toFixed(0)} fps  ${(perfT / perfN).toFixed(1)} ms  worst ${perfMax.toFixed(0)} ms\ncalls ${i.calls}  tris ${(i.triangles / 1000).toFixed(0)}k\ntextures ${m.textures}  geometries ${m.geometries}  programs ${renderer.info.programs.length}\ntier ${Q.name}  res ${(PR * resScale).toFixed(2)}${MOBILE ? '  mobile' : ''}`;
  }
  perfT = perfN = perfMax = 0;
}

// ================= main loop =================
let hero, nearest = null, nearP = null, last = performance.now(), T = 0, chatterT = 4000;
const chatter = window.Chatter.create();   // each bot's own lines, never repeated within the last 10 messages (chatter.js)
const camDir = new THREE.Vector3();
let lampT = 0;
let frames = 0;   // frames drawn so far: travel() waits on it
let ftLate = 0, ftMin = 99, calmN = 0, badRes = 0, badT = -99;   // dynamic resolution (frame())
function frame(now) {
  frames++;
  const raw = now - last, dt = Math.min(50, raw); last = now;
  perfFrame(raw); renderer.info.reset();   // the overlay reads the last frame's counts before they are cleared for this one
  if ((lampT -= dt) < 0) { lampT = 500; capLamps(); }
  padLights();   // the same number of point lights lit in every place, so no shader recompiles on a trip
  // dynamic resolution, judged every 2 s by frames that came late (over 1.5x the display's refresh, taken as the shortest frame seen). The frame
  // interval alone can't show headroom: on a 60 Hz screen it never drops under 16.7 ms, so the old "under 12 ms" step back up never fired and a
  // resolution lost to one slow patch stayed lost. Now two calm windows in a row probe one step up; a step that then fails isn't retried for 30 s.
  // Frames under a travel cover don't count: their uploads are hidden on purpose.
  if (!document.hidden && !traveling) { ftAcc += raw; ftN++; if (raw < ftMin) ftMin = Math.max(4, raw); if (raw > Math.max(ftMin, 1000 / 60) * 1.5) ftLate++; }   // late = misses 60 fps, whatever the display: on a 120 Hz screen a frame that misses 120 is not slow
  if (ftAcc > 2000) {
    const avg = ftAcc / ftN, late = ftLate / ftN; ftAcc = ftN = ftLate = 0; ftMin += .5;   // the refresh estimate slowly forgets (a monitor change)
    if (late > .15 || avg > 22) {
      calmN = 0; badRes = resScale; badT = T;
      if (resScale > .56) { resScale = Math.max(.55, resScale - .15); resize(); } else if (tier > 0) stepTierDown();
    } else if (late < .02 && avg < 17.5 && ++calmN >= 2 && resScale < RES_MAX && !(resScale + .1 >= badRes - 1e-3 && T - badT < 30)) {
      calmN = 0; resScale = Math.min(RES_MAX, resScale + .1); resize();
    }
  } T += dt / 1000; timeU.value = T; final.u.time.value = T % 100;
  anime.engine.update();   // every tween (daylight, camera view, the leaderboard card) steps here, on the frame it is drawn
  // hero
  const keyIn = {
    up: keys.KeyW || keys.ArrowUp, down: keys.KeyS || keys.ArrowDown, left: keys.KeyA || keys.ArrowLeft, right: keys.KeyD || keys.ArrowRight, run: keys.ShiftLeft || keys.ShiftRight,
  };
  hero.setInput(dialog || traveling || playerLocked ? { up: false, down: false, left: false, right: false, run: false } : walkToStep(keyIn, dt));   // walkToStep: a click on a name in the lobby list walks the hero there (walk-to.js)
  stepChar(hero, dt);
  if (TF.zoneTick[zone]) TF.zoneTick[zone](dt);
  // NPCs
  for (const c of npcs) {
    // characters are never frustum-culled (their shader places the card), so one in another zone, 300 m off and past the far plane, still cost a
    // draw, a shadow-map draw and, the first time, the upload of its 4096-wide sprite sheet: draw only the ones in this zone (travel() uploads
    // the destination's sheets under its fade before switching zones)
    const here = c.zone === zone; if (c.g.visible !== here) c.g.visible = here;
    if (!here) continue;   // nobody sees another place's people: they wait where they are (each step tests the colliders, and there are ~50 of them)
    npcThink(c, dt);
    const ox = c.x, oz = c.y; stepChar(c, dt);
    if (c.moving && Math.hypot(c.x - ox, c.y - oz) < c.speed * dt / 1000 * .4) c.stuck += dt; else c.stuck = 0;
  }
  chatterT -= dt;
  if (chatterT < 0) { chatterT = 6000 + Math.random() * 7000; const here = npcs.filter(c => c.zone === zone && !c.mute); if (here.length) { const bot = chatter.speaker(here), text = chatter.line(bot.name, zone === 'lab' || zone === 'lab4' || zone === 'cb3' || zone === 'abz' ? CHATTER_OFFICE : CHATTER); if (text) say(bot, text); } }
  charLightsFrame();
  for (const c of chars) if (c === hero || c.g.visible) syncChar(c);
  // portals
  let nearPortal = false, bestP = 3.4; nearP = null;
  for (const p of PORTALS) {
    const d = Math.hypot(hero.x - p.x, hero.y - p.z);
    if (d < 2.4) nearPortal = true;
    if (p.zone === zone && d < bestP) { bestP = d; nearP = p; }
    if (armed && !traveling && d < 1.1) { if (p.pick && !playerLocked) { armed = false; p.pick(p); } else if (!p.pick) travel(p); }   // pick: a pad that asks where to first (the Bengaluru office's exit, blr-leave.js)
  }
  if (!nearPortal) armed = true;
  // nearest interactable (NPCs too)
  nearest = null; let best = 99;
  for (const it of INTER) { const d = Math.hypot(hero.x - it.x, hero.y - it.z); if (d < it.r && d < best) { best = d; nearest = it; } }
  for (const c of npcs) {
    if (c.zone !== zone) continue;
    const d = Math.hypot(hero.x - c.x, hero.y - c.y);
    if (d < 1.5 && d < best) { best = d; nearest = { x: c.x, y: charHead(c).y + .75, z: c.y, label: c.name, verb: 'Talk', act: () => { c.wait = 4000; c.setInput({}); c.dir = Math.abs(hero.x - c.x) > Math.abs(hero.y - c.y) ? (hero.x > c.x ? 'right' : 'left') : (hero.y > c.y ? 'down' : 'up'); talk(c.name, NPC_TALK[c.name] || NPC_TALK[c.name.toLowerCase()] || [`Hi! I'm ${c.name}.`]); } }; }
  }
  if (playerLocked) { nearest = null; nearP = null; }
  // camera follows with a little lag
  // the camera rides up with a jump (60% of the hop, eased by the same follow lag), so the leap reads as a leap and the landing settles
  const jumpY = Math.max(0, hero.prevAir || 0) * .6;
  camTarget.lerp(tmp.set(hero.x, CAM_VIEWS[camView].y + jumpY + (TF.heroFloor[zone] ? hero.fy || 0 : 0), hero.y), 1 - Math.pow(.004, dt / 1000));
  camera.position.copy(camTarget).add(CAM_OFF); camera.lookAt(camTarget);
  sun.position.copy(camTarget).add(SUN_DIR); sun.target.position.copy(camTarget);
  final.u.focus.value = tmp.copy(camTarget).sub(camera.position).dot(camera.getWorldDirection(camDir));
  // dust drifts around the camera
  const dp = dust.geometry.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    let x = dp.getX(i) + Math.sin(T * .5 + i) * .004, y = dp.getY(i) + .003, z = dp.getZ(i);
    if (y > 6) y = .3;
    x = camTarget.x + ((x - camTarget.x + 20) % 40 + 40) % 40 - 20; z = camTarget.z + ((z - camTarget.z + 16) % 32 + 32) % 32 - 16;
    dp.setXYZ(i, x, y, z);
  }
  dp.needsUpdate = true;
  for (const f of anim) f(T);
  for (const f of life) f(T, dt / 1000);
  for (const f of FADERS) {
    const hide = f.test();
    if (hide !== f.faded) { f.faded = hide; for (const m of f.meshes) m.material = hide ? m.userData.fade : m.userData.mat; }
  }
  try { occlusionStep(dt); } catch (err) { console.warn('occlusion', err); OCC.t = 5000; }   // never let it stop the frame
  if (!TF.worldCovers) render();   // while a full-screen scene (the glitch-battle arena) covers the world, it draws instead
  drawUI(dt);
  requestAnimationFrame(frame);
}

const proj = new THREE.Vector3(), scr = [0, 0, false];   // scr: toScreen's reused result (x, y, in front of the camera), so no array is made per label per frame
let VW = innerWidth, VH = innerHeight;   // read once and on resize: reading them per label, between style writes, can force a layout
addEventListener('resize', () => { VW = innerWidth; VH = innerHeight; });
function toScreen(x, y, z) { proj.set(x, y, z).project(camera); scr[0] = (proj.x + 1) / 2 * VW; scr[1] = (1 - proj.y) / 2 * VH; scr[2] = proj.z < 1; return scr; }
// The name tags, bubbles and prompt are anchored at left/top 0 and moved with the `translate` property: a compositor move, no layout. Every write is
// skipped when the element already holds that value (read back from its own inline style, so another writer such as characters.js can never leave it stale).
const HAS_TRANSLATE = 'translate' in document.documentElement.style;
function put(el, sx, sy, on) {
  const d = on ? 'block' : 'none';
  if (el.style.display !== d) el.style.display = d;
  if (!on) return;
  const x = Math.round(sx), y = Math.round(sy);
  if (HAS_TRANSLATE) {
    if (el.style.left !== '0px') { el.style.left = '0'; el.style.top = '0'; }
    const t = x + 'px ' + y + 'px'; if (el.style.translate !== t) el.style.translate = t;
  } else { el.style.left = x + 'px'; el.style.top = y + 'px'; }   // browsers without the individual property
}
let promptHtml = '';
function drawUI(dt) {
  for (const c of chars) {
    const show = c.zone === zone;
    const hd = charHead(c), [sx, sy, vis] = toScreen(c.x, hd.y + .17, hd.z);
    put(c.tag, sx, sy, show && vis && !dialog);
    if (c.bubble) {
      c.bubbleT -= dt;
      put(c.bubble, sx, sy - 22, show && vis && c.bubbleT > 0 && !dialog);
    }
  }
  if (nearest && !dialog && !traveling) {
    const [sx, sy] = toScreen(nearest.x, nearest.y ?? PROMPT_Y, nearest.z);
    const h = `<kbd>E</kbd>${esc(nearest.verb)} · ${esc(nearest.label)}`; if (h !== promptHtml) promptEl.innerHTML = promptHtml = h;
    put(promptEl, sx, sy, true);
  } else if (nearP && !dialog && !traveling) {   // portals say where they go when you walk up to them
    const [sx, sy] = toScreen(nearP.x, nearP.y ?? PORTAL_Y, nearP.z);   // y: a portal on an upper floor (the airport's 1st floor) says so
    const h = `Step in · ${esc(nearP.label)}`; if (h !== promptHtml) promptEl.innerHTML = promptHtml = h;
    put(promptEl, sx, sy, true);
  } else put(promptEl, 0, 0, false);
  if (dialog) {
    const l = dialog.lines[dialog.i];
    if (dialog.ch < l.length) dialog.ch = Math.min(l.length, dialog.ch + dt * .05);
    dlgText.textContent = l.slice(0, dialog.ch | 0);
  }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) banner.style.opacity = 0; }
}

// keep the hero in sight, everywhere: anything standing between the camera and the hero (a wall, a column, a tree, a floor above)
// turns see-through while it is in the way and solid again once it is not. Three rays (feet, body, head), ten times a second.
// Cheap by design: the scene is walked only every 1.5 s (or on a zone change) to list the still meshes within 28 m, each with its world
// box worked out once; a tick then tests the rays against those boxes and only checks triangles for the few boxes a ray crosses.
// A box the hero stands inside (a room's shell, the floor of a deck) is skipped: it surrounds the hero rather than hiding them.
// Left alone: anything that moves (characters, cars: a userData.dyn group), glass and other see-through things, instanced crowds, and
// meshes a zone already fades itself (makeFader in office-kit.js). Nothing is faded while the camera is held (a minigame, a seat, a ride).
const OCC = { ray: new THREE.Raycaster(), t: 0, scanT: 0, zone: null, list: [], on: new Set(), to: new THREE.Vector3(), dir: new THREE.Vector3(), hits: [] };
const occTris = (g) => (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3;
function occScan() {
  OCC.list.length = 0;
  const walk = (o) => {
    if (!o.visible || o.userData.dyn) return;   // a moving group: its boxes would go stale
    if (o.isMesh && !o.isInstancedMesh && o.userData.mat === undefined && o.geometry && occTris(o.geometry) < 20000) {   // a merged batch (a whole street block, 100k+ triangles) is too big to fade, and too slow to test
      const m = o.userData.occMat || o.material;
      if (!(Array.isArray(m) ? m.some((x) => x.transparent) : m.transparent)) {
        let b = o.userData.occBox;
        if (!b) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b = o.userData.occBox = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); }
        const dx = Math.max(b.min.x - hero.x, 0, hero.x - b.max.x), dz = Math.max(b.min.z - hero.y, 0, hero.y - b.max.z);
        if (dx * dx + dz * dz < 28 * 28) OCC.list.push(o);
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(scene);
}
function occlusionStep(dt) {
  OCC.t -= dt; OCC.scanT -= dt; if (OCC.t > 0) return; OCC.t = 100;
  const hit = new Set();
  if (hero && hero.g.visible && (!playerLocked || TF.riding) && !traveling) {   // TF.riding: held on a ride (the airport's escalators, its lift), the camera still following
    if (OCC.scanT <= 0 || OCC.zone !== zone) { occScan(); OCC.scanT = 1500; OCC.zone = zone; }
    const base = TF.heroFloor[zone] ? hero.fy || 0 : 0;
    OCC.ray.camera = camera;
    for (const h of [.35, 1, 1.6]) {
      OCC.to.set(hero.x, base + h, hero.y); OCC.dir.copy(OCC.to).sub(camera.position); const d = OCC.dir.length(); OCC.dir.divideScalar(d);
      OCC.ray.set(camera.position, OCC.dir); OCC.ray.far = d - .5;   // stop short of the hero: what they stand beside or sit on stays
      for (const o of OCC.list) {
        const b = o.userData.occBox; if (hit.has(o) || b.containsPoint(OCC.to)) continue;
        const p = OCC.ray.ray.intersectBox(b, OCC.dir2 || (OCC.dir2 = new THREE.Vector3())); if (!p || p.distanceTo(camera.position) > OCC.ray.far) continue;
        OCC.hits.length = 0; o.raycast(OCC.ray, OCC.hits); if (OCC.hits.length) hit.add(o);
      }
    }
  }
  for (const o of OCC.on) if (!hit.has(o)) { o.material = o.userData.occMat; delete o.userData.occ; delete o.userData.occMat; OCC.on.delete(o); }
  for (const o of hit) if (!o.userData.occ) { o.userData.occMat = o.material; o.material = Array.isArray(o.material) ? o.material.map(fadeOf) : fadeOf(o.material); o.userData.occ = true; OCC.on.add(o); }
}
