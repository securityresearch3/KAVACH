// Add to src/main.js, right after you create your BrowserWindow (called mainWindow here).
// Makes "Directions", "Website" and "View on OSM" open in the system browser
// instead of a new Electron window.

import { shell } from 'electron';

mainWindow.webContents.setWindowOpenHandler(({ url }) => {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  return { action: 'deny' };
});
