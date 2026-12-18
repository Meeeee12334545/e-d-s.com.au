// "Flow" on products/evo-av.html: the wetted area of any of the five channel
// shapes, and the velocity across it standing out of the section, so the
// answer (area times mean velocity) is a volume that can be seen to grow.

import { LOOK, makeWater, castConcrete, sawnConcrete, evoLight, groundShadow, tagger } from "./ef3d-evo.js";

// each shape: its height, half its width at a height, and its inner outline
const arc = (cy, cz, r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cz + r * Math.sin(a), cy - r * Math.cos(a)]; });   // from the invert (0) up the +z side
const SHAPES = {
  circular: { H: 0.45, closed: true, half: () => { const r = 0.225; return arc(r, 0, r, 0, Math.PI, 60); } },
  egg: { H: 0.5, closed: true, half: () => {   // a 3:2 egg: small invert, long flanks, round crown
    const W = 0.3333, R = W / 2, r = R / 2, H = 0.5, L = 3 * R, cy = H - R, a1 = Math.asin((cy - r) / (L - r));
    return [...arc(r, 0, r, 0, Math.PI / 2 - a1, 16), ...Array.from({ length: 22 }, (_, i) => { const a = a1 * (1 - (i + 1) / 22); return [R - L + L * Math.cos(a), cy - L * Math.sin(a)]; }), ...arc(cy, 0, R, Math.PI / 2, Math.PI, 40).slice(1)]; } },
  u: { H: 0.42, half: () => [...arc(0.18, 0, 0.18, 0, Math.PI / 2, 40), [0.18, 0.42]] },
  rectangular: { H: 0.36, half: () => [[0, 0], [0.22, 0], [0.22, 0.36]] },
  trapezoidal: { H: 0.33, half: () => [[0, 0], [0.12, 0], [0.27, 0.33]] },
};
for (const s of Object.values(SHAPES)) {
  s.pts = s.half();
  s.w = (y) => { const p = s.pts; let m = 0; for (let i = 1; i < p.length; i++) { const [z0, y0] = p[i - 1], [z1, y1] = p[i]; if (y >= Math.min(y0, y1) - 1e-9 && y <= Math.max(y0, y1) + 1e-9) m = Math.max(m, Math.abs(y1 - y0) < 1e-9 ? Math.max(z0, z1) : z0 + (z1 - z0) * (y - y0) / (y1 - y0)); } return m; };
  s.area = (h) => { let a = 0; const n = 400; for (let i = 0; i < n; i++) a += 2 * s.w(h * (i + 0.5) / n) * h / n; return a; };
}
// the shape of the velocity across the section, then scaled so its mean is 1
const shapeV = (q, f) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(q), 2.8)), 0.3) * (Math.pow(Math.max(0, f), 0.22) - 0.1 * Math.pow(Math.max(0, f - 0.7) / 0.3, 2));
const LEN = 0.34, KV = 0.24, NU = 72, NW = 64;

export default async function flow(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  evoLight(K, scene, { at: [1.1, 1.3, 1.2], target: [0, 0.15, 0], span: 0.6, env: 0.7 });
  const water = makeWater(K, { level: 0.2, zc: 9, x0: -LEN, x1: 0, absorb: [4.4, 1.5, 1.7] });
  const cast = castConcrete(K, 0.2), sawn = sawnConcrete(K); water.submerge(cast); const dry = castConcrete(K, -1);

  // the five channels, each a length of concrete with the section sawn square
  const T = 0.045, blocks = {};
  for (const [n, s] of Object.entries(SHAPES)) {
    const right = s.pts, left = right.slice().reverse().map(([z, y]) => [-z, y]);
    const g = new THREE.Group(), sh = new THREE.Shape();
    const path = (o, pts) => pts.forEach(([z, y], i) => (i ? o.lineTo(z, y) : o.moveTo(z, y)));
    if (s.closed) {
      // the same outline a wall's thickness out
      const off = (p, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1; return [p[i][0] + dy / l * T, p[i][1] - dz / l * T]; };
      const outR = right.map((_, i) => off(right, i)); outR[0][0] = 0; outR[outR.length - 1][0] = 0;
      path(sh, [...outR, ...outR.slice(1, -1).reverse().map(([z, y]) => [-z, y])]);
      const hole = new THREE.Path(); path(hole, [...right, ...left.slice(1, -1)]); sh.holes.push(hole);
    } else {
      const zt = right[right.length - 1][0] + T * 1.1, zb = n === "trapezoidal" ? 0.12 + T * 0.9 : zt;
      path(sh, [[-zt, s.H], ...left.slice(0, -1), ...right, [zt, s.H], [zb, -T], [-zb, -T]]);
    }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: LEN, bevelEnabled: false, curveSegments: 1 });
    geo.rotateY(Math.PI / 2); geo.scale(1, 1, 1); geo.translate(-LEN, 0, 0);   // z of the shape becomes -z here: every shape is symmetrical
    // the outside of the wall stays dry: those faces look away from the bore
    const P = geo.attributes.position, N = geo.attributes.normal, [capG, sideG] = geo.groups, wall = []; geo.clearGroups(); geo.addGroup(capG.start, capG.count, 0);
    for (let i = sideG.start; i < sideG.start + sideG.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3 - s.H * 0.45, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3; wall.push(N.getY(i) * y + N.getZ(i) * z > 0 ? 2 : 1); }
    for (let i = 0, a = 0; i <= wall.length; i++) if (i === wall.length || wall[i] !== wall[a]) { geo.addGroup(sideG.start + a * 3, (i - a) * 3, wall[a]); a = i; }
    K.mesh(geo, [sawn, cast, dry], g).castShadow = false; g.visible = false; scene.add(g); blocks[n] = g;
  }
  // smooth the curved walls: shade each point by the slope of the outline there
  for (const g of Object.values(blocks)) { const m = g.children[0], geo = m.geometry, N = geo.attributes.normal, P = geo.attributes.position, by = new Map(); for (let i = 0; i < P.count; i++) { if (Math.abs(N.getX(i)) > 0.5) continue; const k = `${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; (by.get(k) || by.set(k, []).get(k)).push(i); } for (const ids of by.values()) { const n = V(); let min = 1; const a = V(N.getX(ids[0]), N.getY(ids[0]), N.getZ(ids[0])); for (const i of ids) { const b = V(N.getX(i), N.getY(i), N.getZ(i)); min = Math.min(min, a.dot(b)); n.add(b); } if (min > 0.85) { n.normalize(); for (const i of ids) N.setXYZ(i, n.x, n.y, n.z); } } }

  const shadow = groundShadow(K, scene, 0.6, 0.42, -0.05, 0, -T - 0.004);

  // the velocity, standing out of the section: coloured by speed, with even
  // contours and the one that moves at the mean picked out
  const u = { uMean: { value: 1 }, uMax: { value: 1.3 }, uX: { value: 0 } };
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide, envMapIntensity: 0.9 });
  skin.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float spd; varying float vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS = spd;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uMean, uMax; varying float vS;")
      .replace("#include <map_fragment>", `
        float k = clamp(vS / uMax, 0.0, 1.0);
        vec3 c0 = vec3(0.012, 0.115, 0.105), c1 = vec3(0.045, 0.31, 0.27), c2 = vec3(0.17, 0.52, 0.44), c3 = vec3(0.52, 0.82, 0.71);
        vec3 c = k < 0.55 ? mix(c0, c1, k / 0.55) : k < 0.82 ? mix(c1, c2, (k - 0.55) / 0.27) : mix(c2, c3, (k - 0.82) / 0.18);
        float w = fwidth(vS), g = vS / 0.1, gl = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), 1e-4);
        c = mix(c, c * 0.62, (1.0 - smoothstep(0.4, 1.3, gl)) * 0.75 * (1.0 - smoothstep(0.25, 0.6, fwidth(g))));
        float ml = abs(vS - 1.0) / max(w, 1e-4);
        c = mix(c, vec3(1.0, 0.66, 0.0), 1.0 - smoothstep(1.3, 2.4, ml));
        diffuseColor.rgb = c;`);
  };
  const bullet = new THREE.Mesh(new THREE.BufferGeometry(), skin); bullet.castShadow = true; bullet.renderOrder = 4; scene.add(bullet);
  const top = new THREE.Mesh(new THREE.BufferGeometry(), water.top); top.renderOrder = 5; scene.add(top);
  const topB = new THREE.Mesh(new THREE.BufferGeometry(), skin); topB.renderOrder = 4; scene.add(topB);

  // the water behind the section, so a slow edge never shows through to the page
  const back = [-LEN + 0.001, -0.0005].map((x) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x0f4a43, roughness: 0.5, side: THREE.DoubleSide })); m.position.x = x; scene.add(m); return m; });

  let name = "circular", h = 0.02, hT = 0.2, vel = 0, vT = 0.6, dirty = true, norm = 1, A = 0;
  const build = () => {
    const s = SHAPES[name], x = V();
    // the mean of the shape over this section
    let sum = 0, area = 0; for (let i = 0; i < 40; i++) { const y = h * (i + 0.5) / 40, w = s.w(y); for (let j = 0; j < 24; j++) { const q = (j + 0.5) / 12 - 1; sum += shapeV(q, y / h) * w; area += w; } }
    norm = area / sum; A = s.area(h);
    const pos = [], spd = [], idx = [];
    for (let i = 0; i <= NU; i++) { const f = Math.pow(i / NU, 1.35), y = Math.max(0.0004, f * h), w = s.w(Math.min(y, s.H - 1e-4)); for (let j = 0; j <= NW; j++) { const t = j / NW * 2 - 1, q = Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5)), k = shapeV(q * 0.9999, f) * norm; pos.push(0.0008 + k * vel * KV, y, q * w * 0.998); spd.push(k); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("spd", new THREE.Float32BufferAttribute(spd, 1)); g.setIndex(idx); g.computeVertexNormals();
    bullet.geometry.dispose(); bullet.geometry = g;
    // its top, level with the water
    const p2 = [], s2 = [], i2 = [], w = s.w(Math.min(h, s.H - 1e-4));
    for (let j = 0; j <= NW; j++) { const t = j / NW * 2 - 1, q = Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5)), k = shapeV(q * 0.9999, 1) * norm; p2.push(0.0008, h, q * w * 0.998, 0.0008 + k * vel * KV, h, q * w * 0.998); s2.push(k, k); if (j < NW) { const a = j * 2; i2.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(p2, 3)); g2.setAttribute("spd", new THREE.Float32BufferAttribute(s2, 1)); g2.setIndex(i2); g2.computeVertexNormals(); topB.geometry.dispose(); topB.geometry = g2;
    const g3 = new THREE.PlaneGeometry(LEN, w * 2); g3.rotateX(-Math.PI / 2); g3.translate(-LEN / 2, h, 0); top.geometry.dispose(); top.geometry = g3;
    const p4 = [], i4 = []; for (let i = 0; i <= 40; i++) { const y = h * i / 40, w4 = s.w(Math.min(y, s.H - 1e-4)); p4.push(0, y, -w4, 0, y, w4); if (i < 40) { const a = i * 2; i4.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g4 = new THREE.BufferGeometry(); g4.setAttribute("position", new THREE.Float32BufferAttribute(p4, 3)); g4.setIndex(i4); g4.computeVertexNormals(); back[0].geometry.dispose(); back.forEach((m) => { m.geometry = g4; });
    water.level = h; cast.userData.uniforms.uLevel.value = h; cast.userData.uniforms.uDry.value = h + 0.012;
  };
  const say = (k, t) => { const el = fig.querySelector(`[data-out="${k}"]`); if (el && el.textContent !== t) el.textContent = t; };
  const rD = fig.querySelector('input[name="evo-depth"]'), rV = fig.querySelector('input[name="evo-vel"]'), btns = [...fig.querySelectorAll("[data-shape]")];
  const fill = (r) => r?.style.setProperty("--p", `${(r.value - r.min) / (r.max - r.min) * 100}%`);
  const read = () => { const s = SHAPES[name]; hT = s.H * (rD ? +rD.value : 45) / 100; vT = rV ? +rV.value / 100 : 0.6; fill(rD); fill(rV); rD?.setAttribute("aria-valuetext", `${Math.round(hT * 1000)} millimetres`); rV?.setAttribute("aria-valuetext", `${vT.toFixed(2)} metres a second`); K.start(); };
  const pick = (n) => { name = n; for (const [k, g] of Object.entries(blocks)) g.visible = k === n; btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shape === n))); const s = SHAPES[n], w = Math.max(...s.pts.map((p) => p[0])); shadow.scale.set(1, (w * 2 + 0.1) / 0.5, 1); dirty = true; read(); h = Math.min(h, s.H * 0.98); };
  btns.forEach((b) => b.addEventListener("click", () => pick(b.dataset.shape)));
  [rD, rV].forEach((r) => r?.addEventListener("input", read));
  pick("circular");
  const v = K.view(fig, stage, { look: LOOK,
    scene, target: [-0.03, 0.2, 0], yaw: 0.86, pitch: 0.28, frame: 1.08, fov: 24, limits: { yaw: [0.15, 1.5], pitch: [0.04, 0.9], zoom: [1, 2.2] },
    update: (dt, t) => {
      const k = 1 - Math.exp(-dt * 4.5), a = h, b = vel; h += (hT - h) * k; vel += (vT - vel) * k;
      if (dirty || Math.abs(h - a) > 2e-5 || Math.abs(vel - b) > 2e-5) { build(); dirty = false; }
      water.u.sbT.value = t; water.u.sbF.value = vel * 0.3;
      const aNow = SHAPES[name].area(hT), q = aNow * vT * 1000;
      say("depth", `${Math.round(hT * 1000)} mm`); say("area", `${aNow.toFixed(4)} m²`); say("vel", `${vT.toFixed(2)} m/s`); say("q", `${q < 10 ? q.toFixed(1) : Math.round(q)} L/s`); say("velr", `${vT.toFixed(2)} m/s`); say("depthr", `${Math.round(hT * 1000)} mm`);
    },
  });
  // a point on the mean's contour
  const sideMean = () => { let q = 0; while (q < 0.99 && shapeV(q, 0.62) * norm > 1) q += 0.01; return V(vel * KV + 0.002, h * 0.62, q * SHAPES[name].w(h * 0.62)); };
  const tag = tagger(v);
  tag("<i style='background:#ffb300'></i>Moves at the mean", sideMean, "", { offset: [14, 0], when: () => vel > 0.12 && h > 0.05 });
  water.optics(v, [top]);
  await K.reveal(fig, [v]);
}
