// "Sees with sound" on products/evo-av.html: the sewer as the sensor knows it.
// The band is pinned and the page's own scroll carries one continuous shot:
// a dark pipe found by the sound itself, the beams sorted into 32 windows, the
// measured profile, that profile carried out to the walls, and the flow it
// comes to. Everything but the sensor is points of light: the pipe's wall, the
// surface, and what the water carries, each moving at the speed the profile
// gives it where it is.

import { buildEvo } from "./evo-model.js";
import { R, BEAM, beams } from "./ef3d-evo.js";

const LEVEL = 0.215, VMAX = 0.82, N = 32, X0 = -0.95, X1 = 0.75, XP = -0.33, KV = 0.2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const half = (y) => Math.sqrt(Math.max(0, R * R - (y - R) * (y - R)));
// velocity at a place in the section, 0 to 1: nothing at the wall, most just
// under the surface near the middle. The same in GLSL.
const U = (y, z) => Math.pow(clamp((R - Math.hypot(y - R, z)) / (LEVEL * 0.92)), 0.27) * (1 - 0.1 * ss(0.72, 1, y / LEVEL));
const FIELD = `const float PI = 3.14159265; uniform float uT, uP; uniform vec3 uC0, uC1, uC2;
  float uField(float y, float z){ return pow(clamp((${R.toFixed(4)} - length(vec2(y - ${R.toFixed(4)}, z))) / ${(LEVEL * 0.92).toFixed(4)}, 0.0, 1.0), 0.27) * (1.0 - 0.1 * smoothstep(0.72, 1.0, y / ${LEVEL.toFixed(4)})); }
  vec3 ramp(float u){ float k = clamp((u - 0.35) / 0.62, 0.0, 1.0); return k < 0.6 ? mix(uC0, uC1, k / 0.6) : mix(uC1, uC2, (k - 0.6) / 0.4); }
  // sound leaving the windows: shells of it, one after another
  float shell(vec3 p){ float d = length(p - vec3(0.027, 0.02, 0.0)), s = 0.0; for (int i = 0; i < 2; i++) { float r = fract(uT * 0.2 + float(i) * 0.5) * 1.25; s += exp(-pow((d - r) / 0.028, 2.0)) * (1.0 - r / 1.25) + 0.4 * exp(-max(0.0, r - d) / 0.12) * step(d, r) * (1.0 - r / 1.25); } return s; }`;

// the area-weighted mean over the section, and the wetted area
const { mean, wetted } = (() => { let s = 0, a = 0; const n = 160; for (let i = 0; i < n; i++) { const y = (i + 0.5) / n * LEVEL, w = half(y); for (let j = 0; j < n; j++) { const z = ((j + 0.5) / n * 2 - 1) * w, da = w; s += U(y, z) * da; a += da; } } const A = a * (LEVEL / n) * (2 / n); return { mean: s / a * VMAX, wetted: A }; })();

// the shot: where the camera is at each beat
const SHOT = [
  { t: [0.02, 0.125, 0], yaw: -0.55, pitch: 0.16, f: 0.8 },
  { t: [0.0, 0.13, 0], yaw: -0.2, pitch: 0.08, f: 0.64 },
  { t: [-0.05, 0.13, 0], yaw: -0.04, pitch: 0.06, f: 0.78 },
  { t: [-0.13, 0.12, 0], yaw: 0.92, pitch: 0.3, f: 0.74 },
  { t: [0.02, 0.12, 0], yaw: 1.08, pitch: 0.22, f: 0.98 },
];

export default async function sound(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02100f);
  const coarse = matchMedia("(pointer: coarse)").matches, many = coarse ? 0.5 : 1;
  const u = { uT: { value: 0 }, uP: { value: 0 }, uPx: { value: 1 }, uWin: { value: 0 }, uC0: { value: new THREE.Color(0x0a6b78) }, uC1: { value: new THREE.Color(0x3fe0c4) }, uC2: { value: new THREE.Color(0xffc933) } };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const points = (n, fill, vert, frag) => {
    const pos = new Float32Array(n * 3), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = fill(i); pos.set(q.slice(0, 3), i * 3); a[i * 2] = q[3] ?? rnd(); a[i * 2 + 1] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("a", new THREE.BufferAttribute(a, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: `attribute vec2 a; varying vec4 vC; uniform float uPx, uWin; ${FIELD} void main(){ vec3 p = position; float size = 1.0; ${vert} vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(size * uPx / -mv.z, 1.0, 14.0); }`,
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float k = ${frag || "smoothstep(1.0, 0.35, d)"}; if (vC.a * k < 0.004) discard; gl_FragColor = vec4(vC.rgb, vC.a * k); }` }));
    m.frustumCulled = false; scene.add(m); return m;
  };

  // the pipe, as the sound finds it: rows of points round the wall, close and
  // even like a scan, with the joints drawn a little brighter
  points(Math.round(46000 * many), (i) => { const a = rnd() * Math.PI * 2, row = rnd() < 0.55, x = X0 + (row ? Math.round(rnd() * 84) / 84 : rnd()) * (X1 - X0), j = rnd() < 0.05; return [j ? X0 + 0.12 + 0.6 * (rnd() * 3 | 0) + rnd() * 0.004 : x, R - R * Math.cos(a), R * Math.sin(a), j ? 1 : 0]; }, `
    vec3 n = normalize(vec3(0.0, ${R.toFixed(4)} - p.y, -p.z)); float far = smoothstep(-0.15, 0.35, dot(n, normalize(cameraPosition - p)));
    float s = shell(p), quiet = mix(1.0, 0.42, smoothstep(0.7, 1.6, uP)), ends = smoothstep(${X0.toFixed(2)}, ${(X0 + 0.25).toFixed(2)}, p.x) * smoothstep(${X1.toFixed(2)}, ${(X1 - 0.3).toFixed(2)}, p.x);
    float under = 1.0 - smoothstep(${(LEVEL - 0.004).toFixed(3)}, ${(LEVEL + 0.004).toFixed(3)}, p.y);
    vC = vec4(mix(vec3(0.16, 0.55, 0.52), vec3(0.45, 1.0, 0.9), clamp(s, 0.0, 1.0)), (0.05 + 0.12 * a.x + 0.85 * s * quiet) * mix(0.06, 1.0, far) * ends * mix(0.55, 1.0, under) * (0.6 + 0.8 * a.y));
    size = 0.0016 + 0.0010 * s;`);

  // the surface
  points(Math.round(7000 * many), () => { const w = half(LEVEL); return [X0 + rnd() * (X1 - X0), LEVEL, (rnd() * 2 - 1) * w]; }, `
    p.x = ${X0.toFixed(2)} + mod(p.x - ${X0.toFixed(2)} + uT * 0.16, ${(X1 - X0).toFixed(2)}); p.y += 0.0016 * sin(p.x * 42.0 - uT * 2.0) + 0.0012 * sin(p.x * 77.0 + p.z * 40.0 - uT * 3.0);
    float ends = smoothstep(${X0.toFixed(2)}, ${(X0 + 0.25).toFixed(2)}, p.x) * smoothstep(${X1.toFixed(2)}, ${(X1 - 0.3).toFixed(2)}, p.x);
    vC = vec4(0.5, 0.95, 0.88, (0.10 + 0.35 * shell(p)) * ends * (0.4 + a.y)); size = 0.0015;`);

  // what the water carries. Dark until the sound or the model reaches it.
  const el0 = Math.tan((BEAM.el - BEAM.half) * Math.PI / 180), el1 = Math.tan((BEAM.el + BEAM.half) * Math.PI / 180);
  points(Math.round(40000 * many), () => { const a = Math.sqrt(rnd()), y = 0.003 + (1 - Math.pow(rnd(), 0.8)) * (LEVEL - 0.006); return [X0 + rnd() * (X1 - X0), y, (rnd() * 2 - 1) * half(y) * 0.985 * (0.4 + 0.6 * a)]; }, `
    float v = uField(p.y, p.z);
    p.x = ${X0.toFixed(2)} + mod(p.x - ${X0.toFixed(2)} + uT * v * 0.17, ${(X1 - X0).toFixed(2)});
    p.y += 0.0015 * sin(uT * 0.9 + a.x * 40.0);
    // clear of the sensor's own body
    float inBody = step(-0.004, p.x) * step(p.x, 0.262) * step(abs(p.z), 0.043) * (1.0 - smoothstep(0.038, 0.05, p.y));
    // in a beam?
    float dx = ${BEAM.from[0]} - p.x, dy = p.y - ${BEAM.from[1]}, e = dy / max(dx, 1e-3);
    float len = length(vec2(dx, dy)), zc = 0.0112 * (1.0 + 0.5 * clamp(dy / ${(LEVEL - BEAM.from[1]).toFixed(3)}, 0.0, 1.0)), rz = 0.0075 + len * 0.108;
    float beam = step(0.0, dy) * smoothstep(${(el0 * 0.93).toFixed(3)}, ${(el0 * 1.05).toFixed(3)}, e + 0.008 / max(len, 0.01)) * smoothstep(${(el1 * 1.08).toFixed(3)}, ${(el1 * 0.95).toFixed(3)}, e - 0.008 / max(len, 0.01)) * smoothstep(1.12, 0.9, abs(abs(p.z) - zc) / rz);
    float win = floor(clamp(dy / ${(LEVEL - BEAM.from[1]).toFixed(4)}, 0.0, 0.999) * 32.0);
    float lit = step(win + 0.5, uWin), now = exp(-pow((win + 0.5 - uWin) / 1.1, 2.0)) * step(0.02, uWin) * step(uWin, 31.9);
    float inBeams = smoothstep(0.35, 0.9, uP) * (1.0 - 0.75 * smoothstep(2.3, 3.0, uP));
    float all = smoothstep(2.35, 3.2, uP), ends = smoothstep(${X0.toFixed(2)}, ${(X0 + 0.25).toFixed(2)}, p.x) * smoothstep(${X1.toFixed(2)}, ${(X1 - 0.3).toFixed(2)}, p.x);
    // the model reaches out from the middle to the walls
    float reach = smoothstep(0.0, 0.08, all * 0.34 - abs(p.z));
    vec3 c = mix(vec3(0.45, 0.95, 0.86), ramp(v), max(lit * 0.95, reach)); c = mix(c, vec3(1.0, 0.86, 0.35), now);
    float al = 0.30 * shell(p) * (1.0 - 0.6 * smoothstep(0.6, 1.4, uP)) + beam * inBeams * (0.22 + 0.5 * lit + 1.0 * now) + reach * all * (0.14 + 0.34 * v);
    vC = vec4(c, al * ends * (0.35 + 0.9 * a.y) * (1.0 - inBody)); size = 0.0017 + 0.0014 * a.y + beam * inBeams * 0.0008;`);

  // the measured profile: a bar from each of the windows
  const barMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uA: { value: 0 } }, vertexShader: `attribute float f; varying float vU, vF; ${FIELD} void main(){ vF = f; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vU = uField(w.y, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `uniform float uA; varying float vU; ${FIELD} void main(){ gl_FragColor = vec4(ramp(vU) * 1.15, uA); }` });
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), barMat, N); bars.frustumCulled = false; bars.renderOrder = 4; scene.add(bars);

  // the flow as a solid: the profile carried across to the walls, standing out
  // from the section it passed a moment ago, ruled where it moves at one speed
  const nu = 84, nv = 44, sp = [], si = [], uvs = [];
  for (let j = 0; j <= nv; j++) { const y = 0.0012 + (LEVEL - 0.0012) * Math.pow(j / nv, 1.25), w = half(y); for (let i = 0; i <= nu; i++) { const q = i / nu * 2 - 1, z = Math.sign(q) * (1 - Math.pow(1 - Math.abs(q), 1.6)) * w; sp.push(0, y, z); uvs.push(i / nu, j / nv); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; si.push(a, a + 1, b, a + 1, b + 1, b); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si);
  const solid = (o) => {
    const uu = { ...u, uOpen: { value: 0 }, uX: { value: XP }, uA: { value: 1 } };
    const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uu,
      vertexShader: `uniform float uX; varying float vU; varying vec3 vW; ${FIELD} void main(){ vU = uField(position.y, position.z); vW = vec3(uX + vU * ${KV.toFixed(3)}, position.yz); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: `uniform float uOpen, uA; varying float vU; varying vec3 vW; ${FIELD}
        void main(){
          if (abs(vW.z) > uOpen) discard;
          vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), e = normalize(cameraPosition - vW); float nd = abs(dot(n, e));
          float k = vU * 12.0, w = fwidth(k), line = 1.0 - smoothstep(0.0, 1.5, abs(fract(k - 0.5) - 0.5) / max(w, 1e-4));
          float edge = exp(-(uOpen - abs(vW.z)) / 0.004) * step(uOpen, ${(R * 0.99).toFixed(3)});
          vec3 c = ramp(vU); float light = 0.35 + 0.65 * nd;
          c = c * light + c * line * 0.7 + vec3(1.0, 0.92, 0.6) * edge;
          gl_FragColor = vec4(c, clamp(0.5 + 0.4 * line + edge + 0.25 * (1.0 - nd), 0.0, 1.0) * uA);
        }` }));
    m.frustumCulled = false; m.renderOrder = o; scene.add(m); return { m, u: uu };
  };
  const main = solid(5), slugs = [solid(4), solid(4)];

  // the sensor: the real thing, lit from behind and by its own sound
  const evo = buildEvo(THREE, { key: 0.5, wet: true, cable: true }); evo.group.scale.setScalar(0.001); scene.add(evo.group);
  const B = beams(K, { group: scene, level: LEVEL, evo });   // the same beams the other scenes draw
  scene.environment = K.env; scene.environmentIntensity = 0.16;
  for (const m of Object.values(evo.mats)) if (m.isMeshStandardMaterial) { m.envMap = K.env; m.envMapIntensity = 0.34; }
  const rim = new THREE.DirectionalLight(0x7ff0dd, 2.6); rim.position.set(0.8, 1, -1.4); const key = new THREE.DirectionalLight(0xd6fff4, 0.9); key.position.set(-1, 1.1, 1.2); scene.add(rim, key);

  /* the page drives the shot */
  const beats = [...fig.querySelectorAll(".es-beat")], ticks = [...fig.querySelectorAll(".es-rail i")], track = fig.closest(".evo-sound");
  const say = (k, v) => { const el = fig.querySelector(`[data-out="${k}"]`); if (el && el.textContent !== v) el.textContent = v; };
  const LAST = beats.length - 1; let at = null, on = -1;
  const read = () => { const r = track.getBoundingClientRect(), span = r.height - fig.offsetHeight; return clamp(-(r.top - parseFloat(getComputedStyle(fig).top || 0)) / Math.max(1, span)) * (LAST + 0.55); };
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), pv = V(), sv = V();
  const v = K.view(fig, stage, { look: { ao: 0, aoRadius: 0.03, glow: 0.85, glowCut: 0.55, vignette: 0 },
    scene, target: SHOT[0].t, yaw: SHOT[0].yaw, pitch: SHOT[0].pitch, frame: SHOT[0].f, fov: 26, interactive: false,
    limits: { yaw: [-3, 3], pitch: [-1, 1.4] },
    update: (dt, t) => {
      u.uT.value = t; u.uPx.value = v.ph / (2 * Math.tan(THREE.MathUtils.degToRad(v.camera.fov / 2)));
      const P = at; u.uP.value = P;
      const win = ss(0.55, 1.45, P) * N; u.uWin.value = win; say("win", `${Math.max(1, Math.round(win))}`);
      const i = Math.max(0, Math.min(N - 1, Math.round(win) - 1)), yi = BEAM.from[1] + (LEVEL - BEAM.from[1]) * (i + 0.5) / N; say("winv", (U(yi, 0) * VMAX).toFixed(3));
      // the bars come out of their windows, and give way to the solid
      const out = ss(1.35, 2, P), gone = ss(2.75, 3.1, P); barMat.uniforms.uA.value = ss(1.3, 1.5, P) * (1 - gone); bars.visible = P > 1.3 && gone < 1;
      const hgt = (LEVEL - 0.006) / N;
      if (bars.visible) { for (let k = 0; k < N; k++) { const y = 0.005 + (k + 0.5) * hgt, g = ss(0, 1, out * 1.7 - k / N * 0.7); bars.setMatrixAt(k, m4.compose(pv.set(XP, y, 0), q0, sv.set(Math.max(0.0005, U(y, 0) * KV * g * (1 + 0.012 * Math.sin(t * 2.2 + k * 1.7))), hgt * 0.6, 0.004))); } bars.instanceMatrix.needsUpdate = true; }
      main.u.uOpen.value = ss(2.3, 3.1, P) * R * 1.01; main.m.visible = P > 2.3;
      const run = ss(3.35, 3.9, P); slugs.forEach((s, k) => { const f = (t * 0.17 + k / 2) % 1; s.u.uOpen.value = 1; s.u.uX.value = XP + f * 0.75; s.u.uA.value = run * 0.55 * ss(0, 0.2, f) * (1 - ss(0.6, 1, f)); s.m.visible = run > 0.01; });
      main.u.uA.value = 1 - 0.25 * run;
      const count = ss(3.4, 4.1, P); say("mean", mean.toFixed(3)); say("area", wetted.toFixed(3)); say("q", (mean * wetted * 1000 * count).toFixed(3));
      B.set(t, ss(0.45, 1, P) * (1 - ss(2.5, 3, P)) * 0.62); B.u.uSel.value = P > 0.6 && win < N - 0.5 ? Math.floor(win) : -1;
      const skin = evo.mats.skin.userData.u; skin.uPing.value = 1.5; skin.uPingT.value = t * 0.4;
      const b = Math.min(LAST, Math.round(P)); if (b !== on) { on = b; beats.forEach((el, k) => el.classList.toggle("is-on", k === b)); ticks.forEach((el, k) => el.classList.toggle("is-on", k <= b)); }
    },
  });
  v.pre = (dt) => {
    const to = read(); at = at == null ? to : at + (to - at) * (1 - Math.exp(-dt / 0.16));
    const P = clamp(at, 0, LAST), i = Math.min(LAST - 1, Math.floor(P)), f = P - i, a = SHOT[i], b = SHOT[i + 1], k = ss(0.12, 0.88, f), L = (p, q) => p + (q - p) * k;
    const small = stage.clientWidth <= 860, asp = stage.clientWidth / stage.clientHeight;
    v.target.set(L(a.t[0], b.t[0]), L(a.t[1], b.t[1]) - (small ? 0.1 : 0), L(a.t[2], b.t[2])); v.yaw = L(a.yaw, b.yaw); v.pitch = L(a.pitch, b.pitch);
    v.frame = L(a.f, b.f) * (small ? 0.78 : Math.max(1, asp / 1.6) * 1.18);
    const want = small ? 0 : -0.17 * v.camera.getFilmWidth(); if (Math.abs(v.camera.filmOffset - want) > 0.01) { v.camera.filmOffset = want; v.camera.updateProjectionMatrix(); }
  };
  await K.reveal(fig, [v]);
}
