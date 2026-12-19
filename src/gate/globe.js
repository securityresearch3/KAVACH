/**
 * Kavach · Holographic globe and starfield (src/gate/globe.js)
 *
 * Draws a slowly rotating wire-frame globe with glowing city nodes and
 * amber "signal" arcs on the <canvas id="fx"> behind the sign-in form.
 *
 * Security / performance notes:
 *  - Pure drawing code: no network, no storage, no user input.
 *  - The animation loop is stopped once the user has signed in
 *    (stopGlobe), so the hidden gate no longer burns CPU or battery.
 */

// ---- Maths shortcuts -------------------------------------------------------
const PI = Math.PI; // Shortcut for pi.
const TILT = 0.42; // How far the globe leans towards the viewer, in radians.
const COS_T = Math.cos(TILT); // Pre-computed cosine of the tilt.
const SIN_T = Math.sin(TILT); // Pre-computed sine of the tilt.

// ---- Data: decorative city nodes (lat, lon, label) --------------------------
const NODES = [
  { la: 51.5, lo: -0.1, n: 'LONDON' }, // 0
  { la: 55.7, lo: 37.6, n: 'MOSCOW' }, // 1
  { la: 28.6, lo: 77.2, n: 'NEW DELHI' }, // 2
  { la: 40.7, lo: -74.0, n: 'NEW YORK' }, // 3
  { la: 35.7, lo: 139.7, n: 'TOKYO' }, // 4
  { la: -33.9, lo: 18.4, n: 'CAPE TOWN' }, // 5
  { la: 48.9, lo: 2.35, n: 'PARIS' }, // 6
  { la: 1.35, lo: 103.8, n: 'SINGAPORE' }, // 7
  { la: 25.2, lo: 55.3, n: 'DUBAI' }, // 8
  { la: 39.9, lo: 116.4, n: 'BEIJING' }, // 9
  { la: -33.9, lo: 151.2, n: 'SYDNEY' }, // 10
  { la: -23.5, lo: -46.6, n: 'SAO PAULO' }, // 11
  { la: 30.0, lo: 31.2, n: 'CAIRO' }, // 12
  { la: 41.0, lo: 28.9, n: 'ISTANBUL' }, // 13
  { la: 34.0, lo: -118.2, n: 'LOS ANGELES' }, // 14
  { la: 19.1, lo: 72.9, n: 'MUMBAI' }, // 15
  { la: -1.3, lo: 36.8, n: 'NAIROBI' }, // 16
  { la: 52.5, lo: 13.4, n: 'BERLIN' }, // 17
];

// ---- Data: which nodes are linked by an arc (index pairs into NODES) --------
const ARCS = [
  [0, 6],
  [0, 2],
  [2, 8],
  [8, 12],
  [12, 13],
  [13, 1],
  [1, 9],
  [9, 4],
  [4, 7],
  [7, 10],
  [2, 15],
  [15, 8],
  [0, 3],
  [3, 14],
  [3, 11],
  [6, 13],
  [9, 7],
  [16, 5],
  [16, 12],
  [8, 16],
  [17, 1],
  [17, 6],
  [11, 14],
  [15, 10],
];

// ---- Mutable drawing state --------------------------------------------------
let canvas = null; // The <canvas> element.
let ctx = null; // Its 2D drawing context.
let W = 0; // Canvas width in CSS pixels.
let H = 0; // Canvas height in CSS pixels.
let cx0 = 0; // Globe centre x.
let cy0 = 0; // Globe centre y.
let R = 0; // Globe radius.
let rot = 0; // Current rotation angle around the vertical axis.
let stars = []; // Background star positions.
let raf = 0; // requestAnimationFrame id (0 = not running).
let reduceMotion = false; // True when the OS asks for less motion.
let running = false; // True while the loop should keep going.

/**
 * Turn latitude/longitude (degrees) into a point on a unit sphere.
 * @returns {{x:number,y:number,z:number}}
 */
function toVec3(lat, lon) {
  const la = (lat * PI) / 180; // Degrees to radians.
  const lo = (lon * PI) / 180; // Degrees to radians.
  return {
    x: Math.cos(la) * Math.cos(lo),
    y: Math.sin(la),
    z: Math.cos(la) * Math.sin(lo),
  }; // Spherical to cartesian.
}

/**
 * Rotate, tilt and project a sphere point onto the 2D canvas.
 * @param {{x:number,y:number,z:number}} v  Point on the unit sphere.
 * @param {number} [elev=1]  Height above the surface (1 = on the surface).
 * @returns {{x:number,y:number,z:number}}  Screen x/y plus depth z (>0 is facing us).
 */
function project(v, elev = 1) {
  const xr = v.x * Math.cos(rot) + v.z * Math.sin(rot); // Spin around the Y axis...
  const zr = -v.x * Math.sin(rot) + v.z * Math.cos(rot); // ...(depth after spin).
  const yr = v.y; // Height is unchanged by the spin.
  const y2 = yr * COS_T - zr * SIN_T; // Apply the tilt (height)...
  const z2 = yr * SIN_T + zr * COS_T; // ...and the tilt (depth).
  return { x: cx0 + R * xr * elev, y: cy0 + R * y2 * elev, z: z2 }; // Scale and move to the globe centre.
}

/**
 * Spherical linear interpolation: a point a fraction u of the way from a to b along the sphere.
 */
function slerp(a, b, u) {
  let d = a.x * b.x + a.y * b.y + a.z * b.z; // Dot product = cosine of the angle between them.
  d = Math.max(-1, Math.min(1, d)); // Clamp to avoid NaN from rounding errors.
  const o = Math.acos(d); // The angle itself.
  if (o < 1e-4) return a; // Points are (almost) the same, so no interpolation needed.
  const s = Math.sin(o); // Shared divisor.
  const s1 = Math.sin((1 - u) * o) / s; // Weight of a.
  const s2 = Math.sin(u * o) / s; // Weight of b.
  return {
    x: a.x * s1 + b.x * s2,
    y: a.y * s1 + b.y * s2,
    z: a.z * s1 + b.z * s2,
  }; // Weighted blend.
}

/** Match the canvas to the window size and scatter fresh stars. */
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6); // Cap pixel ratio to keep it cheap on 4K screens.
  W = window.innerWidth; // Window width.
  H = window.innerHeight; // Window height.
  canvas.width = W * dpr; // Backing-store width in device pixels.
  canvas.height = H * dpr; // Backing-store height in device pixels.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // Draw in CSS pixels from here on.
  cx0 = W * 0.5; // Globe sits in the horizontal middle...
  cy0 = H * 0.45; // ...slightly above vertical centre.
  R = Math.min(W, H) * 0.41; // Radius scales with the smaller side.
  stars = []; // Throw away old stars.
  for (let i = 0; i < 70; i++) {
    // Make 70 new stars at random spots.
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.1 + 0.3,
      p: Math.random() * 6.28,
    });
  }
}

/** Draw one line segment, fainter when it is on the far side of the globe. */
function segment(p1, p2, base) {
  const za = (p1.z + p2.z) / 2; // Average depth of the segment.
  const alpha = base * (0.18 + 0.5 * Math.max(0, (za + 1) / 2)); // Nearer = brighter.
  if (alpha < 0.03) return; // Too faint to bother drawing.
  ctx.globalAlpha = alpha; // Apply the transparency.
  ctx.beginPath(); // Start a new path...
  ctx.moveTo(p1.x, p1.y); // ...from p1...
  ctx.lineTo(p2.x, p2.y); // ...to p2...
  ctx.stroke(); // ...and draw it.
}

/** Draw one full frame. t is the timestamp from requestAnimationFrame. */
function frame(t) {
  ctx.clearRect(0, 0, W, H); // Wipe the previous frame.

  // --- Twinkling stars ---
  for (const s of stars) {
    ctx.globalAlpha = 0.12 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.001 + s.p)); // Slow twinkle.
    ctx.fillStyle = '#bfe7ee'; // Pale cyan.
    ctx.beginPath(); // New dot...
    ctx.arc(s.x, s.y, s.r, 0, 6.28); // ...a small circle...
    ctx.fill(); // ...filled in.
  }

  rot += reduceMotion ? 0 : 0.0016; // Spin a little each frame (not at all if reduced motion).

  // --- Globe outline ---
  ctx.globalAlpha = 1; // Reset transparency.
  ctx.lineWidth = 1; // Thin line.
  ctx.strokeStyle = 'rgba(57,194,210,.5)'; // Teal.
  ctx.beginPath(); // Outline path...
  ctx.arc(cx0, cy0, R, 0, 6.28); // ...a circle the size of the globe.
  ctx.globalAlpha = 0.25; // Faint.
  ctx.stroke(); // Draw it.

  // --- Latitude lines (parallels) every 30 degrees ---
  ctx.strokeStyle = 'rgba(90,210,224,1)'; // Bright teal.
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    let prev = null; // Previous point on this line.
    for (let k = 0; k <= 48; k++) {
      const p = project(toVec3(lat, (k / 48) * 360)); // 48 steps around the circle.
      if (prev) segment(prev, p, 0.5); // Connect to the previous step.
      prev = p; // Move on.
    }
  }

  // --- Longitude lines (meridians) every 30 degrees ---
  for (let lon = 0; lon < 180; lon += 30) {
    let prev = null;
    for (let k = 0; k <= 48; k++) {
      const p = project(toVec3(-90 + (k / 48) * 180, lon)); // Pole to pole.
      if (prev) segment(prev, p, 0.45);
      prev = p;
    }
  }

  // --- Signal arcs between cities, each with a travelling pulse ---
  ctx.lineWidth = 1.4;
  ARCS.forEach(([from, to], i) => {
    const a = toVec3(NODES[from].la, NODES[from].lo); // Start city.
    const b = toVec3(NODES[to].la, NODES[to].lo); // End city.
    let prev = null;
    for (let k = 0; k <= 40; k++) {
      const u = k / 40; // Fraction along the arc.
      const p = project(slerp(a, b, u), 1 + 0.18 * Math.sin(PI * u)); // Lift the middle of the arc off the surface.
      if (prev) {
        const za = (p.z + prev.z) / 2; // Average depth.
        if (za > -0.1) {
          // Only draw arcs on (or near) the visible side.
          ctx.globalAlpha = 0.5 * Math.max(0.1, (za + 1) / 2);
          ctx.strokeStyle = 'rgba(255,159,58,.9)'; // Amber.
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
      prev = p;
    }
    const up = (t * 0.00018 + i * 0.17) % 1; // Pulse position, offset per arc so they don't move in sync.
    const pp = project(slerp(a, b, up), 1 + 0.18 * Math.sin(PI * up)); // Where the pulse is now.
    if (pp.z > -0.1) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffe0b0'; // Pale amber dot.
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 2.4, 0, 6.28);
      ctx.fill();
    }
  });

  // --- City nodes with a pulsing ring and a label ---
  ctx.font = "9px 'Space Mono', monospace";
  NODES.forEach((node, i) => {
    const p = project(toVec3(node.la, node.lo)); // Where the city is on screen.
    if (p.z <= 0) return; // Skip cities on the far side.
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.004 + i); // 0..1 breathing value.
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#ff9f3a'; // Amber dot.
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, 6.28);
    ctx.fill();
    ctx.globalAlpha = 0.5 * pulse; // Ring fades in and out.
    ctx.strokeStyle = '#ff9f3a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4 + 6 * pulse, 0, 6.28); // Ring grows and shrinks.
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = 'rgba(190,240,246,.85)';
    ctx.fillText(node.n, p.x + 8, p.y + 3); // City label (fixed text, never user input).
  });

  ctx.globalAlpha = 1; // Leave the context clean.
  if (running && !reduceMotion) raf = window.requestAnimationFrame(frame); // Queue the next frame.
}

/**
 * Start drawing on the given canvas.
 * @param {HTMLCanvasElement} el  The <canvas id="fx"> element.
 * @param {boolean} reduce  True if the OS asks for reduced motion (draws one still frame).
 */
export function startGlobe(el, reduce) {
  if (!el) return; // No canvas, nothing to do.
  if (!canvas) {
    // First call: set everything up once.
    canvas = el; // Remember the canvas.
    ctx = canvas.getContext('2d'); // Get its drawing context.
    reduceMotion = reduce; // Remember the motion preference.
    window.addEventListener('resize', resize); // Re-fit when the window changes size.
    resize(); // Fit it now.
  }
  if (running) return; // Already animating.
  running = true; // Mark as running.
  if (reduceMotion)
    frame(0); // Reduced motion: draw a single still frame.
  else raf = window.requestAnimationFrame(frame); // Otherwise start the loop.
}

/** Stop the animation loop (used after sign-in, when the gate is hidden). */
export function stopGlobe() {
  running = false; // Tell frame() not to queue another frame.
  if (raf) window.cancelAnimationFrame(raf); // Cancel any frame already queued.
  raf = 0; // Clear the id.
}
