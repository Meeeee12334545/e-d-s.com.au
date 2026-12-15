// The hero: a round plug of parkland lifted out of the ground and cut down
// the middle, with a sewer running through it under the grass and a young gum.
// A storm loops over it. Normal flow, with the radar pair reading the
// surface; rain sets in, the pipe fills, the water rises up the manhole and
// the ultrasonic pair and the pressure port take over; it drains and the
// radar takes over again. The chips under it say which pair is measuring.

export default async function hero(K, fig) {
  const { THREE, V, rnd } = K;
  const stage = fig.querySelector(".ef3d-stage");
  const scene = new THREE.Scene();
  const R = 1.22, G = 1.22;
  const S = K.sewer({ ground: "park", plan: "round", L: R, sx: 0.42, G, bottom: -0.84, joint: -0.92, level: 0.2 });
  scene.add(S.group);
  const lit = K.light(scene, { at: [-3.0, 5.2, 4.4], span: 2.1, target: [0, 0.4, -0.5], key: 3.9, hemi: 1.0, fill: 0.8 });
  K.floorShadow(scene, 2.5, 1.5, S.bottom, 0, -0.6);

  /* a young gum at the back of the grass, its roots in the cut */
  const bark = K.tri("ef-brick", 4, { relief: 1.2, color: 0xb9ab97, macro: 0.8, roughness: 0.95 });
  const tree = new THREE.Group(); tree.position.set(-0.62, G - 0.01, -0.5); scene.add(tree);
  const tips = [], trunk = K.tri("ef-brick", 3, { relief: 0.5, color: 0xd9cfc0, macro: 0.9, roughness: 0.85, extra: "float pe = smoothstep(0.5, 0.62, fbm(vec2(vW.x * 30.0 + vW.z * 26.0, vW.y * 5.0))); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.50, 0.42), pe);" });   // smooth pale bark, shed in strips
  const limb = (p, dir, len, r, depth) => {
    const side = V(rnd() - 0.5, 0, rnd() - 0.5).multiplyScalar(len * 0.35), end = p.clone().addScaledVector(dir, len).add(V(0, depth ? 0.04 * len : -0.1 * len, 0)), mid = p.clone().lerp(end, 0.5).add(side);
    const curve = new THREE.QuadraticBezierCurve3(p, mid, end), sg = depth > 1 ? 14 : 7, rs = depth > 1 ? 9 : 5;
    const g = new THREE.TubeGeometry(curve, sg, r, rs, false), P = g.attributes.position, c = V(), q = V();
    for (let i = 0; i <= sg; i++) { curve.getPointAt(i / sg, c); const k = (1 - 0.5 * (i / sg)) * (depth === 3 && i < 2 ? 1.35 - i * 0.2 : 1); for (let j = 0; j <= rs; j++) { const n = i * (rs + 1) + j; q.fromBufferAttribute(P, n).sub(c).multiplyScalar(k).add(c); P.setXYZ(n, q.x, q.y, q.z); } }
    K.mesh(g, depth > 1 ? trunk : bark, tree);
    if (depth === 0) { tips.push([end, dir], [curve.getPointAt(0.6), dir]); return; }
    const n = depth === 3 ? 4 : depth === 2 ? 4 : 3, a0 = rnd() * 6.283;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * 6.283 + (rnd() - 0.5) * 0.9, out = depth === 3 ? 0.75 : 1.0, d = V(Math.cos(a) * out, 0.5 + rnd() * 0.45, Math.sin(a) * out).addScaledVector(dir, 0.5).normalize();
      limb(curve.getPointAt(Math.min(1, 0.62 + 0.4 * (i / (n - 1)))), d, len * (0.5 + rnd() * 0.22), r * 0.5, depth - 1);
    }
  };
  limb(V(0, -0.02, 0), V(0.1, 1, 0.04).normalize(), 0.42, 0.019, 3);
  // gum leaves: long, hanging, grey-green, a few new ones bronze, in sprays at
  // the ends of the twigs with daylight between them
  const lg = new THREE.PlaneGeometry(1, 1, 2, 5), LP = lg.attributes.position;
  for (let i = 0; i < LP.count; i++) { const y = LP.getY(i) + 0.5, w = Math.sin(Math.PI * Math.pow(y, 0.75)) * 0.5 + 0.02; LP.setXYZ(i, LP.getX(i) * 2 * w * 0.5 + 0.22 * y * y, -y, 0.12 * Math.sin(y * 3.1) - Math.abs(LP.getX(i)) * 0.25); }
  lg.computeVertexNormals();
  const uW = { uT: { value: 0 }, uWind: { value: 0.3 } };
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide });
  leafMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uW);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT, uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
      float ph = instanceMatrix[3].x * 17.0 + instanceMatrix[3].z * 23.0 + instanceMatrix[3].y * 9.0;
      transformed.z += position.y * position.y * uWind * (0.7 * sin(uT * 3.1 + ph) + 0.5 * sin(uT * 6.7 + ph * 1.7)); transformed.x += position.y * position.y * uWind * 0.6 * sin(uT * 2.3 + ph * 0.6);`);
    // thin enough for the sun to come through: lit from behind, they glow yellow-green
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `
      #if NUM_DIR_LIGHTS > 0
        outgoingLight += diffuseColor.rgb * vec3(1.15, 1.25, 0.5) * directionalLights[0].color * clamp(-dot(normal, directionalLights[0].direction), 0.0, 1.0) * 0.16;
      #endif
      #include <opaque_fragment>`);
  };
  leafMat.customProgramCacheKey = () => "ef-leaf";
  const NL = 3400, leaves = new THREE.InstancedMesh(lg, leafMat, NL), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), s = V();
  const greens = [0x6f8258, 0x7f9166, 0x5d7147, 0x8c9b72, 0x758658, 0x97875a];
  for (let i = 0; i < NL; i++) {
    const [p, d] = tips[i % tips.length], r = 0.05 * Math.sqrt(rnd()), a = rnd() * 6.283, along = (rnd() - 0.6) * 0.09;
    e.set((rnd() - 0.5) * 1.5, rnd() * 6.283, (rnd() - 0.5) * 1.5); q.setFromEuler(e); const l = 0.026 + rnd() * 0.026; s.set(l * 0.34, l, l * 0.6);
    leaves.setMatrixAt(i, m4.compose(V(p.x + r * Math.cos(a) + d.x * along, p.y + (rnd() - 0.3) * 0.05 + d.y * along, p.z + r * Math.sin(a) + d.z * along), q, s)); leaves.setColorAt(i, c.setHex(greens[(rnd() * greens.length) | 0]).multiplyScalar(0.75 + rnd() * 0.5));
  }
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false; tree.add(leaves);
  // what it has dropped, in the grass under it
  K.litter(scene, 130, () => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.46, x = -0.62 + d * Math.cos(a), z = -0.5 + d * Math.sin(a); return z > -0.02 || Math.hypot(x, z) > R - 0.04 || Math.hypot(x - 0.42, z) < 0.6 ? null : [x, G + 0.018 + rnd() * 0.02, z]; });
  // roots, where the cut went through them
  const root = K.tri("ef-brick", 7, { relief: 1.6, color: 0x6e5237, macro: 0.5 });
  for (const [x, l, r, dip] of [[-0.7, -0.2, 0.0042, 0.1], [-0.56, 0.2, 0.0046, 0.13], [-0.62, 0.05, 0.0034, 0.18], [-0.46, 0.22, 0.0028, 0.05]]) {
    const j = () => (rnd() - 0.5) * 0.03;
    K.tube([[x, G - 0.05, -0.05], [x + l * 0.12, G - 0.09 - dip * 0.15, 0.001], [x + l * 0.35 + j(), G - 0.1 - dip * 0.4 + j(), 0.002], [x + l * 0.62 + j(), G - 0.12 - dip * 0.68 + j(), 0.001], [x + l * 0.85 + j(), G - 0.12 - dip * 0.9, -0.001], [x + l, G - 0.14 - dip, -0.02]], r, root, scene);
  }
  // a few rocks in the grass
  K.stones(scene, 5, (i) => [[-1.0, G + 0.01, -0.25, 0.06], [-0.94, G, -0.36, 0.04], [0.98, G + 0.01, -0.42, 0.055], [0.12, G, -1.08, 0.05], [0.2, G, -1.0, 0.035]][i], { tints: [0x9b917f, 0xa79d8b, 0x8b8478] });

  const rain = K.rain(scene, 420, () => { const a = rnd() * Math.PI, d = Math.sqrt(rnd()) * R; return [d * Math.cos(a), -d * Math.sin(a)]; }, { y0: G, h: 1.25 });

  // a storm every 20 s: dry weather, rain and a quick rise to a surcharge up
  // the manhole, a slower fall (the level is the water's depth above the invert)
  const LOOP = 20, base = 0.2, peak = 0.98, ss = THREE.MathUtils.smootherstep;
  const level = (u) => (u < 0.24 ? base : base + (peak - base) * (u < 0.5 ? ss(u, 0.24, 0.5) : 1 - ss(u, 0.62, 1)));
  let pair = "radar", rOn = 1, sOn = 0, t0 = null;
  const v = K.view(fig, stage, {
    scene, target: [-0.02, 0.52, -0.42], yaw: -0.42, pitch: 0.27, frame: 3.35, fov: 24,
    limits: { yaw: [-1.15, 0.9], pitch: [0.06, 0.75], zoom: [1, 2.4] },
    update: (dt, t) => {
      t0 ??= t; const u = ((t - t0) % LOOP) / LOOP, wet = ss(u, 0.14, 0.26) * (1 - ss(u, 0.56, 0.72));
      S.setLevel(level(u));
      rain.userData.set(wet, t);
      // the light goes with the rain, and comes back
      lit.sun.intensity = 3.9 - 1.8 * wet; lit.hemi.intensity = 1.0 + 0.3 * wet;
      uW.uT.value = t; uW.uWind.value = 0.28 + 0.5 * wet; S.parts.grass.userData.u.uWind.value = 0.3 + 0.5 * wet;
      S.clock.uFlow.value = 0.6;
      // the sensor's own rule: radar while the faces are clear, a little
      // hysteresis so it doesn't flicker at the boundary
      const yw = S.surfaceY(), face = S.Ri - 0.06;
      if (pair === "radar" && yw > face) pair = "us";
      else if (pair === "us" && yw < face - 0.02) pair = "radar";
      const k = 1 - Math.exp(-dt * 4);
      rOn += ((pair === "radar" ? 1 : 0) - rOn) * k;
      sOn += ((pair === "us" ? 1 : 0) - sOn) * k;
      S.show(rOn, sOn);
      S.update(t);
      if (fig.dataset.pair !== pair) fig.dataset.pair = pair;
    },
  });
  await K.reveal(fig, [v]);
}
