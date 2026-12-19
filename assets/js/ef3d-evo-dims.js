// The drawing beside the specifications on products/evo-av.html: the model
// with its overall dimensions, in 3D and square on from three sides.

import { EVO, buildEvo } from "./evo-model.js";
import { LOOK, evoLight, groundShadow, tagger } from "./ef3d-evo.js";

const VIEWS = {
  iso: { target: [0.125, 0.012, 0], yaw: -0.62, pitch: 0.42, frame: 0.36 },
  front: { target: [0.1, 0.012, 0], yaw: -Math.PI / 2, pitch: 0.0, frame: 0.17 },
  side: { target: [0.128, 0.012, 0], yaw: 0, pitch: 0.0, frame: 0.36 },
  plan: { target: [0.128, 0, -0.008], yaw: 0, pitch: 1.5695, frame: 0.36 },
};
export default async function dims(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  evoLight(K, scene, { target: [0.12, 0.02, 0], at: [-0.5, 1.2, 0.9], span: 0.26, env: 0.9 });
  const sh = groundShadow(K, scene, 0.27, 0.1, 0.12, -0.004, -0.0005);
  const root = new THREE.Group(); root.scale.setScalar(0.001); scene.add(root);
  const evo = buildEvo(THREE, { ec: true, key: 0.5, cable: [[250, 13.5, -30], [250, 13.4, -46], [250, 12, -66], [250, 12, -90]] }); root.add(evo.group);
  for (const m of Object.values(evo.mats)) if (m.isMeshStandardMaterial) { m.envMap = K.env; m.envMapIntensity = 1.1; }

  const w = { iso: 1, front: 0, side: 0, plan: 0 }; let name = "iso";
  const sets = { iso: [], front: [], side: [], plan: [] }, tags = [];
  const rod = (a, b, r, mat) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.renderOrder = 20; root.add(m); return m; };
  // a dimension: from a to b, set off by `off`, with witness lines back to the part
  const dim = (set, a, b, off, text, cls = "c") => {
    const mat = new THREE.MeshBasicMaterial({ color: 0x0f5a53, transparent: true, toneMapped: false, depthTest: set === "iso" }), A = V(...a), B = V(...b), O = V(...off), p = A.clone().add(O), q = B.clone().add(O), d = q.clone().sub(p).normalize(), r = set === "front" ? 0.13 : 0.26, c = set === "front" ? 1 : 2;
    const cone = (at, dir) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.85 * c, 2.9 * c, 16), mat); m.position.copy(at).addScaledVector(dir, -1.45 * c); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir); m.renderOrder = 20; root.add(m); return m; };
    const n = O.clone().normalize().multiplyScalar(2 * c);
    sets[set].push(mat); const ms = [rod(p.clone().addScaledVector(d, 2 * c), q.clone().addScaledVector(d, -2 * c), r, mat), cone(q, d), cone(p, d.clone().negate()), rod(A.clone().add(n.clone().multiplyScalar(0.5)), p.clone().add(n), r * 0.6, mat), rod(B.clone().add(n.clone().multiplyScalar(0.5)), q.clone().add(n), r * 0.6, mat)];
    mat.userData.ms = ms; tags.push([set, text, p.clone().add(q).multiplyScalar(0.0005), cls]);
  };
  dim("iso", [0, 0, 40], [218, 0, 40], [0, 0, 16], "218"); dim("iso", [0, 0, -39.75], [0, 0, 39.75], [-20, 0, 0], "79"); dim("iso", [218, 0, 40], [218, 37, 40], [40, 0, 0], "37");
  dim("side", [0, 0, 0], [218, 0, 0], [0, -20, 0], "218"); dim("side", [84, 0, 0], [84, 37, 0], [196, 0, 0], "37"); dim("side", [95, 3, 0], [180, 3, 0], [0, -9, 0], "85");
  dim("front", [82, 0, -39.75], [82, 0, 39.75], [0, -12, 0], "79"); dim("front", [50, 0, 39.75], [50, 37, 39.75], [0, 0, 12], "37");
  dim("plan", [95, 8, 29.75], [180, 8, 29.75], [0, 0, 26], "85"); dim("plan", [95, 8, -29.75], [95, 8, 29.75], [-118, 0, 0], "59.5"); dim("plan", [180, 8, -39.75], [180, 8, 39.75], [104, 0, 0], "79");
  // the four fixings, marked through the covers in plan
  const fix = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false, depthTest: false }); sets.plan.push(fix); fix.userData.ms = [];
  for (const x of EVO.lugs) for (const z of [-1, 1]) { const g = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.2, 40), fix); g.rotation.x = -Math.PI / 2; g.position.set(x, 15.5, z * EVO.lugZ); g.renderOrder = 21; root.add(g); fix.userData.ms.push(g, rod(V(x - 5, 15.5, z * EVO.lugZ), V(x + 5, 15.5, z * EVO.lugZ), 0.18, fix), rod(V(x, 15.5, z * EVO.lugZ - 5), V(x, 15.5, z * EVO.lugZ + 5), 0.18, fix)); }

  const small = () => stage.clientWidth < 620;
  const v = K.view(fig, stage, { look: LOOK,
    scene, ...VIEWS.iso, fov: 4, limits: { yaw: [-3.2, 3.2], pitch: [-1.2, 1.5695], zoom: [1, 2.6] }, sway: false,
    update: (dt) => {
      for (const k in w) { w[k] += ((k === name && !(turned && k !== "iso") ? 1 : 0) - w[k]) * (1 - Math.exp(-dt * 7)); for (const m of sets[k]) { m.opacity = w[k]; m.userData.ms.forEach((o) => { o.visible = w[k] > 0.02; }); } }
      sh.material.opacity = 0.62 * (name === "plan" || name === "side" || name === "front" ? 0.35 : 1);
      turned = name !== "iso" && v.touched() && settle <= 0 && (Math.abs(v.yaw - VIEWS[name].yaw) > 0.03 || Math.abs(v.pitch - VIEWS[name].pitch) > 0.03); settle -= dt;
    },
  });
  let turned = false, settle = 0;
  const tag = tagger(v); for (const [set, text, at, cls] of tags) tag(text, at, `mono ${cls}`, { when: () => w[set] > 0.6 });
  tag("4 × Ø6, from underneath", V(0.18, 0.046, 0.02975), "", { offset: [10, 62], when: () => w.plan > 0.6 && !small() });
  tag("Optional EC electrodes", V(0.2036, 0.03, 0.0135), "", { offset: [34, 40], when: () => w.plan > 0.6 && !small() });
  const btns = [...fig.querySelectorAll("[data-view]")];
  const go = (n) => { name = n; settle = 1.4; v.home(VIEWS[n]); v.zoom = 1; v.goTo(VIEWS[n], 1.2); btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === n))); };
  btns.forEach((b) => b.addEventListener("click", () => go(b.dataset.view)));
  await K.reveal(fig, [v]);
}
