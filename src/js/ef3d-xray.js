// "Built for sewers and the harshest conditions": E-Flow 3 as it hangs from a
// length of concrete pipe crown, on its stainless bracket, its cable cut flush
// where it leaves towards the manhole. "Inside" turns the housing to clear
// glass and shows what it protects: the potted electronics, the radar
// modules behind the sloping face and in the dome, the ultrasonic pair behind
// their windows, the stainless pressure transducer and the cable's cores.
// Each point in the key turns the view to its part and lights it. An
// illustration, not an engineering drawing: the parts inside are drawn to
// show where things are, not how they are made.
//
// The model is the kit's copy (K.sensor(), the same buildModel as the model
// band), in model units inside its group (1 unit is about 29 mm, y up from
// the lid top, upstream towards -x, the labelled side +z).

export default async function xray(K, fig) {
  const { THREE, V, M } = K;
  const stage = fig.querySelector(".ef3d-stage");
  const scene = new THREE.Scene();
  const Ri = 0.3, Ro = 0.36, LEN = 0.42, HALF = 0.95;   // pipe, the length shown, and the arc each side of the crown (radians)

  /* the pipe crown: the back half of a short length of pipe, from the crown
     round towards the springline, cut on the plane through its axis like
     every section on the page, so the sensor hangs in front of its wall */
  const arc = (r, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [r * Math.sin(a), r * Math.cos(a)]; });   // (back, y), from the crown
  // the cut faces in a finer mix than the kit's, as for a 60 mm wall
  const cut = K.triplanar(new THREE.MeshStandardMaterial({ map: K.tex("concrete"), roughness: 0.92, color: 0xe9e6de }), 7.5);
  K.alongX([...arc(Ro, 0, HALF), ...arc(Ri, HALF, 0)], -LEN / 2, LEN / 2, cut, scene);
  // its cast faces, inside and out, laid just over the extrusion's
  const inner = K.pipeMat(-0.5); inner.side = THREE.BackSide; inner.userData.uniforms.uLevel.value = -1;
  const outer = K.pipeMat(-0.5); outer.userData.uniforms.uLevel.value = -1;
  const shell = (r, mat) => { const g = new THREE.CylinderGeometry(r, r, LEN - 0.0016, 96, 1, true, Math.PI / 2, HALF); g.rotateZ(Math.PI / 2); return K.mesh(g, mat, scene); };
  shell(Ri - 0.0007, inner); shell(Ro + 0.0007, outer);

  /* the bracket: a stainless plate on the crown, longer than the lid so its
     anchors show at each end, the sensor bolted up under it */
  const steel = M.steel.clone(); steel.color.setHex(0xb9bfc2); steel.envMapIntensity = 0.7; steel.roughness = 0.36;
  const bracket = [K.mesh(new THREE.BoxGeometry(0.25, 0.008, 0.07), steel, scene)];
  bracket[0].position.set(0, Ri - 0.009, 0);
  const headG = new THREE.CylinderGeometry(0.0075, 0.0075, 0.005, 6), washG = new THREE.CylinderGeometry(0.01, 0.01, 0.0015, 24), stubG = new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 16);
  for (const x of [-0.113, 0.113]) for (const z of [-0.022, 0.022]) {
    const w = K.mesh(washG, steel, scene); w.position.set(x, Ri - 0.0138, z);
    const h = K.mesh(headG, steel, scene); h.position.set(x, Ri - 0.0168, z);
    const t = K.mesh(stubG, steel, scene); t.position.set(x, Ri - 0.022, z);
    bracket.push(w, h, t);
  }

  /* E-Flow 3 */
  const S = K.sensor(K.SENSOR_TRUE);
  const g = S.group;
  g.position.set(0, Ri - 0.012, 0);
  scene.add(g);
  const SC = K.SENSOR_TRUE;
  const W = (x, y, z = 0) => V(x * SC, Ri - 0.012 + y * SC, z * SC);   // a point on the model, in the scene

  // Sort the copy's parts: the shell turns to glass; the metal parts, the
  // window rings, the gland and the cable stay as they are
  const shellParts = [], fadeOnly = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const m = [].concat(o.material)[0];
    if (m.alphaMap) fadeOnly.push(o);   // the moulded lettering: it goes with the shell, with no glass of its own
    else if (!((m.metalness ?? 0) >= 0.9 || m.color?.getHex() === 0x17181a || m.map?.image?.height === 64)) shellParts.push(o);
  });
  // the glass: clear in the middle, a soft grey edge where the surface turns
  // away, and the studio's highlights on it
  const GLASS_V = `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const GLASS_F = `uniform float uK, uHi; uniform vec3 uEdge, uHiC; varying vec3 vN; varying vec3 vV;
    void main(){
      vec3 n = normalize(vN), v = normalize(vV);
      if (!gl_FrontFacing) n = -n;
      float f = 1.0 - abs(dot(n, v));
      vec3 L1 = normalize(vec3(-0.5, 0.75, 0.45)), L2 = normalize(vec3(0.6, 0.4, 0.7));
      float s = pow(max(dot(reflect(-L1, n), v), 0.0), 60.0) + 0.6 * pow(max(dot(reflect(-L2, n), v), 0.0), 90.0);
      float edge = pow(f, 2.6);
      float a = uK * (0.06 + 0.62 * edge + 0.6 * s);
      vec3 c = mix(uEdge, vec3(1.0), clamp(s * 1.4, 0.0, 1.0));
      c = mix(c, uHiC, uHi * (0.4 + 0.6 * edge));
      a = max(a, uK * uHi * (0.12 + 0.5 * edge));
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`;
  const glass = new THREE.ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uHi: { value: 0 }, uEdge: { value: new THREE.Color(0x5d6c6b) }, uHiC: { value: new THREE.Color(0x2c9a8f) } } });
  const ghosts = [], faded = [];
  for (const o of fadeOnly) { o.material = o.material.clone(); faded.push(o.material); }
  for (const o of shellParts) {
    // this copy's own materials, so fading them leaves the other scenes' copies alone
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    for (const m of [].concat(o.material)) { m.transparent = true; faded.push(m); }
    const gh = new THREE.Mesh(o.geometry, glass);
    gh.position.copy(o.position); gh.quaternion.copy(o.quaternion); gh.scale.copy(o.scale);
    gh.renderOrder = 10; gh.visible = false;
    o.parent.add(gh); ghosts.push(gh);
  }

  /* inside */
  const inside = new THREE.Group(); inside.visible = false; g.add(inside);
  const part = (geo, mat, at, parent = inside) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (at) m.position.set(...at); parent.add(m); return m; };
  const lit = (o) => ({ roughness: 0.5, ...o, emissive: 0x000000 });
  const mat = {
    board: new THREE.MeshStandardMaterial(lit({ color: 0x1d5a3c, roughness: 0.42 })),
    fr4: new THREE.MeshStandardMaterial(lit({ color: 0x8a8f5a, roughness: 0.7 })),
    ic: new THREE.MeshStandardMaterial(lit({ color: 0x17191b, roughness: 0.55 })),
    can: new THREE.MeshStandardMaterial(lit({ color: 0xc9cdd0, metalness: 1, roughness: 0.28 })),
    gold: new THREE.MeshStandardMaterial(lit({ color: 0xd6ae58, metalness: 1, roughness: 0.25 })),
    cap: new THREE.MeshStandardMaterial(lit({ color: 0x2a2c30, roughness: 0.4 })),
    capTan: new THREE.MeshStandardMaterial(lit({ color: 0xb79a63, roughness: 0.6 })),
    white: new THREE.MeshStandardMaterial(lit({ color: 0xeeeeea, roughness: 0.6 })),
    ceramic: new THREE.MeshStandardMaterial(lit({ color: 0xe7dcc2, roughness: 0.35 })),
    backing: new THREE.MeshStandardMaterial(lit({ color: 0x34302b, roughness: 0.8 })),
    ptfe: new THREE.MeshPhysicalMaterial(lit({ color: 0xf2f0ea, roughness: 0.3, transmission: 0, clearcoat: 0.4 })),
    ss: new THREE.MeshPhysicalMaterial(lit({ color: 0xc3c8cb, metalness: 1, roughness: 0.22, anisotropy: 0.6 })),
    core: new THREE.MeshStandardMaterial(lit({ color: 0x3a3d40, roughness: 0.55 })),
    tin: new THREE.MeshStandardMaterial(lit({ color: 0xd9dcdd, metalness: 1, roughness: 0.3 })),
    jacket: new THREE.MeshPhysicalMaterial(lit({ color: 0x17181a, roughness: 0.45, sheen: 0.4, sheenColor: 0x555a5e })),
    resin: new THREE.MeshStandardMaterial({ color: 0xb98a3e, roughness: 0.25, transparent: true, opacity: 0, depthWrite: false }),
  };
  // a board's top: solder mask, copper traces and pads, a little silkscreen
  const boardTex = (w, h, seed) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = "#1d5a3c"; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#2c7a50"; x.lineCap = "square";
    for (let i = 0; i < 70; i++) {
      x.lineWidth = 2 + (r() * 3 | 0); x.beginPath();
      let px = r() * w, py = r() * h; x.moveTo(px, py);
      for (let k = 0; k < 3; k++) { if (k % 2) py += (r() - 0.5) * h * 0.6; else px += (r() - 0.5) * w * 0.5; x.lineTo(px, py); }
      x.stroke();
    }
    x.fillStyle = "#c9a55a";
    for (let i = 0; i < 160; i++) { const px = r() * w, py = r() * h; x.fillRect(px, py, 4, 6); }
    for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(r() * w, r() * h, 3.5, 0, 7); x.fill(); }
    x.fillStyle = "rgba(240,240,230,.85)"; x.font = "600 13px Helvetica, Arial, sans-serif";
    for (let i = 0; i < 14; i++) x.fillText(`${["U", "C", "R", "L", "J", "Y"][i % 6]}${1 + (r() * 40 | 0)}`, r() * (w - 30), 14 + r() * (h - 20));
    x.strokeStyle = "rgba(240,240,230,.6)"; x.lineWidth = 1.5; x.strokeRect(6, 6, w - 12, h - 12);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial(lit({ map: t, roughness: 0.42 }));
  };
  const pcb = (w, h, d, top, edge = mat.fr4) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [edge, edge, top, mat.board, edge, edge]);
  const hl = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };   // what lights when a point is picked
  const reg = (n, ...ms) => { hl[n].push(...ms); return ms[0]; };

  // the potting: the cavity filled with resin, drawn as the housing's own
  // forms taken in a little, amber and see-through
  for (const o of shellParts) {
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox, size = b.getSize(V());
    if (size.x < 4 || size.y < 0.3) continue;
    const s = 0.93, c = b.getCenter(V());
    const p = new THREE.Mesh(o.geometry, mat.resin);
    p.scale.set(s, 0.9, s * 0.92); p.position.set(c.x * (1 - s), c.y * (1 - 0.9), c.z * (1 - s * 0.92));
    p.renderOrder = 8; inside.add(p);
  }

  // the main board, under the lid, with its parts
  const main = pcb(5.5, 0.06, 1.75, boardTex(1100, 350, 11)); main.position.set(0.05, -0.74, 0); main.castShadow = main.receiveShadow = true; inside.add(main); reg(3, main);
  const onMain = (geo, m, x, z, h, ry = 0) => { const p = part(geo, m, [x, -0.71 + h / 2, z]); p.rotation.y = ry; reg(3, p); return p; };
  onMain(new THREE.BoxGeometry(0.62, 0.08, 0.62), mat.ic, -0.35, 0.18, 0.08, 0.04);            // processor
  onMain(new THREE.BoxGeometry(0.34, 0.06, 0.5), mat.ic, 0.55, -0.42, 0.06);                    // memory
  onMain(new THREE.BoxGeometry(0.46, 0.14, 0.42), mat.can, -1.55, -0.3, 0.14);                  // shielded supply
  onMain(new THREE.BoxGeometry(0.3, 0.05, 0.22), mat.ic, 1.35, 0.42, 0.05);                     // RS485 transceiver
  onMain(new THREE.BoxGeometry(0.2, 0.07, 0.1), mat.can, 0.32, 0.5, 0.07);                      // crystal
  onMain(new THREE.BoxGeometry(0.55, 0.22, 0.32), mat.white, 2.35, 0, 0.22);                    // cable connector
  for (const [x, z] of [[-2.2, 0.45], [-2.0, 0.45], [-0.95, -0.55], [1.0, -0.5], [1.15, -0.5]]) onMain(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 20), mat.cap, x, z, 0.26);
  for (const [x, z] of [[-0.9, 0.55], [-1.05, 0.55], [0.0, -0.5], [1.7, -0.45], [1.85, 0.1], [-2.35, -0.4], [0.9, 0.2], [0.7, 0.55]]) onMain(new THREE.BoxGeometry(0.12, 0.06, 0.08), mat.capTan, x, z, 0.06);
  for (const [x, z] of [[-1.15, 0.05], [0.25, -0.15], [1.45, -0.05]]) onMain(new THREE.BoxGeometry(0.22, 0.04, 0.22), mat.ic, x, z, 0.04);
  onMain(new THREE.BoxGeometry(0.28, 0.12, 0.28), mat.cap, -2.3, 0.0, 0.12);                     // inductor

  // the velocity radar, behind the sloping face: a board of patch antennas
  // looking out through it, under a shield
  const A = [-1.0, -1.32], B = [1.15, -2.531], slope = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const nIn = V(-Math.sin(slope), Math.cos(slope), 0);   // inward from the face
  const vel = new THREE.Group(); inside.add(vel);
  vel.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0).addScaledVector(nIn, 0.3); vel.rotation.z = slope;
  const vb = pcb(1.55, 0.05, 1.0, boardTex(470, 300, 5)); vb.castShadow = vb.receiveShadow = true; vel.add(vb); reg(3, vb);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) reg(3, part(new THREE.BoxGeometry(0.17, 0.012, 0.17), mat.gold, [-0.42 + i * 0.28, -0.033, -0.17 + j * 0.34], vel));
  reg(3, part(new THREE.BoxGeometry(0.62, 0.13, 0.55), mat.can, [0.2, 0.09, 0], vel));
  // the depth radar, above the dome: its module and a lens looking down
  const dep = new THREE.Group(); dep.position.set(-1.95, -1.2, 0); inside.add(dep);
  reg(3, part(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 40), mat.board, [0, 0, 0], dep));
  reg(3, part(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 40), mat.can, [0, 0.09, 0], dep));
  reg(3, part(new THREE.SphereGeometry(0.23, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat.ptfe, [0, -0.03, 0], dep));
  // ribbons from both radars up to the main board
  const ribbon = (pts) => reg(3, K.tube(pts, 0.05, mat.gold, inside));
  ribbon([[0.75, -1.85, 0.25], [0.95, -1.4, 0.3], [0.9, -0.8, 0.3]]);
  ribbon([[-1.95, -1.1, 0.25], [-1.85, -0.95, 0.3], [-1.7, -0.8, 0.3]]);

  // the ultrasonic pair: a piezo disc behind each gold window, then its
  // damping backing, wired to a small board in the nose
  const nose = Math.atan2(-3.336 - B[1], 1.3 - B[0]);
  const nOut = V(Math.sin(nose), -Math.cos(nose), 0), win = V(1.119, -3.03, 0), inward = nOut.clone().negate();
  const nb = pcb(0.55, 1.15, 0.05, mat.board); nb.material = [mat.fr4, mat.fr4, mat.fr4, mat.fr4, boardTex(200, 400, 3), mat.board];
  nb.position.set(1.8, -2.25, 0); nb.castShadow = true; inside.add(nb); reg(5, nb);
  const qN = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), inward);
  for (const side of [-1, 1]) {
    const at = win.clone().setZ(side * 0.255);
    const disc = reg(5, part(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 40), mat.ceramic, null)); disc.quaternion.copy(qN); disc.position.copy(at).addScaledVector(inward, 0.06);
    const ring = reg(5, part(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 40), mat.can, null)); ring.quaternion.copy(qN); ring.position.copy(at).addScaledVector(inward, 0.095);
    const back = reg(5, part(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 40), mat.backing, null)); back.quaternion.copy(qN); back.position.copy(at).addScaledVector(inward, 0.26);
    const end = at.clone().addScaledVector(inward, 0.41);
    for (const dz of [-0.04, 0.04]) reg(5, K.tube([end.clone().add(V(0, 0, dz)), end.clone().add(V(0.12, 0.08, dz)), V(1.62, -2.6, side * 0.05 + dz * 0.5)], 0.018, mat.core, inside));
  }
  reg(5, K.tube([[1.8, -1.68, 0.06], [1.85, -1.2, 0.2], [1.6, -0.78, 0.25]], 0.04, mat.gold, inside));

  // the pressure transducer: a sealed 316 stainless body over the port, its
  // diaphragm behind the perforated face, wired up to the main board
  const portY = -3.48;
  const pr = new THREE.Group(); pr.position.set(2.3, portY, 0); inside.add(pr);
  reg(4, part(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 48), mat.ss, [0, 0.07, 0], pr));            // diaphragm housing
  reg(4, part(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 6), mat.ss, [0, 0.17, 0], pr));            // hex
  reg(4, part(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 48), mat.ss, [0, 0.49, 0], pr));           // body
  reg(4, part(new THREE.CylinderGeometry(0.1, 0.16, 0.08, 48), mat.ss, [0, 0.79, 0], pr));            // shoulder
  reg(4, K.tube([[2.3, -2.6, 0], [2.32, -2.1, 0.12], [2.2, -1.3, 0.35], [2.1, -0.8, 0.4]], 0.035, mat.core, inside));

  // the cable: through the gland, its jacket stripped inside, the cores to
  // the connector on the main board
  const gy = -1.62;
  reg(6, part(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 32), mat.jacket, null)).rotation.z = Math.PI / 2;
  hl[6][0].position.set(3.12, gy, 0);
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.055, z2 = (i - 2) * 0.06;
    reg(6, K.tube([[2.86, gy + (i % 2 ? 0.02 : -0.02), z], [2.65, gy + 0.2, z * 1.4], [2.55, -1.05, z2 * 1.6], [2.42, -0.76, z2 * 1.5]], 0.028, mat.core, inside));
    reg(6, part(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 10), mat.tin, [2.42, -0.72, z2 * 1.5]));
  }

  /* the cable outside: up from the gland to the crown, cut flush at the pipe's end */
  const gland = W(4.13, -1.62);
  const run = [gland, gland.clone().add(V(0.03, 0.002, 0)), V(gland.x + 0.065, Ri - 0.03, -0.01), V(gland.x + 0.1, Ri - 0.016, -0.025), V(LEN / 2 - 0.0015, Ri - 0.017, -0.03)];
  const cable = K.tube(run, 0.0055, M.cable, scene); reg(6, cable);
  // the cut end: jacket, and five cores in their insulation
  const ce = document.createElement("canvas"); ce.width = ce.height = 128;
  const cx = ce.getContext("2d"); cx.fillStyle = "#17181a"; cx.beginPath(); cx.arc(64, 64, 64, 0, 7); cx.fill(); cx.fillStyle = "#3b3e41"; cx.beginPath(); cx.arc(64, 64, 48, 0, 7); cx.fill();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.57, x = 64 + 26 * Math.cos(a), y = 64 + 26 * Math.sin(a); cx.fillStyle = "#55595c"; cx.beginPath(); cx.arc(x, y, 15, 0, 7); cx.fill(); cx.fillStyle = "#c98a4b"; cx.beginPath(); cx.arc(x, y, 7, 0, 7); cx.fill(); }
  const ceT = new THREE.CanvasTexture(ce); ceT.colorSpace = THREE.SRGBColorSpace;
  const endCap = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 32), new THREE.MeshStandardMaterial({ map: ceT, roughness: 0.6 }));
  endCap.rotation.y = Math.PI / 2; endCap.position.set(LEN / 2 - 0.0012, Ri - 0.017, -0.03); scene.add(endCap);

  /* what lights when picked: the bracket, the shell (by its glass), the parts */
  hl[1].push(...bracket);
  // each point's parts get materials of their own, so the light shows on them alone
  const hiLists = Object.fromEntries(Object.entries(hl).map(([n, ms]) => {
    const copies = new Map();
    const own = (x) => { if (!copies.has(x)) { const c = x.clone(); c.emissive = new THREE.Color(0); copies.set(x, c); } return copies.get(x); };
    for (const m of ms) if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(own) : own(m.material);
    return [n, [...copies.values()]];
  }));

  /* light: the kit's daylight, brought low so it reaches under the crown */
  K.light(scene, { at: [-1.1, 1.0, 2.4], span: 0.55, target: [0, 0.24, 0], key: 2.2 });
  const top = new THREE.DirectionalLight(0xffffff, 1.0); top.position.set(0.4, -1.5, 1.2); scene.add(top);   // a bounce from below, as off water
  scene.environmentIntensity = 0.85;

  /* the view */
  const phone = () => stage.clientWidth < 600;
  const HOME = { target: [0.012, 0.262, -0.03], yaw: -0.5, pitch: -0.05, frame: 0.5 };
  const VIEWS = {
    1: { target: [-0.01, 0.282, 0], yaw: -0.32, pitch: 0.12, frame: 0.44 },
    2: { target: [0.004, 0.25, 0], yaw: -0.22, pitch: -0.04, frame: 0.46 },
    3: { target: [0.0, 0.248, 0], yaw: -0.62, pitch: -0.12, frame: 0.4 },
    4: { target: [0.066, 0.195, 0], yaw: 0.42, pitch: -0.48, frame: 0.3 },
    5: { target: [0.03, 0.205, 0], yaw: -1.08, pitch: -0.22, frame: 0.3 },
    6: { target: [0.14, 0.255, 0], yaw: 0.62, pitch: -0.06, frame: 0.36 },
  };
  const fit = (o) => ({ ...o, frame: o.frame * (phone() ? 0.8 : 1) });   // closer on a phone, so the pins have room
  let k = 0, kT = 0, picked = 0, pulse = 0;
  const v = K.view(fig, stage, {
    scene, ...fit(HOME), fov: 16,   // a long lens, as for a product shot, so the pipe's near end stays clear of the camera
    limits: { yaw: [-1.25, 1.25], pitch: [-0.55, 0.45], zoom: [1, 2.4] },
    update: (dt) => {
      k += (kT - k) * (1 - Math.exp(-dt * (K.reduce.matches ? 6 : 3.6)));
      if (Math.abs(kT - k) < 0.002) k = kT;
      const shellK = Math.min(1, k * 1.15);
      for (const m of faded) { m.opacity = 1 - shellK; m.depthWrite = shellK < 0.5; }
      for (const o of [...shellParts, ...fadeOnly]) { o.visible = shellK < 0.995; o.castShadow = shellK < 0.5; }
      for (const gh of ghosts) gh.visible = k > 0.01;
      glass.uniforms.uK.value = k;
      inside.visible = k > 0.01;
      mat.resin.opacity = (0.26 + (picked === 3 ? 0.12 * glow : 0)) * k;
      // the picked part glows softly, breathing
      pulse += dt;
      const glow = picked ? 0.5 + 0.5 * Math.sin(pulse * 3.2) : 0;
      for (const [n, list] of Object.entries(hiLists)) {
        const on = +n === picked ? 0.1 + 0.16 * glow : 0;
        for (const m of list) if (m.emissive) { m.emissive.setHex(0x2c9a8f); m.emissiveIntensity = on; }
      }
      glass.uniforms.uHi.value = picked === 2 ? 0.35 + 0.35 * glow : 0;
    },
  });
  if (phone()) v.frame = fit(HOME).frame;

  /* pins: on each point's part; a pin picks its point */
  const PIN = {
    1: () => V(-0.1, Ri - 0.008, 0.036),
    2: () => (k > 0.5 ? W(-3.1, -1.25, 0.95) : W(-3.05, -0.75, 1.3)),
    3: () => (k > 0.5 ? W(1.0, -0.66, 0.2) : W(0.6, -1.05, 1.32)),
    4: () => W(2.55, -3.47, 0.3),
    5: () => W(0.98, -3.07, 0.26),
    6: () => W(4.6, -1.62, 0.05),
  };
  const pins = {};
  for (let n = 1; n <= 6; n++) {
    const el = document.createElement("button");
    el.type = "button"; el.className = "ef3d-pin body"; el.textContent = n; el.tabIndex = -1; el.setAttribute("aria-hidden", "true");
    el.addEventListener("click", () => pick(n));
    v.label(el, PIN[n]);
    pins[n] = el;
  }

  /* controls */
  const segs = [...fig.querySelectorAll("[data-xray]")], picks = [...fig.querySelectorAll(".ef3d-pick")];
  let touched = false;
  const setMode = (inside) => { kT = inside ? 1 : 0; segs.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.xray === "inside") === inside))); K.start(); };
  const pick = (n) => {
    touched = true;
    picked = picked === n ? 0 : n;
    picks.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.n === picked)));
    Object.entries(pins).forEach(([m, el]) => el.classList.toggle("is-sel", +m === picked));
    if (picked >= 3) setMode(true);
    pulse = 0;
    v.goTo(fit(picked ? VIEWS[picked] : HOME), 1.2);
    v.zoom = 1;
  };
  segs.forEach((b) => b.addEventListener("click", () => { touched = true; setMode(b.dataset.xray === "inside"); }));
  picks.forEach((b) => b.addEventListener("click", () => pick(+b.dataset.n)));

  await K.reveal(fig, [v]);
  // the first time it's well in view, the housing clears by itself to show
  // what's inside, unless someone has got there first
  new IntersectionObserver(([en], io) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    setTimeout(() => { if (!touched && !v.touched()) setMode(true); }, 1400);
  }, { threshold: 0.55 }).observe(stage);
}
