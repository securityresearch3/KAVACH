/**
 * Kavach · Sign-in flow (src/gate/login.js)
 *
 * Handles the Analyst sign-in form, the "Access granted" state, and sign-out.
 *
 * ⚠ SECURITY NOTE (see docs/THREAT_MODEL.md, finding S-1):
 *   This gate is a UI screen, not real authentication. It accepts any
 *   non-empty ID and key, and never checks them against anything. Treat it as
 *   a "lock screen look", not a security control, until a real local
 *   credential check is added in the main process.
 *
 * Contract with the React dashboard (src/renderer.jsx):
 *   - window event "kavach:signin"  { detail: { user } }  fired after sign-in.
 *   - window event "kavach:signout"                       fired on sign-out.
 *   - window.kavachSignOut()   the dashboard calls this to lock the app again.
 */

import { chime, fadeOut } from './audio.js'; // Sounds used during sign-in.
import { startGlobe, stopGlobe } from './globe.js'; // Pause the globe while hidden.

const MAX_ID_LENGTH = 64; // Longest Analyst ID we accept (stops absurd inputs).
const DEFAULT_WELCOME = 'Welcome, Analyst. Threat console online.'; // Text shown before a name is known.

/**
 * Wire up the sign-in form. Call once, after the gate markup exists.
 * @param {{ canvas: HTMLCanvasElement|null, reduceMotion: boolean }} opts
 */
export function initLogin({ canvas, reduceMotion }) {
  const gate = document.getElementById('gate'); // The whole sign-in layer.
  const form = document.getElementById('login'); // The <form>.
  const welcome = document.getElementById('welcome'); // The "Access granted" block.
  const err = document.getElementById('err'); // Error message line.
  const flash = document.getElementById('flash'); // Full-screen amber flash.
  const userInput = document.getElementById('user'); // Analyst ID field.
  const passInput = document.getElementById('pass'); // Access key field.
  const welcomeMsg = document.getElementById('wmsg'); // Welcome text line.
  const logoutBtn = document.getElementById('logout'); // "Sign out" button in the welcome block.
  if (
    !gate ||
    !form ||
    !welcome ||
    !err ||
    !userInput ||
    !passInput ||
    !welcomeMsg
  )
    return; // Markup missing: do nothing.

  userInput.maxLength = MAX_ID_LENGTH; // Browser-level length limit on the ID field.

  /** Restart a CSS animation by removing the class, forcing a reflow, and adding it back. */
  const replay = (node, cls) => {
    node.classList.remove(cls); // Remove the class...
    void node.offsetWidth; // ...force the browser to notice...
    node.classList.add(cls); // ...then add it back so the animation runs again.
  };

  // ---- Submit: validate, celebrate, hand over to the dashboard ----
  form.addEventListener('submit', (e) => {
    e.preventDefault(); // Never let the form post or reload the page.

    const user = userInput.value.trim().slice(0, MAX_ID_LENGTH); // Clean, length-limited ID.
    const pass = passInput.value; // Key as typed (never logged, never stored).

    if (!user || !pass) {
      // Both fields are required.
      err.textContent = 'Enter an Analyst ID and access key.'; // Message matches the field labels.
      replay(form, 'shake'); // Shake the form.
      return; // Stop here.
    }

    passInput.value = ''; // Wipe the key from the DOM straight away; it is not needed again.
    err.textContent = ''; // Clear any old error.
    chime(); // Success sound.
    gate.classList.add('activated'); // Emblem turns amber.
    if (flash) replay(flash, 'go'); // Play the flash.

    welcomeMsg.textContent = `Welcome, ${user}. Threat console online.`; // textContent, so a name like <img onerror> is shown as text, not run.
    window.dispatchEvent(
      new CustomEvent('kavach:signin', { detail: { user } }),
    ); // Tell the dashboard who signed in (never the key).

    form.style.display = 'none'; // Hide the form...
    welcome.style.display = 'block'; // ...show "Access granted".

    window.setTimeout(() => {
      // After one second...
      fadeOut(); // ...fade the music...
      gate.style.opacity = '0'; // ...fade the gate...
      gate.style.pointerEvents = 'none'; // ...let clicks reach the dashboard...
      window.setTimeout(() => {
        gate.style.display = 'none'; // ...remove it from layout once faded...
        stopGlobe(); // ...and stop the globe so the hidden canvas uses no CPU.
      }, 700);
    }, 1000);
  });

  /** Put the gate back on screen and reset the form. */
  function signOut() {
    gate.classList.remove('activated'); // Emblem back to teal.
    welcome.style.display = 'none'; // Hide "Access granted"...
    form.style.display = 'block'; // ...show the form.
    passInput.value = ''; // Clear both fields.
    userInput.value = '';
    err.textContent = ''; // Clear errors.
    welcomeMsg.textContent = DEFAULT_WELCOME; // Forget the last user's name.
    gate.style.display = ''; // Put the gate back in layout...
    void gate.offsetWidth; // ...force a reflow so the fade-in animates...
    gate.style.pointerEvents = ''; // ...accept clicks again...
    gate.style.opacity = '1'; // ...fade it in.
    startGlobe(canvas, reduceMotion); // Restart the globe.
    window.scrollTo(0, 0); // Back to the top.
    window.setTimeout(() => userInput.focus(), 50); // Put the cursor in the ID field.
  }

  // ---- Public hook the dashboard calls to lock the app ----
  window.kavachSignOut = () => {
    window.dispatchEvent(new CustomEvent('kavach:signout')); // Let the dashboard clear its state first.
    signOut(); // Then show the gate.
  };

  // ---- "Sign out" button inside the welcome block (only visible for ~1 s) ----
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      gate.classList.remove('activated'); // Emblem back to teal.
      welcome.style.display = 'none'; // Back to the form.
      form.style.display = 'block';
      passInput.value = ''; // Make sure the key field is empty.
    });
  }
}
