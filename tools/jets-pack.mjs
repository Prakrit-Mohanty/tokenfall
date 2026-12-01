#!/usr/bin/env node
// The fighter jets that fly past the airport's windows (airport-jets.js), packed from the Sketchfab models in Planes/ (README credits):
//   Planes/sukhoi_su-34_-_figther_jet_-_free.glb   "Sukhoi Su-34" by bohmerang, CC-BY-NC-SA-4.0
//   Planes/mig-35_-_fighter_jet_-_free.glb          "MiG-35" by bohmerang, CC-BY-NC-SA-4.0
//   Planes/concept_jet.glb                          "Concept jet" by Gabriel (wokom), CC-BY-4.0
// into assets/models/airport-jets.glb, one named node per jet ('su34', 'mig35', 'concept'), each folded to one mesh per material.
// They are only ever seen 60 to 200 m out of the window, so: the cockpit, instruments, HUD and the lowered landing gear are dropped (the
// gear is up in flight), the meshes simplified, the textures 512 px WebP without their normal and occlusion maps (the game's look ignores
// them). Meshopt FILTER encoding, like tools/train-pack.mjs.
//   node tools/jets-pack.mjs
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, flatten, join, mergeDocuments, prune, reorder, simplify, textureCompress, unpartition, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const at = (...p) => path.join(ROOT, ...p);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

const JETS = [
  ['su34', 'sukhoi_su-34_-_figther_jet_-_free.glb'],
  ['mig35', 'mig-35_-_fighter_jet_-_free.glb'],
  ['concept', 'concept_jet.glb'],
];
const DROP = /cockpit|instr|hud|landingopen|landingon/i;   // the parts nobody sees from the lounge, and the gear lowered

const doc = new Document(); doc.createBuffer();
for (const [name, file] of JETS) {
  const src = await io.read(at('Planes', file));
  for (const n of src.getRoot().listNodes()) if (DROP.test(n.getName())) n.dispose();
  for (const m of src.getRoot().listMaterials()) { m.setNormalTexture(null); m.setOcclusionTexture(null); }
  await src.transform(flatten(), prune());
  const scene = src.getRoot().listScenes()[0], holder = src.createNode(name);
  for (const c of scene.listChildren()) { scene.removeChild(c); holder.addChild(c); }
  scene.addChild(holder);
  mergeDocuments(doc, src);
}
const scenes = doc.getRoot().listScenes(), main = scenes[0];
for (const s of scenes.slice(1)) { for (const c of s.listChildren()) { s.removeChild(c); main.addChild(c); } s.dispose(); }
doc.getRoot().setDefaultScene(main);
const names = new Set(JETS.map(([n]) => n));
for (const n of doc.getRoot().listNodes()) if (!names.has(n.getName())) { n.setName(''); if (n.getMesh()) n.getMesh().setName(''); }
await doc.transform(
  unpartition(), dedup(), join({ keepNamed: false }), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: .35, error: .002 }),
  prune(), reorder({ encoder: MeshoptEncoder, target: 'size' }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 85, effort: 80 }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const bin = await io.writeBinary(doc);
fs.writeFileSync(at('assets/models/airport-jets.glb'), bin);
let tris = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3;
console.log(`airport-jets.glb: ${(bin.byteLength / 1024).toFixed(0)} KB, ${doc.getRoot().listMeshes().length} meshes, ${tris | 0} triangles, ${doc.getRoot().listTextures().length} textures`);
