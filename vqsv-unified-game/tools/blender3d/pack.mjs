// Nén GLB do build.py xuất và gói three.js cho trang 3D.
// npm i three@0.187.0 esbuild@0.24.0 meshoptimizer@0.25.0 @gltf-transform/{core,extensions,functions}@4.2.1
// Chạy trong thư mục có node_modules đó:  node <repo>/vqsv-unified-game/tools/blender3d/pack.mjs <thư mục GLB chưa nén>
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";

const need = createRequire(path.join(process.cwd(), "x.js"));
const load = async name => import(pathToFileURL(need.resolve(name)));
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prototype3d");
const raw = path.resolve(process.argv[2] || path.join(out, "raw"));

const { NodeIO } = await load("@gltf-transform/core");
const { EXTMeshoptCompression, KHRMeshQuantization } = await load("@gltf-transform/extensions");
const { dedup, prune, weld, meshopt } = await load("@gltf-transform/functions");
const { MeshoptEncoder, MeshoptDecoder } = await load("meshoptimizer");
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
for (const name of ["people", "props", "terrain"]) {
  const doc = await io.read(path.join(raw, `${name}.glb`));
  await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), weld(),
    meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: name === "terrain" ? 16 : 14, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: 8 }));
  const file = path.join(out, "assets", `${name}.glb`);
  await io.write(file, doc);
  console.log(name, (await fs.stat(file)).size);
}
const esbuild = (await load("esbuild")).default;
await fs.mkdir(path.join(out, "vendor"), { recursive: true });
await esbuild.build({
  stdin: { contents: `export * from "three";
export { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
export { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";`, resolveDir: process.cwd() },
  bundle: true, minify: true, banner: { js: "/*! three.js r187, MIT License, Copyright 2010-2026 three.js authors. meshoptimizer decoder, MIT License, Copyright 2016-2026 Arseny Kapoulkine. */" }, format: "esm", outfile: path.join(out, "vendor", "three.js"), legalComments: "eof",
});
console.log("three.js", (await fs.stat(path.join(out, "vendor", "three.js"))).size);
