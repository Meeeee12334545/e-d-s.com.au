// "Unmatched accuracy, from the surface down." The 600 mm sewer cut along its
// length and across its end, so velocity and area read at once: the 24 GHz
// radar's footprint on the moving surface; arrows through the depth, fastest a
// little below the surface and nothing at the bed, with the mean; the depth
// from the 120 GHz radar down to the bed; and, on the end, the wetted area
// shaded by velocity. The depth control raises and lowers the water, and the
// tiles under the stage work v̄ × A = Q for it (illustrative values).

export default async function accuracy(K, fig) {
  const { THREE, V } = K;
  const words = JSON.parse(fig.dataset.tags || "{}");
  const stage = fig.querySelector(".ef3d-stage");
  const range = fig.querySelector(".ef3d-range input"), rangeOut = fig.querySelector(".ef3d-range output");
  const outs = Object.fromEntries([...fig.querySelectorAll(".ef3d-sum output")].map((o) => [o.dataset.k, o]));

  const L = 1.1, Ri = 0.3, Ro = 0.36, D = 0.56;
  const scene = new THREE.Scene();
  // no manhole here: the cable runs along the crown and out of the far end
  const S = K.sewer({ shaft: false, L, D, G: 0.9, sx: L + 0.525, sensorX: 0.36, joint: -0.42, level: 0.22, logger: false, dry: -0.2 });
  scene.add(S.group);
  // the kit's lane lines are laid for a longer block: keep only those on this one
  S.group.children.filter((m) => m.material === K.M.paint && Math.abs(m.position.x) + 0.3 > L).forEach((m) => S.group.remove(m));
  // a slim core round the pipe, so its end is mostly pipe and water: the
  // kit's deepest slab of soil (its first piece) comes off, the block ends at
  // the bedding
  S.group.remove(S.group.children[0]);
  const bottom = S.base;
  S.show(1, 0);
  const lit = K.light(scene, { at: [3.2, 4.6, 4.4], span: 1.8, target: [0, 0, -0.4], key: 2.9 });
  lit.hemi.intensity = 1.25;   // light and fresh: daylight on a section model
  K.floorShadow(scene, 2.2, D, bottom, 0, -D / 2);

  /* the end of the block: the pipe wall cut across, and the wetted area */
  const end = new THREE.Group(); end.position.x = L; scene.add(end);
  const ringG = new THREE.RingGeometry(Ri, Ro, 96, 1, -Math.PI / 2, Math.PI); ringG.rotateY(Math.PI / 2);
  K.mesh(ringG, K.M.cut, end).position.x = 0.0008;
  const ramp = ["#1f5f57", "#36877b", "#62ad9e", "#9fd6c8", "#e2f6f0"].map((c) => new THREE.Color(c));
  const areaMat = new THREE.ShaderMaterial({
    uniforms: { uLevel: { value: 0 }, uRi: { value: Ri }, uTime: { value: 0 }, uRamp: { value: ramp } },
    vertexShader: "varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uLevel, uRi, uTime; uniform vec3 uRamp[5]; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      vec3 rampAt(float v){ float k = clamp(v, 0.0, 1.0) * 4.0; int i = int(min(floor(k), 3.0)); float f = k - float(i);
        vec3 a = uRamp[0], b = uRamp[1]; if (i == 1) { a = uRamp[1]; b = uRamp[2]; } else if (i == 2) { a = uRamp[2]; b = uRamp[3]; } else if (i == 3) { a = uRamp[3]; b = uRamp[4]; } return mix(a, b, f); }
      void main(){
        float y = vP.y, u = -vP.z, h = uLevel + uRi, ds = uLevel - y;
        if (ds < 0.0) discard;
        float dw = uRi - length(vec2(u, y));
        // isovels: slow at the wall and bed, fastest on the centre line a little below the surface
        float v = pow(clamp(dw / (0.75 * h), 0.0, 1.0), 0.38) * (1.0 - 0.16 * exp(-ds / (0.1 * h)));
        v += 0.035 * (noise(vec2(u * 18.0 + uTime * 0.25, y * 18.0)) - 0.5);
        vec3 c = rampAt(v * 0.98);
        // contours, as an engineer draws isovels
        float iso = v * 7.0, w = fwidth(iso);
        c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, w * 1.4, abs(fract(iso - 0.5) - 0.5))) * 0.22);
        c = mix(c, vec3(0.85, 0.95, 0.92), exp(-ds / 0.003) * 0.6);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  areaMat.extensions = { derivatives: true };
  const area = new THREE.Mesh(new THREE.BufferGeometry(), areaMat); area.position.x = 0.0014; area.renderOrder = 2; end.add(area);
  const areaShape = (yw) => {
    const top = Math.min(yw, Ri - 0.001), a1 = Math.asin(top / Ri), s = new THREE.Shape();
    s.moveTo(0, -Ri);
    for (let i = 1; i <= 64; i++) { const a = -Math.PI / 2 + ((a1 + Math.PI / 2) * i) / 64; s.lineTo(Ri * Math.cos(a), Ri * Math.sin(a)); }
    s.lineTo(0, top);
    const g = new THREE.ShapeGeometry(s, 1); g.rotateY(Math.PI / 2);   // (back, y) to the end face: z = -back, facing +x
    return g;
  };

  /* the velocity through the depth, on the cut along the pipe */
  const xs = 0.5, maxLen = 0.42, ROWS = 14;
  const prof = (z) => Math.pow(z, 0.17) - 0.9 * Math.max(0, z - 0.82) ** 2;
  let fmax = 0, fsum = 0; for (let i = 0; i <= 200; i++) { const f = prof(i / 200); fmax = Math.max(fmax, f); fsum += f; }
  const meanK = fsum / 201 / fmax;
  const ink = new THREE.MeshBasicMaterial({ color: 0xf3fbf8, toneMapped: false, transparent: true, opacity: 0.95 });
  const green = new THREE.MeshBasicMaterial({ color: K.COLOURS.radar, toneMapped: false });
  const mint = new THREE.MeshBasicMaterial({ color: 0xb4ffd3, toneMapped: false });
  const shaftG = new THREE.CylinderGeometry(0.0034, 0.0034, 1, 8); shaftG.rotateZ(-Math.PI / 2); shaftG.translate(0.5, 0, 0);
  const headG = new THREE.ConeGeometry(0.011, 0.03, 14); headG.rotateZ(-Math.PI / 2);
  const prof3 = new THREE.Group(); prof3.position.z = 0.006; scene.add(prof3);
  const rows = Array.from({ length: ROWS }, () => { const s = new THREE.Mesh(shaftG, ink), hd = new THREE.Mesh(headG, ink); prof3.add(s, hd); return { s, hd, len: 0, v: 0, y: 0 }; });
  const baseG = new THREE.CylinderGeometry(0.003, 0.003, 1, 8); baseG.translate(0, 0.5, 0);
  const baseRod = new THREE.Mesh(baseG, ink); baseRod.position.x = xs; prof3.add(baseRod);
  const dashes = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(baseG, mint); prof3.add(m); return m; });
  // tracers riding each arrow at the speed of its water
  const dotG = new THREE.SphereGeometry(0.0062, 10, 6);
  const dots = new THREE.InstancedMesh(dotG, mint, ROWS * 2); dots.frustumCulled = false; prof3.add(dots);
  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = V();

  /* the depth, from the 120 GHz radar's axis down to the bed */
  const dim = new THREE.Group(); dim.position.z = 0.03; scene.add(dim);
  const dimRod = new THREE.Mesh(baseG, green); dim.add(dimRod);
  const tipG = new THREE.ConeGeometry(0.012, 0.032, 16);
  const tipUp = new THREE.Mesh(tipG, green), tipDn = new THREE.Mesh(tipG, green); tipDn.rotation.x = Math.PI; dim.add(tipUp, tipDn);
  const tickG = new THREE.BoxGeometry(0.07, 0.003, 0.003);
  const tickA = new THREE.Mesh(tickG, green), tickB = new THREE.Mesh(tickG, green); dim.add(tickA, tickB);
  const domeW = V();

  /* the view and its labels */
  const v = K.view(fig, stage, {
    scene, target: [0.1, 0.06, -0.28], yaw: 0.82, pitch: 0.2, frame: 3.75, fov: 26,
    limits: { yaw: [-0.2, 1.25], pitch: [0.03, 0.62], zoom: [1, 2.6] },
    update: (dt, t) => tick(dt, t),
  });
  // on a phone the stage is squarer and smaller: come in closer to the water,
  // and keep only the tags that carry the sum
  const narrow = () => stage.clientWidth < 620;
  const fit = () => { const f = narrow() ? 2.55 : 3.75, tg = narrow() ? [0.2, -0.04, -0.2] : [0.1, 0.06, -0.28]; v.frame = f; v.target.set(...tg); v.home({ frame: f, target: tg }); };
  const wide = () => !narrow();
  const footAt = V(), aimP = V(), aimD = V();
  const footprint = () => {
    S.sensor.group.updateMatrixWorld();
    aimP.copy(K.SENSOR_AIM.vel.at); S.sensor.group.localToWorld(aimP);
    aimD.copy(K.SENSOR_AIM.vel.dir).transformDirection(S.sensor.group.matrixWorld);
    return footAt.copy(aimP).addScaledVector(aimD, (S.surfaceY() - aimP.y) / aimD.y);
  };
  const tags = {};
  tags.surface = v.label(words.surface || "Surface velocity", footprint, { offset: [-18, -58] }); tags.surface.el.classList.add("r");
  tags.profile = v.label(words.profile || "Velocity through the depth", () => V(xs, S.surfaceY(), 0.006), { offset: [-4, -20], when: wide });
  tags.mean = v.label(words.mean || "Mean velocity", () => V(xs + maxLen * meanK * (rows.scale || 1), -Ri, 0.006), { offset: [-8, 16] }); tags.mean.el.classList.add("r");
  tags.depth = v.label(Object.assign(document.createElement("span"), { className: "ef3d-tag" }), () => V(domeW.x, (S.surfaceY() - Ri) / 2, 0.03), { offset: [-12, 0] }); tags.depth.el.classList.add("r");
  tags.area = v.label(words.area || "Wetted area", () => V(L, -Ri + (S.surfaceY() + Ri) * 0.42, -0.17)); tags.area.el.classList.add("c");
  tags.flow = v.label(words.flow ? `${words.flow} →` : "Flow →", () => V(-0.92, -Ri + (S.surfaceY() + Ri) * 0.3, 0), { when: () => wide() && !overlaps(tags.flow.el, tags.surface.el) }); tags.flow.el.classList.add("c");
  const overlaps = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.left < q.right + 6 && q.left < p.right + 6 && p.top < q.bottom + 4 && q.top < p.bottom + 4; };
  const depthWord = document.createElement("span"), depthVal = document.createElement("b");
  tags.depth.el.append(depthWord, " ", depthVal);
  // a phone gets the short words, so the tags stay on the stage
  const say = () => {
    const n = narrow(), short = words.short || {};
    tags.surface.el.textContent = (n && short.surface) || words.surface || "Surface velocity";
    depthWord.textContent = (n && short.depth) || words.depth || "Depth";
  };
  const resized = () => { fit(); say(); };
  resized(); addEventListener("resize", resized);

  /* the water's depth, eased towards the control */
  let h = 0.22, hT = 0.22, built = -1;
  const vOf = (d) => 0.3 + Math.pow(d / 0.6, 0.67);   // an illustrative site, as in the changeover demo
  const aOf = (d) => { const r = 0.3; if (d >= 0.6) return Math.PI * r * r; const th = 2 * Math.acos((r - d) / r); return (r * r * (th - Math.sin(th))) / 2; };
  const fmt = (n, dp) => n.toFixed(dp);
  const report = () => {
    const vm = vOf(h), a = aOf(h);
    const set = (k, txt) => { if (outs[k]) outs[k].textContent = `${txt} ${outs[k].dataset.unit}`; };
    set("v", fmt(vm, 2)); set("a", fmt(a, 3)); set("q", Math.round(vm * a * 1000));
    depthVal.textContent = `${fmt(h, 2)} m`;
  };
  const build = () => {
    built = h;
    S.setLevel(h);
    const yw = S.surfaceY(), inv = -Ri, depth = yw - inv;
    area.geometry.dispose(); area.geometry = areaShape(yw); areaMat.uniforms.uLevel.value = yw;
    // the rows: evenly through the depth, longer with the water's speed (scaled a little with depth too)
    const scale = 0.72 + 0.28 * Math.min(1, depth / 0.4); rows.scale = scale;
    const n = Math.max(4, Math.min(ROWS, Math.round(depth / 0.026)));
    rows.forEach((r, i) => {
      const on = i < n;
      r.s.visible = r.hd.visible = on;
      if (!on) return;
      const z = (i + 0.5) / n, y = inv + z * depth;
      r.v = prof(z) / fmax; r.len = Math.max(0.035, maxLen * scale * r.v); r.y = y;
      r.s.position.set(xs, y, 0); r.s.scale.set(r.len - 0.03, 1, 1);
      r.hd.position.set(xs + r.len - 0.015, y, 0);
    });
    rows.n = n;
    baseRod.position.y = inv; baseRod.scale.y = depth;
    const mx = xs + maxLen * scale * meanK;
    dashes.forEach((m, i) => { const seg = depth / dashes.length; m.position.set(mx, inv + i * seg + seg * 0.2, 0); m.scale.y = seg * 0.55; });
    // the depth dimension, under the depth radar
    S.sensor.group.updateMatrixWorld(); domeW.copy(K.SENSOR_AIM.dep.at); S.sensor.group.localToWorld(domeW);
    dimRod.position.set(domeW.x, inv + 0.03, 0); dimRod.scale.y = Math.max(0.001, depth - 0.06);
    tipUp.position.set(domeW.x, yw - 0.016, 0); tipDn.position.set(domeW.x, inv + 0.016, 0);
    tickA.position.set(domeW.x, yw, 0); tickB.position.set(domeW.x, inv, 0);
    report();
  };
  const tick = (dt, t) => {
    h += (hT - h) * (1 - Math.exp(-dt * 5));
    if (Math.abs(hT - h) < 0.0005) h = hT;
    if (Math.abs(h - built) > 0.0004) build();
    S.update(t);
    areaMat.uniforms.uTime.value = t;
    // tracers: two to a row, each crossing its arrow in a time set by its speed
    for (let i = 0; i < ROWS; i++) for (let k = 0; k < 2; k++) {
      const r = rows[i], on = i < (rows.n || 0);
      const f = (t * (0.25 + 0.9 * r.v) * 0.55 + k * 0.5 + i * 0.137) % 1;
      const s = on ? Math.sin(Math.PI * f) : 0;
      mtx.compose(sc.set(xs + f * (r.len - 0.02), r.y, 0.002), q0, V(s, s, s));
      dots.setMatrixAt(i * 2 + k, mtx);
    }
    dots.instanceMatrix.needsUpdate = true;
  };

  range.addEventListener("input", () => {
    hT = parseFloat(range.value);
    rangeOut.textContent = `${hT.toFixed(2)} m`;
    range.style.setProperty("--p", `${((hT - range.min) / (range.max - range.min)) * 100}%`);
    range.setAttribute("aria-valuetext", `${hT.toFixed(2)} metres`);
    K.start();
  });
  build();
  await K.reveal(fig, [v]);
}
