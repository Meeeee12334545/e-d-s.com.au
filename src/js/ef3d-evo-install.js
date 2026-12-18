// "Installation" on products/evo-av.html: the six steps from bench to data,
// on one length of sewer. They play in turn while the figure is on screen,
// until someone picks a step or turns the view.

import { LOOK, EVO, MM, R, BASE, evoSewer, evoLight, groundShadow, beams, tagger } from "./ef3d-evo.js";

const DUR = [9.5, 6, 6.5, 6.5, 6.5, 6.5];
export default async function install(K, fig) {
  const { THREE, V, ease } = K, stage = fig.querySelector(".ef3d-stage"), scene = new THREE.Scene();
  const c01 = (x) => Math.min(1, Math.max(0, x)), span = (t, a, b) => c01((t - a) / (b - a)), sm = (x) => x * x * (3 - 2 * x);
  const X1 = 0.5, S = evoSewer(K, { x0: -0.3, x1: X1, level: 0.02, top: 0.3, solids: 170, zc: 0.06, key: 1, cable: false, dry: 0.13 });
  scene.add(S.group); evoLight(K, scene, { span: 0.62, target: [0.15, 0.05, 0] }); groundShadow(K, scene, 0.8, 0.3, 0.1, -0.08);

  /* 1: sensor, ring and screws, put together on their side and let down as one */
  const rig = new THREE.Group(); S.group.add(rig); rig.add(S.ring); const sensor = S.evo.group; rig.add(sensor);
  const bolts = new THREE.Group(); rig.add(bolts);
  // M4 x 12 countersunk, 316 stainless: the head's flat face finishes level with
  // the underside of the ring, so nothing stands between it and the pipe
  const bm = S.water.submerge(new THREE.MeshStandardMaterial({ color: 0xdfe3e4, metalness: 0.9, roughness: 0.26 }), { light: 0.2 }), pit = S.water.submerge(new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: 0.9 }), { light: 0.1 });
  const prof = [[0, 0], [3.75, 0], [3.95, 0.25], [2.0, 2.3]]; for (let k = 0; k < 13; k++) prof.push([2.0, 2.5 + k * 0.7], [1.62, 2.85 + k * 0.7]); prof.push([1.5, 12], [0, 12]);
  const screw = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x * MM, y * MM)), 40), socket = new THREE.CylinderGeometry(1.45 * MM, 1.45 * MM, 0.12 * MM, 6), sunk = new THREE.CircleGeometry(4.3 * MM, 40).rotateX(Math.PI / 2);
  const flat = screw.toNonIndexed(); flat.computeVertexNormals();
  for (const x of EVO.lugs) for (const z of [-1, 1]) {
    const zs = z * EVO.lugZ * MM, seat = new THREE.Group(), g = new THREE.Group();
    seat.position.set(x * MM, R - Math.sqrt((R - 0.0001) ** 2 - zs * zs), zs); seat.rotation.x = -Math.asin(zs / R); bolts.add(seat); seat.add(g);
    K.mesh(sunk, pit, seat, false).position.y = -0.00009; K.mesh(flat, bm, g).position.y = -0.00015; K.mesh(socket, pit, g, false).position.y = -0.00016; seat.userData.g = g;   // a hair clear of the ring's curve
  }

  /* 2: the cable, fed along the ring and up the wall, with ties and conduit */
  const on = (a, x, off = 0.0048) => V(x, R - (R - off) * Math.cos(a), -(R - off) * Math.sin(a));
  const term = V(0.66, 0.205, -0.02);
  const pts = [V(0.25, 0.0135 + BASE, -0.028), V(0.25, 0.0137 + BASE, -0.05), on(0.36, 0.25), on(0.6, 0.2485), on(0.9, 0.2485), on(1.2, 0.2485), on(1.5, 0.25), on(1.66, 0.268), on(1.72, 0.31), on(1.72, 0.4), on(1.7, 0.49)];
  const path = new THREE.CatmullRomCurve3(pts, false, "centripetal"), cab = K.mesh(new THREE.TubeGeometry(path, 260, EVO.cableR * MM, 18), S.evo.mats.cable, S.group), cabN = cab.geometry.index.count; cab.frustumCulled = false;
  const tie = S.water.submerge(new THREE.MeshStandardMaterial({ color: 0x1d2021, roughness: 0.5 })), ties = [0.62, 0.95, 1.3].map((a) => { const m = K.mesh(new THREE.TorusGeometry(0.0048, 0.001, 8, 28), tie, S.group); m.position.copy(on(a, 0.2488)); m.rotation.x = Math.PI / 2 + a; return m; });
  // ribbed conduit over the run to the manhole
  const cond = []; for (let i = 0; i <= 120; i++) cond.push(new THREE.Vector2(i % 2 ? 0.0078 : 0.0067, i / 120 * 0.17)); const cg = new THREE.LatheGeometry(cond, 28); cg.rotateZ(-Math.PI / 2);
  const conduit = K.mesh(cg, new THREE.MeshStandardMaterial({ color: 0x5b6265, roughness: 0.6, side: THREE.DoubleSide }), S.group); const cPos = on(1.72, 0.325, 0.0078); conduit.position.copy(cPos);

  /* 3: the terminals, on their own small plate beside the pipe */
  const desk = new THREE.Group(); desk.position.copy(term); scene.add(desk);
  const std = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.5, ...o }), M = { steel: std({ color: 0xc9cfd1, metalness: 0.75, roughness: 0.34 }), cable: std({ color: 0x17181a, roughness: 0.45 }) };
  K.mesh(new THREE.BoxGeometry(0.15, 0.12, 0.006), std({ color: 0xdfe4e3, roughness: 0.6 }), desk).position.z = -0.016;
  { const r = K.mesh(new THREE.BoxGeometry(0.146, 0.0275, 0.004), std({ color: 0xc9cfd1, metalness: 0.5, roughness: 0.4 }), desk); r.position.set(0, 0.012, -0.011); }
  const COL = [["+", 0xc22a20], ["−", 0x1b1d1f], ["A", 0x1f5fb4], ["B", 0x2a8c4b]], entry = V(-0.079, -0.034, 0.004), cores = [];
  const face = (t) => { const c = document.createElement("canvas"); c.width = 96; c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 96, 64); x.fillStyle = "#12312f"; x.font = "700 50px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 48, 35); const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; return k; };
  COL.forEach(([t, c], i) => {
    const x = -0.03 + i * 0.02, b = new THREE.Group(); b.position.set(x, 0.012, 0); desk.add(b);
    K.mesh(new THREE.BoxGeometry(0.0186, 0.05, 0.022), std({ color: 0x8e9895 }), b); K.mesh(new THREE.BoxGeometry(0.0186, 0.018, 0.032), std({ color: 0x8e9895 }), b).position.z = 0.002;
    const s = K.mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.003, 24), M.steel, b); s.rotation.x = Math.PI / 2; s.position.set(0, -0.016, 0.0115); const sl = K.mesh(new THREE.BoxGeometry(0.0066, 0.0011, 0.001), std({ color: 0x333333 }), b); sl.position.set(0, -0.016, 0.0133); sl.rotation.z = 0.5 + i;
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.013, 0.0086), new THREE.MeshStandardMaterial({ map: face(t), roughness: 0.6 })); l.position.set(0, 0.0165, 0.0112); b.add(l);
    const p = new THREE.CatmullRomCurve3([entry.clone(), entry.clone().add(V(0.016, -0.003 + i * 0.0014, 0.001 * i)), V(x - 0.013, -0.046 + i * 0.002, 0.004), V(x, -0.034, 0.003), V(x, -0.011, 0.002)], false, "centripetal");
    const m = K.mesh(new THREE.TubeGeometry(p, 70, 0.0017, 12), std({ color: c, clearcoat: 0.4 }), desk); cores.push([m, m.geometry.index.count]);
  });
  // the cable's end at the plate, and the vent tube hanging open, pointing down
  const tail = new THREE.CatmullRomCurve3([pts[pts.length - 1].clone().sub(term), V(-0.115, 0.03, -0.13), V(-0.1, -0.02, -0.04), V(-0.092, -0.033, 0.0), entry.clone()], false, "centripetal");
  K.mesh(new THREE.TubeGeometry(tail, 90, EVO.cableR * MM, 18), M.cable, desk);
  K.mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.01, 24).rotateZ(Math.PI / 2), M.steel, desk).position.copy(entry);
  const ventM = new THREE.MeshPhysicalMaterial({ color: 0xeaf6fb, roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1, depthWrite: false }), vent = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([entry.clone(), V(-0.07, -0.038, 0.008), V(-0.062, -0.05, 0.01), V(-0.061, -0.066, 0.01)]), 50, 0.0016, 14), ventM, desk); vent.renderOrder = 5;
  { const d = K.mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.032, 32), new THREE.MeshPhysicalMaterial({ color: 0xf4f7f8, roughness: 0.15, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false }), desk); d.position.set(-0.061, -0.083, 0.01); d.renderOrder = 6; const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0013, 8, 6), std({ color: 0xe08a1e }), 90), m4 = new THREE.Matrix4(); let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.0046; bl.setMatrixAt(i, m4.makeTranslation(-0.061 + r * Math.cos(a), -0.097 + rnd() * 0.026, 0.01 + r * Math.sin(a))); } desk.add(bl); const cap = K.mesh(new THREE.CylinderGeometry(0.0066, 0.0066, 0.005, 32), std({ color: 0x2a2f31 }), desk); cap.position.set(-0.061, -0.067, 0.01); }

  /* 4: a laptop with EMS-Flow */
  const lap = new THREE.Group(); scene.add(lap); const alu = std({ color: 0xbfc5c7, metalness: 0.7, roughness: 0.4 }), dark = std({ color: 0x1a1d1f, roughness: 0.5 });
  const slab = (w, h, d, r, mat) => { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return K.mesh(g, mat, lap); };
  slab(0.31, 0.009, 0.215, 0.01, alu);
  { const k = document.createElement("canvas"); k.width = 840; k.height = 330; const x = k.getContext("2d"); x.fillStyle = "#15181a"; x.fillRect(0, 0, 840, 330); for (let r = 0; r < 5; r++) for (let i = 0; i < 14; i++) { if (r === 4 && i > 3 && i < 9) continue; x.fillStyle = "#2b3033"; x.beginPath(); x.roundRect(8 + i * 59, 8 + r * 64, 52, 57, 6); x.fill(); } x.fillStyle = "#2b3033"; x.beginPath(); x.roundRect(8 + 4 * 59, 8 + 4 * 64, 52 + 4 * 59, 57, 6); x.fill(); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.106), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0101, -0.035); kb.receiveShadow = true; lap.add(kb); const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), std({ color: 0xaeb5b7, metalness: 0.5, roughness: 0.35 })); tp.rotation.x = -Math.PI / 2; tp.position.set(0, 0.0101, 0.062); lap.add(tp); }
  const lid = new THREE.Group(); lid.position.set(0, 0.011, -0.104); lap.add(lid); { const g = new THREE.BoxGeometry(0.31, 0.2, 0.005); const b = K.mesh(g, alu, lid); b.position.y = 0.1; const f = K.mesh(new THREE.PlaneGeometry(0.304, 0.194), dark, lid, false); f.position.set(0, 0.1, 0.00265); }
  const scr = K.tex("ems-flow"), sMat = new THREE.MeshBasicMaterial({ map: scr, toneMapped: false, color: 0xf2f4f4 }), screen = new THREE.Mesh(new THREE.PlaneGeometry(0.288, 0.1684), sMat); screen.position.set(0, 0.104, 0.0029); lid.add(screen);
  lap.position.set(0.63, -0.044, 0.03); lap.rotation.y = -0.32;

  /* 5 and 6: measuring, and a staff gauge to check it against */
  const B = beams(K, S); B.set(0, 0);
  const gauge = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 1280; const x = c.getContext("2d"); x.fillStyle = "#f7f7f2"; x.fillRect(0, 0, 128, 1280); x.fillStyle = "#14201f"; for (let mm = 0; mm < 320; mm += 10) { const y = 1280 - mm * 4; if ((mm / 10) % 2 === 0) x.fillRect((mm / 50 | 0) % 2 ? 0 : 0, y - 40, mm % 50 === 0 ? 62 : 40, 40); if (mm % 50 === 0) { x.font = "700 44px sans-serif"; x.fillText(String(mm / 10), 68, y - 4); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = S.water.submerge(new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }), { light: 0.2 }), side = S.water.submerge(new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: 0.5 }), { light: 0.2 }); const g = K.mesh(new THREE.BoxGeometry(0.032, 0.32, 0.005), [side, side, side, side, m, side], S.group); return g; })();

  const CAM = [
    { target: [0.11, 0.13, 0], yaw: -0.5, pitch: 0.3, frame: 0.64 }, { target: [0.24, 0.13, -0.06], yaw: 0.2, pitch: 0.34, frame: 0.6 },
    { target: [0.645, 0.195, -0.02], yaw: 0.14, pitch: 0.1, frame: 0.25 }, { target: [0.6, 0.085, 0], yaw: -0.14, pitch: 0.24, frame: 0.52 },
    { target: [0.24, 0.12, 0], yaw: -0.16, pitch: 0.17, frame: 1.16 }, { target: [-0.05, 0.13, 0], yaw: -0.16, pitch: 0.13, frame: 0.56 },
  ];
  const cam = (i) => (stage.clientWidth < 520 ? { ...CAM[i], frame: CAM[i].frame * (i === 4 ? 0.9 : 0.92) } : CAM[i]);
  const btns = [...fig.querySelectorAll("[data-step]")];
  const BENCH = () => ({ target: [0.11, 0.235, 0.3], yaw: -0.34, pitch: 0.06, frame: stage.clientWidth < 520 ? 0.33 : 0.36 });
  let moved = false, step = 0, at = 0, auto = true, level = 0.02; const a = { sensor: 0, cable: 0, desk: 0, cores: 0, lap: 0, beam: 0, gauge: 0 };
  const draw = (m, n, k) => m.geometry.setDrawRange(0, Math.floor(n * k / 3) * 3);
  const v = K.view(fig, stage, { look: LOOK,
    scene, ...BENCH(), fov: 24, limits: { yaw: [-1.2, 1.2], pitch: [0.03, 0.95], zoom: [1, 3] },
    update: (dt, t) => {
      const playing = auto && !v.touched(); at += dt;
      if (playing && at > DUR[step]) go((step + 1) % 6, false);
      btns.forEach((b, i) => { const bar = b.querySelector(".bar"); if (bar) b.style.setProperty("--p", i === step ? (playing ? c01(at / DUR[step]).toFixed(3) : 1) : 0); });
      // every part eases to where this step has it, so steps can be taken in any order
      const tgt = { sensor: step > 0 ? 1 : span(at, 0.4, 7.6), cable: step > 1 ? 1 : step < 1 ? 0 : sm(span(at, 0.5, 4.2)), desk: step === 2 ? 1 : 0, cores: step > 2 ? 1 : step < 2 ? 0 : span(at, 0.9, 3.4), lap: step > 2 ? 1 : 0, beam: step > 3 ? 1 : 0, gauge: step === 5 ? 1 : 0 };
      for (const k in a) a[k] += (tgt[k] - a[k]) * (1 - Math.exp(-dt * (k === "sensor" || k === "cable" || k === "cores" ? 14 : 5)));
      const s = a.sensor, join = ease(span(s, 0.0, 0.2)), bolt = sm(span(s, 0.16, 0.46)), turn = sm(span(s, 0.56, 0.76)), down = sm(span(s, 0.74, 0.97));
      // held up in front with its underside showing, turned upright over the pipe, then let down
      rig.position.y = 0.15 * (1 - down) + 0.1 * (1 - turn); rig.position.z = 0.022 * Math.min(1, rig.position.y / 0.04) + 0.3 * (1 - turn); rig.rotation.x = -1.12 * (1 - turn);   // and eased in under the curl of the wall
      if (step === 0 && !moved && tgt.sensor > 0.56) { moved = true; if (!v.touched()) v.goTo(cam(0), 1.7); }
      sensor.position.y = BASE + 0.07 * (1 - join); bolts.children.forEach((b, i) => { const k = sm(c01(bolt * 1.6 - i * 0.2)); b.userData.g.position.y = -0.04 * (1 - k); b.userData.g.rotation.y = (1 - k) * 16; });
      S.ring.position.y = bolts.position.y = -0.0023 * (1 - down);   // clear of the lugs' flat feet while its underside is on show
      draw(cab, cabN, a.cable); cab.visible = a.cable > 0.005; ties.forEach((m, i) => m.scale.setScalar(Math.max(0.001, ease(span(a.cable, 0.42 + i * 0.12, 0.52 + i * 0.12))))); conduit.position.x = cPos.x + 0.26 * (1 - sm(span(a.cable, 0.8, 1))); conduit.visible = a.cable > 0.78;
      desk.visible = a.desk > 0.01; desk.scale.setScalar(0.9 + 0.1 * a.desk); desk.position.y = term.y + 0.05 * (1 - a.desk); cores.forEach(([m, n], i) => draw(m, n, sm(span(a.cores, i * 0.2, 0.4 + i * 0.2))));
      lap.visible = a.lap > 0.01 && a.desk < 0.5; lap.scale.setScalar(Math.max(0.001, 0.85 + 0.15 * a.lap)); lid.rotation.x = Math.PI / 2 * (1 - sm(a.lap)) - 0.28 * sm(a.lap);
      const want = step < 3 ? 0.02 : step === 5 ? 0.145 + 0.028 * Math.sin(at * 0.9) : 0.15; level += (want - level) * (1 - Math.exp(-dt * (step < 3 ? 4 : 1.6)));
      if (Math.abs(level - S.level) > 0.0002) { S.setLevel(level); if (level > 0.05) B.build(level); }
      B.set(t, a.beam * span(level, 0.07, 0.12));
      gauge.visible = a.gauge > 0.01; gauge.position.set(-0.115, 0.163 + 0.2 * (1 - a.gauge), 0.012);
      S.speed = 0.16; S.update(dt, t);
    },
  });
  const go = (i, user = true) => { step = i; at = 0; if (user) auto = false; moved = false; v.home(cam(i)); v.goTo(i ? cam(i) : BENCH(), user ? 1.2 : 1.6); btns.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); K.start(); };
  btns.forEach((b, i) => b.addEventListener("click", () => go(i)));
  const tag = tagger(v);
const under = (x, y, z) => rig.localToWorld(V(x, y, z));
  tag("Pipe ring", () => V(0.15, 0.2 + rig.position.y, -0.22), "c", { when: () => step === 0 && a.sensor > 0.76 && a.sensor < 0.99 });
  tag("M4 countersunk, 316 stainless", () => under(EVO.lugs[1] * MM, 0.002, EVO.lugZ * MM), "", { offset: [12, -24], when: () => step === 0 && a.sensor > 0.1 && a.sensor < 0.46 });
  tag("Heads flush with the ring", () => under(EVO.lugs[1] * MM, 0.002, EVO.lugZ * MM), "", { offset: [12, -24], when: () => step === 0 && a.sensor >= 0.46 && a.sensor < 0.58 });
  tag("Toe flush on the pipe", () => V(0.0, 0.004, 0.015), "c", { offset: [0, 24], when: () => step === 0 && a.sensor > 0.94 });
  tag("Conduit", () => V(conduit.position.x + 0.1, conduit.position.y + 0.01, conduit.position.z), "up", { offset: [0, -8], when: () => step === 1 && a.cable > 0.9 });
  tag("Power", () => V(term.x - 0.02, term.y + 0.04, term.z + 0.012), "up", { when: () => step === 2 && a.desk > 0.9 }); tag("RS485", () => V(term.x + 0.02, term.y + 0.04, term.z + 0.012), "up", { when: () => step === 2 && a.desk > 0.9 }); tag("Vent tube, open and dry", () => V(term.x - 0.052, term.y - 0.085, term.z + 0.012), "", { when: () => step === 2 && a.desk > 0.9 });
  const depth = tag("", () => V(-0.096, Math.max(0.03, level), 0.016), "mono", { offset: [6, -16], when: () => step === 5 && a.gauge > 0.9 });
  v.onFrame = () => { const y = `${Math.round(level * 1000)} mm on both`; if (depth.textContent !== y) depth.textContent = y; };
  go(+(fig.dataset.start || 0), false);
  S.optics(v);
  await K.reveal(fig, [v]);
}
