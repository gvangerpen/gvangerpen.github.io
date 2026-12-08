/* Precess-or-wobble toy model for the M87* section of index.html.
   It illustrates the research question. It is not simulation data.

   Precession: the jet's position angle follows a sine wave with an 11-year period.
   Wobble: the angle follows smoothed red noise (an Ornstein-Uhlenbeck process passed
   through a first-order low-pass filter), so slow random drifts dominate.

   The jet is drawn ballistically: material leaving the core keeps the direction the
   nozzle had when it left, so the jet's shape records the angle's recent history. */
(() => {
  "use strict";

  const fig = document.getElementById("toy");
  if (!fig) return;

  const jetCanvas = document.getElementById("toy-jet");
  const traceCanvas = document.getElementById("toy-trace");
  const readout = document.getElementById("toy-readout");
  const playButton = document.getElementById("toy-play");
  const modeButtons = Array.from(fig.querySelectorAll("[data-mode]"));

  // ---- Model (units: years and degrees) ----
  const DT = 0.02; // simulation step
  const WINDOW = 16; // trace length: the observed position-angle record, 2006-2022
  const KEEP = 32; // history kept in memory
  const N = Math.round(KEEP / DT);
  const RATE = 2; // simulated years per second of animation
  const PERIOD = 11; // precession period
  const AMP = 5; // precession amplitude: the ~10 deg peak to peak reported for M87's jet
  const SIGMA = 4.5; // wobble standard deviation
  const TAU = 4; // wobble correlation time
  const SMOOTH = 0.6; // wobble smoothing time
  const KICK = (SIGMA * Math.sqrt(2 * (TAU + SMOOTH))) / TAU; // keeps the wobble's spread at SIGMA
  const Y_MAX = 12; // trace limits
  const JET_YEARS = 9; // history visible along the jet

  const LABELS = {
    precess:
      "Toy model trace of the jet's position angle over the last 16 years in precession mode: a regular 11-year cycle between about plus and minus 5 degrees.",
    wobble:
      "Toy model trace of the jet's position angle over the last 16 years in red-noise wobble mode: slow random drifts, usually within about 5 degrees of the average.",
  };

  const history = { precess: new Float32Array(N), wobble: new Float32Array(N) };
  let head = 0;
  let t = 0;
  let x = KICK * Math.sqrt(TAU / 2) * gauss();
  let y = x;
  let mode = "precess";

  function gauss() {
    let u = 0;
    while (u === 0) u = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
  }

  function step() {
    t += DT;
    x += (-x / TAU) * DT + KICK * Math.sqrt(DT) * gauss();
    y += ((x - y) / SMOOTH) * DT;
    head = (head + 1) % N;
    history.precess[head] = AMP * Math.sin((2 * Math.PI * t) / PERIOD);
    history.wobble[head] = y;
  }

  for (let i = 0; i < N; i++) step();

  // Position angle (degrees) `age` years before now, interpolated between steps
  function angle(age) {
    const h = history[mode];
    const f = Math.min(Math.max(age, 0), KEEP - 2 * DT) / DT;
    const i = Math.floor(f);
    const w = f - i;
    const a = h[(head - i + N) % N];
    const b = h[(head - i - 1 + N) % N];
    return a + (b - a) * w;
  }

  function fmtDeg(v, digits) {
    const s = Math.abs(v).toFixed(digits);
    if (parseFloat(s) === 0) return (digits ? "+" : "") + s + "°";
    return (v > 0 ? "+" : "−") + s + "°";
  }

  // ---- Drawing ----
  let colors = {};
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name) => cs.getPropertyValue(name).trim();
    colors = {
      paper: v("--paper"),
      ink2: v("--ink-2"),
      ink3: v("--ink-3"),
      rule: v("--rule"),
      accent: v("--accent"),
      sky: v("--sky"),
      skyInk2: v("--sky-ink-2"),
      font: v("--sans") || "sans-serif",
    };
  }

  function fit(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  function drawJet() {
    const { ctx, w, h } = fit(jetCanvas);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = colors.sky;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.1;
    const cy = h * 0.55;
    const L = w * 0.86;

    let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.6);
    g.addColorStop(0, "rgba(110, 60, 160, 0.20)");
    g.addColorStop(1, "rgba(110, 60, 160, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = "lighter";
    plume(ctx, cx, cy, L, L, 1, 1); // jet
    plume(ctx, cx, cy, L * 0.3, L, -1, 0.22); // faint counter-jet

    const rc = Math.max(4, w * 0.014);
    g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rc * 3.2);
    g.addColorStop(0, "rgba(255, 247, 235, 1)");
    g.addColorStop(0.3, "rgba(255, 190, 150, 0.75)");
    g.addColorStop(1, "rgba(255, 140, 100, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rc * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "source-over";
    angleMarker(ctx, cx, cy, L);
  }

  // dir = 1 for the jet, -1 for the counter-jet. Lref sets the speed and width scale.
  function plume(ctx, cx, cy, length, Lref, dir, strength) {
    const M = 80;
    const pts = [];
    for (let i = 0; i <= M; i++) {
      const s = i / M;
      const r = s * length;
      const phi = (angle((r / Lref) * JET_YEARS) * Math.PI) / 180;
      pts.push([cx + dir * r * Math.cos(phi), cy - dir * r * Math.sin(phi), r]);
    }

    // Half-width grows as distance^0.58, close to the parabolic shape measured for M87's jet
    const half = (r) => Lref * (0.006 + 0.056 * Math.pow(r / Lref, 0.58));
    const left = [];
    const right = [];
    for (let i = 0; i <= M; i++) {
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(M, i + 1)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const n = Math.hypot(tx, ty) || 1;
      tx /= n;
      ty /= n;
      const hw = half(p[2]);
      left.push([p[0] - ty * hw, p[1] + tx * hw]);
      right.push([p[0] + ty * hw, p[1] - tx * hw]);
    }

    const shade = (a0, a1, a2) => {
      const g = ctx.createLinearGradient(cx, cy, cx + dir * length, cy);
      g.addColorStop(0, `rgba(255, 232, 210, ${a0 * strength})`);
      g.addColorStop(0.22, `rgba(255, 140, 100, ${a1 * strength})`);
      g.addColorStop(0.6, `rgba(190, 70, 140, ${a2 * strength})`);
      g.addColorStop(1, "rgba(100, 50, 170, 0)");
      return g;
    };
    const trace = (edge) => {
      ctx.beginPath();
      edge.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    };

    // Body
    trace(left);
    for (let i = M; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    ctx.fillStyle = shade(0.42, 0.2, 0.1);
    ctx.fill();

    // Limbs: M87's jet is brighter along its edges than along its axis
    ctx.lineJoin = "round";
    for (const [width, a0, a1, a2] of [
      [6, 0.16, 0.12, 0.06],
      [1.6, 0.95, 0.75, 0.4],
    ]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = shade(a0, a1, a2);
      trace(left);
      ctx.stroke();
      trace(right);
      ctx.stroke();
    }
  }

  // Dashed line along the jet's average direction; ΔPA is the angle away from it
  function angleMarker(ctx, cx, cy, L) {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.skyInk2;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy);
    ctx.lineTo(cx + L * 0.34, cy);
    ctx.stroke();
    ctx.restore();
  }

  let hoverX = null;

  function drawTrace() {
    const { ctx, w, h } = fit(traceCanvas);
    ctx.clearRect(0, 0, w, h);
    const padL = 42;
    const padR = 14;
    const padT = 8;
    const padB = 24;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const X = (age) => padL + pw * (1 - age / WINDOW);
    const Y = (deg) => padT + ph * (0.5 - Math.max(-Y_MAX, Math.min(Y_MAX, deg)) / (2 * Y_MAX));
    ctx.font = `12px ${colors.font}`;

    // Gridlines and angle labels
    ctx.lineWidth = 1;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const d of [10, 0, -10]) {
      const yy = Math.round(Y(d)) + 0.5;
      ctx.strokeStyle = colors.rule;
      ctx.setLineDash(d === 0 ? [] : [2, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, yy);
      ctx.lineTo(padL + pw, yy);
      ctx.stroke();
      ctx.fillStyle = colors.ink3;
      ctx.fillText(fmtDeg(d, 0), padL - 8, yy);
    }
    ctx.setLineDash([]);

    // Time labels
    ctx.textBaseline = "top";
    for (let a = WINDOW - (WINDOW % 5); a >= 0; a -= 5) {
      ctx.textAlign = a === 0 ? "right" : "center";
      ctx.fillText(a === 0 ? "now" : `−${a} yr`, a === 0 ? X(0) + 6 : X(a), padT + ph + 8);
    }

    // The angle over the window
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, 0, pw + padR, h);
    ctx.clip();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    const n = Math.max(2, Math.ceil(pw / 1.5));
    for (let k = 0; k <= n; k++) {
      const age = WINDOW * (1 - k / n);
      const xx = X(age);
      const yy = Y(angle(age));
      if (k) ctx.lineTo(xx, yy);
      else ctx.moveTo(xx, yy);
    }
    ctx.stroke();
    ctx.restore();

    dot(ctx, X(0), Y(angle(0)));

    // Hover readout
    if (hoverX !== null && hoverX >= padL && hoverX <= padL + pw) {
      const age = WINDOW * (1 - (hoverX - padL) / pw);
      const val = angle(age);
      const hx = Math.round(hoverX) + 0.5;
      ctx.strokeStyle = colors.ink3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, padT + ph);
      ctx.stroke();
      dot(ctx, hoverX, Y(val));

      const label = `${age < 0.05 ? "now" : "−" + age.toFixed(1) + " yr"}   ${fmtDeg(val, 1)}`;
      ctx.font = `600 12px ${colors.font}`;
      const tw = ctx.measureText(label).width;
      let lx = hoverX + 10;
      if (lx + tw + 10 > padL + pw) lx = hoverX - 20 - tw;
      ctx.fillStyle = colors.paper;
      ctx.fillRect(lx, padT, tw + 10, 18);
      ctx.strokeStyle = colors.rule;
      ctx.strokeRect(lx + 0.5, padT + 0.5, tw + 9, 17);
      ctx.fillStyle = colors.ink2;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, lx + 5, padT + 9.5);
    }
  }

  function dot(ctx, x0, y0) {
    ctx.beginPath();
    ctx.arc(x0, y0, 4, 0, Math.PI * 2);
    ctx.fillStyle = colors.accent;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.paper;
    ctx.stroke();
  }

  let lastText = "";
  let lastReadout = 0;
  function updateReadout(now, force) {
    if (!force && now - lastReadout < 100) return;
    lastReadout = now;
    const text = "ΔPA " + fmtDeg(angle(0), 1);
    if (text !== lastText) {
      readout.textContent = text;
      lastText = text;
    }
  }

  function draw(force) {
    const now = performance.now();
    drawJet();
    drawTrace();
    updateReadout(now, force);
  }

  // ---- Animation ----
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !reduceMotion.matches;
  let visible = false;
  let raf = 0;
  let last = 0;
  let carry = 0;

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    carry += dt * RATE;
    while (carry >= DT) {
      step();
      carry -= DT;
    }
    draw(false);
    schedule();
  }

  function schedule() {
    if (playing && visible && !document.hidden && !raf) raf = requestAnimationFrame(frame);
  }

  function halt() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  function setPlaying(p) {
    playing = p;
    playButton.textContent = p ? "Pause" : "Play";
    if (p) {
      schedule();
    } else {
      halt();
      draw(true);
    }
  }

  // ---- Events ----
  playButton.addEventListener("click", () => setPlaying(!playing));

  modeButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      modeButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      traceCanvas.setAttribute("aria-label", LABELS[mode]);
      draw(true);
    })
  );

  traceCanvas.addEventListener("pointermove", (e) => {
    hoverX = e.clientX - traceCanvas.getBoundingClientRect().left;
    if (!raf) drawTrace();
  });
  traceCanvas.addEventListener("pointerleave", () => {
    hoverX = null;
    if (!raf) drawTrace();
  });

  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) schedule();
      else halt();
    },
    { rootMargin: "120px" }
  ).observe(fig);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) halt();
    else schedule();
  });

  new ResizeObserver(() => draw(true)).observe(fig);

  const recolor = () => {
    readColors();
    draw(true);
  };
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
  new MutationObserver(recolor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(true));

  readColors();
  playButton.textContent = playing ? "Pause" : "Play";
  draw(true);
})();
