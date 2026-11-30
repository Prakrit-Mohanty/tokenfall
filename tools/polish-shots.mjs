#!/usr/bin/env node
// Named views for visual checks of the scenery (the demo-polish pass): the station's backdrop, the train, the planes, Pune's traffic.
//   node tools/polish-shots.mjs <outDir> [--base http://localhost:8092] [--only platform,airport]
// Each view loads ?zone=<zone>&q=2 (&at=x,z), seeds Math.random, waits for the models, then either keeps the follow camera or holds a fixed
// one (cam: [x, y, z, lookX, lookY, lookZ]). Time runs (these views check moving things), so `setup` can put a moving thing where it is wanted.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const OUT = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i > 0 ? argv[i + 1] : d; };
const BASE = opt('base', 'http://localhost:8092');
const ONLY = opt('only', '');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const VIEWS = [
  { name: 'platform', zone: 'lobby', at: [-2, -46.6] },                                        // the follow camera on the platform, looking north over the line
  { name: 'platform-wide', zone: 'lobby', at: [-2, -46.6], cam: [-14, 7, -36, 6, 3, -110] },   // a high look over the station to the country beyond
  { name: 'platform-east', zone: 'lobby', at: [12, -46.6], cam: [2, 3.2, -44.6, 30, 3, -70] }, // along the platform, the line running off east
  { name: 'bridge', zone: 'lobby', at: [0, -36] },
  { name: 'country', zone: 'lobby', at: [-2, -46.6], cam: [-4, 9, -42, 0, 4, -150], focus: 90 },                 // the far country, in focus
  { name: 'country-night', zone: 'lobby', at: [-2, -46.6], cam: [-4, 9, -42, 0, 4, -150], focus: 90, hour: 21 },                                              // from the arched bridge
  // the goods train on the branch line, put mid-crossing
  { name: 'far-train', zone: 'lobby', at: [-2, -46.6], cam: [-4, 6.5, -44, 4, 1, -74], focus: 30, wait: 3500, setup: "const f = () => { const T = window.farTrainState; if (!T || !T.len) return setTimeout(f, 100); T.wait = 0; setTimeout(() => { T.x = 20; }, 50); }; f();" },
  { name: 'sky-plane', zone: 'lobby', at: [0, 13], cam: [0, 4, 24, 0, 22, -20], wait: 3000, setup: "const f = () => { const P = window.skyPlaneState; if (!P) return setTimeout(f, 100); P.t = 0; setTimeout(() => { P.from.set(-190, 26, -10); P.to.set(190, 29, -10); P.g.rotation.y = 0; P.k = .34; }, 60); }; f();" },
  { name: 'sky-plane-shadow', zone: 'lobby', at: [0, 13], wait: 3000, setup: "const f = () => { const P = window.skyPlaneState; if (!P) return setTimeout(f, 100); P.t = 0; setTimeout(() => { const d = SUN_DIR.clone().normalize(), c = new THREE.Vector3(d.x * 27 / d.y, 27, 8 + d.z * 27 / d.y); P.from.copy(c).x -= 200; P.to.copy(c).x += 200; P.g.rotation.y = 0; P.k = .34; }, 60); }; f();" },
  // the flypast (TokenFall.flypast, ?plane): the plane sent across in front of the hero, the camera tilted up to watch it
  { name: 'flypast', zone: 'lobby', wait: 6200, setup: "const f = () => TokenFall.flypast ? TokenFall.flypast() : setTimeout(f, 100); f();" },
  { name: 'flypast-platform', zone: 'lobby', at: [-2, -46.6], wait: 6200, setup: "const f = () => TokenFall.flypast ? TokenFall.flypast() : setTimeout(f, 100); f();" },
  { name: 'lobby-sky', zone: 'lobby', at: [0, 13], cam: [0, 4, 24, 0, 16, -30] },               // the plaza, looking up into the sky
  { name: 'loco', zone: 'lobby', at: [12, -46.6], cam: [17.5, 1.7, -45.4, 14.6, .9, -50.4], focus: 6 },   // the locomotive's wheels close up
  // pulling away: the departure (station.js) started by hand, the camera riding alongside the driving wheels, then a wide one of the steam
  { name: 'loco-run', zone: 'lobby', at: [12, -46.6], wait: 1700, setup: "lobbyStation.state.phase = 2; lobbyStation.state.t0 = T - .9; life.push(() => { const x = lobbyStation.train.position.x; camera.position.set(x + 17.5, 1.7, -45.4); camera.lookAt(x + 14.6, .9, -50.4); final.u.focus.value = 6; });" },
  ...[0, 1.2, 2.4].map((x, i) => ({ name: `loco-turn-${i}`, zone: 'lobby', at: [12, -46.6], cam: [15.2, 1.5, -46.2, 14.6, .9, -50.4], focus: 5, setup: `life.push(() => LOCO_RIG && LOCO_RIG.roll(${x}));` })),   // the rods at three crank angles: they should stay on the pins
  { name: 'loco-steam', zone: 'lobby', at: [-6, -46.6], wait: 1900, setup: "lobbyStation.state.phase = 2; lobbyStation.state.t0 = T - .9; life.push(() => { camera.position.set(-8, 4.5, -38); camera.lookAt(14, 3, -50.4); final.u.focus.value = 20; });" },
  { name: 'airport', zone: 'airport' },
  // out of the window from the lounge chairs: the second runway's plane on final and on its takeoff roll (T, the game clock, set so the shot lands there)
  { name: 'airport-landing', zone: 'airport', cam: [-297.9, 2.35, -3.3, -299.5, 6, -60], focus: 60, setup: 'T = 17.6;' },
  { name: 'airport-downwind', zone: 'airport', cam: [-297.9, 2.35, -3.3, -299.5, 6, -60], focus: 60, setup: 'T = 10;' },
  { name: 'airport-takeoff', zone: 'airport', cam: [-297.9, 2.35, -3.3, -299.5, 6, -60], focus: 60, setup: 'T = 1.5;' },
  { name: 'pune', zone: 'pune' },
  { name: 'pune-street', zone: 'pune', cam: [328, 8, 17, 372, 0, 15], focus: 25, wait: 4000 },        // the main road east of Crescent Bay: traffic and parked cars
  { name: 'pune-kerb', zone: 'pune', cam: [419, 2.6, 17.5, 427, .6, 21.3], focus: 9, wait: 4000 },         // a close look at the kerbside cars near the bus stop
  { name: 'pune-junction', zone: 'pune', cam: [348, 13, 9, 362, 0, 18], focus: 18, wait: 6000 },
];

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
fs.mkdirSync(OUT, { recursive: true });
for (const v of VIEWS) {
  if (ONLY && !ONLY.split(',').includes(v.name)) continue;
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await page.evaluateOnNewDocument(() => { let s = 4242; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  const q = `zone=${v.zone}&q=2${v.at ? `&at=${v.at.join(',')}` : ''}${v.hour != null ? `&hour=${v.hour}` : ''}`;
  await page.goto(`${BASE}/index.html?${q}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !document.getElementById('loading') && window.TokenFall && window.TokenFall.hero, { timeout: 180000, polling: 100 });
  await page.waitForNetworkIdle({ idleTime: 1500, timeout: 120000 }).catch(() => {});
  await page.evaluate((v) => {
    ftAcc = -1e12; dust.visible = false;
    for (const id of ['help', 'party', 'chat']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    if (v.cam) {
      const [x, y, z, lx, ly, lz] = v.cam, at = new THREE.Vector3(lx, ly, lz);
      life.push(() => { camera.position.set(x, y, z); camera.lookAt(at); final.u.focus.value = v.focus || camera.position.distanceTo(at) * .5; });
    }
    if (v.setup) (0, eval)(v.setup);
  }, v);
  await new Promise((r) => setTimeout(r, v.wait || 2500));
  await page.screenshot({ path: path.join(OUT, `${v.name}.png`) });
  process.stderr.write(`${v.name}${errs.length ? '  ERRORS: ' + errs.slice(0, 3).join(' | ') : ''}\n`);
  await ctx.close();
}
await browser.close();
