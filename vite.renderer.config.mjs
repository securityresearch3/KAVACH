// Kavach · Vite config for the RENDERER (index.html, src/gate/*, src/renderer.jsx).
// The renderer is treated as untrusted web content (see docs/THREAT_MODEL.md).
// Docs: https://vitejs.dev/config

import { defineConfig } from 'vite'; // Helper that gives editor autocompletion for the config.
import react from '@vitejs/plugin-react'; // JSX transform + fast refresh for the React dashboard.

export default defineConfig({
  plugins: [react()], // Enable React support.
  // Next step for hardening: add a production-only Content-Security-Policy.
  // A ready-made plugin is in docs/examples/vite.renderer.csp.example.mjs.
});
