const { app, BrowserWindow, dialog, shell } = require("electron");
const path = require("node:path");
const { isAllowedReleaseUrl } = require("./external-links.cjs");
const { startLocalServer } = require("./local-server.cjs");

let localServer;

function createWindow(url) {
  const window = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 900,
    minHeight: 650,
    title: "Musiceditor",
    backgroundColor: "#0b0b10",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });
  const allowedOrigin = new URL(url).origin;

  window.webContents.session.on("will-download", (event, item) => {
    const result = dialog.showSaveDialogSync(window, {
      defaultPath: path.join(app.getPath("downloads"), item.getFilename()),
    });
    if (result.canceled || !result.filePath) {
      event.preventDefault();
      item.cancel();
      return;
    }
    item.setSavePath(result.filePath);
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedReleaseUrl(url)) {
      shell.openExternal(url).catch(() => {
        dialog.showErrorBox(
          "Musiceditor",
          "Die Release-Seite konnte nicht geöffnet werden.",
        );
      });
    }
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, targetUrl) => {
    if (new URL(targetUrl).origin !== allowedOrigin) {
      event.preventDefault();
    }
  });
  window.loadURL(url).catch(() => {
    dialog.showErrorBox(
      "Musiceditor",
      "Die Anwendungsoberfläche konnte nicht geladen werden.",
    );
  });
}

app.setName("Musiceditor");
app.whenReady()
  .then(async () => {
    const developmentUrl = app.isPackaged
      ? undefined
      : process.env.MUSICEDITOR_DEV_URL;
    if (developmentUrl) {
      createWindow(developmentUrl);
      return;
    }
    const local = await startLocalServer();
    localServer = local.server;
    createWindow(local.url);
  })
  .catch(() => {
    dialog.showErrorBox(
      "Musiceditor",
      "Der lokale Anwendungsdienst konnte nicht gestartet werden.",
    );
    app.quit();
  });

app.on("before-quit", () => {
  localServer?.close();
});
app.on("window-all-closed", () => {
  app.quit();
});
