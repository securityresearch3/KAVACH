/**
 * Kavach · Sign-in layer entry point (src/gate/index.js)
 *
 * Loaded by index.html as an ES module *before* the React dashboard
 * (src/renderer.jsx), so window.kavachSignOut and the kavach:* events exist
 * by the time the dashboard mounts.
 *
 * Module map:
 *   emblem.js  shield reticle (SVG)
 *   clock.js   HUD UTC clock
 *   globe.js   canvas globe + stars
 *   audio.js   ambient sound + sign-in chime
 *   login.js   form, sign-in, sign-out
 */

import { drawReticle } from './emblem.js'; // Shield artwork.
import { startClock } from './clock.js'; // HUD clock.
import { startGlobe } from './globe.js'; // Background animation.
import { startCalm, toggleMute } from './audio.js'; // Sound.
import { initLogin } from './login.js'; // Sign-in logic.

const reduceMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches; // Respect the OS "reduce motion" setting.
const canvas = document.getElementById('fx'); // The globe canvas.

drawReticle(); // 1. Draw the shield reticle.
startClock(); // 2. Start the UTC clock.
startGlobe(canvas, reduceMotion); // 3. Start the globe.
initLogin({ canvas, reduceMotion }); // 4. Wire up sign-in / sign-out.

// 5. Sound may only start after a user gesture (browser autoplay rules).
function firstGesture() {
  startCalm(); // Start the ambient bed...
  window.removeEventListener('pointerdown', firstGesture); // ...then stop listening,
  window.removeEventListener('keydown', firstGesture); // so it only happens once.
}
window.addEventListener('pointerdown', firstGesture); // First click or tap...
window.addEventListener('keydown', firstGesture); // ...or first key press.

// 6. Mute button in the top-right corner.
const muteBtn = document.getElementById('mute');
if (muteBtn) {
  muteBtn.addEventListener('click', () => {
    const muted = toggleMute(); // Flip mute.
    muteBtn.title = muted ? 'Sound off' : 'Sound on'; // Tooltip reflects the state.
    muteBtn.setAttribute('aria-pressed', String(muted)); // Screen readers hear the state too.
    muteBtn.style.opacity = muted ? '0.5' : '1'; // Dim the icon when muted.
  });
}
