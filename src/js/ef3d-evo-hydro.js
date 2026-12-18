// "Low profile" on products/evo-av.html: fast flow passing close over EVO AV,
// each thread of it coloured by how fast it's going. v² ÷ 2g, the height held in
// the speed (Bernoulli), is worked out; the paths and colours are illustrative.
// The surface is kept out of it: EDS's modelling has a small level rise ahead
// of the sensor, so nothing here may say or show that there's none.

import { LOOK, MM, evoSewer, evoLight, groundShadow, dye, lift, pinner, tagger, BASE } from "./ef3d-evo.js";

const head = (v) => v * v / (2 * 9.81), CREST = 37.2 * MM;

export default async function hydro(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  const S = evoSewer(K, { x0: -0.25, x1: 0.47, level: 0.2, top: 0.3, solids: 260, zc: 0.075, cableTop: 1.68, water: { murk: [0.034, 0.13, 0.115], absorb: [3.8, 1.35, 1.5] } });
  scene.add(S.group); evoLight(K, scene); groundShadow(K, scene, 0.72, 0.3, 0.11, -0.08);

  // how fast the water goes along a thread, against the flow upstream: eased a
  // little where the front begins to turn it, quickest over the crest
  const near = (y0) => Math.exp(-y0 / 0.05);
  const pace = (x, y0) => { const h = lift(x, 0) / CREST, up = Math.max(0, (lift(x + 0.012, 0) - lift(x - 0.012, 0)) / 0.024); return 1 + near(y0) * (0.42 * h * h - 0.26 * Math.min(1, up) * (1 - h)); };
  const slow = new THREE.Color(0x2f9c90), mid = new THREE.Color(0xd9f4ee), fast = new THREE.Color(0xffd23c), c = new THREE.Color();
  const tint = (q) => (q < 1 ? c.copy(mid).lerp(slow, Math.min(1, (1 - q) / 0.14)) : c.copy(mid).lerp(fast, Math.min(1, (q - 1) / 0.26)));
  const threads = [];
  const add = (y, z, r) => {
    const d = dye(K, S, y, z, { r, n: 160 }), g = d.mesh.geometry, uv = g.attributes.uv, col = new Float32Array(uv.count * 3), m = d.mesh.material;
    for (let i = 0; i < uv.count; i++) { tint(pace(S.x0 + (S.x1 - S.x0) * uv.getX(i), y)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("col", new THREE.BufferAttribute(col, 3));
    m.vertexShader = m.vertexShader.replace("varying float vU;", "attribute vec3 col; varying vec3 vC; varying float vU;").replace("vU = uv.x;", "vU = uv.x; vC = col;");
    m.fragmentShader = m.fragmentShader.replace("varying float vU;", "varying float vU; varying vec3 vC;").replace("vec4(uC, a)", "vec4(vC, min(1.0, a * 1.35))");
    m.needsUpdate = true; threads.push(d);
  };
  for (const y of [0.003, 0.0075, 0.013, 0.02, 0.029, 0.04, 0.053, 0.069, 0.088]) add(y, 0.0005, 0.00072);
  for (const z of [0.019, 0.056]) for (const s of [1, -1]) for (const y of [0.0045, 0.014]) add(y, z * s, 0.0006);

  let vT = 2, vel = 2, phase = 0;
  const range = fig.querySelector("input[type=range]"), say = (k, t) => { const el = fig.querySelector(`[data-out="${k}"]`); if (el && el.textContent !== t) el.textContent = t; };
  const fill = () => { vT = range.value / 10; range.style.setProperty("--p", `${((range.value - range.min) / (range.max - range.min)) * 100}%`); range.setAttribute("aria-valuetext", `${vT.toFixed(1)} metres a second`); say("speed", `${vT.toFixed(1)} m/s`); say("head", `${Math.round(head(vT) * 1000)} mm`); K.start(); };
  range.addEventListener("input", fill); fill();

  const small = () => stage.clientWidth < 620, CAM = () => (small() ? { target: [0.095, 0.058, 0], yaw: -0.22, pitch: 0.16, frame: 0.31 } : { target: [0.1, 0.06, 0], yaw: -0.2, pitch: 0.15, frame: 0.42 });
  let was = small();
  const v = K.view(fig, stage, { look: LOOK,
    scene, ...CAM(), fov: 22, limits: { yaw: [-1.5, 1.2], pitch: [0.04, 1.3], zoom: [1, 2.6] },
    update: (dt, t) => {
      vel += (vT - vel) * (1 - Math.exp(-dt * 3.4)); phase += dt * (0.1 + 0.3 * vel); S.speed = 0.05 + 0.14 * vel;
      S.update(dt, t); threads.forEach((d) => d.set(phase / 0.42));
      const s = small(); if (s !== was) { was = s; v.home(CAM()); if (!v.touched()) v.goTo(CAM(), 0.01); }
    },
  });
  const pin = pinner(v), P = (x, up) => V(x, lift(x, 0) + BASE + up, 0);
  pin(1, P(0.012, 0.016)); pin(2, P(0.1, 0.014)); pin(3, P(0.215, 0.018));
  tagger(v)("Flow →", () => V(-0.085, 0.016, S.zc), "c mono", { when: () => !small() });
  S.optics(v);
  await K.reveal(fig, [v]);
}
