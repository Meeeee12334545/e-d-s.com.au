// "Measuring" on products/evo-av.html: the twin beams through the depth of the
// flow, a velocity from each of 32 windows, and what becomes of the mean when
// the shape of the profile changes. Profiles after Figure 6 of EVO AV WP 001.

import { LOOK, evoSewer, evoLight, groundShadow, beams, beamX, BEAM, bed } from "./ef3d-evo.js";

const N = 32;
// velocity at a fraction of the depth, in m/s; a fixed factor is set once, in free flow
const CONDS = {
  free: { level: 0.168, v: (f) => 0.68 * (Math.pow(f, 0.2) - 0.16 * Math.pow(Math.max(0, f - 0.72) / 0.28, 1.6)) },
  shallow: { level: 0.092, v: (f) => 0.52 * Math.pow(f, 0.56) },
  backwater: { level: 0.2, v: (f) => 0.46 * Math.max(0.05, Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(f, 0.82) * 0.94 + 0.03)), 1.25) * 0.94 + 0.06) },
  reverse: { level: 0.185, v: (f) => -0.42 * (Math.pow(f, 0.18) - 0.1 * Math.pow(Math.max(0, f - 0.75) / 0.25, 1.6)) },
};
const mean = (a) => a.reduce((p, c) => p + c, 0) / a.length;
const sample = (c) => Array.from({ length: N }, (_, i) => c.v((i + 0.6) / N));
const peak = (a) => a.reduce((p, c) => (Math.abs(c) > Math.abs(p) ? c : p), 0);
const base = sample(CONDS.free), FACTOR = mean(base) / peak(base);

export default async function measure(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  const S = evoSewer(K, { x0: -0.47, x1: 0.35, level: CONDS.free.level, top: 0.29, solids: 420, cableTop: 1.7 });
  scene.add(S.group);
  evoLight(K, scene, { target: [-0.05, 0.05, 0], span: 0.55 });
  groundShadow(K, scene, 0.82, 0.3, -0.06, -0.08);
  const B = beams(K, S);

  // the profile: a bar for each window, standing on a thin datum at the near
  // face of the water
  const zP = S.zc + 0.003, xD = -0.395, K_V = 0.235;   // metres of bar for each m/s
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), N);
  bars.frustumCulled = false; bars.renderOrder = 8;
  for (let i = 0; i < N; i++) bars.setColorAt(i, new THREE.Color(0xf4fbf9));
  scene.add(bars);
  const post = K.mesh(new THREE.BoxGeometry(0.0022, 1, 0.008), new THREE.MeshStandardMaterial({ color: 0x12312f, roughness: 0.6 }), scene); post.renderOrder = 8;
  const flat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 1, 0.0105), flat(0xf2c400)); line.renderOrder = 9; scene.add(line);
  // the fixed factor's answer: a dashed line
  const dash = new THREE.Group(), dm = flat(0xd9541e); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.55 / 12, 0.0108), dm); m.position.y = (i + 0.5) / 12; m.renderOrder = 9; dash.add(m); } scene.add(dash);

  // state, eased from one condition to the next
  let name = "free", sel = -1;
  let cur = { level: CONDS.free.level, v: base.slice() }, goal = { level: cur.level, v: base.slice() }, built = cur.level, zero = 0, grow = 0;
  const btns = [...fig.querySelectorAll("[data-cond]")], range = fig.querySelector("input[type=range]"), out = fig.querySelector("[data-win]");
  const say = (k, v) => { const el = fig.querySelector(`[data-out="${k}"]`); if (el && el.textContent !== v) el.textContent = v; };
  const set = (n) => {
    name = n; const c = CONDS[n]; goal = { level: c.level, v: sample(c) };
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cond === n)));
    fig.dataset.state = n;
    fig.querySelectorAll("[data-note]").forEach((p) => { p.hidden = p.dataset.note !== n; });
    K.start();
  };
  btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.cond)));
  range?.addEventListener("input", () => { sel = +range.value - 1; range.style.setProperty("--p", `${(sel / (N - 1)) * 100}%`); range.setAttribute("aria-valuetext", `Window ${sel + 1} of ${N}`); K.start(); });

  // the two echo patterns of the chosen window, drawn live, and the shift that lines them up
  const cv = fig.querySelector("canvas.evo-echo"), cx = cv?.getContext("2d");
  const pat = (x, i) => Math.sin(x * 0.31 + i * 2.1) * 0.5 + Math.sin(x * 0.73 + i * 1.3) * 0.32 + Math.sin(x * 1.37 + i * 4.2) * 0.22 + Math.sin(x * 0.11 + i) * 0.3;
  const echo = (t, i, v) => {
    if (!cx || !cv.clientWidth) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const shift = v * 46, drift = t * 7, row = (y, off, col) => { cx.beginPath(); for (let x = 0; x <= W; x += 1.5) { const env = 0.55 + 0.45 * Math.sin(x * 0.021 + i * 1.7), yy = y - pat((x - off) * 0.6 + Math.floor(drift) * 13, i) * env * H * 0.15; x ? cx.lineTo(x, yy) : cx.moveTo(x, yy); } cx.strokeStyle = col; cx.lineWidth = 1.6; cx.lineJoin = "round"; cx.stroke(); };
    const gx = W * 0.5; cx.fillStyle = "rgba(242,196,0,.22)"; cx.fillRect(Math.min(gx, gx + shift), 0, Math.max(1.5, Math.abs(shift)), H);
    row(H * 0.29, 0, "#0f5a53"); row(H * 0.75, shift, "#8a6a00");
    cx.strokeStyle = "#b08900"; cx.lineWidth = 1; for (const x of [gx, gx + shift]) { cx.beginPath(); cx.moveTo(x + 0.5, 0); cx.lineTo(x + 0.5, H); cx.stroke(); }
  };

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = V(), sv = V(), white = new THREE.Color(0xf4fbf9), gold = new THREE.Color(0xffcf1a);
  const yOf = (i) => { const y0 = BEAM.from[1], y1 = cur.level - 0.0015; return y0 + (y1 - y0) * (i + 0.5) / N; };
  const narrow = () => stage.clientWidth < 620;
  let cam = null;
  const v = K.view(fig, stage, { look: LOOK,
    scene, target: [-0.06, 0.112, 0], yaw: -0.16, pitch: 0.13, frame: 0.9, fov: 22,
    limits: { yaw: [-1.0, 0.8], pitch: [0.03, 0.7], zoom: [1, 2.4] },
    update: (dt, t) => {
      const k = 1 - Math.exp(-dt * 3.2);
      cur.level += (goal.level - cur.level) * k; for (let i = 0; i < N; i++) cur.v[i] += (goal.v[i] - cur.v[i]) * k;
      if (Math.abs(cur.level - built) > 0.0004) { S.setLevel(cur.level); B.build(cur.level); built = cur.level; }
      grow = Math.min(1, grow + dt / 1.2);
      zero += ((name === "reverse" ? 0.16 : 0) - zero) * k;   // the datum moves over to leave room for flow the other way
      const avg = mean(cur.v), fx = peak(cur.v) * FACTOR;
      S.speed = avg * 0.32; S.update(dt, t); B.set(t); B.u.uSel.value = sel;
      const y0 = BEAM.from[1], y1 = cur.level - 0.0015, hgt = (y1 - y0) / N, x0 = xD + zero;
      for (let i = 0; i < N; i++) {
        const len = Math.max(0.002, Math.abs(cur.v[i]) * K_V * K.ease(K.clamp(grow * 2.2 - i / N * 1.2, 0, 1))), jig = 1 + 0.012 * Math.sin(t * 2.3 + i * 1.7);
        m4.compose(pv.set(x0 + Math.sign(cur.v[i] || 1) * len * jig / 2, yOf(i), zP), q, sv.set(len * jig, hgt * 0.62, 0.006));
        bars.setMatrixAt(i, m4); bars.setColorAt(i, i === sel ? gold : white);
      }
      bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true;
      post.scale.y = y1 - bed(S.zc) + 0.012; post.position.set(x0, bed(S.zc) + post.scale.y / 2, zP);
      line.scale.y = dash.scale.y = y1 - y0 + 0.014; line.position.set(x0 + avg * K_V, (y0 + y1) / 2 + 0.004, zP); dash.position.set(x0 + fx * K_V, y0 - 0.003, zP);
      const apart = Math.abs(fx - avg) > 0.012; dash.visible = apart || name === "free";
      if (name === "free") dash.position.x += 0.0028;
      say("mean", `${avg.toFixed(2)} m/s`); say("fixed", `${fx.toFixed(2)} m/s`);
      const err = Math.round((Math.abs(fx) / Math.max(0.01, Math.abs(avg)) - 1) * 100);
      say("err", name === "free" ? "Set here, so the two agree" : name === "reverse" ? "Direction comes from every window" : `Reads about ${err} % high`);
      const s = sel < 0 ? Math.round(15 + 10 * Math.sin(t * 0.35)) : sel;
      say("win", `${s + 1}`); say("winv", `${cur.v[s].toFixed(2)} m/s`);
      if (out) out.value = sel < 0 ? "Sweeping" : `Window ${sel + 1}`;
      if (sel < 0) B.u.uSel.value = -1;
      echo(t, s, cur.v[s]);
      const small = narrow(); if (small !== cam) { cam = small; v.home(small ? { target: [-0.13, 0.112, 0], frame: 0.68, yaw: -0.1 } : { target: [-0.06, 0.112, 0], frame: 0.9, yaw: -0.16 }); if (!v.touched()) v.goTo(small ? { target: [-0.13, 0.112, 0], frame: 0.68, yaw: -0.1 } : { target: [-0.06, 0.112, 0], frame: 0.9, yaw: -0.16 }, 0.01); }
    },
  });
  const tag = (txt, at, cls = "", opt) => { const s = document.createElement("span"); s.className = `ef3d-tag ${cls}`; s.innerHTML = txt; v.label(s, at, opt); return s; };
  const x0 = () => xD + zero;
  tag("Window 32", () => V(x0(), yOf(N - 1), zP), "r mono", { offset: [-8, 0], when: () => !narrow() });
  tag("Window 1", () => V(x0(), yOf(0), zP), "r mono", { offset: [-8, 0], when: () => !narrow() });
  tag("<i style='background:#f2c400'></i>Measured mean", () => V(x0() + mean(cur.v) * K_V, cur.level + 0.004, zP), "up", { offset: [0, -10] });
  tag("<i style='background:#d9541e'></i>Fixed factor", () => V(x0() + peak(cur.v) * FACTOR * K_V, BEAM.from[1] - 0.006, zP), "", { offset: [8, 6], when: () => name === "shallow" || name === "backwater" });
  tag("Twin 1 MHz beams", () => V(beamX(cur.level * 0.62, 52.5), cur.level * 0.62, 0), "", { offset: [12, 0], when: () => !narrow() });
  const flow = tag("Flow →", () => V(0.29, Math.min(cur.level - 0.02, 0.15), S.zc), "c mono", { when: () => !narrow() });
  v.onFrame = () => { const tx = cur.v[16] < 0 ? "← Flow" : "Flow →"; if (flow.textContent !== tx) flow.textContent = tx; };
  set(fig.dataset.state || "free");
  S.optics(v);
  await K.reveal(fig, [v]);
}
