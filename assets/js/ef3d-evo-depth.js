// "Depth" on products/evo-av.html: the three corrections that turn a pressure
// into a depth above the invert. After Figure 8 of EVO AV WP 001.

import { LOOK, evoSewer, evoLight, groundShadow, R, MM, BASE, EVO, tagger } from "./ef3d-evo.js";

export default async function depth(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  const S = evoSewer(K, { x0: -0.2, x1: 0.4, level: 0.17, top: 0.31, solids: 150, zc: 0.06, cableTop: 1.72, key: 0.9 });
  scene.add(S.group);
  evoLight(K, scene);
  groundShadow(K, scene, 0.6, 0.3, 0.1, -0.08);

  /* the cable, cut and stripped back where it leaves the block: jacket, braid,
     two twisted pairs and the clear vent tube that brings the air pressure down */
  const a0 = 1.72 + 0.07, cy = R - (R - 0.0048) * Math.cos(a0), cz = -(R - 0.0048) * Math.sin(a0), X = S.x1;
  const std = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.45, ...o });
  const strip = new THREE.Group(); strip.position.set(X, cy, cz); scene.add(strip);
  const tube = (pts, r, mat, seg = 60) => K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, 18), mat, strip);
  const rod = (r, x0, x1, mat) => { const g = new THREE.CylinderGeometry(r, r, x1 - x0, 40); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, 0, 0); return K.mesh(g, mat, strip); };
  const braidC = document.createElement("canvas"); braidC.width = braidC.height = 64; { const x = braidC.getContext("2d"); x.fillStyle = "#6f7477"; x.fillRect(0, 0, 64, 64); x.lineWidth = 7; for (const [c, s] of [["#e6e9ea", 1], ["#b9bec0", -1]]) { x.strokeStyle = c; for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, s > 0 ? 0 : 64); x.lineTo(i + 64, s > 0 ? 64 : 0); x.stroke(); } } }
  const braid = new THREE.CanvasTexture(braidC); braid.wrapS = braid.wrapT = THREE.RepeatWrapping; braid.repeat.set(5, 3); braid.colorSpace = THREE.SRGBColorSpace;
  rod(0.0039, -0.002, 0.008, S.evo.mats.cable);
  rod(0.0033, 0.002, 0.02, new THREE.MeshStandardMaterial({ map: braid, metalness: 0.85, roughness: 0.38 }));
  rod(0.0028, 0.018, 0.026, std({ color: 0xdfe3e2 }));
  const cores = [[0xc0271f, 0.6], [0x1b1d1e, 1.9], [0x1f5fae, 3.6], [0x2c8a4a, 4.9]];
  cores.forEach(([c, a], i) => { const P = []; for (let k = 0; k <= 10; k++) { const t = k / 10, tw = a + t * 1.1, q = 0.00165 + t * t * 0.0032; P.push([0.022 + t * (0.03 + (i % 2) * 0.004), q * Math.cos(tw), q * Math.sin(tw)]); } tube(P, 0.00078, std({ color: c, clearcoat: 0.4 })); const e = P[10], f = P[9], d = V(e[0] - f[0], e[1] - f[1], e[2] - f[2]).normalize(); const w = K.mesh(new THREE.CylinderGeometry(0.00038, 0.00038, 0.006, 12), new THREE.MeshStandardMaterial({ color: 0xc77b45, metalness: 1, roughness: 0.35 }), strip); w.position.set(...e).addScaledVector(d, 0.0025); w.quaternion.setFromUnitVectors(V(0, 1, 0), d); });
  const ventMat = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.1, transparent: true, opacity: 0.42, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const vent = K.mesh(new THREE.CylinderGeometry(0.00105, 0.00105, 0.042, 24, 1, true).rotateZ(Math.PI / 2), ventMat, strip); vent.position.set(0.045, 0.0004, 0); vent.renderOrder = 4;

  // air pressure going down the vent, drawn as beads of light along the cable
  const curve = S.cable.geometry.parameters.path;
  const NB = 44, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false }), NB);
  beads.frustumCulled = false; beads.renderOrder = 20; scene.add(beads); 

  // the port underneath, the silt, and the sun's and cold water's tint
  const silt = (() => {
    const W = 56, g = new THREE.PlaneGeometry(S.x1 - S.x0 - 0.002, 1, 120, W), m = S.water.submerge(new THREE.MeshStandardMaterial({ color: 0x8b7a5c, map: K.tex("soil"), roughness: 1 }), { light: 0.8 });
    g.rotateX(-Math.PI / 2); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.position.x = (S.x0 + S.x1) / 2; scene.add(mesh);
    const P = g.attributes.position, U = g.attributes.uv, flat = new Float32Array(P.array); for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) * 3, flat[i * 3 + 2] * 0.9);
    const set = (h) => { mesh.visible = h > 0.0006; if (!mesh.visible) return; const w = Math.sqrt(R * R - (R - h) ** 2); for (let i = 0; i < P.count; i++) { const x = P.getX(i) + mesh.position.x, t = flat[i * 3 + 2] + 0.5, z = -w + t * (Math.min(w, S.zc - 0.0006) + w); const n = 0.0012 * Math.sin(x * 61 + z * 40) + 0.0009 * Math.sin(x * 143 - z * 90); const scour = 0.85 * h * Math.exp(-((x + 0.012) ** 2) / 0.0007 - z * z / 0.0016); P.setXYZ(i, P.getX(i), h + n * Math.min(1, h / 0.006) - scour, z); } P.needsUpdate = true; g.computeVertexNormals(); };
    set(0); return { set };
  })();

  /* dimension lines, drawn on the near face of the water */
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc400, toneMapped: false, transparent: true, depthTest: false }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthTest: false });
  const dim = (mat) => {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), l = new THREE.Mesh(box, mat), a = new THREE.Mesh(new THREE.ConeGeometry(0.0036, 0.011, 16), mat), b = a.clone(), t0 = new THREE.Mesh(box, mat), t1 = new THREE.Mesh(box, mat);
    [l, a, b, t0, t1].forEach((m) => { m.renderOrder = 15; g.add(m); }); b.rotation.z = Math.PI; scene.add(g);
    g.userData.set = (x, y0, y1, on, reach = 0.018) => { g.visible = on > 0.02; if (!g.visible) return; const z = S.zc + 0.002, h = Math.max(0.001, y1 - y0), ah = Math.min(1, h / 0.03); l.scale.set(0.0012, Math.max(0.0005, h - 0.014 * ah), 0.0006); l.position.set(x, (y0 + y1) / 2, z); a.scale.setScalar(ah); b.scale.setScalar(ah); a.position.set(x, y1 - 0.0055 * ah, z); b.position.set(x, y0 + 0.0055 * ah, z); t0.scale.set(reach, 0.0009, 0.0006); t1.scale.set(reach, 0.0009, 0.0006); t0.position.set(x, y0, z); t1.position.set(x, y1, z); };
    return g;
  };
  const dHead = dim(white), dTrue = dim(gold);
  // the pressure of the air, the same on the water as in the tube
  const arrows = new THREE.Group(); scene.add(arrows);
  const am = new THREE.MeshStandardMaterial({ color: 0xffc400, roughness: 0.5, emissive: 0x6b4e00 }), AX = [-0.15, -0.09, -0.03, 0.03];
  for (const x of AX) { const g = new THREE.Group(); const s = K.mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.034, 16), am, g), c = K.mesh(new THREE.ConeGeometry(0.0052, 0.013, 20), am, g); s.position.y = 0.03; c.position.y = 0.0065; c.rotation.x = Math.PI; g.position.set(x, 0, -0.04); arrows.add(g); }

  const small = () => stage.clientWidth < 620;
  const SHOTS = [
    { target: [0.19, 0.155, -0.06], yaw: 0.34, pitch: 0.2, frame: 0.72 },
    { target: [0.1, 0.1, 0], yaw: -0.36, pitch: 0.14, frame: 0.6 },
    { target: [0.1, 0.1, 0], yaw: -0.12, pitch: 0.1, frame: 0.62 },
  ];
  const shot = (i) => { const s = SHOTS[i]; return small() ? { ...s, frame: s.frame * 0.82 } : s; };
  let step = 0, w = [1, 0, 0], auto = true, at = 0, siltH = 0, lvl = 0.17, baro = 0;
  const btns = [...fig.querySelectorAll("[data-step]")];
  const DUR = 8;
  const v = K.view(fig, stage, { look: LOOK,
    scene, ...shot(0), fov: 24, limits: { yaw: [-1.1, 1.15], pitch: [0.04, 0.85], zoom: [1, 3] },
    update: (dt, t) => {
      S.update(dt, t);
      if (auto && !v.touched()) { at += dt; if (at > DUR) { at = 0; go((step + 1) % 3, false); } }
      btns.forEach((b, i) => b.style.setProperty("--p", i === step ? (auto && !v.touched() ? (at / DUR).toFixed(3) : 1) : 0));
      for (let i = 0; i < 3; i++) w[i] += ((i === step ? 1 : 0) - w[i]) * (1 - Math.exp(-dt * 4));
      // step 1: the weather moves, on the water and down the vent together
      baro = 1013 + 14 * Math.sin(t * 0.7);
      beads.visible = w[0] > 0.02;
      for (let i = 0; i < NB; i++) { const k = ((i / NB) - t * 0.045) % 1, u = k < 0 ? k + 1 : k, p = curve.getPointAt(u), s = w[0] * 0.0013 * (0.75 + 0.35 * Math.sin(t * 2.2 + i)); m4.makeScale(s, s, s).setPosition(p); beads.setMatrixAt(i, m4); }
      beads.instanceMatrix.needsUpdate = true;
      arrows.visible = w[0] > 0.02; arrows.children.forEach((g) => { g.position.y = S.level + 0.003 + 0.004 * (1 + Math.sin(t * 0.7)); g.scale.setScalar(w[0] * (0.88 + 0.12 * Math.sin(t * 0.7))); });
      // step 2: warm trade waste, then a cold inflow; the reading holds
      const warm = Math.sin(t * 0.55), m = S.water.u.sbMurk.value, b = w[1];
      m.set(0.04 + b * 0.055 * Math.max(0, warm), 0.165 - b * 0.03 * Math.abs(warm), 0.146 + b * (warm < 0 ? -warm * 0.075 : -warm * 0.05));
      // step 3: silt settles and the datum stays at the invert
      siltH += ((step === 2 ? 0.0065 + 0.0035 * Math.sin(t * 0.5) : 0) - siltH) * (1 - Math.exp(-dt * 2)); silt.set(siltH);
      const lg = 0.17 + w[2] * 0.012 * Math.sin(t * 0.33); if (Math.abs(lg - lvl) > 0.0002) { lvl = lg; S.setLevel(lvl); }
      const yP = BASE + 0.0089, o1 = Math.max(w[1], w[2]);
      white.opacity = o1; gold.opacity = w[2];
      dHead.userData.set(EVO.port.x * MM, yP, S.level, o1, 0.016); dTrue.userData.set(-0.13, 0.0002, S.level, w[2], 0.03);
      white.opacity = o1; gold.opacity = w[2];
    },
  });
  const m4 = new THREE.Matrix4();
  const go = (i, user = true) => { step = i; at = 0; if (user) auto = false; v.home(shot(i)); v.goTo(shot(i), user ? 1.3 : 1.8); btns.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); };
  btns.forEach((b, i) => b.addEventListener("click", () => go(i)));
  const tag = tagger(v), on = (i) => ({ when: () => w[i] > 0.5 });
  tag("Vent tube, open to the air", () => V(X + 0.062, cy, cz), "up", { offset: [0, -14], when: () => w[0] > 0.5 });
  tag("Air pressure on the water", () => V(-0.06, S.level + 0.058, -0.04), "up", on(0));
  const bar = tag("", () => V(0.04, small() ? 0.37 : 0.262, -0.2), "mono c", on(0));
  const tmp = tag("", () => V(-0.1, 0.12, S.zc), "mono c", on(1));
  tag("Head above the sensor", () => V(EVO.port.x * MM, (S.level + BASE) * 0.64, S.zc), "", { offset: [10, 0], when: () => w[1] > 0.5 || (w[2] > 0.5 && !small()) });
  tag("<i style='background:#ffc400'></i>True depth of flow", () => V(-0.13, S.level * 0.5, S.zc), "r", { offset: [-8, 0], when: () => w[2] > 0.5 });
  tag("Silt", () => V(0.32, siltH + 0.004, S.zc), "up", { offset: [0, -10], when: () => w[2] > 0.5 });
  tag("Invert: the datum", () => V(-0.13, -0.004, S.zc), "c", { offset: [0, 18], when: () => w[2] > 0.5 });
  v.onFrame = () => {
    const t = performance.now() / 1000;
    const a = `Air ${baro.toFixed(0)} hPa, depth of flow 170 mm`; if (bar.textContent !== a) bar.textContent = a;
    const c = (18 + 9 * Math.sin(t * 0.55)).toFixed(0), b = `Water ${c} °C, depth of flow 170 mm`; if (tmp.textContent !== b) tmp.textContent = b;
  };
  go(0, false);
  S.optics(v);
  await K.reveal(fig, [v]);
}
