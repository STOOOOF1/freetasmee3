import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  worker: {
    format: "es",
    rollupOptions: {
      external: ["onnxruntime-web/all"],
      output: { paths: { "onnxruntime-web/all": "../ort/ort.wasm.min.mjs" } }
    }
  },
  build: { target: "chrome110" }
});
