// "Above the surface by radar. Below it by ultrasonic and pressure." Two
// photographs from inside the same sewer. In normal flow the camera is just
// over the water, upstream of E-Flow 3 and looking down the pipe at it, with
// the radar pair reading the surface between them and daylight in the manhole
// beyond. In a surcharge it has gone under with the sensor: green-brown water
// to the crown, fines drifting past, the ultrasonic pair reaching out through
// it towards the camera and the pressure port reading the head above.

export default async function modes(K, fig) {
  const { THREE, V, rnd } = K;
  const words = JSON.parse(fig.dataset.tags || "{}");
  const stages = [...fig.querySelectorAll(".ef3d-stage")];
  const pin = (v, n, pair, at, offset) => { const el = document.createElement("span"); el.className = `ef3d-pin ${pair}`; el.textContent = n; v.label(el, at, { offset }); };
  const along = (S, k, f) => { const p = V(), d = V(); return () => { S.sensor.group.updateMatrixWorld(); p.copy(K.SENSOR_AIM[k].at); S.sensor.group.localToWorld(p); d.copy(K.SENSOR_AIM[k].dir).transformDirection(S.sensor.group.matrixWorld); return p.addScaledVector(d, f()); }; };
  const spot = (scene, colour, power, from, to, angle, o = {}) => {
    const l = new THREE.SpotLight(colour, power, o.far ?? 9, angle, o.soft ?? 0.7, o.decay ?? 1.5); l.position.set(...from); l.target.position.set(...to);
    if (o.shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = 0.15; l.shadow.camera.far = 6; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.005; l.shadow.radius = 4; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }
    scene.add(l, l.target); return l;
  };
  const cableOut = (S) => K.tube([S.gland, V(S.gland.x + 0.05, S.gland.y + 0.008, -0.02), V(S.gland.x + 0.1, S.Ri - 0.016, -0.05), V(S.sx - S.Rs - 0.02, S.Ri - 0.013, -0.07), V(S.sx - S.Rs + 0.03, S.Ri + 0.03, -0.09), V(S.sx - S.Rs + 0.03, S.Ri + 0.4, -0.12)], 0.0055, K.M.cable, S.group);

  /* above the water */
  const above = (stage) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0a08);
    const S = K.bore({ sx: 1.15, sensorX: 0, x0: -2.2, x1: 4.2, level: 0.2, joints: [-0.95, 0.36, 2.6], damp: 0.7, irons: 0.9, measuring: { gain: 0.75 } });
    scene.add(S.group); S.show(1, 0); cableOut(S);
    scene.environment = K.env; scene.environmentIntensity = 0.2;
    scene.add(new THREE.HemisphereLight(0xe6e9e2, 0x605c50, 1.25));
    spot(scene, 0xf1f7ff, 34, [1.35, 3.2, 0.1], [1.0, -0.3, 0], 0.5, { shadow: true });                 // the sky down the manhole
    spot(scene, 0xfff7ec, 7.6, [-1.0, 0.1, 0.12], [0.6, 0.06, -0.02], 0.62, { shadow: true, soft: 0.9 });   // the camera's lamp
    const v = K.view(fig, stage, {
      scene, target: [-0.04, 0.035, 0.0], yaw: -1.34, pitch: 0.04, frame: 0.94, fov: 54,
      limits: { yaw: [-1.72, -1.12], pitch: [-0.06, 0.14], zoom: [1, 1.8] }, look: { aoRadius: 0.09, ao: 1.1, vignette: 0.42, grain: 0.035, dof: 0.010, focus: V(-0.1, S.Ri - 0.1, 0) },
      update: (dt, t) => S.update(t),
    });
    S.water(v, 0.4);
    const yw = () => S.surfaceY(), sc = K.SENSOR_SCALE, sy = S.sensor.group.position.y;
    pin(v, 1, "radar", along(S, "vel", () => ((yw() - (sy - 2 * sc)) / -0.762) * (stage.clientWidth < 520 ? 0.86 : 0.5)), [-2, 0]);
    pin(v, 2, "radar", along(S, "dep", () => (sy - 2 * sc - yw()) * 0.62), [4, 0]);
    const at = V(); v.label(words.surface || "Surface velocity", () => at.set(S.sensorX - 0.29, yw(), 0.03), { offset: [34, 0] });
    v.label(words.flow ? `${words.flow} →` : "Flow →", () => at.set(-0.18, yw(), -0.2), { offset: [0, 18] }).el.classList.add("c");
    return v;
  };

  /* below it */
  const below = (stage) => {
    const scene = new THREE.Scene(), water = new THREE.Color(0x4b5440);
    scene.background = water.clone().multiplyScalar(0.55); scene.fog = new THREE.FogExp2(scene.background.getHex(), 0.95);
    const S = K.bore({ full: true, sx: 1.0, sensorX: 0, x0: -2.2, x1: 3.4, level: 0.6, joints: [-0.62, 0.3], damp: 0, dark: 0x1b2018, measuring: { sonicLen: 0.62, gain: 0.62 } });
    scene.add(S.group); S.show(0, 1); cableOut(S);
    scene.environment = K.env; scene.environmentIntensity = 0.22;
    scene.add(new THREE.HemisphereLight(0xc8d6b8, 0x59563c, 0.95));
    spot(scene, 0xdff0cf, 55, [1.15, 3.0, 0.0], [0.95, -0.3, 0], 0.5);
    const lamp = spot(scene, 0xe8f2d8, 5.4, [-0.95, -0.12, -0.1], [0.3, 0.16, 0.0], 0.66, { shadow: true, soft: 0.95 });

    // daylight falling through the water in the manhole: slanted sheets, wavering
    const rayMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: S.clock.uT },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uT; varying vec2 vUv; float h(float n){ return fract(sin(n * 91.7) * 4371.3); } float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
        void main(){ float a = 0.35 + 0.65 * n(vUv.x * 5.0 + uT * 0.16) * (0.6 + 0.4 * n(vUv.x * 12.0 - uT * 0.22 + 9.0)); a *= smoothstep(0.0, 0.75, vUv.y) * pow(sin(3.1416 * vUv.x), 2.0); gl_FragColor = vec4(vec3(0.56, 0.66, 0.42) * a * 0.2, 0.0); }` });
    for (const [x, r] of [[0.62, 0.1], [0.86, -0.06], [1.1, 0.04]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), rayMat); m.rotation.set(0, Math.PI / 2, 0); m.rotateZ(r + 0.12); m.position.set(x, 0.16, 0); m.renderOrder = 4; scene.add(m); }

    // what the flow carries past: fines, fibres, and bubbles held at the crown
    const N = 420, pg = new THREE.PlaneGeometry(1, 1), seeds = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const a = rnd() * 6.283, q = 0.28 * Math.sqrt(rnd()); seeds.set([rnd(), q * Math.cos(a), q * Math.sin(a), rnd()], i * 4); }
    const fines = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: S.clock.uT },
      vertexShader: `attribute vec4 seed; uniform float uT; varying vec2 vUv; varying float vA, vK; void main(){ vUv = uv * 2.0 - 1.0; float sp = 0.30 * (1.0 - 5.0 * dot(seed.yz, seed.yz));
        vec3 p = vec3(-1.3 + fract(seed.x + uT * sp / 2.6) * 2.6, seed.y + 0.006 * sin(uT * 0.9 + seed.w * 40.0), seed.z + 0.006 * cos(uT * 0.7 + seed.w * 31.0));
        vec4 mv = viewMatrix * vec4(p, 1.0); float dist = -mv.z; float s = mix(0.0011, 0.0042, seed.w * seed.w * seed.w); vK = seed.w; float soft = smoothstep(0.22, 0.05, dist) ; s *= 1.0 + 2.5 * soft;
        float an = seed.w * 60.0 + uT * 0.4; mat2 R = mat2(cos(an), sin(an), -sin(an), cos(an)); mv.xy += R * (position.xy * vec2(s * (1.0 + 2.5 * step(0.8, fract(seed.w * 7.0))), s)) * 2.0; vA = exp(-dist * 1.1) * (1.0 - 0.75 * soft) * smoothstep(0.03, 0.1, dist); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: "varying vec2 vUv; varying float vA, vK; void main(){ float r = length(vUv), a = smoothstep(1.0, 0.25, r) * vA; gl_FragColor = vec4(mix(vec3(0.36, 0.34, 0.22), vec3(0.72, 0.74, 0.56), fract(vK * 13.0)), a * 0.8); }" }), N);
    pg.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4)); fines.frustumCulled = false; fines.renderOrder = 6; scene.add(fines);
    const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshPhysicalMaterial({ color: 0xdfe8d2, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.35, envMap: K.env, envMapIntensity: 1.5, clearcoat: 1 }), 70), m4 = new THREE.Matrix4();
    for (let i = 0; i < 70; i++) { const a = (rnd() - 0.5) * 0.7, r = 0.0018 + rnd() ** 3 * 0.006, x = -0.75 + rnd() * 1.3; if (Math.abs(x) < 0.17 && Math.abs(a) < 0.3) continue; m4.makeScale(r, r * 0.7, r).setPosition(x, (S.Ri - r * 0.6) * Math.cos(a), (S.Ri - r * 0.6) * Math.sin(a)); bub.setMatrixAt(i, m4); }
    bub.frustumCulled = false; scene.add(bub);

    const v = K.view(fig, stage, {
      scene, target: [-0.02, 0.12, 0.0], yaw: -1.86, pitch: -0.2, frame: 0.74, fov: 52,
      limits: { yaw: [-2.1, -1.36], pitch: [-0.34, 0.06], zoom: [1, 1.8] }, look: { aoRadius: 0.08, ao: 0.8, glow: 0.8, glowCut: 0.7, vignette: 0.45, grain: 0.03, dof: 0.010, focus: V(-0.08, S.Ri - 0.1, 0) },
      update: (dt, t) => { S.update(t); lamp.intensity = 5.4 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.6); },
    });
    pin(v, 3, "us", along(S, "us", () => 0.3));
    pin(v, 4, "us", along(S, "pr", () => 0.0), [0, 16]);
    const p = V(), off = v.label(document.createElement("span"), () => S.sensor.group.localToWorld(p.set(-1.6, -1.0, 0)), { offset: [18, -26] });
    off.el.className = "ef3d-tag"; off.el.innerHTML = `<i class="off"></i>${words.standby || "Radar standing by"}`;
    v.label(words.head || "Pressure head", along(S, "pr", () => 0.0), { offset: [-18, 18] }).el.classList.add("r");
    v.label(words.flow ? `${words.flow} →` : "Flow →", V(-0.2, -0.16, -0.05)).el.classList.add("c");
    return v;
  };

  const views = [above(stages[0]), below(stages[1])];
  await K.reveal(fig, views);
}
