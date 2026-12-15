// "Inside" on products/evo-av.html: the potted body turns to smoked glass from
// the front back, and the whole flow meter shows. Laid out after Figure 6 of
// EVO AV DS 001 Rev F, which is indicative, as this is.

import { EVO, buildEvo, evoTop, windowBeams } from "./evo-model.js";
import { LOOK, evoLight, groundShadow } from "./ef3d-evo.js";

const GLASS_V = `#include <clipping_planes_pars_vertex>
  varying vec3 vN, vW, vM; void main(){ vM = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <clipping_planes_vertex>
  }`.replace("gl_Position = projectionMatrix * mvPosition; #include", "gl_Position = projectionMatrix * mvPosition;\n#include");
const GLASS_F = `#include <clipping_planes_pars_fragment>
  uniform float uWin, uSel; varying vec3 vN, vW, vM;
  void main(){
    #include <clipping_planes_fragment>
    vec3 v = normalize(cameraPosition - vW), n = normalize(vN); float f = 1.0 - abs(dot(n, v));
    vec3 h = normalize(normalize(vec3(-0.5, 0.8, 0.6)) + v); float sp = pow(max(dot(n, h), 0.0), 70.0);
    float a = 0.055 + 0.62 * pow(f, 2.6); vec3 c = mix(vec3(0.16, 0.24, 0.24), vec3(0.03, 0.06, 0.06), f);
    if (uWin > 0.5 && vM.x < 46.0) { float r = length(vec2((vM.y - ${EVO.windows.y.toFixed(2)}) / ${EVO.windows.ry.toFixed(2)}, (abs(vM.z) - ${EVO.windows.z.toFixed(2)}) / ${EVO.windows.rz.toFixed(2)})), w = fwidth(r); float k = 1.0 - smoothstep(1.0 - w, 1.0 + w, r); c = mix(c, vec3(0.93, 0.66, 0.0), k); a = mix(a, 0.42 + 0.4 * pow(f, 2.0), k); }
    c = mix(c, vec3(0.05, 0.42, 0.37), uSel); a = mix(a, min(0.9, a * 1.5 + 0.12), uSel);
    gl_FragColor = vec4(mix(c, vec3(1.0), sp * 0.9), clamp(a + sp * 0.5, 0.0, 0.95));
    #include <colorspace_fragment>
  }`;

export default async function inside(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  K.renderer.localClippingEnabled = true;
  evoLight(K, scene, { target: [0.12, 0.02, 0], at: [-0.5, 1.1, 1.1], span: 0.26, env: 0.85 });
  groundShadow(K, scene, 0.26, 0.085, 0.12, -0.005, -0.001).material.opacity = 0.42;
  const root = new THREE.Group(); root.scale.setScalar(0.001); scene.add(root);
  const evo = buildEvo(THREE, { ec: true, cable: true, key: 0.45 }); root.add(evo.group);
  // the clip: everything upstream of it is glass. World units, so in metres.
  const solidSide = new THREE.Plane(V(1, 0, 0), 0), glassSide = new THREE.Plane(V(-1, 0, 0), 0);
  const { skin, cover, fitting, cable } = evo.mats;
  for (const m of [skin, cover, fitting, cable]) { m.clippingPlanes = [solidSide]; m.clipShadows = false; m.envMap = K.env; m.envMapIntensity = 1.05; }
  const glass = (win) => new THREE.ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS_F, transparent: true, depthWrite: false, clipping: true, clippingPlanes: [glassSide], uniforms: { uWin: { value: win ? 1 : 0 }, uSel: { value: 0 } } });
  const gMats = { front: glass(true), body: glass(false), covers: glass(false), gland: glass(false), cable: glass(false) };
  for (const n of ["front", "body", "covers", "gland", "cable"]) for (const m of evo.parts[n]) { const g = new THREE.Mesh(m.geometry, gMats[n]); g.renderOrder = 12; m.parent.add(g); g.position.copy(m.position); g.quaternion.copy(m.quaternion); }
  evo.parts.ec.forEach((m) => { m.renderOrder = 2; });

  /* the works, in mm */
  const W = new THREE.Group(); root.add(W);
  const groups = {}, part = (n) => (groups[n] ||= (() => { const g = new THREE.Group(); W.add(g); return g; })());
  const std = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.45, envMap: K.env, envMapIntensity: 0.9, ...o });
  const box = (n, w, h, d, x, y, z, mat, r = 0.4) => { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); const g = new THREE.ExtrudeGeometry(s, { depth: h - 0.3, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelOffset: -0.15, bevelSegments: 2, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + 0.15, 0); const m = K.mesh(g, mat, part(n)); m.position.set(x, y, z); return m; };
  const cyl = (n, r, h, x, y, z, mat, seg = 40) => { const m = K.mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, part(n)); m.position.set(x, y, z); return m; };
  const wire = (n, pts, r, mat) => K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, "centripetal"), 70, r, 12), mat, part(n));
  const wires = { red: std({ color: 0xc22a20, clearcoat: 0.4 }), black: std({ color: 0x1b1d1f, clearcoat: 0.4 }), blue: std({ color: 0x1f5fb4, clearcoat: 0.4 }), green: std({ color: 0x2a8c4b, clearcoat: 0.4 }), white: std({ color: 0xe8e8e4, clearcoat: 0.4 }) };
  const silver = std({ color: 0xe6e9ea, metalness: 0.7, roughness: 0.38 }), gold = std({ color: 0xe3b955, metalness: 0.72, roughness: 0.36 }), steel = std({ color: 0xdadfe1, metalness: 0.68, roughness: 0.36 }), chip = std({ color: 0x1b1d1f, roughness: 0.6 }), teal = std({ color: 0x159a8b, roughness: 0.4, clearcoat: 0.3 });

  // 1: the transducers: a ceramic disc, its silvered face and a matching
  // layer behind each window, with a damped backing
  const slope = Math.atan(0.7815);
  for (const z of [-10.6, 10.6]) {
    const t = new THREE.Group(); t.position.set(28.4, 14.0, z); t.rotation.z = slope; part("us").add(t);
    const d = (r, h, y, m) => { const k = K.mesh(new THREE.CylinderGeometry(r, r, h, 56), m, t); k.position.y = y; return k; };
    d(7.6, 1.1, -0.3, std({ color: 0xe7a90c, roughness: 0.35, clearcoat: 0.5 })); d(7.1, 0.28, -1.0, silver); d(7.1, 2.0, -2.1, std({ color: 0xcfc3a2, roughness: 0.55 })); d(7.1, 0.28, -3.2, silver);
    d(7.4, 6.2, -6.4, std({ color: 0x14786d, roughness: 0.5 }));
    wire("us", [[33.6, 8.2, z], [44, 10, z * 0.8], [62, 14.6, z * 0.62], [80, 17.2, z * 0.5], [91, 18.6, z * 0.5]], 0.75, wires.red);
    wire("us", [[34.6, 7.4, z * 1.12], [46, 8.8, z * 0.94], [63, 13.2, z * 0.78], [80, 16.6, z * 0.64], [91, 18.6, z * 0.64]], 0.75, wires.black);
  }
  // 2: the vented pressure cell with its seal, and the temperature bead beside it
  cyl("pr", 6.1, 10.5, 61, 8.4, 0, steel, 64); cyl("pr", 4.6, 1.2, 61, 14.1, 0, std({ color: 0x2b6fb0, roughness: 0.5 }), 48);
  { const o = K.mesh(new THREE.TorusGeometry(6.15, 0.95, 16, 64), std({ color: 0x7a4fb0, roughness: 0.5 }), part("pr")); o.rotation.x = Math.PI / 2; o.position.set(61, 8.9, 0); }
  wire("pr", [[61, 14.6, 1.2], [68, 18, 1.4], [80, 19.2, 2], [92, 18.6, 2.4]], 0.55, wires.white); wire("pr", [[61, 14.6, -1.2], [68, 17.4, -1], [80, 18.8, -0.6], [92, 18.6, -0.4]], 0.55, wires.blue);
  { const b = K.mesh(new THREE.SphereGeometry(1.9, 24, 16), std({ color: 0x23292b, roughness: 0.35 }), part("pr")); b.position.set(72, 5.8, 7); wire("pr", [[72, 6, 7], [78, 12, 7], [92, 18.4, 6]], 0.4, wires.black); }
  // the vent: a clear tube from the back of the cell to the cable
  const ventMat = std({ color: 0xeaf7ff, roughness: 0.12, transparent: true, opacity: 0.62, clearcoat: 1, depthWrite: false });
  const ventPts = [[61, 12.5, -5.4], [70, 10.2, -9], [100, 8.6, -11.5], [160, 8.6, -11.5], [196, 10.4, -7], [214, 12.6, -2.6], [236, 13.5, -1.6], [246, 13.5, -4], [250, 13.5, -12], [250, 13.5, -30]];
  wire("ca", ventPts, 1.35, ventMat);
  const ventCurve = new THREE.CatmullRomCurve3(ventPts.map((p) => V(...p)), false, "centripetal");

  // 3: the board, with its parts
  const pcb = document.createElement("canvas"); pcb.width = 1940; pcb.height = 680; {
    const x = pcb.getContext("2d"); x.fillStyle = "#0b5a50"; x.fillRect(0, 0, 1940, 680);
    let s = 19; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.lineCap = "round"; for (let i = 0; i < 190; i++) { x.strokeStyle = rnd() < 0.5 ? "#147a6c" : "#0f6c60"; x.lineWidth = rnd() < 0.2 ? 9 : 4; let a = rnd() * 1940, b = rnd() * 680; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 3; k++) { const l = 30 + rnd() * 170, d = [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7], [-1, 0]][rnd() * 5 | 0]; a += l * d[0]; b += l * d[1]; x.lineTo(a, b); } x.stroke(); x.fillStyle = "#d9b25a"; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); x.fillStyle = "#072e2a"; x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill(); }
    for (const [a, b] of [[40, 40], [1900, 40], [40, 640], [1900, 640]]) { x.fillStyle = "#d9b25a"; x.beginPath(); x.arc(a, b, 24, 0, 7); x.fill(); x.fillStyle = "#06302b"; x.beginPath(); x.arc(a, b, 13, 0, 7); x.fill(); }
    x.strokeStyle = "rgba(240,248,245,.75)"; x.lineWidth = 3; x.fillStyle = "rgba(240,248,245,.85)"; x.font = "500 26px sans-serif"; for (const [t, a, b] of [["U1", 250, 120], ["U4", 620, 110], ["Y1", 960, 150], ["U7", 1240, 120], ["J1", 1660, 110]]) x.fillText(t, a, b);
  }
  const pt = new THREE.CanvasTexture(pcb); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
  const board = new THREE.BoxGeometry(97, 1.5, 34); const bm = std({ color: 0x0d5d53, roughness: 0.4 });
  const bo = K.mesh(board, [bm, bm, std({ map: pt, roughness: 0.36, clearcoat: 0.35 }), bm, bm, bm], part("el")); bo.position.set(137.5, 17.5, 0);
  const py = 18.25, put = (w, h, d, x, z, m, r) => box("el", w, h, d, x, py + h / 2, z, m, r);
  // legs down both sides of each chip
  const legs = (w, d, x, z, n) => { const g = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.22, 1.2), silver, n * 2), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) for (const s of [0, 1]) g.setMatrixAt(i * 2 + s, m4.makeTranslation(x - w / 2 + (i + 0.5) * w / n, py + 0.16, z + (s ? 1 : -1) * (d / 2 + 0.4))); part("el").add(g); };
  put(14, 1.9, 14, 106, 3, chip); legs(13, 14, 106, 3, 14); put(16, 2.3, 11, 127.5, -3, chip); legs(15, 11, 127.5, -3, 16); put(13, 1.7, 8, 160, 6, chip); legs(12, 8, 160, 6, 11);
  put(8, 3.8, 3.6, 146, -1, silver, 1.6); put(6, 3.2, 6, 141, 10, std({ color: 0x3a3d40, roughness: 0.7 }), 0.8);
  put(6, 2.4, 5, 104, -11.5, std({ color: 0xd9a514, roughness: 0.5 })); put(5, 2.2, 3.2, 115, -12, std({ color: 0xd9a514, roughness: 0.5 })); put(4, 2.2, 3, 151, -11, std({ color: 0xc7641e, roughness: 0.5 }));
  { const g = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.7, 0.95), std({ color: 0xb59a74, roughness: 0.6 }), 54), m4 = new THREE.Matrix4(); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); const zones = [[92, 99, -14, 14], [114.5, 118.5, 5, 14], [134, 138, -14, 4], [150, 156, -6, 3], [166, 169, -14, 14]]; for (let i = 0; i < 54; i++) { const z = zones[i % 5]; m4.makeRotationY(rnd() < 0.5 ? 0 : Math.PI / 2); m4.setPosition(Math.round(z[0] + rnd() * (z[1] - z[0])), py + 0.35, Math.round((z[2] + rnd() * (z[3] - z[2])) / 2) * 2); g.setMatrixAt(i, m4); } g.castShadow = true; part("el").add(g); }
  // its connector, and the four cores away to the cable
  put(11, 5.8, 17, 176, -1, teal, 0.5);
  for (const [i, c] of ["red", "black", "blue", "green"].entries()) { const z = -6.5 + i * 3.6; cyl("el", 1.15, 0.5, 174, py + 5.9, z, gold, 20); const q = i * 1.57; wire("ca", [[181, 20.5, z], [190, 19.6, z * 0.8], [203, 15.6, z * 0.4], [216, 13.6 + Math.sin(q) * 1.7, 1 + Math.cos(q) * 1.7], [236, 13.5 + Math.sin(q + 0.6) * 1.6, 1.4 + Math.cos(q + 0.6) * 1.4], [246.5, 13.5 + Math.sin(q + 1) * 1.6, -2.4 + Math.cos(q + 1) * 1.2], [250 + Math.cos(q + 1.4) * 1.5, 13.5 + Math.sin(q + 1.4) * 1.5, -13], [250 + Math.cos(q + 2) * 1.4, 13.5 + Math.sin(q + 2) * 1.4, -32]], 0.95, wires[c]); }
  // 5: the brass inserts the bolts come up into
  for (const x of EVO.lugs) for (const z of [-1, 1]) { const g = new THREE.LatheGeometry([[3, 0], [4.3, 0], [4.3, 2.4], [3.9, 2.8], [3.9, 4.6], [4.3, 5], [4.3, 9.4], [3, 9.4]].map(([r, y]) => new THREE.Vector2(r, y)), 40); const m = K.mesh(g, gold, part("lug")); m.position.set(x, 3.1, z * EVO.lugZ); }
  // 7: the electrodes carried down to the board
  for (const z of [-1, 1]) { const e = EVO.ec, y = evoTop(e.x); cyl("ec", 2.45, 11, e.x, y - 6, z * e.z, steel, 40); wire("ec", [[e.x, y - 11, z * e.z], [e.x - 4, 17.4, z * e.z * 0.95], [190, 17.6, z * 12.5], [184, 18.2, z * 12]], 0.6, wires.white); }
  W.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });

  // the beams out of the windows, and the field between the electrodes
  const B = windowBeams(THREE); root.add(B.group);
  const fieldMat = new THREE.MeshBasicMaterial({ color: 0xe0a100, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), field = new THREE.Group(); root.add(field);
  const topY = evoTop(EVO.ec.x) + 0.6;
  for (let i = 0; i < 7; i++) { const a = -1.25 + i * 0.416, h = 11 + 5 * Math.cos(a), P = Array.from({ length: 25 }, (_, k) => { const t = k / 24 * Math.PI; return V(EVO.ec.x + Math.sin(t) * h * Math.sin(a), topY + Math.sin(t) * h * Math.cos(a) * 0.95, -EVO.ec.z * Math.cos(t)); }); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 48, 0.28, 8), fieldMat); m.renderOrder = 14; field.add(m); }
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.75, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1590d8, toneMapped: false, transparent: true }), 26); beads.renderOrder = 11; beads.frustumCulled = false; root.add(beads);

  /* picking a part */
  const HOME = { target: [0.122, 0.018, -0.004], yaw: -0.52, pitch: 0.36, frame: 0.33 };
  const small = () => stage.clientWidth < 620, home = () => (small() ? { ...HOME, frame: 0.3 } : HOME);
  const PARTS = {
    1: { g: "us", at: [24, 22, 11.6], view: { target: [0.03, 0.018, 0], yaw: -0.85, pitch: 0.34, frame: 0.16 } },
    2: { g: "pr", at: [61, 9, 7.2], view: { target: [0.066, 0.011, 0], yaw: -0.2, pitch: 0.1, frame: 0.14 } },
    3: { g: "el", at: [127, 24, -3], view: { target: [0.137, 0.018, 0], yaw: -0.3, pitch: 0.72, frame: 0.18 } },
    4: { g: "ca", at: [250, 23, -12], view: { target: [0.222, 0.014, -0.006], yaw: 0.55, pitch: 0.42, frame: 0.16 } },
    5: { g: "lug", at: [95, 16.5, 33], view: { target: [0.136, 0.01, 0.02], yaw: -0.34, pitch: 0.42, frame: 0.19 } },
    6: { g: "front", at: [7, 7, -9], view: { target: [0.034, 0.014, 0], yaw: -1.1, pitch: 0.28, frame: 0.16 } },
    7: { g: "ec", at: [203.6, 31.5, 13.5], view: { target: [0.196, 0.024, 0], yaw: 0.62, pitch: 0.5, frame: 0.15 } },
  };
  let sel = 0, open = 0, openT = 0, auto = true, seen = 0; const w = {};
  const btns = [...fig.querySelectorAll("[data-part]")], modes = [...fig.querySelectorAll("[data-mode]")];
  const base = new Map(); for (const g of Object.values(groups)) g.traverse((o) => { for (const m of [].concat(o.material || [])) base.set(m, true); });
  const v = K.view(fig, stage, { look: LOOK,
    scene, ...home(), fov: 24, limits: { yaw: [-3.2, 3.2], pitch: [-0.5, 1.35], zoom: [1, 3] },
    update: (dt, t) => {
      seen += dt; if (auto && seen > 1.1) { auto = false; mode(true); }
      open += (openT - open) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(openT - open) < 0.002) open = openT;
      const x = -0.01 + open * 0.31; solidSide.constant = -x; glassSide.constant = x;
      root.updateMatrixWorld();
      for (const k of ["us", "pr", "el", "ca", "lug", "front", "ec"]) w[k] = (w[k] || 0) + ((sel && PARTS[sel].g === k ? 1 : 0) - (w[k] || 0)) * (1 - Math.exp(-dt * 5));
      gMats.front.uniforms.uSel.value = w.front; gMats.covers.uniforms.uSel.value = w.lug * 0.7;
      const any = sel ? 1 : 0;
      for (const [k, g] of Object.entries(groups)) { g.visible = x > 0.02; g.userData.f = (g.userData.f ?? 1) + ((any && PARTS[sel].g !== k ? 0 : 1) - (g.userData.f ?? 1)) * (1 - Math.exp(-dt * 5)); }
      dim.forEach(([m, k]) => { const f = groups[k].userData.f ?? 1; m.color.copy(m.userData.c).lerp(PALE, (1 - f) * 0.62); m.envMapIntensity = m.userData.e * (0.5 + 0.5 * f); });
      const on = Math.max(w.us, 0) * open; B.set(t, on);
      fieldMat.opacity = w.ec * (0.65 + 0.35 * Math.sin(t * 3)); field.visible = w.ec > 0.01;
      const bo2 = w.ca; beads.visible = bo2 > 0.02; const m4 = new THREE.Matrix4(); for (let i = 0; i < 26; i++) { const k = 1 - ((i / 26 + t * 0.06) % 1); const p = ventCurve.getPointAt(k), s = bo2 * (0.8 + 0.3 * Math.sin(i * 2 + t * 3)); m4.makeScale(s, s, s).setPosition(p); beads.setMatrixAt(i, m4); } beads.instanceMatrix.needsUpdate = true;
    },
  });
  // each group's own materials, so one can stand out while the rest step back
  const PALE = new THREE.Color(0xc9d3d2), dim = [];
  for (const [k, g] of Object.entries(groups)) { const own = new Map(); const one = (m) => { if (!own.has(m)) { const c = m.clone(); c.userData.c = c.color.clone(); c.userData.e = c.envMapIntensity; own.set(m, c); dim.push([c, k]); } return own.get(m); }; g.traverse((o) => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }

  const mode = (o) => { openT = o ? 1 : 0; modes.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.mode === "inside") === o))); if (!o && sel) pick(0); K.start(); };
  const pick = (n) => { sel = n === sel ? 0 : n; if (sel) { auto = false; if (openT < 1) mode(true); } btns.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.part === sel))); pins.forEach((p, i) => p.classList.toggle("is-sel", i + 1 === sel)); const to = sel ? PARTS[sel].view : home(); v.goTo(small() && sel ? { ...to, frame: to.frame * 0.9 } : to, 1.2); };
  const pins = Object.entries(PARTS).map(([n, p]) => { const b = document.createElement("button"); b.type = "button"; b.className = "ef3d-pin body"; b.textContent = n; b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); b.addEventListener("click", () => pick(+n)); v.label(b, V(...p.at).multiplyScalar(0.001), { when: () => open > 0.5 }); return b; });
  btns.forEach((b) => b.addEventListener("click", () => pick(+b.dataset.part)));
  modes.forEach((b) => b.addEventListener("click", () => { auto = false; mode(b.dataset.mode === "inside"); }));
  v.home(home());
  await K.reveal(fig, [v]);
}
