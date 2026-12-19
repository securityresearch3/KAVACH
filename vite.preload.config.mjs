// Kavach · Vite config for the PRELOAD bundle (src/preload.js).
// The preload runs before the page loads and is the only place that may expose
// a small, explicit API to the page via contextBridge. Keep it tiny.
// Docs: https://vitejs.dev/config

import { defineConfig } from 'vite'; // Helper that gives editor autocompletion for the config.

export default defineConfig({}); // Empty on purpose: Forge's defaults are correct for the preload.
