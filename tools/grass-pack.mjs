#!/usr/bin/env node
// Packs grass.glb (a sculpted patch of ~13,000 grass blades, about 0.9 x 1 m, 190k triangles: far too heavy to plant across a lawn) for the High
// tier's lawns, embedded in js/models/grass-tex.js:
//   GRASS_GEO  the patch itself, simplified (meshoptimizer) to about 2,000 triangles, centred, its foot at y = 0: positions only, the game
//              tints it with the lawn's own colour and mood (greenery.js); base64 Float32 positions and Uint16 indices
//   GRASS_TEX.ground  the middle of the patch straight from above, lit in grey: the lawn's own close detail under it (geometry.js grassSurface)
//   node tools/grass-pack.mjs [ratio]   (default .012)
import puppeteer from 'puppeteer-core';
import { NodeIO } from '@gltf-transform/core';
import { join, weld, simplify, flatten } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
const port = srv.address().port;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${port}/tools/grass-bake.html`);
await page.waitForFunction(() => window.bake && window.THREE && THREE.GLTFLoader);
const o = await page.evaluate(() => window.bake());
await browser.close(); srv.close();
// the geometry: every node's mesh flattened into world space (the Sketchfab root turns z up into y up), joined, welded, simplified
const doc = await new NodeIO().read(path.join(ROOT, 'grass.glb'));
await MeshoptSimplifier.ready;
await doc.transform(flatten(), join(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +(process.argv[2] || .012), error: .02 }));
const P = [], I = [];
for (const node of doc.getRoot().listNodes()) { const m = node.getMesh(); if (!m) continue; const M = node.getWorldMatrix();
  for (const pr of m.listPrimitives()) { const pos = pr.getAttribute('POSITION').getArray(), idx = pr.getIndices().getArray(), i0 = P.length / 3;
    for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]; P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); }
    for (const k of idx) I.push(i0 + k); } }
let b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], P[i + a]); b[a + 3] = Math.max(b[a + 3], P[i + a]); }
const cx = (b[0] + b[3]) / 2, cz = (b[2] + b[5]) / 2; for (let i = 0; i < P.length; i += 3) { P[i] -= cx; P[i + 1] -= b[1]; P[i + 2] -= cz; }
const b64 = (a) => Buffer.from(a.buffer).toString('base64');
const geo = { pos: b64(new Float32Array(P)), idx: b64(new Uint16Array(I)), size: [+(b[3] - b[0]).toFixed(3), +(b[4] - b[1]).toFixed(3), +(b[5] - b[2]).toFixed(3)] };
fs.writeFileSync(path.join(ROOT, 'js/models/grass-tex.js'), `// the High tier's grass, from grass.glb by tools/grass-pack.mjs: the patch's blades simplified (GRASS_GEO) and the patch from above (GRASS_TEX.ground)\nwindow.GRASS_TEX = ${JSON.stringify(o)};\nwindow.GRASS_GEO = ${JSON.stringify(geo)};\n`);
console.log('triangles', I.length / 3, 'vertices', P.length / 3, 'size', geo.size);
console.log('js/models/grass-tex.js', Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length])));
