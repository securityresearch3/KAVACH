// MAIN-process side of the real sources (Node, not the window). Secrets live
// here, read from environment variables, never in the renderer.
//
// Wire-up (two small additions; nothing else changes):
//
//   src/main.js, after app is ready:
//     import { registerSourceHandlers } from './main/sources.js';
//     registerSourceHandlers();
//
//   src/preload.js:
//     import { contextBridge, ipcRenderer } from 'electron';
//     contextBridge.exposeInMainWorld('kavach', {
//       fetchSource: (id, params) => ipcRenderer.invoke('kavach:fetch-source', id, params),
//     });
//
// Then set `enabled: true` for that source in src/data/sources/bridged.js.
// Each fetcher returns RawItem[] (see src/data/schema.js).
import { ipcMain } from 'electron';

const FETCHERS = {
  // Instagram reels forwarded to Telegram.
  // TODO: GET https://api.telegram.org/bot<TOKEN>/getUpdates (token from process.env.KAVACH_TELEGRAM_TOKEN),
  // pick channel posts with Instagram links or videos, download, transcribe
  // (Whisper), summarise, and map each to a RawItem with sourceId 'telegram'.
  async telegram(/* { since } */) {
    return [];
  },

  // Local newspaper sites. TODO: read each paper's RSS feed or city page,
  // keep items newer than `since`, map to RawItems with sourceId 'web-news'.
  async 'web-news'(/* { since } */) {
    return [];
  },

  // National papers with a free API or RSS. TODO: query by city name
  // (Jalgaon, Pune, Hyderabad, Bengaluru), map to RawItems with sourceId 'news-api'.
  async 'news-api'(/* { since } */) {
    return [];
  },
};

export function registerSourceHandlers() {
  ipcMain.handle('kavach:fetch-source', async (_event, id, params = {}) => {
    const fetcher = FETCHERS[id];
    if (!fetcher) throw new Error(`Unknown source: ${id}`);
    return fetcher(params);
  });
}
