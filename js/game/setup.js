// TokenFall: renderer, scene, fog, camera views and the seeded random numbers everything else uses.
// Classic script: shares one global scope with the other js/game files, loaded in order by index.html.

// ================= setup =================
// round things look round, to match the smooth 3D characters: anything built with 6+ sides gets at least `min` (fewer is a deliberate shape: a pyramid roof, a prism)
const smoother = (C, at) => class extends C { constructor(...a) { for (const [i, m] of at) if (a[i] === undefined || (a[i] >= 6 && a[i] < m)) a[i] = m; super(...a); } };
THREE.CylinderGeometry = smoother(THREE.CylinderGeometry, [[3, 28]]);
THREE.ConeGeometry = smoother(THREE.ConeGeometry, [[2, 28]]);
THREE.SphereGeometry = smoother(THREE.SphereGeometry, [[1, 28], [2, 18]]);
THREE.TorusGeometry = smoother(THREE.TorusGeometry, [[2, 14], [3, 40]]);
// the world matrices, kept up to date only where something moved. three.js recomposes every object's matrix from its position, rotation and
// scale on every frame, then multiplies it into the world matrix, for all ~9,000 objects in every zone, moving or not: a third of the frame's
// CPU. Here an object recomposes only when its position, quaternion or scale differ from what its matrix was last made from, and its world
// matrix is remade only then, or when its parent's was. Same results as three's own (anything set through .matrix by hand still says so with
// matrixWorldNeedsUpdate, as three asks), at the cost of ten number compares per still object
{
  const P = THREE.Object3D.prototype;
  // recompose the local matrix only if position, quaternion or scale changed since it was last made (updateMatrix flags the world matrix stale)
  const local = (o) => {
    const p = o.position, q = o.quaternion, s = o.scale;
    let c = o._mc;
    if (!c) c = o._mc = new Float64Array(10).fill(NaN);
    if (p.x !== c[0] || p.y !== c[1] || p.z !== c[2] || q._x !== c[3] || q._y !== c[4] || q._z !== c[5] || q._w !== c[6] || s.x !== c[7] || s.y !== c[8] || s.z !== c[9]) {
      o.updateMatrix();
      c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
    }
  };
  P.updateMatrixWorld = function (force) {
    if (this._zr === true && this.visible === false && !force) return;   // a place not shown (effects.js zoneRoots): brought up to date when it is shown again
    if (this.matrixAutoUpdate) local(this);
    if (this.matrixWorldNeedsUpdate || force) {
      if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      this.matrixWorldNeedsUpdate = false; force = true;
    }
    const ch = this.children;
    for (let i = 0, n = ch.length; i < n; i++) ch[i].updateMatrixWorld(force);
  };
  // getWorldPosition and friends climb to the scene through here: three's own recomposed every ancestor, the scene included, which flagged
  // the whole scene stale for the next frame (a full remake of every world matrix, any frame anything asked where it was)
  P.updateWorldMatrix = function (updateParents, updateChildren) {
    const parent = this.parent;
    if (updateParents === true && parent !== null) parent.updateWorldMatrix(true, false);
    if (this.matrixAutoUpdate) local(this);
    if (parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(parent.matrixWorld, this.matrix);
    if (updateChildren === true) { const ch = this.children; for (let i = 0, n = ch.length; i < n; i++) ch[i].updateWorldMatrix(false, true); }
  };
}
const canvas = document.getElementById('c');
// ================= quality tier =================
// 3 ultra (the High setting: today's look and more: textured grass, leafy bushes and trees, finer props, sharper shadows, up to a pixel ratio of 2),
// 2 high (desktop, today's look: the Medium setting), 1 mid (fewer blur taps), 0 low (phones and weak machines: 1024 shadows, light bloom, fewer lamps,
// no tiny shadow casters; the Low setting also thins the traffic and the clutter). The player's Graphics setting (Settings: Low / Medium / High, saved
// as tokenfall.quality; changing it reloads the page where you stand, settings.js) picks it; without one it is picked here from the device, the GPU's
// texture limit, the core count and a ~5 ms CPU benchmark. loop.js steps it down if frames stay slow. ?q=0|1|2|3 forces it.
const MOBILE = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));   // iPadOS reports a Mac
const glAttrs = { alpha: false, depth: true, stencil: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };   // three's defaults
const gl = canvas.getContext('webgl2', glAttrs) || canvas.getContext('webgl', glAttrs);
const GPU_MAX_TEX = gl.getParameter(gl.MAX_TEXTURE_SIZE);
if (MOBILE) { const gp = gl.getParameter.bind(gl); gl.getParameter = p => p === gl.MAX_TEXTURE_SIZE ? Math.min(2048, GPU_MAX_TEX) : gp(p); }   // three then halves the 4096 atlases on upload: ~4x less texture memory on phones
const BENCH_MS = (() => { const t = performance.now(); let s = 0; for (let i = 0; i < 2e6; i++) s += Math.sqrt(i) * Math.sin(i); return performance.now() - t + s * 0; })();   // s * 0 keeps the loop from being optimised away
const QUALITY = [
  // lamps: how many of a zone's point lights are lit at once, the nearest to you (capLamps, loop.js): each lit one costs every pixel of every lit surface
  { name: 'low', shadow: 1024, dofTaps: 12, aoTaps: 5, bloomWide: false, lamps: 4, smallCast: .35 },
  { name: 'mid', shadow: 2048, dofTaps: 24, aoTaps: 8, bloomWide: true, lamps: 10, smallCast: .1 },   // smallCast: below this radius (m) a thing casts no shadow (a 20 cm cup's shadow is a few blurred texels; each caster is a draw in the shadow pass)
  { name: 'high', shadow: 2048, dofTaps: 36, aoTaps: 10, bloomWide: true, lamps: 12, smallCast: .1 },
  { name: 'ultra', shadow: 4096, dofTaps: 36, aoTaps: 12, bloomWide: true, lamps: 16, smallCast: .05 },
];
const GFX_KEY = 'tokenfall.quality', GFX_TIER = { low: 0, medium: 2, high: 3 };
const GFX = (() => { try { const v = localStorage.getItem(GFX_KEY); return GFX_TIER[v] != null ? v : null; } catch (e) { return null; } })();   // the player's choice, or null: picked for the device
const cores = navigator.hardwareConcurrency || 4;
let tier = GFX ? GFX_TIER[GFX] : MOBILE ? (cores >= 8 && GPU_MAX_TEX >= 8192 && BENCH_MS < 25 ? 1 : 0) : (cores >= 4 && GPU_MAX_TEX >= 8192 && BENCH_MS < 30 ? 2 : 1);
{ const f = new URLSearchParams(location.search).get('q'); if (f !== null && QUALITY[+f]) tier = +f; }
let Q = QUALITY[tier];
// how much of the world is built, fixed for the visit (it is made once; Q can still step down at run time): 0 Low (thinner traffic, fewer small
// things), 1 Medium (today's world, also what a device gets with no setting), 2 High (the textured greenery and finer props, js/game/greenery.js)
const DETAIL = GFX === 'low' || (tier === 0 && new URLSearchParams(location.search).get('q') === '0') ? 0 : tier === 3 ? 2 : 1;
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: 'high-performance' });
renderer.info.autoReset = false;   // the post passes render many times a frame: loop.js resets once per frame so the counts cover the whole frame
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;   // PCF honours shadow.radius (PCFSoft ignores it): soft-edged shadows like the characters' render
const PR = Math.min(window.devicePixelRatio || 1, tier === 3 ? 2 : 1.5);   // High draws at the screen's own sharpness (up to 2)
// drops render resolution if the machine can't keep up, and on a high-dpi desktop at the high tier raises it toward a pixel ratio of 2 (RES_MAX) while frames stay fast
let RES_MAX = tier >= 2 ? Math.min(window.devicePixelRatio || 1, 2) / PR : 1;
let resScale = 1, ftAcc = 0, ftN = 0;

const scene = new THREE.Scene();
const FOG = 0xdde5ea;   // neutral cool haze until Daylight applies the mood
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.Fog(FOG, 34, 95);
// two camera views, V switches: a low over-the-shoulder third person (default) and the original high overview
const CAM_VIEWS = [{ off: new THREE.Vector3(0, 3.6, 7), fov: 48, y: 1.35 }, { off: new THREE.Vector3(0, 10.5, 24.5), fov: 26, y: .87 }];   // y: the look-at height, about four fifths up the hero (head at CHAR_TOP in characters.js ~1.65 m; it was 1.4 / .9 for a 1.7 m one)
let camView = 0;
const camera = new THREE.PerspectiveCamera(CAM_VIEWS[0].fov, 16 / 9, .5, 220);
const CAM_OFF = CAM_VIEWS[0].off.clone();

// ================= motion (anime.js v4) =================
// anime's own requestAnimationFrame loop is off: frame() in loop.js calls anime.engine.update(), so every tween advances on the same frame as the render.
anime.engine.useDefaultMainLoop = false;
const REDUCED_MOTION = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);   // near-zero durations for people who ask for less motion
const liveTweens = new WeakMap();
// tween(target, { prop: end }, ms, { ease, onUpdate, onComplete }): one tween per target, so starting a new one cancels the one in flight (rapid input never stacks)
function tween(target, props, ms, o = {}) {
  const prev = liveTweens.get(target); if (prev) prev.cancel();
  const a = anime.animate(target, Object.assign({ ease: 'inOut(2)' }, props, o, { duration: REDUCED_MOTION ? 1 : Math.max(1, ms) }));
  liveTweens.set(target, a); return a;
}

let seed = 1337;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);
