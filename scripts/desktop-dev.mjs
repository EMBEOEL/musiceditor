import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import electronPath from "electron";

const root = fileURLToPath(new URL("../", import.meta.url));
const developmentUrl = "http://127.0.0.1:5173";
const vite = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5173",
    "--strictPort",
  ],
  {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  },
);

let electron;
let stopping = false;

function stop(code = 0) {
  if (stopping) {
    return;
  }
  stopping = true;
  electron?.kill("SIGTERM");
  vite.kill("SIGTERM");
  process.exitCode = code;
}

async function waitForVite() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (vite.exitCode !== null) {
      return false;
    }
    try {
      const response = await fetch(developmentUrl);
      await response.text();
      if (response.ok) {
        return true;
      }
    } catch {
      await delay(500);
    }
  }
  return false;
}

vite.on("error", () => stop(1));
vite.on("exit", (code) => {
  if (!stopping) {
    stop(code ?? 1);
  }
});
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

if (await waitForVite()) {
  electron = spawn(electronPath, ["."], {
    cwd: root,
    env: {
      ...process.env,
      MUSICEDITOR_DEV_URL: developmentUrl,
    },
    stdio: "inherit",
  });
  electron.on("error", () => stop(1));
  electron.on("exit", (code) => stop(code ?? 0));
} else {
  process.stderr.write("Der lokale Vite-Server konnte nicht gestartet werden.\n");
  stop(1);
}
