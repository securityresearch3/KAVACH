/**
 * Kavach · Hardened main process — REFERENCE ONLY
 * (docs/examples/main.security.example.js)
 *
 * This file is NOT loaded by the app. Your real file is src/main.js.
 * Compare your src/main.js against the settings below and copy over what is
 * missing. Every block maps to a finding in docs/THREAT_MODEL.md.
 *
 * Written for the Electron Forge + Vite template (it uses the
 * MAIN_WINDOW_VITE_DEV_SERVER_URL / MAIN_WINDOW_VITE_NAME globals that Forge injects).
 */

import { app, BrowserWindow, session, shell } from 'electron'; // Electron APIs used below.
import path from 'node:path'; // Builds file paths safely on every OS.
import started from 'electron-squirrel-startup'; // True while the Windows installer is running.

if (started) app.quit(); // Windows: quit during install/uninstall shortcuts handling.

// [E-2] Only these hosts may be opened, and only in the user's real browser.
const EXTERNAL_ALLOWLIST = new Set([
  'www.openstreetmap.org', // "View on OSM" links.
  'www.google.com', // "Directions" links (if your feature uses Google Maps).
  'maps.google.com',
]);

/**
 * Open a URL in the system browser, but only if it is https and on the allowlist.
 * @param {string} raw
 */
function openExternalSafely(raw) {
  let url; // Parsed URL.
  try {
    url = new URL(raw); // Throws on garbage input.
  } catch {
    return; // Not a URL: ignore.
  }
  if (url.protocol !== 'https:') return; // [SEC] Never file:, javascript:, smb:, etc.
  if (!EXTERNAL_ALLOWLIST.has(url.hostname)) return; // [SEC] Unknown host: ignore.
  shell.openExternal(url.toString()); // Hand it to the OS browser.
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, // Default size.
    height: 820,
    backgroundColor: '#04070b', // Matches the gate, so there is no white flash.
    show: false, // Show only when ready (see below).
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), // The only bridge to Node.
      contextIsolation: true, // [E-1] Page JS cannot touch the preload's world.
      nodeIntegration: false, // [E-1] Page JS cannot require('fs') etc.
      sandbox: true, // [E-1] Renderer runs in Chromium's OS sandbox.
      webSecurity: true, // [T] Same-origin policy stays on.
      allowRunningInsecureContent: false, // [I] No http content in an https page.
      spellcheck: false, // [I] Do not send typed text to a spell-check service.
      devTools: !app.isPackaged, // [E] DevTools only in development.
    },
  });

  win.once('ready-to-show', () => win.show()); // Avoid showing an empty window.

  // [E-2] Any window.open / target=_blank → system browser (if allowed), never a new Electron window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternalSafely(url); // Maybe open in the real browser...
    return { action: 'deny' }; // ...but never inside Kavach.
  });

  // [E-2] The main window may never navigate away from the app itself.
  win.webContents.on('will-navigate', (event, url) => {
    const devUrl = MAIN_WINDOW_VITE_DEV_SERVER_URL; // Set only during `npm start`.
    const isApp =
      (devUrl && url.startsWith(devUrl)) || url.startsWith('file://'); // Our own pages.
    if (!isApp) {
      event.preventDefault(); // Block the navigation...
      openExternalSafely(url); // ...and maybe open it outside.
    }
  });

  // [E-2] Block <webview> tags entirely; Kavach does not use them.
  win.webContents.on('will-attach-webview', (event) => event.preventDefault());

  // Load the renderer: dev server while developing, bundled file when packaged.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    win.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
}

app.whenReady().then(() => {
  // [I] Deny every permission request (camera, mic, notifications...) except geolocation,
  //     which "My location" in Government Offices uses.
  session.defaultSession.setPermissionRequestHandler(
    (_wc, permission, callback) => {
      callback(permission === 'geolocation'); // true only for geolocation.
    },
  );

  createWindow(); // Open the main window.

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(); // macOS: re-open on dock click.
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit(); // Quit on Windows/Linux when the window closes.
});
