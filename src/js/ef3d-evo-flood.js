// The hero of products/evo-av.html, the width of the page: a 450 mm sewer with
// EVO AV on the invert, at its own work while the visitor sets the flow. The
// water is dragged up and down (or a button picks the hour), and it climbs the
// page itself: the heading is written twice, dark above the waterline and
// white below it, and both are cut along the surface every frame.
//
// Depth is the level on screen, velocity follows Manning's equation for this
// pipe, and flow is the wetted area times the average, so they always agree.

import { LOOK, R, evoSewer, evoLight, sawnConcrete, rag, beams, swell } from "./ef3d-evo.js";

const D = 2 * R, LO = 0.03, HI = 0.35;
const area = (h) => { const a = 2 * Math.acos(1 - h / R); return R * R / 2 * (a - Math.sin(a)); };
const radius = (h) => area(h) / (2 * R * Math.acos(1 - h / R));
const speedAt = (h) => 0.92 * Math.pow(radius(h) / (D / 4), 2 / 3);
const STATES = {
  night: { h: 0.048, dir: 1 },
  morning: { h: 0.15, dir: 1 },
  storm: { h: 0.334, dir: 1 },
  reverse: { h: 0.25, dir: -0.45 },
};

export default async function flood(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfcbc1);
  const coarse = matchMedia("(pointer: coarse)").matches;
  const S = evoSewer(K, { x0: -1.5, x1: 1.5, zc: 0.055, level: STATES.night.h, dry: 0.19, solids: coarse ? 420 : 900, waves: true, cableTop: 1.9, water: { absorb: [4.6, 1.9, 2.1] } });
  scene.add(S.group);
  evoLight(K, scene, { target: [0.02, 0.1, 0], span: 0.75, hemi: 1.15, key: 2.7 });
  // the pipe's bed carried on down, so the cut runs off the foot of the view
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(S.x1 - S.x0, 0.4), sawnConcrete(K)); bed.position.set(0, -0.236, S.zc - 0.0005); scene.add(bed);
  const B = beams(K, S);
  const rags = [[0.085, 0.052, -0.03, 1, 0xd9d2bf, 0.06], [0.06, 0.042, -0.05, 2, 0xd2c8b0, 0.085], [0.075, 0.05, 0.012, 3, 0xcfc6b2, 0.125], [0.05, 0.035, -0.02, 4, 0xe0dacb, 0.18]]
    .map(([w, d, z0, seed, color, y0]) => ({ r: rag(K, S, { w, d, z0, seed, color, y0 }), s: (seed * 0.37) % 1, y0 }));

  /* what the visitor sets */
  let goal = STATES.morning.h, dir = 1, h = STATES.night.h, d = 1, rate = 0.5, amp = 0.001, taken = false, played = 0, built = 0;
  const btns = [...fig.querySelectorAll("[data-flow]")], handle = fig.querySelector(".fl-handle"), say = (k, v) => { const el = fig.querySelector(`[data-out="${k}"]`); if (el && el.textContent !== v) el.textContent = v; };
  const mark = (n) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.flow === n)));
  const go = (n, r = 0.9) => { goal = STATES[n].h; dir = STATES[n].dir; rate = r; mark(n); K.start(); };
  btns.forEach((b) => b.addEventListener("click", () => { taken = true; go(b.dataset.flow); }));
  const nearest = () => { const n = dir < 0 ? "reverse" : Object.keys(STATES).find((k) => STATES[k].dir > 0 && Math.abs(STATES[k].h - goal) < 0.012); mark(n || ""); };

  /* the waterline on the page */
  const dry = fig.querySelector(".fl-dry"), wet = fig.querySelector(".fl-wet"), wash = fig.querySelector(".fl-wash"), deep = fig.querySelector(".fl-deep");
  const p = V(), line = [], N = 28;
  const yAt = (x) => { const f = Math.min(0.9999, Math.max(0, x / stage.clientWidth)) * N, i = Math.floor(f), a = line[i], b = line[i + 1]; return a[1] + (b[1] - a[1]) * (f - i); };
  // the surface where it meets the cut face, sampled evenly across the stage
  const trace = (v, t) => {
    const W = stage.clientWidth, H = stage.clientHeight, pts = [];
    for (let i = 0; i <= 120; i++) { const x = S.x0 + (S.x1 - S.x0) * i / 120; p.set(x, h + swell(amp, x, S.zc, t), S.zc).project(v.camera); if (p.z < 1) pts.push([(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H]); }
    let k = 0;
    for (let i = 0; i <= N; i++) { const x = W * i / N; while (k < pts.length - 2 && pts[k + 1][0] < x) k++; const [a, b] = [pts[k], pts[k + 1]]; line[i] = [x, a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(1e-3, b[0] - a[0])]; }
  };
  const poly = (el, above) => {
    if (!el?.offsetWidth) return;
    const a = stage.getBoundingClientRect(), b = el.getBoundingClientRect(), ox = a.left - b.left, oy = a.top - b.top, far = above ? -200 : b.height + 200;
    el.style.clipPath = `polygon(${line.map(([x, y]) => `${(x + ox).toFixed(1)}px ${(y + oy).toFixed(1)}px`).join(",")},${(line[N][0] + ox).toFixed(1)}px ${far}px,${(line[0][0] + ox).toFixed(1)}px ${far}px)`;
  };

  /* dragging the water */
  let holding = null;
  const mPerPx = (v) => (Math.tan(THREE.MathUtils.degToRad(v.camera.fov / 2)) * 2 * v.camera.position.distanceTo(v.target)) / stage.clientHeight;
  const setH = (x) => { taken = true; goal = K.clamp(x, LO, HI); rate = 7; nearest(); K.start(); };
  handle.addEventListener("pointerdown", (e) => { e.preventDefault(); handle.focus({ preventScroll: true }); handle.setPointerCapture(e.pointerId); holding = [e.clientY, goal]; taken = true; fig.classList.add("is-held"); });
  handle.addEventListener("pointermove", (e) => { if (holding) setH(holding[1] - (e.clientY - holding[0]) * mPerPx(v)); });
  for (const n of ["pointerup", "pointercancel"]) handle.addEventListener(n, () => { holding = null; fig.classList.remove("is-held"); });
  handle.addEventListener("keydown", (e) => { const s = { ArrowUp: 0.01, ArrowRight: 0.01, ArrowDown: -0.01, ArrowLeft: -0.01, PageUp: 0.05, PageDown: -0.05 }[e.key]; if (s) setH(goal + s); else if (e.key === "Home") setH(LO); else if (e.key === "End") setH(HI); else return; e.preventDefault(); });

  /* velocity the way the sensor gives it: the instant reading, its average over
     each window of time, and the instant peak inside that window */
  const SPAN = 2, rec = [], cv = fig.querySelector(".fl-trace"), cx = cv?.getContext("2d");
  let gust = 0, sum = 0, n = 0, held = 0, avg = null, peak = 0, recT = 0;
  const num = (x) => x.toFixed(2).replace("-", "−");
  const read = (dt, vel) => {
    const k = Math.min(1, dt / 0.22);
    gust = K.clamp(gust * (1 - k) + Math.sqrt(k) * 0.085 * (Math.random() * 2 - 1), -0.17, 0.17);
    const now = vel * (1 + gust); sum += now; n++; held += dt; recT += dt;
    if (recT > 0.1) { recT = 0; rec.push({ v: now, a: null, p: false }); if (rec.length > 151) rec.shift(); say("vnow", num(now)); draw(); }
    if (avg === null) { avg = peak = now; say("vnow", num(now)); say("vel", num(avg)); say("vmax", num(peak)); }
    if (held < SPAN) return;
    const own = rec.filter((r) => r.a === null); avg = sum / n; sum = n = held = 0;
    if (!own.length) return;
    const top = own.reduce((a, b) => (b.v * Math.sign(avg) > a.v * Math.sign(avg) ? b : a));
    own.forEach((r) => { r.a = avg; }); top.p = true; peak = Math.abs(top.v) > Math.abs(avg) ? top.v : avg;
    say("vel", num(avg)); say("vmax", num(peak));
  };
  const VMAX = speedAt(HI) * 1.2;
  const draw = () => {
    if (!cx || !cv.clientWidth) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, M = 150;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.lineJoin = "round";
    const zero = H * 0.72, y = (q) => zero - q / VMAX * (H * 0.66), x = (i) => W - 7 - (rec.length - 1 - i) * (W - 7) / M;
    cx.strokeStyle = "rgba(255,255,255,.22)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, Math.round(zero) + 0.5); cx.lineTo(W, Math.round(zero) + 0.5); cx.stroke();
    if (rec.length < 2) return;
    cx.beginPath(); rec.forEach((r, i) => (i ? cx.lineTo(x(i), y(r.v)) : cx.moveTo(x(i), y(r.v)))); cx.strokeStyle = "#7fd1c4"; cx.lineWidth = 1.2; cx.stroke();
    cx.beginPath(); rec.forEach((r, i) => { if (r.a === null) return; if (i && rec[i - 1].a === r.a) cx.lineTo(x(i), y(r.a)); else cx.moveTo(x(i), y(r.a)); }); cx.strokeStyle = "#fff"; cx.lineWidth = 2.2; cx.stroke();
    cx.fillStyle = "#ffd23a"; rec.forEach((r, i) => { if (r.p) { cx.beginPath(); cx.arc(x(i), y(r.v), 3, 0, 7); cx.fill(); } });
  };

  let shape = "";
  const v = K.view(fig, stage, { look: { ...LOOK, ao: 0.75 },
    scene, target: [-0.08, 0.2, 0], yaw: -0.24, pitch: 0.19, frame: 0.8, fov: 24,
    limits: { yaw: [-0.62, 0.3], pitch: [0.15, 0.42], zoom: [1, 1.8] },
    update: (dt, t) => {
      // seen once by itself, unless a visitor has already taken over: the
      // morning rise, a storm that climbs the page, and back
      if (!taken) { played += dt; if (played > 8 && played - dt <= 8) go("storm", 0.75); if (played > 16 && played - dt <= 16) { go("morning", 0.7); taken = true; } }
      const was = h; h += (goal - h) * (1 - Math.exp(-dt * rate)); d += (dir - d) * (1 - Math.exp(-dt * 1.6));
      const stir = Math.min(1, Math.abs(h - was) / Math.max(dt, 1e-3) * 6), vel = speedAt(h) * d;
      amp += ((0.0008 + 0.0075 * K.clamp((h - 0.16) / 0.22, 0, 1) + 0.004 * stir) * Math.min(1, h / 0.1) - amp) * (1 - Math.exp(-dt * 2));
      S.water.u.sbW.value = amp;
      if (Math.abs(h - built) > 0.0003) { S.setLevel(h); B.build(Math.max(h, 0.032)); built = h; }
      S.speed = vel * 0.34; S.update(dt, t);
      const wetK = K.clamp((h - 0.036) / 0.03, 0, 1); B.set(t, wetK * 0.95);
      rags.forEach((g) => { g.s = (g.s + dt * vel * 0.34 / 3.1 + 1) % 1; g.r.mesh.visible = h > g.y0 + 0.05; if (g.r.mesh.visible) g.r.set(g.s, t); });
      read(dt, vel);
      const q = area(h) * avg * 1000;
      say("depth", `${Math.round(h * 1000)}`); say("flow", (Math.abs(q) < 9.95 ? q.toFixed(1) : q.toFixed(0)).replace("-", "−"));
      handle.setAttribute("aria-valuenow", Math.round(h * 1000)); handle.setAttribute("aria-valuetext", `${Math.round(h * 1000)} millimetres deep`);
      // framed by its height, so the pipe fills the stage from invert to crown on any screen
      const W = stage.clientWidth, H = stage.clientHeight, key = `${W}x${H}`;
      if (key !== shape) { shape = key; const a = W / H, small = W <= 980, f = (small ? 0.465 : 0.455) * a, to = { target: [small ? 0.06 : 0.1 - f * 0.22, small ? 0.2 : 0.192, 0], frame: f, yaw: small ? -0.32 : -0.24 }; v.home(to); v.goTo(to, 0.001); }
    },
  });
  v.onFrame = () => {
    const t = S.water.u.sbT.value; trace(v, t);
    poly(dry, true); poly(wash, true); poly(wet, false); poly(deep, false); deep.style.opacity = K.clamp((h - 0.15) / 0.09, 0, 1).toFixed(3);
    const hx = stage.clientWidth - handle.offsetWidth / 2 - Math.max(16, (stage.clientWidth - 1320) / 2 + 20);
    handle.style.transform = `translate(${hx.toFixed(1)}px, ${(stage.clientWidth > 980 ? Math.max(130, yAt(hx)) : yAt(hx) + stage.offsetTop).toFixed(1)}px) translate(-50%, -50%)`;
  };
  go("morning", 0.55);
  await K.reveal(fig, [v]);
}
