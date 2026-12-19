// Kavach · Renderer Vite config WITH a production Content-Security-Policy — REFERENCE ONLY
// (docs/examples/vite.renderer.csp.example.mjs)
//
// What it does: during `npm run make` / `npm run package` only, it adds a
// <meta http-equiv="Content-Security-Policy"> tag to index.html. Dev mode is
// left alone because Vite's hot reload needs inline scripts.
//
// How to adopt: copy this file over vite.renderer.config.mjs, run
// `npm run package`, open the packaged app, and check DevTools (temporarily
// enable it) for "Refused to ..." CSP errors. Add any missing host, then commit.
// Maps to findings E-1 and I-1 in docs/THREAT_MODEL.md.

import { defineConfig } from 'vite'; // Config helper.
import react from '@vitejs/plugin-react'; // React support.

// One entry per directive. Every external host is listed explicitly.
const CSP = [
  "default-src 'self'", // Anything not listed below: only the app itself.
  "script-src 'self'", // No inline or remote scripts (index.html now has none).
  "style-src 'self' 'unsafe-inline'", // Leaflet sets inline positions on map tiles.
  "font-src 'self' data:", // Embedded base64 fonts in src/gate/fonts.css.
  "img-src 'self' data: blob: https://*.basemaps.cartocdn.com https://tile.openstreetmap.org", // Map tiles.
  "connect-src 'self' https://overpass-api.de https://overpass.kumi.systems https://overpass.private.coffee https://nominatim.openstreetmap.org", // Office and place search APIs.
  "object-src 'none'", // No plugins.
  "base-uri 'none'", // <base> cannot redirect relative URLs.
  "form-action 'none'", // Forms can never post anywhere.
  "frame-src 'none'", // No iframes.
].join('; ');

/** Vite plugin that injects the CSP meta tag into index.html, build only. */
function cspMeta() {
  return {
    name: 'kavach-csp', // Shown in Vite logs.
    apply: 'build', // Production builds only.
    transformIndexHtml() {
      return [
        {
          tag: 'meta', // <meta ...>
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend', // First thing in <head>, before any script or style.
        },
      ];
    },
  };
}

export default defineConfig({
  plugins: [react(), cspMeta()], // React + the CSP injector.
});
