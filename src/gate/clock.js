/**
 * Kavach · HUD clock (src/gate/clock.js)
 *
 * Shows the current UTC time in the bottom-right HUD block, updated every second.
 * Reads only the system clock. Writes with textContent, never innerHTML.
 */

/**
 * Pad a number to two digits, e.g. 7 -> "07".
 * @param {number} n
 * @returns {string}
 */
function pad2(n) {
  return (n < 10 ? '0' : '') + n; // Add a leading zero for single digits.
}

/**
 * Start the UTC clock. Does nothing if the clock element is missing.
 * @returns {number|undefined} The interval id, so a caller could stop it later.
 */
export function startClock() {
  const target = document.getElementById('clk'); // The <span> that shows the time.
  if (!target) return undefined; // No element, no clock.

  // Write the current UTC time into the element.
  const tick = () => {
    const now = new Date(); // Current moment.
    target.textContent = `${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())}:${pad2(now.getUTCSeconds())} UTC`; // HH:MM:SS UTC.
  };

  tick(); // Show the time straight away, not after one second.
  return window.setInterval(tick, 1000); // Then refresh it every second.
}
