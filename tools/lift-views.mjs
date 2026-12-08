#!/usr/bin/env node
// TokenFall: the views out of the lift's open doors (lift-car.js), rendered from the game itself so each floor's picture is that floor:
//   node tools/lift-views.mjs [--base http://127.0.0.1:8765] [--floors G,2,3,4] [--out assets/lift]
// For each floor it loads the game at High (?q=3), stands an eye-level camera in that floor's lift doorway looking out across the landing, and
// draws one frame through the game's own lighting and post (ink lines, contact shadows, bloom, grade). Everybody is hidden and nothing is faded;
// the offices, built open-topped for the camera above, get a ceiling for the shot (warm plaster with LED panels); the Crescent Bay lobby has its own.
// The lens is shifted rather than tilted, as an architectural photographer would, so walls stay upright and the horizon sits where your eye is in
// the car. Rendered at 2x and scaled down (sharp, Lanczos) for clean edges, saved as <out>/<floor>.webp. Run the dev server first (npm run dev).
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const BASE = opt('base', 'http://127.0.0.1:8765');
const OUT = opt('out', 'assets/lift');
const ONLY = opt('floors', 'G,2,3,4').split(',');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1100, H = 1600;   // the doorway in lift-car.js is 610 x 890: this is its shape, sharp on a 2x screen at any window size

// where each lift's doors are, which way they open, and where the hero stands meanwhile (unseen: it only centres the sun's shadows and picks the lit lamps)
// as functions run in the page, on its AREAS and CB; the numbers are the lifts' own in office-hq.js, office-cb3.js, office-hq4.js and crescent-bay.js
const FLOORS = {
  G: { zone: 'pune', ceil: null, at: `(() => { const a = AREAS.pune, x = a.cx + CB.X0 + 23.8 - .07, z = a.cz + CB.Z0 - 5.7; return { door: [x, z], dir: [-1, 0], hero: [a.cx + CB.X0 + 23, a.cz + CB.Z0 + 2] }; })()` },
  2: { zone: 'lab', ceil: 3.1, at: `(() => { const a = AREAS.lab, x = a.cx - 1.54, z = a.cz + 13.58 - .12; return { door: [x, z], dir: [0, -1], hero: [x, z - 5] }; })()` },
  3: { zone: 'cb3', ceil: 3.1, at: `(() => { const a = AREAS.cb3, x = a.cx - 1.47, z = a.cz + 13.58 - .12; return { door: [x, z], dir: [0, -1], hero: [x, z - 5] }; })()` },
  4: { zone: 'lab4', ceil: 3.1, at: `(() => { const a = AREAS.lab4, x = a.cx - 1.47, z = a.cz + 13.3 - .12; return { door: [x, z], dir: [0, -1], hero: [x, z - 5] }; })()` },
};

fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ready = (page) => page.waitForFunction(() => !document.getElementById('loading') && window.TokenFall && window.TokenFall.hero, { timeout: 180000, polling: 200 });
for (const f of ONLY) {
  const fl = FLOORS[f]; if (!fl) { console.error(`no floor ${f}`); continue; }
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });   // drawn at 2x the final size (2200 x 3200: High's pixel ratio of 2), then scaled down
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${BASE}/index.html?zone=${fl.zone}&q=3`, { waitUntil: 'domcontentloaded', timeout: 120000 }); await ready(page);
  await page.waitForNetworkIdle({ idleTime: 1500, timeout: 120000 }).catch(() => {});
  const at = await page.evaluate(fl.at);
  await page.evaluate((at, ceil) => {
    hero.x = at.hero[0]; hero.y = at.hero[1]; snapCamera(); capLamps();
    ftAcc = -1e12; resScale = 1; RES_MAX = 1; resize();   // hold the resolution where it is
    if (typeof dust !== 'undefined') dust.visible = false;
    for (const fd of FADERS) fd.test = () => false;     // every wall, room and tree solid
    const eye = 1.55, [dx, dz] = at.dir, x = at.door[0] + dx * .12, z = at.door[1] + dz * .12;
    // the ceiling the open-topped offices leave out: warm plaster and a grid of square LED panels in pale trims (the walls run up past it)
    if (ceil) {
      const g = new THREE.Group(); g.name = 'liftViewCeiling';
      const plaster = new THREE.MeshStandardMaterial({ color: 0xf2ece3, roughness: .95, emissive: 0xfff2e0, emissiveIntensity: .32 });
      const led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 2.4, roughness: .4 });
      const rim = new THREE.MeshStandardMaterial({ color: 0xd9d3ca, roughness: .6 });
      const c = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), plaster); c.rotation.x = Math.PI / 2; c.position.set(x, ceil, z - 40); g.add(c);
      for (let i = -6; i <= 6; i++) for (let j = 0; j < 14; j++) {
        const px = x + i * 2.8 + .2, pz = z - 1.6 - j * 2.8;
        const r = new THREE.Mesh(new THREE.PlaneGeometry(.66, .66), rim); r.rotation.x = Math.PI / 2; r.position.set(px, ceil - .015, pz); g.add(r);
        const p = new THREE.Mesh(new THREE.PlaneGeometry(.58, .58), led); p.rotation.x = Math.PI / 2; p.position.set(px, ceil - .03, pz); g.add(p);
      }
      g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); g.userData.dyn = true; scene.add(g);
    }
    const look = new THREE.Vector3(x + dx * 10, eye, z + dz * 10);
    life.push(() => {
      hero.g.visible = false; for (const c of npcs) c.g.visible = false;
      camera.position.set(x, eye, z); camera.up.set(0, 1, 0); camera.lookAt(look);
      // a shifted lens: the frustum's centre (the horizon) 40% down the picture, so the walls stay upright
      const w = innerWidth, h = innerHeight;
      camera.fov = 70; camera.aspect = w / (h * 1.2); camera.setViewOffset(w, h * 1.2, 0, h * .2, w, h); camera.updateProjectionMatrix();
      final.u.focus.value = 4.5; final.u.farStart.value = 26; final.u.farRange.value = 40; final.u.edgeBlur.value = 0;
    });
  }, at, fl.ceil);
  await new Promise((r) => setTimeout(r, 5000));
  const url = await page.evaluate(() => { render(); return canvas.toDataURL('image/png'); });
  const png = Buffer.from(url.split(',')[1], 'base64');
  const file = path.join(OUT, `${f}.webp`);
  await sharp(png).resize(W, H, { kernel: 'lanczos3' }).webp({ quality: 86, effort: 6 }).toFile(file);
  console.error(`${f}: ${file} (${(fs.statSync(file).size / 1024) | 0} KB)${errs.length ? ' · page errors: ' + errs.join(' | ') : ''}`);
  await ctx.close();
}
await browser.close();
