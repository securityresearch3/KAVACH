/**
 * Kavach · Shield emblem reticle (src/gate/emblem.js)
 *
 * Draws the targeting reticle inside the shield logo on the sign-in screen.
 * Pure presentation: no user input, no network, no storage.
 */

// The XML namespace every SVG element must be created in.
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Create one SVG element with the given attributes.
 * Uses setAttribute (never innerHTML), so no markup can be injected.
 * @param {string} name  SVG tag name, e.g. "circle".
 * @param {Record<string, string|number>} attrs  Attribute map.
 * @returns {SVGElement}
 */
function svgEl(name, attrs) {
  const node = document.createElementNS(SVG_NS, name); // Create the element in the SVG namespace.
  for (const key of Object.keys(attrs)) {
    // Walk each attribute name...
    node.setAttribute(key, String(attrs[key])); // ...and set it as plain text.
  }
  return node; // Hand back the finished element.
}

/**
 * Draw the reticle into the <g id="reticle"> group of the shield.
 * Safe to call when the group is missing (it simply does nothing).
 */
export function drawReticle() {
  const group = document.getElementById('reticle'); // Find the empty group in the shield SVG.
  if (!group) return; // Nothing to draw into, so stop quietly.

  // Outer ring.
  group.appendChild(
    svgEl('circle', {
      cx: 0,
      cy: 0,
      r: 26,
      fill: 'none',
      stroke: 'url(#saccent)',
      'stroke-width': 2.4,
    }),
  );
  // Inner ring, slightly faded.
  group.appendChild(
    svgEl('circle', {
      cx: 0,
      cy: 0,
      r: 15,
      fill: 'none',
      stroke: 'url(#saccent)',
      'stroke-width': 1.4,
      opacity: 0.7,
    }),
  );

  // Four cross-hair ticks: top, bottom, left, right. Each is [x1, y1, x2, y2].
  const ticks = [
    [0, -32, 0, -12], // Top tick.
    [0, 32, 0, 12], // Bottom tick.
    [-32, 0, -12, 0], // Left tick.
    [32, 0, 12, 0], // Right tick.
  ];
  for (const [x1, y1, x2, y2] of ticks) {
    // Draw each tick as a line.
    group.appendChild(
      svgEl('line', {
        x1,
        y1,
        x2,
        y2,
        stroke: 'url(#saccent)',
        'stroke-width': 2.2,
      }),
    );
  }

  // Amber centre dot.
  group.appendChild(
    svgEl('circle', { cx: 0, cy: 0, r: 3, fill: 'var(--accent)' }),
  );
}
