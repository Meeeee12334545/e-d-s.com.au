// "Choosing the site" on products/evo-av.html: a reach of sewer with the top
// off, its flow unsettled after the bend and settled by the time it reaches
// the sensor. After Figure 8 of EVO AV DS 001 Rev F.

import { buildEvo } from "./evo-model.js";
import { castConcrete, sawnConcrete, evoLight, tagger, MM } from "./ef3d-evo.js";

const D = 0.3, R = D / 2, T = 0.03, LEVEL = 0.118, SIZE = 1.9;   // SIZE: the sensor drawn larger than life, to be seen at this scale
export default async function site(K, fig) {
  const { THREE, V } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  evoLight(K, scene, { at: [-1.6, 3.4, 2.4], target: [-0.6, 0, 0], span: 2.9, env: 0.62 });

  // the centreline: in from the back, round a bend, 10 D straight to the
  // sensor at x = 0, 5 D on, then away round another
  const rb = 0.62, up = -10 * D, dn = 5 * D + 0.22, bend = Math.PI * 0.36, pts = [];
  const dir0 = [Math.cos(bend), Math.sin(bend)];   // coming towards the viewer as it arrives
  for (let i = 6; i >= 1; i--) { const l = i / 6 * 0.62; pts.push([up - rb * Math.sin(bend) - dir0[0] * l, -rb * (1 - Math.cos(bend)) - dir0[1] * l]); }
  for (let i = 0; i <= 26; i++) { const a = bend * (1 - i / 26); pts.push([up - rb * Math.sin(a), -rb * (1 - Math.cos(a))]); }
  for (let i = 1; i <= 60; i++) pts.push([up + (dn - up) * i / 60, 0]);
  for (let i = 1; i <= 26; i++) { const a = bend * i / 26; pts.push([dn + rb * Math.sin(a), -rb * (1 - Math.cos(a))]); }
  for (let i = 1; i <= 6; i++) { const l = i / 6 * 0.5; pts.push([dn + rb * Math.sin(bend) + dir0[0] * l, -rb * (1 - Math.cos(bend)) - dir0[1] * l]); }
  const n = pts.length, tan = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const run = [0]; for (let i = 1; i < n; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const sUp = run[6 + 26], sSensor = sUp - up;
  // a section [side, y] carried along it
  const sweep = (sec, normals) => {
    const pos = [], nor = [], uv = [], idx = [], m = sec.length;
    for (let i = 0; i < n; i++) { const [x, z] = pts[i], [tx, tz] = tan[i]; for (let j = 0; j < m; j++) { const [q, y] = sec[j], [nq, ny] = normals[j]; pos.push(x - tz * q, y, z + tx * q); nor.push(-tz * nq, ny, tx * nq); uv.push(run[i], q); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  };
  const arc = (r, s) => { const a = Array.from({ length: 41 }, (_, i) => -Math.PI / 2 + Math.PI * i / 40); return [a.map((t) => [r * Math.sin(t), R - r * Math.cos(t)]), a.map((t) => [-s * Math.sin(t), s * Math.cos(t)])]; };
  const bore = castConcrete(K, LEVEL + 0.008), outside = castConcrete(K, -1), sawn = sawnConcrete(K); bore.userData.uniforms.uLevel.value = LEVEL;
  for (const m of [bore, outside, sawn]) m.side = THREE.DoubleSide;
  K.mesh(sweep(...arc(R, 1)), bore, scene).castShadow = false; K.mesh(sweep(...arc(R + T, -1)), outside, scene);
  for (const s of [-1, 1]) K.mesh(sweep([[s * R, R], [s * (R + T), R]], [[0, 1], [0, 1]]), sawn, scene);
  for (const i of [0, n - 1]) { const [A] = arc(R, 1), [B] = arc(R + T, 1), sh = new THREE.Shape(); [...A, ...B.slice().reverse()].forEach((p, k) => (k ? sh.lineTo(...p) : sh.moveTo(...p))); const m = K.mesh(new THREE.ShapeGeometry(sh), sawn, scene); m.position.set(pts[i][0], 0, pts[i][1]); m.rotation.y = -Math.atan2(tan[i][1], tan[i][0]) - Math.PI / 2; m.scale.x = 1; }
  // pipe joints every few diameters
  for (let i = 1; i < 8; i++) { const x = up + 0.05 + i * 0.62; if (x > dn || Math.abs(x) < 0.3) continue; const g = new THREE.TorusGeometry(R - 0.0005, 0.0028, 6, 60, Math.PI); g.rotateZ(Math.PI); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5f5b52, roughness: 1 })); m.position.set(x, R, 0); scene.add(m); }

  // the water: streaks that wander and curl after the bend, and run true by
  // the time they reach the sensor
  const w = Math.sqrt(R * R - (R - LEVEL) ** 2), across = Array.from({ length: 25 }, (_, i) => -w + 2 * w * i / 24);
  const wm = new THREE.ShaderMaterial({
    transparent: true, uniforms: { uT: { value: 0 }, uB: { value: sUp }, uE: { value: sSensor + dn }, uN: { value: K.waterNormal }, uS: { value: sSensor } },
    vertexShader: "varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uT, uB, uE, uS; uniform sampler2D uN; varying vec2 vUv; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float s = vUv.x, q = vUv.y, edge = abs(q) / ${w.toFixed(4)};
        float rough = smoothstep(uB - 0.75, uB - 0.2, s) * exp(-max(0.0, s - uB) / 0.95) + smoothstep(uE - 0.1, uE + 0.45, s) * 0.8;
        float v = pow(max(0.0, 1.0 - edge * edge), 0.22), fs = s - uT * 0.22 * v;
        vec2 warp = (vec2(ns(vec2(fs * 7.0, q * 15.0) + uT * 0.22), ns(vec2(fs * 7.0 + 9.0, q * 15.0 - uT * 0.2))) - 0.5) * rough;
        vec2 p = vec2(fs + warp.x * 0.35, q + warp.y * 0.16);
        float st = smoothstep(0.55, 0.95, ns(vec2(p.x * 3.4, p.y * 95.0))) * 0.6 + smoothstep(0.6, 0.95, ns(vec2(p.x * 6.5 + 4.0, p.y * 180.0))) * 0.45;
        float foam = rough * smoothstep(0.62, 0.95, ns(p * vec2(26.0, 34.0)) * 0.6 + ns(p * vec2(60.0, 80.0)) * 0.45);
        vec2 nuv = vec2(fs, q) * 3.2; vec3 n1 = texture2D(uN, nuv + warp * 2.0).xyz * 2.0 - 1.0; vec3 nn = normalize(vec3(n1.x * (0.10 + 0.55 * rough), 1.0, n1.y * (0.10 + 0.55 * rough)));
        vec3 vd = normalize(cameraPosition - vW), hv = normalize(vd + normalize(vec3(-0.4, 0.8, 0.35)));
        float sp = pow(max(dot(nn, hv), 0.0), 120.0), fr = pow(1.0 - max(dot(nn, vd), 0.0), 4.0);
        vec3 c = mix(vec3(0.036, 0.165, 0.145), vec3(0.085, 0.31, 0.265), v * 0.55 + 0.25 * st);
        c += vec3(0.30, 0.42, 0.38) * st * 0.30; c = mix(c, vec3(0.62, 0.70, 0.66), foam * 0.7); c += fr * vec3(0.25, 0.3, 0.3) + sp * 0.35;
        // clear enough over the sensor to see it there
        float win = exp(-pow((s - uS - 0.21) / 0.30, 4.0)) * smoothstep(0.95, 0.4, edge);
        gl_FragColor = vec4(c, mix(0.93, 0.30, win));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const wg = sweep(across.map((q) => [q, LEVEL]), across.map(() => [0, 1])), water = new THREE.Mesh(wg, wm); water.renderOrder = 4; scene.add(water); wm.side = THREE.DoubleSide;

  const evo = buildEvo(THREE, { key: 1, cable: [[250, 13.5, -30], [250, 13.6, -46], [252, 24, -62], [252, 60, -74], [252, 92, -76]] }); evo.group.scale.setScalar(MM * SIZE); evo.group.position.y = 0.006; scene.add(evo.group);
  for (const m of Object.values(evo.mats)) if (m.isMeshStandardMaterial) { m.envMap = K.env; m.envMapIntensity = 1.3; }

  // the two lengths, measured off in front of the pipe
  const ink = new THREE.MeshBasicMaterial({ color: 0x0f5a53, toneMapped: false }), z0 = R + T + 0.16, y0 = 0.002;
  const bar = (x0, x1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.09, 0.006, 0.006), ink); m.position.set((x0 + x1) / 2, y0, z0); scene.add(m); for (const [x, s] of [[x0, 1], [x1, -1]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.075, 18), ink); c.rotation.z = s * Math.PI / 2; c.position.set(x + s * 0.0375, y0, z0); const t = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.2), ink); t.position.set(x, y0, z0 - 0.03); scene.add(c, t); } };
  bar(up, 0); bar(0.218 * SIZE, 0.218 * SIZE + 5 * D);
  // ticks, one pipe diameter apart
  for (let i = 1; i < 10; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.05), ink); t.position.set(up + i * D, y0, z0); scene.add(t); }
  for (let i = 1; i < 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.05), ink); t.position.set(0.218 * SIZE + i * D, y0, z0); scene.add(t); }
  // a soft shadow along the pipe
  const sw = [-1, 1].map((s) => s * 0.34), gs = sweep(Array.from({ length: 13 }, (_, i) => [sw[0] + (sw[1] - sw[0]) * i / 12, -T - 0.002]), Array.from({ length: 13 }, () => [0, 1]));
  const sm = new THREE.Mesh(gs, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec2 vUv; void main(){ float a = exp(-pow(vUv.y / 0.16, 2.0)) * smoothstep(0.0, 0.3, vUv.x) * smoothstep(${run[n - 1].toFixed(3)}, ${(run[n - 1] - 0.3).toFixed(3)}, vUv.x); gl_FragColor = vec4(0.09, 0.13, 0.12, a * 0.34); }` })); sm.renderOrder = -1; scene.add(sm);

  const small = () => stage.clientWidth < 620, HOME = () => (small() ? { target: [-0.72, 0.02, -0.12], yaw: -0.42, pitch: 0.72, frame: 4.9 } : { target: [-0.62, 0.0, -0.12], yaw: -0.14, pitch: 0.6, frame: 5.3 });
  const v = K.view(fig, stage, { scene, ...HOME(), fov: 22, limits: { yaw: [-1.1, 0.9], pitch: [0.2, 1.35], zoom: [1, 4] }, update: (dt, t) => { wm.uniforms.uT.value = t; } });
  const tag = tagger(v);
  tag("10 × D or more, straight", V(up / 2, y0, z0), "c", { offset: [0, 18] }); tag("5 × D", V(0.218 * SIZE + 2.5 * D, y0, z0), "c", { offset: [0, 18] });
  tag("EVO AV", V(0.2, 0.2, -0.1), "up", { offset: [0, -16] }); tag("Bend upstream", V(up - 0.2, R, -0.12), "up", { offset: [0, -24], when: () => !small() }); tag("Flow →", V(-1.3, R, -R - T), "up mono", { offset: [0, -8], when: () => !small() });
  await K.reveal(fig, [v]);
}
