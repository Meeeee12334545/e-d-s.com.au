// "Less maintenance than any other open channel flow meter." The same sewer
// twice, cut away: on the left a conventional sensor strapped to the invert,
// on the right E-Flow 3 at the obvert. The same solids pass both: strands of
// rag rippling in the current, lumps of grease riding the surface, grit
// rolling along the bed. Over the invert sensor they pass over it; under
// E-Flow 3 they pass beneath, with nothing in the water to foul. Nothing is
// drawn building up on the invert sensor (the drawing this replaces was
// softened that way on 30 Nov 2026 at the user's request: EDS also makes an
// invert sensor). "After rain" raises the water and the load it carries.
// Turning either view turns both.

export default async function upkeep(K, fig) {
  const { THREE, V } = K;
  const words = JSON.parse(fig.dataset.tags || "{}");
  const L = 1.05, SX = 0.18;                      // half-length of the block; where both sensors sit
  const LEVEL = [0.24, 0.35];                      // water depth, everyday and after rain
  const LOAD = [[6, 8, 26], [11, 15, 44]];         // rags, grease lumps, grit carried in each
  const SPEED = [1, 1.35];
  const T = { value: 0 };

  /* the solids, shared by both views */
  const rnd = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  // rag: a long strip of wet cloth that ripples along its length in the current
  const ragGeo = new THREE.PlaneGeometry(0.3, 0.05, 48, 3); ragGeo.rotateX(-Math.PI / 2);
  // wet, stained, frayed: a torn strip with ragged edges, fibres along it and grime
  const ragTex = (() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 64; const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, 512, 64);
    x.beginPath(); x.moveTo(0, 30);
    for (let i = 0; i <= 512; i += 8) x.lineTo(i, 10 + 8 * rnd() + 6 * Math.sin(i / 37));
    for (let i = 512; i >= 0; i -= 8) x.lineTo(i, 54 - 8 * rnd() - 5 * Math.sin(i / 29 + 1));
    x.closePath(); x.fillStyle = "#fff"; x.fill();
    const a = c; const m = document.createElement("canvas"); m.width = 512; m.height = 64; const y = m.getContext("2d");
    y.fillStyle = "#cfc8b6"; y.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 900; i++) { const g = 140 + rnd() * 90 | 0; y.strokeStyle = `rgba(${g},${g - 8},${g - 26},${0.2 + rnd() * 0.3})`; y.lineWidth = 0.6 + rnd(); const sx = rnd() * 512, sy = rnd() * 64; y.beginPath(); y.moveTo(sx, sy); y.lineTo(sx + 8 + rnd() * 30, sy + (rnd() - 0.5) * 3); y.stroke(); }
    for (let i = 0; i < 14; i++) { const gr = y.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, "rgba(96,82,54,.45)"); gr.addColorStop(1, "rgba(96,82,54,0)"); y.save(); y.translate(rnd() * 512, rnd() * 64); y.scale(20 + rnd() * 50, 8 + rnd() * 14); y.fillStyle = gr; y.beginPath(); y.arc(0, 0, 1, 0, 7); y.fill(); y.restore(); }
    const map = new THREE.CanvasTexture(m); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return { map, alpha: new THREE.CanvasTexture(a) };
  })();
  const ragMat = new THREE.MeshStandardMaterial({ map: ragTex.map, alphaMap: ragTex.alpha, alphaTest: 0.5, roughness: 0.78, side: THREE.DoubleSide });
  ragMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = T;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
      float ph = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 23.0 + instanceMatrix[3].y * 11.0;
      float k = 0.35 + 6.0 * abs(position.x);
      transformed.y += sin(position.x * 30.0 - uT * 6.0 + ph) * 0.009 * k + sin(position.z * 60.0 + ph) * 0.003;
      transformed.z += sin(position.x * 21.0 - uT * 4.1 + ph * 1.7) * 0.005 * k + position.z * 0.25 * sin(position.x * 40.0 + ph);`);
  };
  ragMat.customProgramCacheKey = () => "ef3d-rag";
  // grease: soft lumps, a little waxy, cut from a jittered ball
  const lumpGeo = new THREE.IcosahedronGeometry(1, 3);
  { const P = lumpGeo.attributes.position, p = V(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const n = 0.78 + 0.14 * Math.sin(p.x * 4.1 + 1.3) * Math.cos(p.y * 3.7) + 0.1 * Math.sin(p.z * 6.3 + p.x * 2.1); P.setXYZ(i, p.x * n, p.y * n * 0.62, p.z * n); } lumpGeo.computeVertexNormals(); }
  const greaseMat = new THREE.MeshPhysicalMaterial({ color: 0xd9cea6, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3, sheen: 0.3, sheenColor: 0xfff3d0 });
  // grit: small angular stones
  const gritGeo = new THREE.DodecahedronGeometry(1, 0);
  const gritMat = new THREE.MeshStandardMaterial({ color: 0x6a6052, roughness: 0.95 });
  // silt on the bed: low smears of fine mud
  const siltMat = new THREE.MeshStandardMaterial({ color: 0x5d5444, roughness: 1, transparent: true, opacity: 0.85 });

  // One set of solids, each with its own lane and lag; every view carries them the same way
  const solids = { rag: [], grease: [], grit: [] };
  for (let i = 0; i < LOAD[1][0]; i++) solids.rag.push({ x: -L + 2 * L * rnd(), lane: rnd(), depth: [0.08, 0.93, 0.97, 0.88, 0.1, 0.95, 0.9, 0.5, 0.96, 0.06, 0.92][i], yaw: (rnd() - 0.5) * 0.7, len: 1 + rnd() * 0.6, tint: 0.78 + rnd() * 0.2 });
  for (let i = 0; i < LOAD[1][1]; i++) solids.grease.push({ x: -L + 2 * L * rnd(), lane: rnd(), r: 0.018 + rnd() * 0.026, spin: rnd() * 6.28, bob: rnd() * 6.28 });
  for (let i = 0; i < LOAD[1][2]; i++) solids.grit.push({ x: -L + 2 * L * rnd(), lane: rnd(), r: 0.004 + rnd() * 0.007, roll: rnd() * 6.28, lag: 0.4 + rnd() * 0.6 });

  /* a conventional area-velocity sensor, unbranded: a low streamlined body on
     a stainless band round the invert, its cable up the wall and along the crown */
  const avSensor = (S) => {
    const g = new THREE.Group(), Ri = S.Ri;
    const sh = new THREE.Shape();
    sh.moveTo(-0.09, 0); sh.quadraticCurveTo(-0.074, 0.03, -0.032, 0.031); sh.lineTo(0.055, 0.032);
    sh.quadraticCurveTo(0.083, 0.031, 0.084, 0.012); sh.lineTo(0.084, 0); sh.lineTo(-0.09, 0);
    const body = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 5, curveSegments: 24 });
    body.translate(0, 0, -0.02);
    const poly = new THREE.MeshPhysicalMaterial({ color: 0x353b3f, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 });
    K.mesh(body, poly, g).position.y = 0.002;
    // two dark windows on the sloping nose, facing the oncoming flow
    const n = V(-0.6, 0.8, 0).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x0d0f10, roughness: 0.15, clearcoat: 1 });
    for (const z of [-0.011, 0.011]) { const w = K.mesh(new THREE.CircleGeometry(0.0075, 32), glass, g); w.quaternion.copy(q); w.position.set(-0.062, 0.022, z).addScaledVector(n, 0.0062); }
    // the band, the back half of a ring hugging the pipe, with a lip at the front
    const bg = new THREE.CylinderGeometry(Ri - 0.003, Ri - 0.003, 0.026, 72, 1, true, Math.PI / 2, Math.PI + 0.25); bg.rotateZ(Math.PI / 2);
    const band = K.mesh(bg, new THREE.MeshStandardMaterial({ color: 0xc5cacd, metalness: 1, roughness: 0.32, side: THREE.DoubleSide }), null);
    band.position.set(0.03, Ri, 0);   // the ring's axis is the pipe's: lift it back to the pipe centre
    g.add(band);
    // the gland and the cable away downstream, up the band and along the crown
    const gland = K.mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.02, 20), K.M.blackPoly, g); gland.rotation.z = Math.PI / 2; gland.position.set(0.098, 0.012, 0);
    const r = Ri - 0.009, xb = 0.055, pts = [V(0.105, 0.012, 0), V(0.125, 0.008, -0.004), V(0.135, 0.006, -0.02)];
    for (let a = 0.25; a <= Math.PI + 0.001; a += 0.25) pts.push(V(0.14 + 0.012 * a, Ri - r * Math.cos(a), -r * Math.sin(a)));
    pts.push(V(0.24, Ri + r - 0.002, -0.015), V(L - SX - 0.004, Ri + r - 0.002, -0.02));
    K.tube(pts, 0.0045, K.M.cable, g);
    g.position.set(SX, -Ri + 0.004, 0);
    void xb;
    return g;
  };

  // E-Flow 3 off the copy used for the invert view: its sensor, saddle, plate, bolts and cable
  const removeObvert = (S) => {
    for (const o of [...S.group.children]) {
      const p = o.geometry?.parameters;
      const saddle = o.isMesh && o.geometry?.type === "CylinderGeometry" && p?.openEnded && p.radiusTop > 0.28;
      const mount = o.isMesh && Math.abs(o.position.x - S.sensorX) < 0.15 && o.position.y > 0.25;
      if (o === S.sensor.group || o === S.cable || saddle || mount) S.group.remove(o);
    }
  };

  const make = (stage, invert) => {
    const scene = new THREE.Scene();
    // no manhole here: the cable leaves through the end of the block (sx past it)
    const S = K.sewer({ shaft: false, L, sx: L + 0.6, G: 0.9, D: 0.95, joint: -0.62, sensorX: SX, level: LEVEL[0] });
    scene.add(S.group);
    // a little more see-through than the other scenes, so what the flow carries shows through the cut
    S.group.traverse((o) => { if (o.material?.uniforms?.uLevel && o.material.fragmentShader) { o.material.fragmentShader = o.material.fragmentShader.replace("gl_FragColor = vec4(c, 0.95);", "gl_FragColor = vec4(c, 0.8);"); o.material.needsUpdate = true; } });
    if (invert) { removeObvert(S); S.group.add(avSensor(S)); S.show(0, 0); } else S.show(1, 0);
    // silt in the bed, in both: thin smears in the low part of the pipe
    for (const [x, l] of [[-0.7, 0.34], [0.55, 0.28], [0.9, 0.18]]) {
      const m = K.mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), siltMat, S.group);
      m.scale.set(l / 2, 0.012, 0.075); m.position.set(x, -S.Ri + 0.002, -0.07); m.castShadow = false;
    }
    const lit = K.light(scene, { at: [-2.4, 4.6, 4], span: 1.9, target: [0, 0, -0.4], key: 2.9 });
    lit.hemi.intensity = 1.25; lit.fill.intensity = 0.85;   // bright daylight: the page is light, and so is the scene
    K.floorShadow(scene, 2 * L, 0.95, S.bottom, 0, -0.47);

    // the solids, instanced: transform only, each frame
    const add = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.group.add(m); return m; };
    const rags = add(ragGeo, ragMat, solids.rag.length), lumps = add(lumpGeo, greaseMat, solids.grease.length), grit = add(gritGeo, gritMat, solids.grit.length);
    const c = new THREE.Color();
    solids.rag.forEach((r, i) => rags.setColorAt(i, c.setRGB(0.95 * r.tint, 0.93 * r.tint, 0.88 * r.tint)));
    rags.instanceColor.needsUpdate = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s = V();
    const ends = (x) => Math.min(1, (x + L) / 0.12, (L - x) / 0.12);   // shrink in and out at the block's ends
    const bed = (z) => -Math.sqrt(Math.max(0, S.Ri * S.Ri - z * z));
    // how far over the invert sensor's back a solid near the bed has to rise
    const hump = (x) => (invert ? 0.04 * Math.max(0, 1 - Math.pow((x - SX + 0.005) / 0.1, 2)) : 0);
    let lastT = 0;
    const carry = (t, load, speed) => {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const yw = S.surfaceY(), w = Math.sqrt(Math.max(0, S.Ri * S.Ri - yw * yw));
      const vAt = (k) => 0.3 * speed * (0.45 + 0.55 * Math.pow(k, 0.3));   // slower near the bed
      rags.count = load[0]; lumps.count = load[1]; grit.count = load[2];
      solids.rag.slice(0, load[0]).forEach((r, i) => {
        r.x += vAt(r.depth) * dt; if (r.x > L) r.x -= 2 * L;
        const yaw = r.yaw + 0.2 * Math.sin(t * 0.7 + i), k = ends(r.x);
        // the strip turns as it goes: keep all of it behind the cut, or its
        // ends would poke out in front of the section and flash over it
        const reach = 0.15 * r.len * k * Math.abs(Math.sin(yaw)) + 0.026 * k + 0.008;
        const z = Math.min(-0.015 - r.lane * (w - 0.05), -reach);
        const lo = bed(z) + 0.012, y = lo + (yw + 0.001 - lo) * r.depth + (r.depth < 0.2 ? hump(r.x) : 0);
        e.set(0, yaw, 0.15 * Math.sin(t * 1.3 + i * 2)); q.setFromEuler(e);
        s.set(r.len * k, k, k);
        rags.setMatrixAt(i, m4.compose(p.set(r.x, y, z), q, s));
      });
      solids.grease.slice(0, load[1]).forEach((g, i) => {
        g.x += vAt(1) * dt; if (g.x > L) g.x -= 2 * L;
        const z = Math.min(-0.02 - g.lane * (w - 0.06), -(g.r * 1.4 + 0.006)), y = yw + g.r * 0.12 + 0.003 * Math.sin(t * 2 + g.bob);   // riding high: fat floats; wholly behind the cut
        e.set(0.1 * Math.sin(t + g.bob), g.spin + t * 0.25, 0); q.setFromEuler(e);
        const k = ends(g.x) * g.r; s.set(k * 1.25, k, k);
        lumps.setMatrixAt(i, m4.compose(p.set(g.x, y, z), q, s));
      });
      solids.grit.slice(0, load[2]).forEach((g, i) => {
        g.x += vAt(0) * 0.45 * g.lag * dt; if (g.x > L) g.x -= 2 * L;
        g.roll -= (vAt(0) * 0.45 * g.lag * dt) / g.r;
        const z = -(g.r + 0.006) - g.lane * 0.16;
        e.set(0, 0, g.roll); q.setFromEuler(e);
        const k = ends(g.x) * g.r;
        grit.setMatrixAt(i, m4.compose(p.set(g.x, bed(z) + g.r * 0.85 + hump(g.x) * 0.9, z), q, s.set(k, k * 0.8, k)));
      });
      rags.instanceMatrix.needsUpdate = lumps.instanceMatrix.needsUpdate = grit.instanceMatrix.needsUpdate = true;
    };

    const v = K.view(fig, stage, {
      scene, target: [0.02, -0.02, -0.42], yaw: -0.42, pitch: 0.36, frame: 2.7, fov: 26,
      limits: { yaw: [-1.05, 0.75], pitch: [0.04, 0.75], zoom: [1, 2.6] },
      update: (dt, t) => { T.value = t; S.update(t); carry(t, state.load, state.speed); },
    });
    // on a narrow stage the flow tag steps aside and side labels turn inward, so nothing collides
    const narrow = () => stage.clientWidth < 520;
    const tag = (lines, at, cls = "", offset, when) => {
      const el = document.createElement("span"); el.className = `ef3d-tag ${cls}`;
      [].concat(lines).forEach((l, i) => { if (i) el.append(document.createElement("br")); el.append(l); });
      return v.label(el, at, { offset, when });
    };
    const yw = () => S.surfaceY(), at = V(), at2 = V();
    if (invert) {
      tag(words.invert || "Sensor on the invert", V(SX - 0.09, -S.Ri + 0.03, 0.02), "r b", [-14, 0]);
      tag(words.fouled || ["Rag, grease and silt", "pass over it"], () => at.set(0.66, (yw() - S.Ri) / 2 - 0.02, 0), "c");
    } else {
      tag(words.obvert || "E-Flow 3 at the obvert", V(SX + 0.11, S.Ri - 0.06, 0.02), "b", [12, 0], () => !narrow());
      tag(words.obvert || "E-Flow 3 at the obvert", V(SX - 0.11, S.Ri - 0.04, 0.02), "r b", [-12, 0], narrow);
      tag(words.clear || ["Solids pass beneath,", "with nothing to foul"], () => at.set(0.66, (yw() - S.Ri) / 2 - 0.02, 0), "c");
    }
    tag(words.flow ? `${words.flow} →` : "Flow →", () => at2.set(-0.74, (yw() - S.Ri) / 2, 0), "c", undefined, () => !narrow());
    return { v, S };
  };

  /* everyday flow, or after rain: more water, more solids, a little faster */
  const state = { i: 0, load: LOAD[0].slice(), speed: SPEED[0], level: LEVEL[0] };
  const stages = [...fig.querySelectorAll(".ef3d-stage")];
  const pairs = [make(stages[0], true), make(stages[1], false)];
  const views = pairs.map((x) => x.v);
  const buttons = [...fig.querySelectorAll(".ef3d-seg button")];
  let cycle = true, cycleAt = 0, goal = 0;
  const choose = (i) => {
    goal = i;
    buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    const live = fig.querySelector(".ef3d-live"); if (live) live.textContent = buttons[i]?.textContent || "";
  };
  buttons.forEach((b, i) => b.addEventListener("click", () => { cycle = false; choose(i); K.start(); }));
  // ease towards the chosen load; the level follows, the solids come and go at the block's ends
  let lastT = 0;
  // run once a frame, from whichever view draws first (on a phone only one may be on screen)
  const stepState = () => {
    const t = performance.now() / 1000;
    if (t - lastT < 0.004) return;
    const step = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
    if (cycle && !views.some((x) => x.touched())) { cycleAt += step; if (cycleAt > 9) { cycleAt = 0; choose(goal ? 0 : 1); } }
    else cycle = false;
    const k = 1 - Math.exp(-step * 1.2);
    state.level += (LEVEL[goal] - state.level) * k;
    state.speed += (SPEED[goal] - state.speed) * k;
    state.load = LOAD[goal].map((n, j) => Math.round(state.load[j] + (n - state.load[j]) * Math.min(1, k * 3)) || n);
    pairs.forEach((x) => x.S.setLevel(state.level));
  };
  // turned together: whichever was touched last leads
  let lead = views[0];
  views.forEach((v) => v.stage.addEventListener("pointerdown", () => { lead = v; }, true));
  views.forEach((v) => v.stage.addEventListener("keydown", () => { lead = v; }, true));
  const sync = (view) => { if (view !== lead) { view.yaw = lead.yaw; view.pitch = lead.pitch; view.zoom = lead.zoom; } };
  views.forEach((v) => { v.pre = (dt, view) => { stepState(); sync(view); }; });
  choose(0);
  await K.reveal(fig, views);
}
