const { app, BrowserWindow } = require("electron");
const { startLocalServer } = require("../electron/local-server.cjs");

app.commandLine.appendSwitch("ozone-platform", "headless");
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("disable-dev-shm-usage");

let localServer;

function createWavBase64() {
  const sampleRate = 8000;
  const sampleCount = sampleRate;
  const wav = Buffer.alloc(44 + sampleCount * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + sampleCount * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(sampleCount * 2, 40);
  for (let index = 0; index < sampleCount; index += 1) {
    const sample = Math.sin((index / sampleRate) * Math.PI * 2 * 440) * 0.35;
    wav.writeInt16LE(Math.round(sample * 32767), 44 + index * 2);
  }
  return wav.toString("base64");
}

async function waitFor(window, expression, timeout = 120000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await window.webContents.executeJavaScript(expression)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Zeitüberschreitung: ${expression}`);
}

async function readError(window) {
  return window.webContents.executeJavaScript(
    'document.querySelector(".error-message")?.innerText ?? ""',
  );
}

async function closeServer() {
  if (!localServer) {
    return;
  }
  await new Promise((resolve) => localServer.close(resolve));
}

async function run() {
  const local = await startLocalServer();
  localServer = local.server;
  const window = new BrowserWindow({
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

  try {
    await window.loadURL(local.url);
    await waitFor(
      window,
      'Boolean(document.querySelector(".upload-zone"))',
      30000,
    );
    const wavBase64 = createWavBase64();
    await window.webContents.executeJavaScript(`(() => {
      const bytes = Uint8Array.from(atob("${wavBase64}"), (character) => character.charCodeAt(0));
      const file = new File([bytes], "smoke.wav", { type: "audio/wav" });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      const input = document.querySelector('input[type="file"]');
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);

    await waitFor(
      window,
      'Boolean(document.querySelector(".convert-button:not(:disabled)") || document.querySelector(".error-message"))',
    );
    const analysisError = await readError(window);
    if (analysisError) {
      throw new Error(analysisError);
    }

    await window.webContents.executeJavaScript(
      'document.querySelector(".convert-button").click()',
    );
    await waitFor(
      window,
      'Boolean(document.querySelector(".result-card") || document.querySelector(".error-message"))',
    );
    const conversionError = await readError(window);
    if (conversionError) {
      throw new Error(conversionError);
    }
    const result = await window.webContents.executeJavaScript(
      'document.querySelector(".result-card")?.innerText ?? ""',
    );
    if (!result.includes("Dein Audio ist bereit")) {
      throw new Error("Das Konvertierungsergebnis fehlt.");
    }
    process.stdout.write("Desktop-Smoke-Test: WAV zu MP3 erfolgreich.\n");
  } finally {
    window.destroy();
  }
}

app.whenReady()
  .then(run)
  .then(async () => {
    await closeServer();
    app.exit(0);
  })
  .catch(async (error) => {
    await closeServer();
    process.stderr.write(
      `Desktop-Smoke-Test fehlgeschlagen: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    app.exit(1);
  });
