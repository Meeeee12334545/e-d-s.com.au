// The hero of products/evo-av.html: EVO AV at work on the invert of a sewer
// cut open along its length, the flow and what it carries passing over it.

import { LOOK, evoSewer, evoLight, groundShadow, rag } from "./ef3d-evo.js";

export default async function hero(K, fig) {
  const { THREE } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  const S = evoSewer(K, { x0: -0.2, x1: 0.4, level: 0.135, top: 0.3, solids: 220 });
  scene.add(S.group);
  evoLight(K, scene);
  groundShadow(K, scene, 0.5, 0.26, 0.11, -0.07);
  const rags = [rag(K, S, { w: 0.085, d: 0.052, z0: 0.004, seed: 1 }), rag(K, S, { w: 0.06, d: 0.042, z0: -0.05, y0: 0.05, seed: 2, color: 0xd2c8b0 })];
  let s = [0.2, 0.75];
  const v = K.view(fig, stage, { look: LOOK,
    scene, target: [0.09, 0.125, -0.03], yaw: -0.5, pitch: 0.27, frame: 0.72, fov: 24,
    limits: { yaw: [-1.15, 0.75], pitch: [0.04, 0.8], zoom: [1, 2.6] },
    update: (dt, t) => {
      S.update(dt, t);
      rags.forEach((r, i) => { s[i] = (s[i] + dt * 0.16 * (i ? 1 : 0.85) / 0.72) % 1; r.set(s[i], t); });
    },
  });
  S.optics(v);
  await K.reveal(fig, [v]);
}
