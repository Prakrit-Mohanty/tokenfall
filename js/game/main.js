// TokenFall: the TokenFall API that modules (the Glass Bridge) plug into, then boot.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

// ================= TokenFall API (Glass Bridge integration) =================
// Modules register with (window.TokenFallReady = window.TokenFallReady || []).push(TF => ...).
const LOBBY = VILLAGE;
if (LOBBY.npcBounds) NPC_BOUNDS.lobby = LOBBY.npcBounds;

const TF = window.TokenFall = {
  THREE, scene, camera, renderer, hemi, sun, FOG, CAM_OFF, MAT, TX, GREEN_MATS, GRASS_U, PAVE_U, POOL_MAT, rnd, rr, timeU, keys, post: final.u, charScale: CHAR_SCALE, charLight, tween, skyU, SUN_DIR, shaftMat, get dust() { return dust; },
  INTER, PORTALS, WALK, COL, ZONE_LIGHTS, FADERS, AREAS, anim, life, mergeStatic, leaderboard: LEADERBOARD_API, get lobbySpots() { return LOBBY.minigameSpots || {}; },
  canvasTex, std, box, boxGeo, faceBox, plane, add, pointLight, ledSign, ledTex, signBoard, textTex, glowStrip, glowDisc,
  gate, portal, scatter, streetLamp, officeBlock, tree, colBox, colCirc, makeFader, talk, snapCamera, travel, blocked,
  get hero() { return hero; }, get zone() { return zone; }, get talking() { return !!dialog; }, get traveling() { return traveling; }, get walking() { return !!walkTo; },   // walking: a click-to-walk under way (walk-to.js: the map, a name, a chair)
  // the last Normal / Easy choice on the Glass Bridge or the carrom table: the default (Enter) the next time either asks
  get easy() { try { return localStorage.getItem('tokenfall.easy') === '1'; } catch (e) { return false; } },
  set easy(on) { try { localStorage.setItem('tokenfall.easy', on ? '1' : '0'); } catch (e) {} },
  zoneTick: {}, zoneLooks: {}, heroFloor: {}, zoneEnv: {}, ground: {}, onKey: null, worldCovers: 0, _on: { boot: [], enter: [], game: [] },
  on(evt, fn) { this._on[evt].push(fn); return fn; },
  fire(evt, e) { this._on[evt].forEach(f => f(e)); },
  boot() { this._on.boot.forEach(f => f()); },
  // called from setZone: per-zone fog/background/sun/hemi (defaults restored for zones without an env), then listeners
  enter(prev, z) {
    const e = this.zoneEnv[z] || {};
    const col = e.fog != null ? e.fog : FOG;
    scene.fog.color.set(col); scene.background.set(col);
    scene.fog.near = e.near != null ? e.near : 34; scene.fog.far = e.far != null ? e.far : 95;
    if (e.sun != null) sun.intensity = e.sun;
    if (e.hemi != null) hemi.intensity = e.hemi;
    if (e.hemiColor != null) hemi.color.set(e.hemiColor);
    if (prev !== z) this._on.enter.forEach(f => f(prev, z));
  },
  sys(text) { log('', text, true); },
  banner(title, sub) { showBanner(title, sub); },
  // close the iris on the hero, run cb while covered, open it again; input and portals are locked meanwhile. After cb the real loop draws three frames
  // before it opens (as travel() does): whatever cb switched on compiles or uploads on those, not on a frame the player sees. try/finally: it always opens.
  fade(cb) {
    traveling = true;
    Transit.cover({ at: heroOnScreen }).then(async () => {
      try { cb(); for (let n = frames, i = 0; frames < n + 3 && i < 40; i++) await yieldFrame(); }
      finally { traveling = false; Transit.reveal({ at: heroOnScreen }); }
    });
  },
  registerZone(key, o) {
    AREAS[key] = Object.assign({ key, cx: 0, cz: 0, name: key, sub: '', color: 0xffffff, ret: [0, 0], spawn: [0, 0] }, o);
    ZONE_LIGHTS[key] = ZONE_LIGHTS[key] || [];
    if (o.env) this.zoneEnv[key] = o.env;
    return AREAS[key];
  },
  // fn(x, z, y) -> ground height or null (a void); stored for the zone's tick to consult
  setGroundProvider(zoneKey, fn) { this.ground[zoneKey] = fn; },
  // a still, silent NPC (talk() on E, never wanders, never chats)
  addNPC(name, x, z, zoneKey, lines, look) {   // look: a model from CHARS (the default takes turns between the lobby's two)
    NPC_TALK[name] = lines; NPC_BOUNDS[zoneKey] = [x, z, x, z];
    const c = makeChar(name, x, z, { speed: 1, zone: zoneKey, look });
    c.wait = 1e12; c.mute = true; c.dir = 'down'; npcs.push(c); return c;
  },
};
// ---- carrom additions: lockPlayer, cameraTo / cameraRestore, sparkles ----
// lockPlayer(on): the hero stands where it is; no walking, no E prompt, no name tags or speech bubbles (the carrom table, any future table game)
let playerLocked = false;
TF.lockPlayer = (on) => { playerLocked = !!on; tagsEl.style.display = playerLocked ? 'none' : ''; return playerLocked; };
Object.defineProperty(TF, 'locked', { get: () => playerLocked });
// cameraTo(pos, look, ms, fov): eases the camera from where it is to a fixed view (fov kept unless given) and holds it, with the depth of field
// re-focused and softened for the close view; cameraRestore(ms): eases back to the follow camera (0 = at once). Runs in 'life', after the follow
// camera has been placed and before the frame is drawn, so it composes with anything else that nudges the camera (the bridge's shake).
const camFx = { on: false, mode: '', t: 0, dur: 1, from: null, to: null, cur: null };
const camEase = (k) => k * k * (3 - 2 * k), camRes = () => Math.max(4, rtScene.height / 135);
function camApply(p, l, fov, soften) {
  camera.position.copy(p); camera.lookAt(l);
  if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
  final.u.focus.value = p.distanceTo(l); final.u.maxR.value = camRes() * soften;
  camFx.cur = { p: p.clone(), l: l.clone(), fov };
}
TF.cameraTo = (pos, look, ms = 800, fov) => {
  const from = camFx.on && camFx.cur ? { p: camera.position.clone(), l: camFx.cur.l.clone(), fov: camera.fov } : { p: camera.position.clone(), l: camTarget.clone(), fov: camera.fov };
  Object.assign(camFx, { on: true, mode: 'to', t: 0, dur: Math.max(0.001, ms / 1000), from, to: { p: pos.clone(), l: look.clone(), fov: fov || camera.fov } });
};
TF.cameraRestore = (ms = 700) => {
  if (!camFx.on) return;
  if (ms <= 0) { camFx.on = false; camera.fov = CAM_VIEWS[camView].fov; camera.updateProjectionMatrix(); final.u.maxR.value = camRes(); snapCamera(); return; }
  Object.assign(camFx, { mode: 'back', t: 0, dur: ms / 1000, from: { p: camera.position.clone(), l: camFx.cur.l.clone(), fov: camera.fov } });
};
Object.defineProperty(TF, 'cameraHeld', { get: () => camFx.on });
life.push((T, dt) => {
  if (!camFx.on) return;
  camFx.t = Math.min(1, camFx.t + dt / camFx.dur);
  const k = camEase(camFx.t), f = camFx.from;
  if (camFx.mode === 'to') {
    const t = camFx.to;
    camApply(f.p.clone().lerp(t.p, k), f.l.clone().lerp(t.l, k), f.fov + (t.fov - f.fov) * k, 1 - 0.65 * k);
    if (camFx.t >= 1) camFx.mode = 'hold';
  } else if (camFx.mode === 'hold') camApply(camFx.to.p, camFx.to.l, camFx.to.fov, 0.35);
  else {   // 'back': towards the follow camera the main loop has just placed
    const liveP = camera.position.clone(), liveL = camTarget.clone(), liveFov = CAM_VIEWS[camView].fov;
    camApply(f.p.clone().lerp(liveP, k), f.l.clone().lerp(liveL, k), f.fov + (liveFov - f.fov) * k, 0.35 + 0.65 * k);
    if (camFx.t >= 1) { camFx.on = false; camera.fov = liveFov; camera.updateProjectionMatrix(); final.u.maxR.value = camRes(); }
  }
});
TF.sparkles = (...a) => { sparkles(...a); return scene.children[scene.children.length - 1]; };   // the twinkle that marks something playable; returns it, so a game can hide it while it plays
const _ready = window.TokenFallReady || [];
window.TokenFallReady = { push(f) { f(TF); } };
_ready.forEach(f => f(TF));

// ================= boot =================
// The boot splits at the player's choices. Before them, while the start menus are up (launcher/start.js): the world, everyone who does not depend
// on the pick, the boot hooks, and (behind the menus, where nobody is looking) the start zone's shader programs and sprite sheets. After them (the
// username is claimed): the hero and the three characters you did not pick, the zone, one hidden frame, then the hand-over: the username card
// fades straight onto the running game, with no loading screen between. A deep link or a reload skips the menus and keeps the loading screen.
const yieldFrame = () => new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 100); });   // the timeout keeps a hidden tab from stalling the load
// The character sheets are about 1.1 GB of GPU memory and 45 MB of download all together, and each place shows a handful. So:
//   the home set (the four picks, the two looks most places share, and whoever stands in the lobby) downloads at boot and stays on the GPU;
//   anyone else's sheet downloads the first time a place that has them is entered, under the trip's cover, and leaves the GPU when you leave that
//   place (its image stays decoded, so coming back is an upload under the cover, not a download).
// A texture exists for every look from the start (characters bind theirs when made); one whose image has not arrived has version 0, which three
// leaves undrawn, and it is marked for upload when the image comes in. Same pixels, same filtering: only when each sheet is fetched and held changes.
const HOME_LOOKS = new Set([...CharSelect.ROSTER.map((r) => r.id), 'aditya', 'sudhanshu']);   // the picks (PICKS, below) and the two shared looks
const sheetLoads = {};
function loadSheet(id) {   // -> Promise once both of id's images are decoded (a failed one resolves too, and stays undrawn)
  if (sheetLoads[id]) return sheetLoads[id];
  const one = (src, into) => new Promise((r) => { const im = into[id] || (into[id] = new Image()); if (im.complete && im.naturalWidth) return r(); im.onload = im.onerror = r; im.src = src; });
  return (sheetLoads[id] = Promise.all([one(window.CHAR_SHEETS[id], sheetImgs), one(window.CHAR_AUX[id], auxImgs)]).then(() => {
    if (sheetTex[id] && sheetImgs[id].naturalWidth) sheetTex[id].needsUpdate = true;
    if (auxTex[id] && auxImgs[id].naturalWidth) auxTex[id].needsUpdate = true;
  }));
}
const looksIn = (z) => new Set([...CHARS_MADE.filter((c) => c === hero || c.zone === z || c.zone.startsWith(z + '-')).map((c) => c.look), ...(TF.zoneLooks[z] ? TF.zoneLooks[z]() : [])]);   // z-ride: Pune's bike taxi; zoneLooks: looks a place makes only on arrival
const keepLooks = () => new Set([...HOME_LOOKS, ...looksIn('lobby')]);
// fetches (if need be) and puts on the GPU the sheets of the people in zone z that are not there yet, one per frame (travel() runs it under its cover)
async function uploadSheets(z) {
  const ids = [...looksIn(z)].filter((id) => sheetTex[id]);
  await Promise.all(ids.map(loadSheet));
  for (const id of ids) {
    if (renderer.properties.get(sheetTex[id]).__webglTexture) continue;
    renderer.initTexture(sheetTex[id]); renderer.initTexture(auxTex[id]);
    await yieldFrame();
  }
}
// after a trip has switched to zone z (still under the cover): the sheets of people neither here nor in the home set leave the GPU
function releaseSheets(z) {
  const keep = keepLooks(), here = looksIn(z);
  for (const id in sheetTex) {
    if (keep.has(id) || here.has(id) || !renderer.properties.get(sheetTex[id]).__webglTexture) continue;
    sheetTex[id].dispose(); auxTex[id].dispose();
  }
}
// Everything the first visible frame used to do, done before it: the start zone's sprite sheets go up to the GPU one per frame, then one hidden
// render links its shader programs and fills the shadow map. Only the people in the start zone are shown, the rule frame() applies, so the other
// zones' sheets stay un-uploaded (they go up under the travel fade, see loop.js).
async function warmUp() {
  for (const c of npcs) c.g.visible = c.zone === zone;
  await uploadSheets(zone);
  render(); gl.finish();
  await yieldFrame();
}
// The loading screen leaves as a 320 ms fade and slight zoom: opacity and transform only, run by the browser's compositor (anime.js's WAAPI animator),
// so a busy main thread cannot stall it. The `out` class lets the HUD show through it and ignores clicks (mode-cards.css). Removed when done, or after
// 700 ms whatever happens, so it can never be left covering the game.
function hideLoading() {
  const el = document.getElementById('loading');
  return new Promise((done) => {
    el.classList.add('out');
    setTimeout(done, 700);
    anime.waapi.animate(el, { opacity: 0, scale: 1.04, duration: REDUCED_MOTION ? 1 : 320, ease: 'out(3)', onComplete: done });
  }).then(() => el.remove());
}
// The hand-over: after the start menus their last card (the username's welcome) is still up, over the loading screen. The loading screen goes at once,
// unseen, the running game draws a couple of frames under the card, and the card fades straight onto it (window.TokenFallHandover, launcher/start.js).
// Without the menus the loading screen fades as it always has.
function handOver() {
  if (!window.TokenFallHandover) return hideLoading();
  document.getElementById('loading').remove();
  return yieldFrame().then(yieldFrame).then(() => window.TokenFallHandover());
}

// The four you can pick (launcher/char-select-screen.js) are lobby regulars too: three of them walk the lobby, the fourth is you. Everyone else is made
// before the pick, in the order they always were: the regulars without a model of their own take turns between two looks in the order they are made
// (characters.js npcLooks), and the boot hooks make more of them (encounter.js), so the order is what keeps each one's look.
const PICKS = CharSelect.ROSTER.map((r) => r.id);
let picksAt = 0;   // where in npcs the three picks you did not choose go: straight after the lobby's other regulars, as before
function makeCrowd() {
  npcs = NPC_NAMES.filter((n) => n !== 'gaurav' && !PICKS.includes(n))   // Gaurav works in the US office now (below)
    .map(n => { const s = randomSpot(), c = makeChar(n, s.x, s.z, { speed: 2.2, look: CHARS[n] ? n : undefined }); c.wait = Math.random() * 3000; return c; });
  picksAt = npcs.length;
  for (const [n, x, z] of [['rahul.k', -4, -8.4], ['meera_s', 3.4, -9], ['devansh', -4, 5.6]]) { const c = makeChar(n, x, -300 + z, { speed: 2.1, zone: 'lab' }); c.wait = Math.random() * 3000; npcs.push(c); }
  for (const [n, x, z] of [['tanvi.p', -3.4, -6], ['omkar_s', 2, -4.4], ['neha.j', -.2, 10.9]]) { const c = makeChar(n, x, -600 + z, { speed: 2.1, zone: 'lab4' }); c.wait = Math.random() * 3000; npcs.push(c); }   // the fourth floor (office-hq4.js)
  for (const [n, x, z] of [['ananya.r', 288, 8.4], ['kabir_m', 296, 8.6], ['sneha.d', 318.4, 2]]) { const c = makeChar(n, x, z, { speed: 1.9, zone: 'pune' }); c.wait = Math.random() * 3000; npcs.push(c); }
  // the senior folk (Bigshot-npcs): three in the HQ, three at ABZ, and Baljeet, Salim, Brian, Rohit and Gaurav in the US office, each in their own sprite; they wander the floor like the others
  for (const [id, zone, x, z] of [['murali', 'lab', -2, -306], ['salim', 'us', -305, -296], ['amit', 'abz', 6, 293], ['jacintha', 'lab', 3, -312], ['kartik', 'lab', 1, -288.3],
    ['arvind', 'blr', AREAS.blr.cx + 1.5, AREAS.blr.cz + 1.2], ['rajiv', 'abz', -4, 302], ['brian', 'us', -295, -300], ['baljeet', 'us', -300, -298], ['rohit', 'us', -302, -303], ['gaurav', 'us', -297, -295]]) {
    const name = CHARS[id].name, c = makeChar(name, x, z, { speed: 1.8, zone, look: id }); c.wait = Math.random() * 3000; npcs.push(c);
  }
  for (const [n, x, z] of [['sana.k', 7.4, 298.6], ['arjun_p', -.3, 291.6]]) { const c = makeChar(n, x, z, { speed: 2.1, zone: 'abz' }); c.wait = Math.random() * 3000; npcs.push(c); }
  for (const [n, x, z] of BLR_TEAM) { const c = makeChar(n, AREAS.blr.cx + x, AREAS.blr.cz + z, { speed: 2, zone: 'blr' }); c.wait = Math.random() * 3000; npcs.push(c); }   // the Bengaluru team (office-blr.js)
  for (const [n, x, z] of CB3_TEAM) { const c = makeChar(n, AREAS.cb3.cx + x, AREAS.cb3.cz + z, { speed: 2, zone: 'cb3' }); c.wait = Math.random() * 3000; npcs.push(c); }   // the third-floor team (office-cb3.js)
  // Pune's street walkers (pune.js puneWalkers): round a junction or over the khau galli, always on a zebra. Last, and each in a look of its own, so
  // nobody made before them changes
  for (const w of PUNE_WALKERS) { const p = w.pts[w.at], c = makeChar(w.name, p.x, p.z, { speed: 1.7, zone: 'pune', look: w.look }); c.route = { pts: w.pts, i: w.at }; c.wait = 600 * w.at; npcs.push(c); traffic.walkers.push(c); }
}
// the picks you did not choose, into the lobby (each wears its own model, so making them now changes nobody's look)
function makePicks(look) {
  const picks = CharSelect.npcNames(NPC_NAMES.filter((n) => PICKS.includes(n)), look)
    .map(n => { const s = randomSpot(), c = makeChar(n, s.x, s.z, { speed: 2.2, look: CHARS[n] ? n : undefined }); c.wait = Math.random() * 3000; return c; });
  npcs.splice(picksAt, 0, ...picks);
}
// Behind the start menus the player is busy for a while and nothing of the game shows: the lobby's shader programs are linked now (one hidden frame
// from where the hero will stand, with the lobby's own lamps lit, as on the first real frame: the light count is part of every program) and the
// sprite sheets of everyone who can stand in the lobby (its regulars and all four picks) go up to the GPU, one per frame. What is left after the
// username is then a few small programs, under the welcome card. Only with the menus: a deep link or a reload has nothing to hide it behind, and
// warmUp does it all for the zone it opens on.
async function prewarm() {
  if (!document.documentElement.classList.contains('tf-menu')) return;
  camTarget.set(LOBBY.spawn[0], CAM_VIEWS[camView].y, LOBBY.spawn[1]);
  zoneLook('lobby'); resize();
  camera.position.copy(camTarget).add(CAM_OFF); camera.lookAt(camTarget);
  for (const c of npcs) c.g.visible = c.zone === 'lobby';
  render(); gl.finish();
  await yieldFrame();
  const ids = Object.keys(sheetTex).filter((id) => keepLooks().has(id));
  await Promise.all(ids.map(loadSheet));
  for (const id of ids) {
    if (renderer.properties.get(sheetTex[id]).__webglTexture) continue;
    renderer.initTexture(sheetTex[id]); renderer.initTexture(auxTex[id]);
    await yieldFrame();
  }
}

const fontsReady = document.fonts ? Promise.race([Promise.all([document.fonts.load('600 24px "Baloo 2"'), document.fonts.load('400 18px Poppins'), document.fonts.load('700 18px Poppins')]), new Promise(r => setTimeout(r, 2000))]) : Promise.resolve();
const sheetImgs = {}, auxImgs = {}, sheetReady = Promise.all([...HOME_LOOKS].filter((id) => window.CHAR_SHEETS[id]).map(loadSheet));   // the home set; the rest as places need them (uploadSheets)
Promise.all([fontsReady, sheetReady]).then(() => {
  buildTextures(); buildMaterials();
  // premultiplied alpha + mipmaps + anisotropy: no dark or light fringe at the edge, no shimmer when a figure is far or turns
  for (const id of Object.keys(window.CHAR_SHEETS)) {
    const im = sheetImgs[id] || (sheetImgs[id] = new Image()), ai = auxImgs[id] || (auxImgs[id] = new Image());   // a look not fetched yet: its Image is filled by loadSheet later
    const t = sheetTex[id] = new THREE.Texture(im); t.premultiplyAlpha = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy()); if (im.naturalWidth) t.needsUpdate = true;
    const a = auxTex[id] = new THREE.Texture(ai); a.magFilter = a.minFilter = THREE.LinearFilter; a.generateMipmaps = false; if (ai.naturalWidth) a.needsUpdate = true;   // data, not colour: never premultiplied, never mipmapped
  }
  tagBuilt('lobby', () => LOBBY.build()); buildAreas();
  Greenery.flush();   // High: the leaves and the grass, merged where each tree finally stands (greenery.js); nothing on the other tiers
  groundContacts(scene, (x, z) => Math.abs(x) < 70 && Math.abs(z) < 70);   // contact shadows under everything that stands on a floor (grounding.js); the lobby has its own
  ZoneMaps.capture();   // every mesh's footprint for the maps of the other places (zone-maps.js), while they are still single meshes
  ZoneMaps.prepare(zone);   // and the start place's minimap plan from it, before the game shows: drawn on the first visible frames it stalled one
  trimCasters(); mergeStatic(); collapseMaterialGroups(); zoneRoots(); buildDust(); buildLife();
  applyTextureRefines(); softenTextures();
  makeCrowd();
  TF.boot(); trimCasters();
  COLG.on = true;   // the world is built: collider tests by cell from now on (geometry.js)   // again for what the minigames add at boot. No boot hook reads the hero then: they look it up when they run
  for (const [k, r] of Object.entries(LOBBY.returns)) AREAS[k].ret = r;
  return prewarm();
}).then(() => window.TokenFallStart || Promise.resolve())   // the hero waits for the player's pick and name (launcher/char-select-screen.js, launcher/username-screen.js)
.then(() => {
  const look = CharSelect.getChoice();
  const uname = (window.UsernameScreen && window.UsernameScreen.saved()) || '';   // the username chosen after the character pick (launcher/username-screen.js); the character's id if none
  hero = makeChar(uname || look, LOBBY.spawn[0], LOBBY.spawn[1], { me: true, look });
  hero.look = look;
  hero.dir = LOBBY.spawnDir; hero.zone = 'lobby';
  makePicks(look);
  const q = new URLSearchParams(location.search);
  if (q.get('zone') && AREAS[q.get('zone')]) { const a = AREAS[q.get('zone')], sp = a.spawn || [0, 4.6]; hero.x = a.cx + sp[0]; hero.y = a.cz + sp[1]; hero.zone = q.get('zone'); }
  if (q.get('at')) { const [ax, az] = q.get('at').split(',').map(Number); hero.x = ax; hero.y = az; }
  // back from a Graphics change (settings.js reloads the page): where you stood, facing the same way, in the same camera view
  let back = null; try { back = JSON.parse(sessionStorage.getItem('tf.resume') || 'null'); sessionStorage.removeItem('tf.resume'); } catch (e) {}
  if (back && (back.zone === 'lobby' || AREAS[back.zone]) && isFinite(back.x) && isFinite(back.y)) {
    hero.x = back.x; hero.y = back.y; hero.zone = back.zone; hero.dir = back.dir || 'down';
    if (CAM_VIEWS[back.cam]) { camView = back.cam; CAM_OFF.copy(CAM_VIEWS[camView].off); camera.fov = CAM_VIEWS[camView].fov; camera.updateProjectionMatrix(); }
  }
  setZone(hero.zone); resize(); snapCamera();
  return warmUp();
}).then(() => {
  // the world is ready: lift the black fade under whatever covers it (no transition, so no flash of black), start the loop, then hand over
  fadeEl.style.transition = 'none'; fadeEl.style.opacity = 0; void fadeEl.offsetWidth; fadeEl.style.transition = '';
  requestAnimationFrame(t => { last = t; frame(t); });
  return handOver();
}).then(() => {
  showBanner('TokenFall', 'Main Plaza');
  log('', 'Welcome to TokenFall! Walk through a glowing gate to visit an area.', true);
  setTimeout(() => say(npcs[0], `hi ${hero.name === hero.look ? CHARS[hero.look].name : hero.name}! 👋`), 1800);
});
