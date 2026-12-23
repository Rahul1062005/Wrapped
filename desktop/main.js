const { app, BrowserWindow, session, shell, Menu } = require("electron");
const path = require("node:path");

const APP_URL = "https://wrapped-sandy-xi.vercel.app";
const ALLOWED_HOSTS = new Set([
  "wrapped-sandy-xi.vercel.app",
  "accounts.google.com",
  "oauth2.googleapis.com",
  "myaccount.google.com",
  "ssl.gstatic.com",
  "www.youtube.com",
  "youtube.com",
  "www.youtube-nocookie.com",
]);

function isAllowedInApp(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol === "about:" || u.protocol === "data:" || u.protocol === "blob:") {
      return true;
    }
    if (u.hostname === "wrapped-sandy-xi.vercel.app") return true;
    if (u.hostname.endsWith(".google.com") || u.hostname.endsWith(".gstatic.com")) {
      return true;
    }
    return ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function getCleanUserAgent(rawUa) {
  // Remove Electron/x.y.z token so Google OAuth recognizes standard Chrome
  return rawUa.replace(/\s*Electron\/[^\s]+/gi, "").replace(/\s*wrapped-desktop\/[^\s]+/gi, "");
}

let mainWindow = null;

function createWindow() {
  const winSession = session.fromPartition("persist:wrapped");

  // Grant desktop notifications for our app origin automatically
  winSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const url = webContents.getURL();
    if (
      (permission === "notifications" || permission === "media") &&
      url.startsWith(APP_URL)
    ) {
      return callback(true);
    }
    return callback(false);
  });

  winSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    if (
      permission === "notifications" &&
      (requestingOrigin || "").startsWith(APP_URL)
    ) {
      return true;
    }
    return false;
  });

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 620,
    title: "Wrapped",
    backgroundColor: "#141210",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "build", "icon.png"),
    show: false,
    webPreferences: {
      session: winSession,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: true,
    },
  });

  // Hide default Electron menu bar on Windows
  if (process.platform !== "darwin") {
    Menu.setApplicationMenu(null);
  }

  const cleanUa = getCleanUserAgent(mainWindow.webContents.getUserAgent());
  mainWindow.webContents.setUserAgent(cleanUa);

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Open unrelated external links in user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInApp(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          backgroundColor: "#141210",
          autoHideMenuBar: true,
        },
      };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedInApp(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, _desc, validatedUrl) => {
    // Ignore benign navigation cancellations (-3)
    if (errorCode === -3) return;
    if (validatedUrl && validatedUrl.startsWith(APP_URL)) {
      mainWindow.loadFile(path.join(__dirname, "offline.html"));
    }
  });

  mainWindow.loadURL(APP_URL);
}

// Single-instance lock so clicking a notification or shortcut focuses the open app
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
