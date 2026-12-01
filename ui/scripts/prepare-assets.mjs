import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ui = fileURLToPath(new URL("../", import.meta.url));
const cache = resolve(ui, ".engine-cache");
const publicDir = resolve(ui, "public");
const model = "models/tilawa-v2-lite-c16-l128-int8/1/model.onnx";
const reference = "reference/ref-v3.json";
const assets = {
  [model]: "46a9eb19dd20174dd7236364202f98d6f35027c6aba9e1c550d4ad69f34557af",
  [reference]: "e99a307aec4fd5d5d5bf8f3ad0d9dcb7f6f92c92f3e98c56a0ece874482d1c37"
};

const checksum = (bytes) => createHash("sha256").update(bytes).digest("hex");
for (const [path, expected] of Object.entries(assets)) {
  const saved = resolve(cache, path);
  const dest = resolve(publicDir, "engine", path);
  let bytes = await readFile(saved).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (!bytes || checksum(bytes) !== expected) {
    const response = await fetch(`https://tilawa.dev/v2/${path}`, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`Tilawa asset ${path}: HTTP ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
    if (checksum(bytes) !== expected) throw new Error(`Checksum mismatch for ${path}`);
    await mkdir(dirname(saved), { recursive: true });
    const temp = `${saved}.${process.pid}.tmp`;
    await writeFile(temp, bytes);
    await rename(temp, saved);
  }
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(saved, dest);
}

const runtime = resolve(ui, "node_modules/onnxruntime-web");
const dist = resolve(publicDir, "ort");
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const name of ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) {
  await copyFile(resolve(runtime, "dist", name), resolve(dist, name));
}
await copyFile(resolve(ui, "../NOTICE.md"), resolve(publicDir, "tilawa-NOTICE.txt"));
await copyFile(resolve(ui, "../LICENSE"), resolve(publicDir, "tilawa-LICENSE.txt"));
