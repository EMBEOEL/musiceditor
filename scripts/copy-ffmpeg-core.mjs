import { copyFile, mkdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const target = new URL("public/ffmpeg/", root);
const files = ["ffmpeg-core.js", "ffmpeg-core.wasm"];

await mkdir(target, { recursive: true });
await Promise.all(
  files.map((file) =>
    copyFile(
      new URL(`node_modules/@ffmpeg/core/dist/umd/${file}`, root),
      new URL(file, target),
    ),
  ),
);
