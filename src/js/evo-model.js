// EVO AV in 3D: the production form, built from its measured shape. The
// outline of the body from the side, from above and from the front, the
// windows, the lug covers, the gland and the electrodes are all taken off the
// orthographic renders in EVO AV DS 001 Rev F (218 x 79 x 37 mm, fixings at
// 85 x 59.5 mm), so there is no model file to fetch and every edge stays
// crisp however close the camera comes.
//
// Millimetres: x along the body from the toe (0) to the rear face (218), y up
// from the invert, z across, with the cable leaving towards -z. Used by the
// "In 3D" band (eflow-3d.js) and by every ef3d-evo-*.js scene.

export const EVO = {
  L: 218, H: 37, W: 79,
  lip: 50.3,                                   // the front ends here, 3 mm below the mounting face
  under: 3,                                    // height of the mounting face
  windows: { y: 20.1, z: 11.2, ry: 8.8, rz: 9.65 },   // near enough round, seen from the front
  lugs: [95, 180], lugZ: 29.75,                // the four fixings
  gland: { y: 13.5 }, elbowX: 250, cableR: 3.9,
  ec: { x: 203.6, z: 13.5 },                   // the optional electrodes
  port: { x: 61 },                             // the pressure port, underneath
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// A smooth curve through measured points that never overshoots them
function through(P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, u = 1 - t;
    return u * u * (1 + 2 * t) * P[i][1] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * P[i + 1][1] - t * t * u * h * m[i + 1];
  };
}
// The front, measured from EDS's CAD: its height along the centreline, half
// its width, and how wide and tall the round of its shoulders is
const frontTop = through([[0, 0.02], [10, 7.82], [20, 15.63], [30, 23.44], [35, 27.35], [40, 30.75], [43, 32.05], [48, 33.15], [60, 35.25], [72, 37.2], [90, 39.9], [110, 42.7]]);
const frontHalf = through([[0, 0.5], [0.15, 3.1], [0.5, 5.49], [1, 7.09], [2, 9.06], [4, 11.45], [6, 13.09], [8, 14.36], [10, 15.43], [15, 17.54], [20, 19.19], [25, 20.56], [30, 21.73], [35, 22.74], [40, 23.36], [47, 23.4]]);
const shoulder = through([[30, 1], [35, 0.82], [38, 0.48], [40.5, 0.2], [44, 0.03], [50, 0]]);   // 1: round from side to side; 0: a 10.5 mm corner

// The top of the body along the centreline: the sloped front, the ramp, the
// crest, then a long fall to the rounded rear
export function evoTop(x) {
  let t = smin(frontTop(x), 37.35 - 0.0523 * (x - 84), 3.2);
  if (x > 203) { const u = clamp((x - 203) / 15.2, 0, 1); t -= 8.6 * (1 - Math.sqrt(1 - u * u)); }
  return t;
}
// Half the width, seen from above: round in plan at the front, straight, out
// to the shoulders, then gently in towards the rear
export function evoHalf(x) {
  let w;
  w = frontHalf(x);
  w += 2.75 * smooth(47, 79, x) * (1 - 0.82 * clamp((x - 79) / 126, 0, 1));
  if (x > 207) { const u = clamp((x - 207) / 11.2, 0, 1); w -= 9.2 * (1 - Math.sqrt(1 - u * u)); }
  return w;
}
const lean = (x) => Math.tan(3 * Math.PI / 180) * smooth(44, 78, x);   // the sides lean in towards the top, 3 degrees (datasheet Rev F)
const cornerR = (x) => Math.min(10.5, evoTop(x) * 0.8, evoHalf(x) * 0.8);

// Only the front section is curved underneath, ever so slightly, so it sits
// flush on the pipe. The plate or ring butts up behind it, on a flat face
const CURVE = 150;
const underside = (z, y0) => (y0 > 0 ? y0 : CURVE - Math.sqrt(CURVE * CURVE - z * z));

// Half a cross-section at x, from under the centreline round to the top of it
const NB = 4, NE = 5, NS = 10, NC = 22, NT = 8;
function sectionPoint(x, k, y0, out) {
  const T = evoTop(x), W = evoHalf(x), f = shoulder(x), e = Math.min(y0 > 0 ? 1.1 : 0.35, (T - y0) * 0.12);
  // the round of the shoulder, across and down
  const R = mix(Math.min(cornerR(x), Math.max(0.1, T - y0) * 0.86), W * 0.985, f);
  const wall = (y) => W - lean(x) * Math.max(0, y - EVO.under);
  const wb = wall(y0), yb = underside(wb - e, y0);
  const V = mix(Math.min(10.5, (T - yb - e) * 0.86), (T - yb - e) * 0.94, f);
  if (k < NB) { out[2] = (wb - e) * (k / NB); out[1] = underside(out[2], y0); return; }
  k -= NB;
  if (k < NE) { const a = (k / NE) * Math.PI / 2; out[1] = yb + e - e * Math.cos(a); out[2] = wb - e + e * Math.sin(a); return; }
  k -= NE;
  if (k < NS) { const y = mix(yb + e, T - V, k / NS); out[1] = y; out[2] = wall(y); return; }
  k -= NS;
  const top = wall(T - V);
  if (k <= NC) {   // a superellipse, so highlights run round the shoulder without a break
    const a = (k / NC) * Math.PI / 2, n = 2 / 2.35;
    out[1] = T - V + V * Math.pow(Math.sin(a), n); out[2] = top - R + R * Math.pow(Math.cos(a), n); return;
  }
  k -= NC;
  out[1] = T; out[2] = (top - R) * (1 - k / NT);
}
const ROW = NB + NE + NS + NC + NT;   // the last index of a half section

// The surface between two stations, as one lofted skin with true normals
function loft(THREE, xs, y0) {
  const pos = [], nor = [], idx = [], n = 2 * ROW + 1;
  const P = [0, 0, 0], A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], D = [0, 0, 0];
  const at = (x, j, o) => { o[0] = x; const k = Math.abs(j - ROW); sectionPoint(x, ROW - k, y0, o); if (j > ROW) o[2] = -o[2]; };
  // j runs 0 (under, centre) .. ROW (top, centre) .. 2 ROW (under, centre, other side)
  const x0 = xs[0], x1 = xs[xs.length - 1];
  for (const x of xs) for (let j = 0; j < n; j++) {
    at(x, j, P); pos.push(P[0], P[1], P[2]);
    const h = 0.05;
    at(clamp(x - h, Math.max(0, x0 - 1), 218), j, A); at(clamp(x + h, 0, Math.min(218, x1 + 1)), j, B);
    at(x, Math.max(0, j - 1), C); at(x, Math.min(n - 1, j + 1), D);
    // one-sided where the section turns a corner, so the base edge stays crisp
    if (j === NB || j === 2 * ROW - NB) (j === NB ? at(x, j + 1, D) : at(x, j - 1, C));
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - C[0], vy = D[1] - C[1], vz = D[2] - C[2];
    let nx = uz * vy - uy * vz, ny = ux * vz - uz * vx, nz = uy * vx - ux * vy;
    nx = -nx; ny = -ny; nz = -nz;
    const l = Math.hypot(nx, ny, nz) || 1; nor.push(nx / l, ny / l, nz / l);
  }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
// A flat face across the section at x, facing along x
function endFace(THREE, x, y0, dir) {
  const pos = [x, (evoTop(x) + y0) / 2, 0], o = [0, 0, 0], idx = [], n = 2 * ROW + 1;
  for (let j = 0; j < n; j++) { const k = Math.abs(j - ROW); sectionPoint(x, ROW - k, y0, o); pos.push(x, o[1], j > ROW ? -o[2] : o[2]); }
  for (let j = 1; j < n; j++) dir > 0 ? idx.push(0, j + 1, j) : idx.push(0, j, j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [dir, 0, 0]).flat(), 3));
  g.setIndex(idx);
  return g;
}

// The moulded black of the housing. The yellow windows are part of the same
// surface, cast flush, so they are drawn by the shader, round from the front:
// their edge is as fine as the screen can show. A fine moulding grain breaks
// up the highlights and fades out before it could sparkle; creases near the
// base and the covers take a little less light, as they do on the real thing.
const GLSL_NOISE = `
  float evH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float evN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(evH(i), evH(i + vec3(1,0,0)), f.x), mix(evH(i + vec3(0,1,0)), evH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(evH(i + vec3(0,0,1)), evH(i + vec3(1,0,1)), f.x), mix(evH(i + vec3(0,1,1)), evH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
export function evoMaterial(THREE, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? 0x292d2d, roughness: o.roughness ?? 0.47, metalness: 0, clearcoat: o.clearcoat ?? 0.28, clearcoatRoughness: 0.34, ...(o.extra || {}) });
  const u = {
    uWin: { value: o.windows ? 1 : 0 }, uPing: { value: 0 }, uPingT: { value: 0 }, uKey: { value: o.key ?? 0 },
    uGrain: { value: o.grain ?? 1 },
    uWet: { value: o.wet ? 1 : 0 },
  };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMm; varying vec3 vWn;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMm = transformed; vWn = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uWin, uPing, uPingT, uKey, uGrain, uWet; varying vec3 vMm; varying vec3 vWn;
        float evWin = 0.0, evR = 9.0;
        ${GLSL_NOISE}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        if (uWin > 0.5) {
          vec2 q = vec2((vMm.y - ${EVO.windows.y.toFixed(2)}) / ${EVO.windows.ry.toFixed(2)}, (abs(vMm.z) - ${EVO.windows.z.toFixed(2)}) / ${EVO.windows.rz.toFixed(2)});
          evR = length(q);
          float w = max(fwidth(evR), 1e-4);
          if (vMm.x < 46.0) evWin = 1.0 - smoothstep(1.0 - w, 1.0 + w, evR);
          // the hairline where the two materials meet
          float seam = (1.0 - smoothstep(0.0, max(0.018, w * 1.2), abs(evR - 1.0))) * step(vMm.x, 46.0);
          vec3 yel = vec3(0.94, 0.715, 0.012) * (0.93 + 0.07 * evN(vMm * 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, yel, evWin);
          diffuseColor.rgb *= 1.0 - 0.45 * seam * (1.0 - smoothstep(0.02, 0.12, w));
        }
        // cast resin has a little depth to it: a shade deeper towards its edge, and never quite one colour
        diffuseColor.rgb *= mix(1.0, 0.9 + 0.1 * (1.0 - smoothstep(0.55, 1.0, evR)) + 0.035 * (evN(vMm * 1.7) - 0.5), evWin);
        // a faint unevenness, as any moulded black has, and the odd paler fleck in the mix
        diffuseColor.rgb *= 0.95 + 0.1 * evN(vMm * 0.11);
        diffuseColor.rgb += (1.0 - evWin) * 0.012 * smoothstep(0.78, 0.9, evN(vMm * 6.0)) * (1.0 - smoothstep(0.1, 0.35, length(fwidth(vMm))));`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        // smoother where the tool was polished, a touch drier in patches, as a handled part is
        roughnessFactor = mix(roughnessFactor, 0.3, evWin) * (0.9 + 0.2 * evN(vMm * 0.35)) * (0.96 + 0.08 * evN(vMm * 0.045 + 7.0));`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          float px = length(fwidth(vMm));
          float gk = uGrain * (1.0 - smoothstep(0.12, 0.5, px)) * (1.0 - 0.75 * evWin);
          if (gk > 0.001) {
            vec3 gp = vMm * 3.1; float e = 0.35;
            float g0 = evN(gp);
            vec3 gr = vec3(evN(gp + vec3(e, 0, 0)) - g0, evN(gp + vec3(0, e, 0)) - g0, evN(gp + vec3(0, 0, e)) - g0) / e;
            vec3 gv = (viewMatrix * vec4(gr, 0.0)).xyz;
            normal = normalize(normal - gk * 0.07 * (gv - normal * dot(gv, normal)));
          }
          // no moulded face is quite flat: a slow waviness that bends the long highlights
          float wk = uGrain * (1.0 - smoothstep(0.6, 2.0, px)) * (1.0 - evWin);
          if (wk > 0.001) {
            vec3 wp = vMm * 0.19; float e2 = 0.5, w0 = evN(wp);
            vec3 wr = vec3(evN(wp + vec3(e2, 0, 0)) - w0, evN(wp + vec3(0, e2, 0)) - w0, evN(wp + vec3(0, 0, e2)) - w0) / e2;
            vec3 wv = (viewMatrix * vec4(wr, 0.0)).xyz;
            normal = normalize(normal - wk * 0.05 * (wv - normal * dot(wv, normal)));
          }
          // where resin meets housing: the least step, enough to catch a line of light
          if (uWin > 0.5 && vMm.x < 46.0) {
            vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx);
            vec3 gv2 = (dFdx(evR) * r1 + dFdy(evR) * r2) * sign(dot(dpx, r1));
            float band = exp(-pow((evR - 1.0) / 0.035, 2.0)) * (1.0 - smoothstep(0.03, 0.2, fwidth(evR)));
            if (dot(gv2, gv2) > 1e-10) normal = normalize(normal + 0.3 * band * normalize(gv2));
          }
        }`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat = mix(material.clearcoat, 0.9, evWin);
          material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.085, evWin);
        #endif`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        {
          float side = 1.0 - smoothstep(0.35, 0.9, abs(vWn.y));
          float ao = mix(1.0, 0.5 + 0.5 * smoothstep(0.0, 13.0, vMm.y), side);
          if (vWn.y < -0.3) ao *= 0.75;
          reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= mix(ao, 1.0, 0.25);
          #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect *= ao;
          #endif
        }`)
      .replace("#include <opaque_fragment>", `
        if (uKey > 0.0) {
          // a softbox beside the camera and a rim from behind, for a dark pipe
          vec3 vd = normalize(vViewPosition), kd = normalize(vec3(-0.5, 0.62, 0.6));
          float nl = max((dot(normal, kd) + 0.25) / 1.25, 0.0), rim = pow(1.0 - max(dot(normal, vd), 0.0), 3.5);
          float sp = pow(max(dot(normal, normalize(kd + vd)), 0.0), 42.0);
          outgoingLight += uKey * (diffuseColor.rgb * 0.75 * nl + vec3(0.085, 0.09, 0.092) * sp + vec3(0.035, 0.045, 0.047) * rim);
        }
        if (evWin > 0.0) {
          // under strong light the yellow holds its colour rather than bleaching to lemon
          float hi = max(outgoingLight.r, outgoingLight.g);
          outgoingLight *= mix(vec3(1.0), vec3(1.08, 0.92, 1.0), uWet * evWin);   // the water takes the red first
          if (hi > 0.62) outgoingLight = mix(outgoingLight, outgoingLight * (0.62 + (hi - 0.62) * 0.22) / hi * vec3(1.03, 0.985, 0.95), evWin);
        }
        if (evWin > 0.0 && uPing > 0.0) {
          // a pulse leaving: the window brightens from its middle outwards
          float f = fract(uPingT), ring = exp(-pow((evR - f * 1.25) / 0.16, 2.0)) * (1.0 - f);
          outgoingLight += uPing * evWin * vec3(1.0, 0.86, 0.22) * (0.5 * ring + 0.03);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "evo-body2";
  return m;
}

// The whole sensor. `ec` adds the optional conductivity electrodes, `cable` a
// short tail of cable (a scene that runs its own leaves it out). Returns the
// group (in mm), its parts by name and its materials.
export function buildEvo(THREE, o = {}) {
  const group = new THREE.Group(), parts = {}, solids = [];
  const mats = {
    skin: evoMaterial(THREE, { windows: true, key: o.key, grain: o.grain, wet: o.wet }),
    cover: evoMaterial(THREE, { key: o.key, color: 0x272b2b, roughness: 0.5, grain: o.grain }),
    fitting: evoMaterial(THREE, { key: o.key, color: 0x212424, roughness: 0.42, clearcoat: 0.2, grain: 0.35 }),
    cable: new THREE.MeshPhysicalMaterial({ color: 0x17191a, roughness: 0.56, sheen: 0.5, sheenRoughness: 0.5, sheenColor: 0x4b5153 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc9cdcf, metalness: 1, roughness: 0.3 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a256, metalness: 1, roughness: 0.32 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.8 }),
  };
  const add = (name, geo, mat, parent = group) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.name = name;
    parent.add(m); solids.push(m); (parts[name] ||= []).push(m); return m;
  };
  // stations close together where the shape turns
  const run = (a, b, n, p = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * Math.pow(i / n, p));
  const uniq = (a) => [...new Set(a.map((v) => +v.toFixed(3)))].sort((p, q) => p - q);
  add("front", loft(THREE, uniq([...run(0, 24, 46, 2.2), ...run(24, EVO.lip, 26)]), 0), mats.skin);
  add("front", endFace(THREE, 0, 0, -1), mats.skin);
  add("front", endFace(THREE, EVO.lip, 0, 1), mats.skin);
  add("body", loft(THREE, uniq([...run(EVO.lip, 92, 34), ...run(92, 200, 18), ...run(200, 218, 30).map((x) => 218 - 18 * Math.pow((218 - x) / 18, 1.6))]), EVO.under), mats.skin);
  add("body", endFace(THREE, 218, EVO.under, 1), mats.skin);

  // the covers over the lugs: four low frusta joined by a rail each side
  const cover = (pts, z0, z1, b) => {
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 5, curveSegments: 1 });
    g.translate(0, 0, z0); return g;
  };
  const soft = (pts, r) => {   // corners eased a little, so no edge is a knife edge
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const pa = [p[0] + (a[0] - p[0]) * r / da, p[1] + (a[1] - p[1]) * r / da], pb = [p[0] + (b[0] - p[0]) * r / db, p[1] + (b[1] - p[1]) * r / db];
      for (let k = 0; k <= 5; k++) { const t = k / 5, u = 1 - t; out.push([u * u * pa[0] + 2 * u * t * p[0] + t * t * pb[0], u * u * pa[1] + 2 * u * t * p[1] + t * t * pb[1]]); }
    }
    return out;
  };
  for (const s of [1, -1]) {
    const side = new THREE.Group(); if (s < 0) side.rotation.y = Math.PI;   // a turn, not a mirror, so faces keep their winding
    group.add(side);
    const X = (x) => (s < 0 ? -x : x);
    for (const c of EVO.lugs.map((x) => X(x))) add("covers", cover(soft([[c - 15.4, 3], [c + 15.4, 3], [c + 10.4, 15.2], [c - 10.4, 15.2]], 1.3), 18, 39.75, 1.1), mats.cover, side);
    const [a, b] = [X(EVO.lugs[0] + 12), X(EVO.lugs[1] - 12)].sort((p, q) => p - q);
    add("covers", cover(soft([[a, 3], [b, 3], [b, 9.8], [a, 9.8]], 0.8), 18, 33.8, 0.9), mats.cover, side);
  }
  // underneath: the threaded inserts the bolts come up into, and the pressure port
  for (const x of EVO.lugs) for (const z of [-1, 1]) {
    const ins = add("inserts", new THREE.CylinderGeometry(4.2, 4.2, 0.6, 36), mats.brass); ins.position.set(x, 2.8, z * EVO.lugZ);
    const hole = add("inserts", new THREE.CylinderGeometry(3, 3, 0.7, 30), mats.dark); hole.position.set(x, 2.72, z * EVO.lugZ);
  }
  const port = add("port", new THREE.CylinderGeometry(5, 5, 0.8, 48), mats.steel); port.position.set(EVO.port.x, 2.8, 0);
  for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI * 2, r = i < 6 ? 2.7 : 0, h = add("port", new THREE.CylinderGeometry(0.7, 0.7, 0.9, 16), mats.dark); h.position.set(EVO.port.x + r * Math.cos(a), 2.7, r * Math.sin(a)); }

  // the gland and the elbow at the rear: a collar, a hexagon, a ring, the
  // swept elbow, then its own hexagon and cap where the cable comes out
  const gy = EVO.gland.y, ex = EVO.elbowX;
  const turned = (pts, seg = 56) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const alongX = (g, x) => { g.rotateZ(-Math.PI / 2); g.translate(x, gy, 0); return g; };
  add("gland", alongX(turned([[0, -1], [9.1, -1], [9.3, -0.6], [9.3, 4.6], [9, 5], [0, 5]]), 218), mats.fitting);
  const hex = (af, h, b = 0.7) => { const r = af / Math.sqrt(3), s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; i ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r * Math.cos(a), r * Math.sin(a)); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3 }); g.translate(0, 0, b); return g; };
  const h1 = hex(19.6, 5.4); h1.rotateZ(Math.PI / 6); h1.rotateY(Math.PI / 2); h1.translate(223.2, gy, 0); add("gland", h1, mats.fitting);
  add("gland", alongX(turned([[0, 0], [9.2, 0], [9.6, 0.4], [9.6, 3.6], [9.2, 4], [0, 4]]), 228.8), mats.fitting);
  const er = 8.8;
  const path = new THREE.CurvePath();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  path.add(new THREE.LineCurve3(V(231, gy, 0), V(ex - 13, gy, 0)));
  path.add(new THREE.CubicBezierCurve3(V(ex - 13, gy, 0), V(ex - 5.8, gy, 0), V(ex, gy, -5.8), V(ex, gy, -13)));
  path.add(new THREE.LineCurve3(V(ex, gy, -13), V(ex, gy, -21)));
  add("gland", new THREE.TubeGeometry(path, 72, er, 48), mats.fitting);
  const h2 = hex(16.6, 7.6); h2.rotateY(Math.PI); h2.translate(ex, gy, -20); add("gland", h2, mats.fitting);
  const capG = turned([[0, 0], [6.5, 0], [6.5, 4.6], [5.9, 5.6], [4.3, 6], [0, 6]]); capG.rotateX(-Math.PI / 2); capG.translate(ex, gy, -27.4); add("gland", capG, mats.fitting);

  // the optional conductivity electrodes: two steel discs flush in the top
  const ec = new THREE.Group(); ec.visible = !!o.ec; group.add(ec);
  for (const z of [-1, 1]) {
    const e = EVO.ec, y = evoTop(e.x) - 0.75;
    const ring = add("ec", turned([[0, -2], [3.1, -2], [3.1, 0.12], [2.7, 0.22], [0, 0.22]], 48), mats.dark, ec);
    const disc = add("ec", turned([[0, -2], [2.45, -2], [2.45, 0.26], [2.25, 0.42], [0, 0.42]], 48), mats.steel, ec);
    for (const m of [ring, disc]) { m.position.set(e.x, y + 0.55, z * e.z); m.rotation.set(z * 0.1, 0, -0.06); }
  }
  // where the cable starts, for a scene that runs its own
  const exit = V(ex, gy, -31);
  if (o.cable) {
    const pts = (o.cable === true ? [[ex, gy, -30], [ex, gy - 0.5, -48], [ex + 2, 8, -80], [ex + 10, 4.2, -118], [ex + 34, 4, -160], [ex + 84, 4, -190]] : o.cable).map((p) => V(...p));
    const c = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.4);
    const m = add("cable", new THREE.TubeGeometry(c, 160, EVO.cableR, 28), mats.cable); m.userData.curve = c;
    solids.pop();
  }
  return { group, parts, solids, mats, ec, exit };
}

// The pair of beams leaving the windows, in mm: pale yellow cones, up and
// upstream, with two pulses running out one behind the other
export function windowBeams(THREE, len = 70) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uOn: { value: 0 } },
    vertexShader: "varying float vT; varying vec3 vN, vW; void main(){ vT = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uT, uOn; varying float vT; varying vec3 vN, vW;
      void main(){
        float e = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), p = fract(uT * 0.55) * 1.4, q = p - 0.12;
        float k = exp(-pow((vT - p) / 0.02, 2.0)) + exp(-pow((vT - q) / 0.02, 2.0));
        float a = (0.10 + 0.22 * e * e + 0.5 * k) * smoothstep(1.0, 0.55, vT) * uOn;
        gl_FragColor = vec4(mix(vec3(0.95, 0.76, 0.08), vec3(0.90, 0.60, 0.0), k), a);
        #include <colorspace_fragment>
      }`,
  });
  const group = new THREE.Group();
  for (const z of [-1, 1]) {
    const g = new THREE.CylinderGeometry(8.2 + len * Math.tan(0.11), 8.2, len, 56, 1, true); g.translate(0, len / 2, 0);
    const m = new THREE.Mesh(g, mat); m.position.set(27, 18.6, z * EVO.windows.z); m.rotation.z = Math.PI / 4; m.renderOrder = 13; group.add(m);
  }
  return { group, set(t, on) { mat.uniforms.uT.value = t; mat.uniforms.uOn.value = on; group.visible = on > 0.01; } };
}
