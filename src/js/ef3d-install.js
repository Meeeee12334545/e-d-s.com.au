// "Installed and commissioned from the surface." A street worksite: road,
// kerb and verge over one manhole, cut away and coned off, and put together in
// four steps, all from the road: the cover comes off and E-Flow 3
// goes down on an install pole and is seated on its bracket at the crown; its
// cable is clipped up the shaft; the logger is lowered and hung in the neck,
// just under the cover, and reports over 4G; the cover goes back on and a
// tablet at the roadside commissions it through the logger, and the radar starts measuring.
// The steps play in turn while the figure is on screen, until someone picks
// a step or turns the view; then it stays where they put it.

export default async function install(K, fig) {
  const { THREE, V, M, ease } = K;
  const words = JSON.parse(fig.dataset.tags || "{}");
  const screenWords = { title: "EMS-Flow", device: "E-Flow 3", status: "Sensor OK", depth: "Depth", velocity: "Velocity", flow: "Flow", ...(words.screen || {}) };
  const stage = fig.querySelector(".ef3d-stage");
  const buttons = [...fig.querySelectorAll(".ef3d-steps button")];
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const span = (a, t0, t1) => clamp01((a - t0) / (t1 - t0));          // 0 to 1 across [t0, t1]
  const smooth = (x) => x * x * (3 - 2 * x);
  const backOut = (x) => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  /* the site */
  const scene = new THREE.Scene();
  const sx = 0.45, G = 1.8;
  // the sensor goes in a short reach from the manhole, as it would from the opening
  const S = K.sewer({ ground: "street", kerb: 0.86, L: 1.3, sx, G, D: 1.66, joint: -0.82, level: 0.2, rings: 1, deep: -0.6, bottom: -0.78, sensorX: sx - 0.525 - 0.16 });
  scene.add(S.group);
  K.light(scene, { at: [-2.4, 6.4, 4.6], span: 2.6, target: [0, 0.5, -0.5], key: 3.9, hemi: 1.05, fill: 0.7 });
  K.floorShadow(scene, 2.6, 1.7, S.bottom, 0, -0.8);
  // the edge line along the road, worn
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 0.09), M.paint); line.rotation.x = -Math.PI / 2; line.position.set(0, G + 0.0012, -0.72); line.receiveShadow = true; scene.add(line);
  S.show(0, 0);
  const Ri = S.Ri, ex = S.sensorX;
  S.group.updateMatrixWorld(true);

  // Parts of the kit's sewer this scene moves: the sensor (a carriage), the
  // cover and its patterned top (a rig). The bracket, its saddle, plate and
  // bolts, is already fitted at the crown: E-Flow 3 slides into it. The kit's
  // own cable and clips come off: this scene runs its own.
  const carriage = new THREE.Group(); S.group.add(carriage);
  carriage.attach(S.sensor.group);
  const coverRig = new THREE.Group(); coverRig.position.set(sx, G, 0); S.group.add(coverRig);
  S.parts.cover.forEach((o) => coverRig.attach(o));
  S.cable.visible = false; S.parts.clips.forEach((o) => { o.visible = false; });

  /* the install pole: a cranked stainless foot that reaches under the pipe
     mouth, a knuckle, and a long anodised shaft up through the opening */
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xb9bec2, metalness: 0.9, roughness: 0.38, transparent: true });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.8, transparent: true });
  const footMat = new THREE.MeshStandardMaterial({ color: 0xd0d4d7, metalness: 1, roughness: 0.28, transparent: true });
  const unitY = V(0, 1, 0), q = new THREE.Quaternion();
  const rod = (r, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20), mat); m.castShadow = true; S.group.add(m); return m; };
  const between = (m, a, b) => { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.copy(q.setFromUnitVectors(unitY, d.normalize())); m.scale.set(1, l, 1); };
  const pole = { shaft: rod(0.014, poleMat), grip: rod(0.019, gripMat), foot: rod(0.009, footMat), drop: rod(0.009, footMat), knuckle: new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 12), footMat) };
  S.group.add(pole.knuckle); pole.knuckle.castShadow = true;
  const ARM = 0.3, ATTACH = 0.095, TOP = G + 0.5;
  // offsets of the carriage from where it sits: above the road, down the
  // shaft to the height of the crown, then slid upstream along the crown
  // into the bracket already fitted there, and home against its stop
  const above = V(sx - 0.24 - ex, G + 0.95 - Ri, 0), down = V(sx - 0.24 - ex, 0, 0), entry = V(0.05, 0, 0), seat = V(0, 0, 0);
  const carriageAt = (a) => {
    // a: seconds into step 1
    if (a < 0.6) return above.clone();
    if (a < 2.2) return above.clone().lerp(down, smooth(span(a, 0.6, 2.2)));
    if (a < 3.0) return down.clone().lerp(entry, smooth(span(a, 2.2, 3.0)));
    return entry.clone().lerp(seat, smooth(span(a, 3.0, 3.5)));
  };
  const placePole = (off, a) => {
    // the foot hooks the downstream end of the sensor's lid; the knuckle sits
    // ARM downstream of it; the shaft leans up through the opening
    const hook = V(ex + ATTACH, Ri - 0.012 - 0.03, 0).add(off);
    const kn = hook.clone().add(V(ARM, 0, 0));
    const lift = smooth(span(a, 3.6, 4.6));         // after seating, the pole lets go and comes out
    const fade = 1 - span(a, 4.1, 4.8);
    const top = V(sx - 0.1 + (kn.x - (sx - 0.295)) * 0.35, TOP, 0.02).add(V(0, lift * 0.9, 0));
    kn.y += lift * 0.9; hook.y += lift * 0.9;
    if (lift > 0) { hook.x += lift * ARM * 0.6; kn.x += lift * 0.05; }
    between(pole.foot, hook, kn);
    between(pole.drop, hook, hook.clone().add(V(0, 0.03, 0)));
    pole.knuckle.position.copy(kn);
    const gripAt = kn.clone().lerp(top, 0.84);
    between(pole.shaft, kn, top);
    between(pole.grip, gripAt, top);
    const on = fade > 0.003 && a > 0;
    for (const m of [pole.shaft, pole.grip, pole.foot, pole.drop, pole.knuckle]) m.visible = on;
    for (const m of [poleMat, gripMat, footMat]) m.opacity = fade;
  };

  /* the cable, run by this scene: from the gland, under the crown into the
     manhole, up the wall beside the step irons and into the logger's lid */
  const Rsi = S.Rsi, la = Math.PI * 0.36, yS = S.yS;
  const wallPt = (a, y, off = 0.012) => V(sx - (Rsi - off) * Math.cos(a), y, -(Rsi - off) * Math.sin(a));
  // the logger hangs in the neck of the manhole, just under the cover, where
  // it is reached from the road: its bracket is on the neck's wall
  const NECK = 0.31, SLAB = 0.14, lr = NECK - 0.105;
  const neckPt = (a, y, off = 0.012) => V(sx - (NECK - off) * Math.cos(a), y, -(NECK - off) * Math.sin(a));
  const loggerRest = V(sx - lr * Math.cos(la), G - 0.25, -lr * Math.sin(la));
  const gland = V(ex + 4.13 * K.SENSOR_SCALE, Ri - 0.012 - 1.62 * K.SENSOR_SCALE, 0);
  const conn = loggerRest.clone().add(V(-0.03, 0.047, 0.03));
  const run = [gland, V(gland.x + 0.04, gland.y + 0.012, -0.012), V(sx - Rsi + 0.005, Ri - 0.016, -0.05), V(sx - Rsi + 0.05, Ri + 0.012, -0.12),
    wallPt(0.62, Ri + 0.1), wallPt(la + 0.12, Ri + 0.24), wallPt(la + 0.24, Ri + 0.36), wallPt(la + 0.24, yS - 0.1),
    // under the slab and up the neck beside the logger's bracket
    V(sx - (Rsi - 0.06) * Math.cos(la + 0.26), yS - 0.016, -(Rsi - 0.06) * Math.sin(la + 0.26)), V(sx - (NECK + 0.05) * Math.cos(la + 0.32), yS - 0.012, -(NECK + 0.05) * Math.sin(la + 0.32)),
    neckPt(la + 0.36, yS + 0.05), neckPt(la + 0.36, yS + SLAB + 0.06), neckPt(la + 0.36, loggerRest.y - 0.02), neckPt(la + 0.3, loggerRest.y + 0.075, 0.03),
    conn.clone().add(V(0.015, 0.06, 0)), conn.clone().add(V(0, 0.022, 0)), conn];
  const curve = new THREE.CatmullRomCurve3(run, false, "catmullrom", 0.25);
  const SEG = 420, RAD = 12;
  const cable = K.mesh(new THREE.TubeGeometry(curve, SEG, 0.0055, RAD, false), M.cable, S.group);
  const drawCable = (f) => { const n = Math.round(clamp01(f) * SEG); cable.visible = n > 0; cable.geometry.setDrawRange(0, n * RAD * 6); };
  // how far along the cable a height on the wall comes
  const fracAt = (y) => { for (let i = 0; i <= 200; i++) if (curve.getPointAt(i / 200).y >= y && i > 40) return i / 200; return 1; };
  // stainless saddle clips on the vertical run, each popping on as the cable reaches it
  // the cable is run as far as the neck; the rest goes on with the logger
  const fRun = fracAt(yS + SLAB + 0.05);
  const clips = [Ri + 0.45, Ri + 0.62].map((y) => {
    const a = la + 0.24;
    const pts = [wallPt(a - 0.045, y, 0.002), wallPt(a - 0.045, y, 0.014), wallPt(a + 0.045, y, 0.014), wallPt(a + 0.045, y, 0.002)];
    const c = pts.reduce((s, p) => s.add(p), V()).multiplyScalar(0.25);
    const m = K.tube(pts.map((p) => p.clone().sub(c)), 0.0036, M.steel, S.group); m.position.copy(c); m.castShadow = false;
    return { m, f: fracAt(y) };
  });

  /* the logger comes down through the opening, then across to its bracket */
  const lAbove = V(sx + 0.03, G + 0.75, -0.08), lDown = V(sx + 0.03, loggerRest.y + 0.05, -0.08);
  const loggerAt = (a) => {
    if (a < 1.5) return lAbove.clone().lerp(lDown, smooth(span(a, 0, 1.5)));
    if (a < 2.2) return lDown.clone().lerp(loggerRest.clone().add(V(0, 0.05, 0)), smooth(span(a, 1.5, 2.2)));
    return loggerRest.clone().add(V(0, 0.05 * (1 - smooth(span(a, 2.2, 2.5))), 0));
  };

  /* 4G: arcs rising from the opening, turned to the viewer */
  const signal = new THREE.Group(); S.group.add(signal);
  const sigMat = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0x3d9991, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  [0.07, 0.11, 0.15].forEach((r, i) => { const g = new THREE.TorusGeometry(r, 0.0045, 6, 40, 1.3); g.rotateZ(Math.PI / 2 - 0.65); signal.add(new THREE.Mesh(g, sigMat[i])); });
  signal.position.set(sx - 0.03, G + 0.06, -0.12);

  /* the cover: lifted, slid along the road beside the opening, and back */
  const coverAside = V(-0.8, 0.034, 0);
  const coverAt = (off) => { const p = V(0, 0, 0).lerp(coverAside, smooth(off)); p.y = coverAside.y * smooth(Math.min(1, off * 3)) + Math.sin(Math.PI * off) * 0.05; return p; };

  /* traffic cones round the open manhole */
  // moulded PVC that has been thrown on and off a truck for years: scuffs,
  // tyre rubber and road grime, worst round the foot; a reflective collar
  const grime = (k) => `
    float gr = fbm(vec2(atan(vP.z, vP.x) * 2.2, vP.y * 16.0)), sc2 = smoothstep(0.60, 0.72, fbm(vec2(atan(vP.z, vP.x) * 9.0, vP.y * 46.0)));
    diffuseColor.rgb *= 1.0 - 0.30 * smoothstep(0.42, 0.7, gr);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.14, 0.12), clamp(sc2 * 0.45 + 0.55 * smoothstep(0.10, 0.0, vP.y - 0.02 + (gr - 0.47) * 0.12), 0.0, 1.0) * ${k});`;
  const coneOrange = K.tri("ef-brick", 5, { local: true, relief: 0.22, roughness: 0.5, macro: 0.25, extra: grime("0.8") }); coneOrange.color.setRGB(1.75, 0.27, 0.035);
  const coneWhite = K.tri("ef-brick", 5, { local: true, relief: 0.1, roughness: 0.3, macro: 0.15, extra: grime("0.55") + "diffuseColor.rgb *= 0.92 + 0.08 * step(0.5, fract((vP.y + atan(vP.z, vP.x) * 0.05) * 90.0));" }); coneWhite.color.setRGB(1.45, 1.43, 1.36);
  const coneBase = K.tri("ef-asphalt", 5, { local: true, relief: 0.7, roughness: 0.9, color: 0x6f6d6a });
  const cone = (x, z, turn) => {
    const g = new THREE.Group(); g.position.set(x, G, z); g.rotation.y = turn;
    const H = 0.45, R0 = 0.108, R1 = 0.023, rAt = (y) => R0 + (R1 - R0) * (y / H), vv = (r, y) => new THREE.Vector2(r, y);
    const lathe = (pts, m) => K.mesh(new THREE.LatheGeometry(pts, 48), m, g);
    // the body with its flared foot and rolled lip, open at the top; the collars sleeved over it
    lathe([vv(0.13, 0.021), vv(0.126, 0.026), vv(0.114, 0.034), vv(rAt(0.06), 0.06), vv(rAt(H - 0.012), H - 0.012), vv(R1 + 0.0025, H - 0.006), vv(R1 + 0.001, H), vv(R1 - 0.005, H), vv(R1 - 0.006, H - 0.05)], coneOrange);
    for (const [a, b] of [[0.17, 0.25], [0.305, 0.355]]) lathe([vv(rAt(a) + 0.0002, a), vv(rAt(a) + 0.0016, a + 0.001), vv(rAt(b) + 0.0016, b - 0.001), vv(rAt(b) + 0.0002, b)], coneWhite);
    const pad = new THREE.Shape(), q = 0.137, c = 0.022; pad.moveTo(-q + c, -q); pad.lineTo(q - c, -q); pad.lineTo(q, -q + c); pad.lineTo(q, q - c); pad.lineTo(q - c, q); pad.lineTo(-q + c, q); pad.lineTo(-q, q - c); pad.lineTo(-q, -q + c); pad.closePath();
    const pg = new THREE.ExtrudeGeometry(pad, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }); pg.rotateX(-Math.PI / 2); pg.translate(0, 0.003, 0); K.mesh(pg, coneBase, g);
    S.group.add(g);
    return g;
  };
  cone(sx - 0.66, -0.56, 0.2); cone(sx + 0.56, -0.6, -0.35); cone(-1.02, -0.5, 0.7);

  /* the tablet at the roadside, on its kickstand: EMS-Flow, light, with a
     live trace */
  const tablet = new THREE.Group(); S.group.add(tablet);
  const TW = 0.27, TH = 0.185, TSCALE = 1.55;   // a touch larger than life, so its screen reads
  const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
  const bodyGeo = new THREE.ExtrudeGeometry(rr(TW, TH, 0.018), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3, curveSegments: 10 });
  bodyGeo.translate(0, 0, -0.012);
  const face = new THREE.Group(); tablet.add(face);
  K.mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0x232527, roughness: 0.6, clearcoat: 0.2 }), face);
  const scr = document.createElement("canvas"); scr.width = 768; scr.height = 512;
  const sctx = scr.getContext("2d");
  const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.024, TH - 0.024), new THREE.MeshBasicMaterial({ map: scrTex, color: new THREE.Color(1.5, 1.5, 1.5) }));
  screen.position.z = 0.0035; face.add(screen);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.012, TH - 0.012), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.08, clearcoat: 1 }));
  glass.position.z = 0.0045; face.add(glass);
  // the kickstand, from the back down to the road
  const stand = K.mesh(new THREE.BoxGeometry(0.12, 0.13, 0.006), new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: 0.7 }), tablet);
  face.rotation.x = -0.42; face.position.set(0, TH / 2 * Math.cos(0.42) + 0.004, 0);
  stand.rotation.x = 0.5; stand.position.set(0, 0.058, -0.07);
  const tabletRest = V(sx + 0.62, G, -0.2);
  tablet.position.copy(tabletRest); tablet.rotation.y = -0.38;
  // its screen: white, a teal bar, three readings and a trace of depth
  const hist = Array.from({ length: 90 }, (_, i) => 0.2 + 0.006 * Math.sin(i / 6) + 0.003 * Math.sin(i / 2.3));
  let scrT = 0, live = 0;
  const drawScreen = (t) => {
    const W = 768, H = 512, x = sctx;
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#0d7c72"; x.fillRect(0, 0, W, 64);
    x.fillStyle = "#ffffff"; x.font = "600 30px 'EDS Text', 'Helvetica Neue', Arial, sans-serif"; x.textBaseline = "middle"; x.fillText(screenWords.title, 26, 33);
    x.font = "500 24px 'EDS Text', 'Helvetica Neue', Arial, sans-serif"; x.textAlign = "right"; x.fillText(screenWords.device, W - 26, 33); x.textAlign = "left";
    // status
    x.fillStyle = live > 0.5 ? "#23874b" : "#9aa6a4"; x.beginPath(); x.arc(38, 104, 9, 0, 7); x.fill();
    x.fillStyle = "#0f2b2a"; x.font = "600 26px 'EDS Text', 'Helvetica Neue', Arial, sans-serif"; x.fillText(screenWords.status, 58, 105);
    // readings
    const d = hist[hist.length - 1], v = 0.78 + 0.01 * Math.sin(t * 1.7), qf = Math.round(v * 0.0825 * (d / 0.2) * 1000);
    const cells = [[screenWords.depth, d.toFixed(3), "m"], [screenWords.velocity, v.toFixed(2), "m/s"], [screenWords.flow, String(qf), "L/s"]];
    cells.forEach(([k, val, unit], i) => {
      const cx = 26 + i * 246;
      x.strokeStyle = "rgba(15,43,42,.16)"; x.lineWidth = 2; x.strokeRect(cx, 140, 228, 112);
      x.fillStyle = "#4e6361"; x.font = "500 22px 'EDS Text', 'Helvetica Neue', Arial, sans-serif"; x.fillText(k, cx + 16, 166);
      x.fillStyle = "#0f2b2a"; x.font = "600 46px 'Geist Mono', ui-monospace, Menlo, monospace";
      const shown = live > 0.5 ? val : "–", w = x.measureText(shown).width;
      x.fillText(shown, cx + 16, 216);
      if (live > 0.5) { x.fillStyle = "#4e6361"; x.font = "500 20px 'EDS Text', 'Helvetica Neue', Arial, sans-serif"; x.fillText(unit, cx + 24 + w, 222); }
    });
    // trace
    x.strokeStyle = "rgba(15,43,42,.1)"; x.lineWidth = 2;
    for (let i = 0; i <= 3; i++) { x.beginPath(); x.moveTo(26, 290 + i * 60); x.lineTo(W - 26, 290 + i * 60); x.stroke(); }
    if (live > 0.5) {
      x.strokeStyle = "#0d7c72"; x.lineWidth = 5; x.lineJoin = "round"; x.beginPath();
      hist.forEach((h, i) => { const px = 26 + (i / (hist.length - 1)) * (W - 52), py = 470 - (h - 0.17) / 0.06 * 170; i ? x.lineTo(px, py) : x.moveTo(px, py); });
      x.stroke();
    }
    scrTex.needsUpdate = true;
  };
  drawScreen(0);

  /* data between the logger and the tablet: beads along an arc */
  const linkCurve = new THREE.QuadraticBezierCurve3(V(sx - 0.02, G + 0.03, -0.1), V((sx + tabletRest.x) / 2, G + 0.42, -0.24), tabletRest.clone().add(V(-0.05, 0.2, -0.1)));
  const beadMat = new THREE.MeshBasicMaterial({ color: 0x0d7c72, transparent: true, opacity: 0, toneMapped: false });
  const beads = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 8), beadMat); S.group.add(m); return m; });
  const dashGeo = new THREE.TubeGeometry(linkCurve, 80, 0.0018, 6, false);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0x3d9991, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  S.group.add(new THREE.Mesh(dashGeo, dashMat));

  /* the steps */
  const LEN = [7, 4.6, 5.4, 8];
  let step = 0, a = 0, auto = true, radar = 0;
  const views = [
    { target: [0.02, 0.78, -0.45], yaw: -0.3, pitch: 0.28, frame: 3.55 },
    { target: [0.1, 0.74, -0.45], yaw: -0.08, pitch: 0.22, frame: 3.2 },
    { target: [0.22, 0.9, -0.45], yaw: 0.2, pitch: 0.26, frame: 3.0 },
    { target: [sx + 0.3, G - 0.05, -0.45], yaw: -0.24, pitch: 0.48, frame: 2.15 },
  ];
  // step 1 closes in on the crown as the sensor is seated; step 4 ends by
  // pulling back to show the radar measuring
  const crown = { target: [ex + 0.18, Ri + 0.04, -0.3], yaw: -0.4, pitch: 0.18, frame: 1.85 };
  const wide = { target: [0.14, 0.9, -0.45], yaw: -0.24, pitch: 0.32, frame: 3.45 };
  const v = K.view(fig, stage, {
    scene, ...views[0], fov: 28,
    limits: { yaw: [-1.0, 0.85], pitch: [0.04, 0.85], zoom: [1, 2.6] },
    update: (dt, t) => frame(dt, t),
  });
  const go = (i, user) => {
    step = i; a = 0;
    if (user) auto = false;
    buttons.forEach((b, k) => { b.setAttribute("aria-pressed", String(k === i)); b.style.setProperty("--p", "0"); });
    v.goTo(views[i], user ? 1.1 : 1.6);
    v.home(views[i]);
  };
  buttons.forEach((b, i) => b.addEventListener("click", () => { go(i, true); K.start(); }));

  /* where everything is, from the step and the time into it: earlier steps
     are done, later ones not begun */
  function frame(dt, t) {
    if (auto && v.touched()) auto = false;
    a += dt;
    if (step === 0 && a - dt < 2.4 && a >= 2.4 && !v.touched()) v.goTo(crown, 1.6);
    if (step === 3 && a - dt < 2.3 && a >= 2.3 && !v.touched()) v.goTo(wide, 1.8);
    if (auto && a > LEN[step]) go((step + 1) % 4, false);
    const done = (i) => step > i, now = (i) => step === i, A = (i) => (done(i) ? 99 : now(i) ? a : -1);
    buttons[step].style.setProperty("--p", auto ? Math.min(1, a / LEN[step]).toFixed(3) : "0");

    // cover: off for steps 1 to 3, back on in step 4
    const offF = step === 3 ? 1 - span(a, 0, 0.9) : step === 0 ? span(a, 0, 0.8) : 1;
    coverRig.position.set(sx, G, 0).add(coverAt(offF));

    // sensor and pole
    const a1 = A(0);
    if (a1 < 0) { carriage.visible = false; }
    else { carriage.visible = true; const off = carriageAt(a1); carriage.position.copy(off); placePole(off, a1); }
    if (a1 < 0 || a1 > 5) for (const m of [pole.shaft, pole.grip, pole.foot, pole.drop, pole.knuckle]) m.visible = false;

    // cable and clips
    const a2 = A(1), a3 = A(2);
    let f = a2 < 0 ? 0 : fRun * smooth(span(a2, 0.2, 3.0));
    if (a3 > 0) f = fRun + (1 - fRun) * smooth(span(a3, 2.3, 2.9));
    drawCable(f);
    for (const c of clips) { const k = a2 < 0 ? 0 : clamp01((f - c.f) / 0.05 + 0.2); c.m.visible = k > 0; c.m.scale.setScalar(k > 0 ? backOut(Math.min(1, k)) : 0.001); }

    // logger and signal
    S.logger.visible = a3 >= 0;
    if (a3 >= 0) S.logger.position.copy(loggerAt(a3));
    const sig = a3 < 0 ? 0 : span(a3, 2.6, 3.2);
    signal.visible = sig > 0;
    signal.quaternion.copy(v.camera.quaternion);
    sigMat.forEach((m, i) => { const k = (t * 0.7 - i * 0.22) % 1; m.opacity = sig * (0.25 + 0.75 * Math.max(0, Math.sin(Math.PI * ((k + 1) % 1)))) * 0.85; });

    // tablet, link, live readings and the radar starting to measure
    const a4 = A(3);
    const tIn = a4 < 0 ? 0 : backOut(span(a4, 0.7, 1.4));
    tablet.visible = tIn > 0.001;
    tablet.scale.setScalar(Math.max(0.001, tIn) * TSCALE);
    const link = a4 < 0 ? 0 : span(a4, 1.3, 1.8);
    beadMat.opacity = link; dashMat.opacity = link * 0.35;
    beads.forEach((b, i) => { b.visible = link > 0; b.position.copy(linkCurve.getPointAt(((t * 0.45 + i / beads.length) % 1))); });
    live = a4 < 0 ? 0 : span(a4, 1.9, 2.0);
    radar += ((a4 > 2.4 ? 1 : 0) - radar) * (1 - Math.exp(-dt * 4));
    S.show(radar, 0);
    scrT += dt;
    if (tablet.visible && scrT > 0.12) {
      scrT = 0;
      if (live > 0.5) { hist.push(0.2 + 0.006 * Math.sin(t * 0.9) + 0.003 * Math.sin(t * 2.6) + (Math.random() - 0.5) * 0.002); hist.shift(); }
      drawScreen(t);
    }
    S.update(t);
  }

  /* labels: one or two for the step showing */
  const p = V();
  v.label(words.bracket || "Bracket at the crown", () => p.set(ex, Ri - 0.05, -0.05), { when: () => step === 0 && a > 0.4 && a < 2.6, offset: [-16, 10] }).el.classList.add("r");
  v.label(words.sensor || "E-Flow 3 on its bracket", () => S.sensor.group.localToWorld(p.set(0, 0.4, 0)), { when: () => step === 0 && a > 3.6, offset: [0, -12] }).el.classList.add("up");
  v.label(words.pole || "Install pole", () => pole.grip.position, { when: () => step === 0 && a > 0.8 && a < 4.2, offset: [16, 0] });
  v.label(words.cable || "Cable clipped to the wall", () => clips[1].m.position, { when: () => step === 1 && a > 2.4, offset: [16, 0] });
  v.label(words.logger || "EDS logger, 4G", () => S.logger.position, { when: () => step === 2 && a > 2.4, offset: [-60, 6] }).el.classList.add("r");
  v.label(words.tablet || "EMS-Flow", () => tablet.position.clone().add(V(0, 0.3, 0)), { when: () => step === 3 && a > 1.5, offset: [0, -10] }).el.classList.add("up");
  const meas = document.createElement("span"); meas.className = "ef3d-tag"; meas.innerHTML = `<i class="radar"></i>${words.measuring || "Measuring"}`;
  v.label(meas, () => p.set(ex - 0.28, S.surfaceY(), -0.03), { when: () => step === 3 && a > 2.8, offset: [-18, 14] }).el.classList.add("r");

  go(0, false);
  await K.reveal(fig, [v]);
}
