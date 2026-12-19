/**
 * Kavach · Electron Forge build configuration (forge.config.mjs)
 *
 * Controls how `npm start`, `npm run package` and `npm run make` build the
 * desktop app. Security-relevant choices are marked [SEC] and explained in
 * docs/THREAT_MODEL.md.
 */

import { MakerSquirrel } from '@electron-forge/maker-squirrel'; // Windows installer (Setup.exe).
import { MakerZIP } from '@electron-forge/maker-zip'; // Plain .zip (used for macOS).
import { MakerDeb } from '@electron-forge/maker-deb'; // Debian/Ubuntu package.
import { MakerRpm } from '@electron-forge/maker-rpm'; // Fedora/RHEL package.
import { VitePlugin } from '@electron-forge/plugin-vite'; // Bundles main, preload and renderer with Vite.
import { FusesPlugin } from '@electron-forge/plugin-fuses'; // Flips Electron "fuses" at package time.
import { FuseV1Options, FuseVersion } from '@electron/fuses'; // Names of the available fuses.

const config = {
  packagerConfig: {
    asar: true, // [SEC] Pack app code into a single app.asar archive (needed for the integrity fuse below).
    // TODO(release): add code signing before public releases.
    //   macOS:   osxSign: {}, osxNotarize: { ... }
    //   Windows: sign the Squirrel output with an Authenticode certificate.
  },
  rebuildConfig: {}, // Native module rebuild options (none needed today).
  makers: [
    new MakerSquirrel({}), // Windows.
    new MakerZIP({}, ['darwin']), // macOS only.
    new MakerRpm({}), // Linux (RPM).
    new MakerDeb({}), // Linux (DEB).
  ],
  plugins: [
    new VitePlugin({
      // Each `build` entry becomes one bundle. `entry` maps to `build.lib.entry` in its Vite config.
      build: [
        {
          entry: 'src/main.js', // Main process: Node.js side, creates windows, talks to the OS.
          config: 'vite.main.config.mjs', // Its Vite settings.
          target: 'main',
        },
        {
          entry: 'src/preload.js', // Preload: the only bridge between the page and Node (via contextBridge).
          config: 'vite.preload.config.mjs',
          target: 'preload',
        },
      ],
      renderer: [
        {
          name: 'main_window', // Exposed as MAIN_WINDOW_VITE_DEV_SERVER_URL / MAIN_WINDOW_VITE_NAME in main.js.
          config: 'vite.renderer.config.mjs', // Builds index.html + src/gate + src/renderer.jsx.
        },
      ],
    }),
    // Fuses are baked into the Electron binary at package time and cannot be changed by a user or attacker afterwards.
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false, // [SEC] ELECTRON_RUN_AS_NODE cannot turn Kavach into a general Node.js runtime.
      [FuseV1Options.EnableCookieEncryption]: true, // [SEC] Cookies on disk are encrypted with an OS-protected key.
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false, // [SEC] NODE_OPTIONS cannot inject code at start-up.
      [FuseV1Options.EnableNodeCliInspectArguments]: false, // [SEC] --inspect cannot attach a debugger to the shipped app.
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true, // [SEC] Refuse to run if app.asar was modified.
      [FuseV1Options.OnlyLoadAppFromAsar]: true, // [SEC] Only load code from app.asar, never from a loose folder.
    }),
  ],
};

export default config; // Forge reads this default export.
