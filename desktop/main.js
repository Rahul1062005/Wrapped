const { app, BrowserWindow, session, shell, Menu } = require("electron");
const path = require("node:path");

const APP_URL = "https://wrapped-sandy-xi.vercel.app";
const PROTOCOL = "wrapped";
const ALLOWED_HOSTS = new Set([
  "wrapped-sandy-xi.vercel.app",
  "www.youtube.com",
  "youtube.com",
  "www.youtube-nocookie.com",
]);

// Register wrapped:// custom protocol for system-browser Google Sign-In callback
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [
      path.resolve(process.argv[1]),
    ]);
  }
} else {
  app.setAsDefaultProtocolClient(PROTOCOL);
}

function isGoogleOAuthStart(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return (
      u.hostname === "wrapped-sandy-xi.vercel.app" &&
      u.pathname === "/api/auth/google"
    );
  } catch {
    return false;
  }
}

function isAllowedInApp(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (
      u.protocol === "about:" ||
      u.protocol === "data:" ||
      u.protocol === "blob:"
    ) {
      return true;
    }
    return ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function extractDeepLinkFromArgv(argv) {
  return argv.find((arg) => typeof arg === "string" && arg.startsWith(`${PROTOCOL}://`)) || null;
}

let mainWindow = null;
let pendingDeepLink = extractDeepLinkFromArgv(process.argv);

function handleDeepLink(rawUrl) {
  if (!rawUrl || !rawUrl.startsWith(`${PROTOCOL}://`)) return;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname === "auth") {
      const token = parsed.searchParams.get("token");
      if (token && mainWindow) {
        const sessionUrl = `${APP_URL}/api/auth/desktop-session?token=${encodeURIComponent(token)}`;
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
        mainWindow.loadURL(sessionUrl);
      }
    }
  } catch {
    // ignore malformed URL
  }
}

function openGoogleSignInInSystemBrowser() {
  shell.openExternal(`${APP_URL}/api/auth/google?client=desktop`);
}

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

  winSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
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

  if (process.platform !== "darwin") {
    Menu.setApplicationMenu(null);
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    if (pendingDeepLink) {
      const link = pendingDeepLink;
      pendingDeepLink = null;
      handleDeepLink(link);
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isGoogleOAuthStart(url)) {
      openGoogleSignInInSystemBrowser();
      return { action: "deny" };
    }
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
    // Always open Google Sign-In in the user's real browser (Chrome/Edge/Safari)
    // so Google never blocks sign-in inside the embedded desktop window.
    if (isGoogleOAuthStart(url)) {
      event.preventDefault();
      openGoogleSignInInSystemBrowser();
      return;
    }
    if (!isAllowedInApp(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, _desc, validatedUrl) => {
    if (errorCode === -3) return;
    if (validatedUrl && validatedUrl.startsWith(APP_URL)) {
      mainWindow.loadFile(path.join(__dirname, "offline.html"));
    }
  });

  mainWindow.loadURL(APP_URL);
}

// macOS deep link handler
app.on("open-url", (event, url) => {
  event.preventDefault();
  if (mainWindow) handleDeepLink(url);
  else pendingDeepLink = url;
});

// Single-instance lock (Windows deep link handler)
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", (_event, argv) => {
    const deepLink = extractDeepLinkFromArgv(argv);
    if (deepLink) {
      handleDeepLink(deepLink);
    } else if (mainWindow) {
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
