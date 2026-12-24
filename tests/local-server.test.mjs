import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { startLocalServer } = require("../electron/local-server.cjs");

async function withServer(run) {
  const temporaryDirectory = await mkdtemp(
    path.join(tmpdir(), "musiceditor-server-"),
  );
  const distDirectory = path.join(temporaryDirectory, "dist");
  await mkdir(distDirectory);
  await writeFile(path.join(distDirectory, "index.html"), "<h1>Musiceditor</h1>");
  await writeFile(
    path.join(distDirectory, "ffmpeg-core.wasm"),
    new Uint8Array([0, 97, 115, 109]),
  );
  const local = await startLocalServer(distDirectory);
  try {
    await run({ ...local, distDirectory, temporaryDirectory });
  } finally {
    await new Promise((resolve) => local.server.close(resolve));
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

describe("local desktop server", () => {
  it("serves the app and wasm with security headers", async () => {
    await withServer(async ({ url }) => {
      const page = await fetch(`${url}/`);
      expect(page.status).toBe(200);
      expect(page.headers.get("content-type")).toContain("text/html");
      expect(page.headers.get("content-security-policy")).toContain(
        "default-src 'self'",
      );
      expect(page.headers.get("content-security-policy")).toContain(
        "connect-src 'self' blob: data: https://api.github.com",
      );
      expect(page.headers.get("x-content-type-options")).toBe("nosniff");
      expect(await page.text()).toContain("Musiceditor");

      const wasm = await fetch(`${url}/ffmpeg-core.wasm`);
      expect(wasm.status).toBe(200);
      expect(wasm.headers.get("content-type")).toBe("application/wasm");
      expect(new Uint8Array(await wasm.arrayBuffer())).toEqual(
        new Uint8Array([0, 97, 115, 109]),
      );
    });
  });

  it("binds to loopback and rejects unsupported methods", async () => {
    await withServer(async ({ server, url }) => {
      const address = server.address();
      expect(address.address).toBe("127.0.0.1");
      expect(address.port).toBeGreaterThan(0);
      const response = await fetch(`${url}/`, { method: "POST" });
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("GET, HEAD");
    });
  });

  it("does not serve files outside the application directory", async () => {
    await withServer(async ({ url, temporaryDirectory }) => {
      await writeFile(path.join(temporaryDirectory, "secret.txt"), "secret");
      const response = await fetch(`${url}/..%2Fsecret.txt`);
      expect(response.status).toBe(404);
      expect(await response.text()).not.toContain("secret");
    });
  });
});
