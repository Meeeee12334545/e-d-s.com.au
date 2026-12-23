// "Stays clear" on products/evo-av.html: threads of dye show the path of the
// flow over and round the body, and wipes ride along it without a hold.

import { LOOK, evoSewer, evoLight, groundShadow, dye, rag, lift, MM, BASE, pinner, tagger } from "./ef3d-evo.js";

const VIEWS = {
  side: { target: [0.1, 0.085, 0], yaw: -0.16, pitch: 0.14, frame: 0.64 },
  above: { target: [0.1, 0.03, -0.02], yaw: -0.02, pitch: 1.18, frame: 0.62 },
  front: { target: [0.06, 0.06, -0.01], yaw: -1.12, pitch: 0.3, frame: 0.42 },
};
const SMALL = { side: { frame: 0.44, target: [0.11, 0.075, 0] }, above: { frame: 0.44, target: [0.11, 0.03, -0.02] }, front: { frame: 0.36 } };

export default async function clear(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  const S = evoSewer(K, { x0: -0.25, x1: 0.47, level: 0.16, top: 0.28, solids: 180, zc: 0.075, cableTop: 1.68, water: { murk: [0.034, 0.13, 0.115], absorb: [3.8, 1.35, 1.5] } });
  scene.add(S.group);
  evoLight(K, scene);
  groundShadow(K, scene, 0.72, 0.3, 0.11, -0.08);
  const threads = [];
  for (const y of [0.0035, 0.009, 0.017, 0.027, 0.04, 0.056, 0.076, 0.1]) threads.push(dye(K, S, y, 0.0005, { r: 0.00062 }));
  for (const z of [0.02, 0.05, 0.064]) for (const s of [1, -1]) for (const y of z < 0.03 ? [0.004, 0.013] : [0.006, 0.02]) threads.push(dye(K, S, y, z * s, { r: 0.0005, color: 0xcdeee4 }));
  const rags = [
    rag(K, S, { w: 0.095, d: 0.058, z0: 0.0, y0: 0.0035, seed: 1 }),
    rag(K, S, { w: 0.07, d: 0.045, z0: 0.02, y0: 0.009, seed: 4, color: 0xcdc1a2 }),
    rag(K, S, { w: 0.06, d: 0.05, z0: -0.04, y0: 0.03, seed: 7, color: 0xe2ddd0 }),
  ];
  const s = [0.3, 0.66, 0.97], sp = [0.8, 0.86, 1];
  const small = () => stage.clientWidth < 620, at = (n) => ({ ...VIEWS[n], ...(small() ? SMALL[n] : {}) });
  let name = "side";
  const v = K.view(fig, stage, { look: LOOK,
    scene, ...at("side"), fov: 22, limits: { yaw: [-1.5, 1.2], pitch: [0.04, 1.35], zoom: [1, 2.6] },
    update: (dt, t) => {
      S.update(dt, t);
      threads.forEach((d) => d.set(t));
      rags.forEach((r, i) => { s[i] = (s[i] + dt * 0.15 * sp[i] / 0.9) % 1; r.set(s[i], t); });
    },
  });
  const btns = [...fig.querySelectorAll("[data-view]")];
  const go = (n) => { name = n; v.home(at(n)); v.goTo(at(n), 1.5); btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === n))); };
  btns.forEach((b) => b.addEventListener("click", () => go(b.dataset.view)));
  const pin = pinner(v), P = (x, up) => V(x, lift(x, 0) + BASE + up, 0);
  pin(1, P(0.004, 0.034)); pin(2, P(0.112, 0.03)); pin(3, P(0.285, 0.034));
  tagger(v)("Flow →", () => V(-0.2, 0.135, S.zc), "c mono", { when: () => !small() && name === "side" });
  S.optics(v);
  await K.reveal(fig, [v]);
}
