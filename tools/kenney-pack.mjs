#!/usr/bin/env node
// Kenney's Car Kit and Train Kit (CC0, kenney.nl: README credits) packed for the game, like tools/train-pack.mjs:
//   assets/models/kenney-cars.glb    the cars for Pune's traffic and parking (city.js kenneyCar), one node per model
//   assets/models/kenney-train.glb   the goods train that passes on the far country's branch line (far-train.js), one node per vehicle
// and js/models/kenney.js, the same two as base64 for file:// (js/model-files.js loads that instead there).
// Each model's parts (body and wheels) are joined into one mesh: every car or wagon is one draw. Welded, vertex order optimised,
// meshopt-compressed with the FILTER method (positions decode back to floats: three r128's raycaster misreads quantized ones, see
// tools/carriage-pack.mjs), the shared colour-swatch texture stored as WebP. Nothing is simplified: the kits are already low-poly.
// Each car also records which swatch its paint is (extras.paint = [column, row] of the 16 x 4 colormap): the game respaints a car by moving
// those UVs to another swatch (city.js), so one texture gives every colour.
//   Download the kits from https://kenney.nl/assets/car-kit and https://kenney.nl/assets/train-kit, unzip them to kenney/car-kit and
//   kenney/train-kit (or set KENNEY_DIR), then:   node tools/kenney-pack.mjs
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, flatten, join, prune, reorder, textureCompress, weld, mergeDocuments, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const at = (...p) => path.join(ROOT, ...p);
const KDIR = process.env.KENNEY_DIR || at('kenney');
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

export const CARS = ['sedan', 'sedan-sports', 'suv', 'suv-luxury', 'hatchback-sports', 'van', 'taxi', 'delivery', 'truck', 'ambulance'];
export const TRAIN = ['train-locomotive-b', 'train-carriage-container-red', 'train-carriage-container-green', 'train-carriage-container-blue', 'train-carriage-tank', 'train-carriage-lumber', 'train-carriage-coal', 'train-carriage-box'];

// the paint swatch: the most used cell of the colormap's second row (the kit paints its bodies from there) among the body's triangles
function paintCell(doc) {
  const cells = {};
  for (const n of doc.getRoot().listNodes()) {
    if (n.getName() !== 'body' || !n.getMesh()) continue;
    for (const p of n.getMesh().listPrimitives()) {
      const uv = p.getAttribute('TEXCOORD_0'), idx = p.getIndices(); if (!uv || !idx) continue;
      for (let t = 0; t < idx.getCount(); t++) { const [u, v] = uv.getElement(idx.getScalar(t), []); const c = Math.floor(u * 16), r = Math.floor(v * 4); if (r === 1) cells[c] = (cells[c] || 0) + 1; }
    }
  }
  const best = Object.entries(cells).sort((a, b) => b[1] - a[1])[0];
  return best ? [+best[0], 1] : null;
}

async function pack(dir, names, out, withPaint) {
  const doc = new Document(); doc.createBuffer();
  for (const name of names) {
    const src = await io.read(path.join(dir, name + '.glb'));
    const paint = withPaint ? paintCell(src) : null;
    await src.transform(flatten());   // every part straight under the scene (a spare wheel hung on the body included), so they are siblings for join()
    // its parts under one named node, so join() folds them into one mesh and the game finds it by name
    const scene = src.getRoot().listScenes()[0], holder = src.createNode(name);
    if (paint) holder.setExtras({ paint });
    for (const c of scene.listChildren()) { scene.removeChild(c); holder.addChild(c); }
    scene.addChild(holder);
    mergeDocuments(doc, src);
  }
  // one scene holding every model's node
  const scenes = doc.getRoot().listScenes(), main = scenes[0];
  for (const s of scenes.slice(1)) { for (const c of s.listChildren()) { s.removeChild(c); main.addChild(c); } s.dispose(); }
  doc.getRoot().setDefaultScene(main);
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) { n.setName(''); n.getMesh().setName(''); }   // the parts lose their names so they join
  await doc.transform(
    unpartition(), dedup(), join({ keepNamed: false }), weld(), prune(),
    reorder({ encoder: MeshoptEncoder, target: 'size' }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 92, effort: 80 }),
  );
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const bin = await io.writeBinary(doc);
  fs.writeFileSync(at('assets/models', out), bin);
  const meshes = doc.getRoot().listMeshes().length;
  console.log(`${out}: ${(bin.byteLength / 1024).toFixed(0)} KB, ${names.length} models, ${meshes} meshes, ${doc.getRoot().listTextures().length} texture(s)`);
  return bin;
}

const cars = await pack(path.join(KDIR, 'car-kit/Models/GLB format'), CARS, 'kenney-cars.glb', true);
const train = await pack(path.join(KDIR, 'train-kit/Models/GLB format'), TRAIN, 'kenney-train.glb', false);
fs.writeFileSync(at('js/models/kenney.js'), `// generated by tools/kenney-pack.mjs: assets/models/kenney-cars.glb and kenney-train.glb as base64 (for file://)\nwindow.KENNEY_MODELS = { 'kenney-cars': '${Buffer.from(cars).toString('base64')}', 'kenney-train': '${Buffer.from(train).toString('base64')}' };\n`);
