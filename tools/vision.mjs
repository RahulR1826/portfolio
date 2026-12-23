// Copies Google's on-device vision runtime next to the site, so the camera demos never call another server.
import fs from 'fs';
const from = 'node_modules/@mediapipe/tasks-vision/wasm/', to = 'public/vision/'; fs.mkdirSync(to, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm']) fs.copyFileSync(from + f, to + f);
