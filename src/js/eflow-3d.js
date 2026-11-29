// E-Flow 3 in 3D: the "Four sensors, one body" figure on products/e-flow-3.html
// turns into a model the visitor can drag round, with the four numbered pins
// riding on their sensors. Picking a sensor (a pin or its line in the key)
// turns the model to face it and shows what that sensor sends out.
//
// The model is built here from primitives, to the proportions of the product
// photograph, so there is no model file to fetch. Three.js is self-hosted
// (build.mjs copies it from node_modules to assets/js/vendor) and is only
// fetched once the figure nears the viewport. Until the model is ready, and
// whenever WebGL fails, the figure keeps the photograph with its CSS pins.
// After the MotionSites "real 3D model hero" recipe: pivot > spin > holder rig,
// drag about the screen axes with inertia, idle sway, paused off screen.

const fig = document.querySelector("[data-model3d]");
const stage = fig?.querySelector(".anat-img");
const hasGL = (() => {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch { return false; }
})();

if (fig && stage && hasGL && !navigator.connection?.saveData) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    start().catch((err) => { console.warn("E-Flow 3 model:", err); fig.classList.remove("is-3d"); });
  }, { rootMargin: "600px 0px" });
  io.observe(fig);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const RADAR = 0xf6a04d, SONIC = 0x38bdf8;

async function start() {
  const THREE = await import("./vendor/three.module.min.js");
  const { RoomEnvironment } = await import("./vendor/RoomEnvironment.js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const plate = fig.querySelector(".anat-plate");
  const canvas = document.createElement("canvas");
  canvas.className = "anat-canvas";
  canvas.setAttribute("aria-hidden", "true");
  plate.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (err) { canvas.remove(); throw err; }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 5, 6);
  const rim = new THREE.DirectionalLight(0xffffff, 2.4);
  rim.position.set(2, 3, -6);
  const under = new THREE.DirectionalLight(0xdff3ef, 0.7);
  under.position.set(0, -6, 2);
  // Real shadows from the key light: the lid shades the body, the nose shades the port
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 4;
  scene.add(key, rim, under);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  // A soft shadow on the light ground beneath, which stays put as the model turns
  const sh = document.createElement("canvas"); sh.width = sh.height = 256;
  const sx = sh.getContext("2d"), sgr = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
  sgr.addColorStop(0, "rgba(10,40,36,.26)"); sgr.addColorStop(0.5, "rgba(10,40,36,.08)"); sgr.addColorStop(1, "rgba(10,40,36,0)");
  sx.fillStyle = sgr; sx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2 + 0.28;
  scene.add(shadow);

  // Rig: pivot (intro and idle sway) > spin (drag, inertia, turn to a sensor)
  // > holder (centred on the body) > model.
  const pivot = new THREE.Group(), spin = new THREE.Group(), holder = new THREE.Group();
  spin.add(holder); pivot.add(spin); scene.add(pivot);
  const M = buildModel(THREE);
  holder.add(M.group);
  holder.position.copy(M.centre).multiplyScalar(-1);
  shadow.scale.set(M.radius * 1.9, M.radius * 0.55, 1);
  shadow.position.set(0, -M.radius * 0.8, -0.5);

  // Views, as [pitch, yaw]: how the model sits by default and to face each sensor
  const VIEWS = { 0: [-0.16, 0.42], 1: [-0.45, 0.7], 2: [-0.9, 0.3], 3: [-0.22, 0.82], 4: [-0.95, -0.4] };
  const viewQ = (n) => new THREE.Quaternion().setFromEuler(new THREE.Euler(VIEWS[n][0], VIEWS[n][1], 0, "XYZ"));
  spin.quaternion.copy(viewQ(0));
  let target = null;     // quaternion the spin is easing to, if any
  let active = 0;        // selected sensor, 0 for none

  // Pins: the figure's own numbered spans, now placed by projection
  const pins = [...stage.querySelectorAll(".anat-pin")].map((el) => ({ el, n: +el.textContent.trim() }));
  const keyItems = [...fig.querySelectorAll(".anat-pair li")];

  // Hint
  const hint = document.createElement("p");
  hint.className = "anat-hint";
  hint.textContent = matchMedia("(pointer: coarse)").matches ? "Drag to turn, two fingers to move or zoom. Tap a sensor to see it work." : "Drag to turn, right-drag to move. Pick a sensor to see it work.";
  stage.after(hint);

  // State
  let panX = 0, panY = 0, panTX = 0, panTY = 0, panning = false;
  let baseDist = 20, zoomT = 1, zoom = 1, vx = 0, vy = 0, dragging = false, swayW = 0, last = 0;
  let introStart = 0, lastInput = performance.now(), raf = 0, visible = true, ready = false, dead = false, beamT = 0;
  const AX_X = new THREE.Vector3(1, 0, 0), AX_Y = new THREE.Vector3(0, 1, 0), dq = new THREE.Quaternion();
  const rotateBy = (ax, ay) => {
    spin.quaternion.premultiply(dq.setFromAxisAngle(AX_Y, ax));
    spin.quaternion.premultiply(dq.setFromAxisAngle(AX_X, ay));
  };

  // Framing: the canvas covers the plate, the model is centred on the stage
  function layout() {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(clamp((window.devicePixelRatio || 1) * 2, 3, 4));   // supersampled: at least 3x, up to 4x
    renderer.setSize(W, H, false);
    const c = canvas.getBoundingClientRect(), s = stage.getBoundingClientRect();
    const sx = s.left - c.left + s.width / 2, sy = s.top - c.top + s.height / 2;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - sx, H / 2 - sy, W, H);
    const fitPx = Math.min(s.width * 0.96, s.height * 1.2);   // on-screen diameter of the body's sphere
    baseDist = (M.radius * H) / (fitPx * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    wake();
  }

  // Pins follow their sensors; a pin behind the body dims
  const ray = new THREE.Raycaster(), v = new THREE.Vector3(), camPos = new THREE.Vector3();
  function placePins() {
    const s = stage.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    camera.getWorldPosition(camPos);
    for (const p of pins) {
      const a = M.anchors[p.n];
      if (!a) continue;
      a.getWorldPosition(v);
      const dist = camPos.distanceTo(v);
      ray.set(camPos, v.clone().sub(camPos).normalize());
      ray.far = dist;
      const hit = ray.intersectObjects(M.solids, false)[0];
      const hidden = hit && hit.distance < dist - 0.08;
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * c.width + c.left - s.left, y = (-v.y * 0.5 + 0.5) * c.height + c.top - s.top;
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      p.el.classList.toggle("is-behind", !!hidden);
      p.el.classList.add("is-placed");
    }
  }

  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    const rm = reduce.matches;
    if (!dragging && (vx || vy)) {
      rotateBy(vx * dt, vy * dt);
      const k = Math.exp(-3.5 * dt); vx *= k; vy *= k;
      if (Math.hypot(vx, vy) < 0.02) vx = vy = 0;
    }
    if (target && !dragging) {
      spin.quaternion.slerp(target, 1 - Math.exp(-dt * (rm ? 6 : 4)));
      if (spin.quaternion.angleTo(target) < 0.002) { spin.quaternion.copy(target); target = null; }
    }
    zoom += (zoomT - zoom) * (1 - Math.exp(-dt * 10));
    const pk = 1 - Math.exp(-dt * 14); panX += (panTX - panX) * pk; panY += (panTY - panY) * pk;
    camera.position.set(0, 0, baseDist / zoom);

    // The intro turn, then a gentle sway when left alone (softer under reduced motion)
    const intro = easeOutExpo(Math.min(1, (now - introStart) / 1600));
    const idle = !dragging && !vx && !vy && !target && now - lastInput > 1800;
    swayW += ((idle ? 1 : 0) - swayW) * (1 - Math.exp(-dt * (idle ? 1.2 : 6)));
    const amp = rm ? 0.5 : 1, t = now / 1000 * 0.55;
    pivot.rotation.set(swayW * amp * 0.05 * Math.sin(t * 1.3 + 1), (1 - intro) * (rm ? -0.4 : -0.9) + swayW * amp * 0.2 * Math.sin(t), 0);
    pivot.position.set(panX, panY + swayW * amp * 0.06 * Math.sin(t * 1.7), 0);
    shadow.position.x = panX; shadow.position.y = panY - M.radius * 0.8;
    pivot.scale.setScalar(0.92 + 0.08 * intro);

    // Beams for the chosen sensor fade in and pulse
    beamT += dt;
    for (const [n, b] of Object.entries(M.beams)) {
      const on = active === +n;
      b.userData.w += ((on ? 1 : 0) - b.userData.w) * (1 - Math.exp(-dt * 5));
      b.visible = b.userData.w > 0.01;
      if (b.visible) b.userData.update(b.userData.w, beamT);
    }

    renderer.render(scene, camera);
    placePins();
    if (visible && !dead && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && visible && ready && !dead && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  const poke = () => { lastInput = performance.now(); fig.classList.add("is-touched"); wake(); };

  // Choosing a sensor
  function select(n) {
    active = active === n ? 0 : n;
    target = viewQ(active);
    vx = vy = 0;
    pins.forEach((p) => p.el.classList.toggle("is-on", p.n === active));
    keyItems.forEach((li) => {
      const b = li.querySelector("button");
      const on = b && +b.dataset.n === active;
      li.classList.toggle("is-on", on);
      b?.setAttribute("aria-pressed", String(on));
    });
    poke();
  }
  keyItems.forEach((li) => {
    const n = +li.querySelector(".anat-n")?.textContent.trim();
    if (!n) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "anat-pick"; b.dataset.n = n;
    b.setAttribute("aria-pressed", "false");
    b.append(...li.childNodes);
    li.append(b);
    b.addEventListener("click", () => select(n));
  });
  pins.forEach((p) => {
    p.el.addEventListener("click", () => { if (travel < 6) select(p.n); });
  });

  // Drag to turn (one pointer), pinch to zoom (two)
  stage.querySelector("img")?.setAttribute("draggable", "false");
  stage.addEventListener("dragstart", (e) => e.preventDefault());
  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "3D model of E-Flow 3. Drag, or use the arrow keys, to turn it. Right-drag or shift-drag to move it, double-click to reset. Pick a sensor in the list to turn the model to it.");
  const pointers = new Map();
  let lastX = 0, lastY = 0, lastT = 0, pinch = 0, pinchMid = null, travel = 0;
  // Moving it: screen pixels to world units at the model's distance, kept on the plate
  const panBy = (dx, dy) => {
    const u = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / (canvas.clientHeight || 1);
    const lim = M.radius * 0.9;
    panTX = clamp(panTX + dx * u, -lim * 1.6, lim * 1.6); panTY = clamp(panTY - dy * u, -lim, lim);
  };
  const resetView = () => { if (active) select(active); else target = viewQ(0); zoomT = 1; panTX = panTY = 0; vx = vy = 0; };
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  stage.addEventListener("dblclick", () => { resetView(); poke(); });
  stage.addEventListener("pointerdown", (e) => {
    if (!ready || (e.pointerType === "mouse" && e.button !== 0 && e.button !== 2)) return;
    panning = e.button === 2 || e.shiftKey;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { dragging = true; travel = 0; vx = vy = 0; lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp; }
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    poke();
  });
  stage.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoomT = clamp(zoomT * (d / pinch), 1, 1.8);
      pinch = d;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinchMid) panBy(mx - pinchMid[0], my - pinchMid[1]);
      pinchMid = [mx, my];
    } else if (panning) {
      travel += Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (travel > 5) target = null;
      panBy(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
    } else {
      const dx = e.clientX - lastX, dy = e.clientY - lastY, dms = Math.max(1, e.timeStamp - lastT);
      lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
      travel += Math.hypot(dx, dy);
      if (travel > 5) target = null;
      const ax = dx * 0.006, ay = e.pointerType === "touch" ? 0 : dy * 0.006 * 0.6;
      rotateBy(ax, ay);
      vx = 0.75 * vx + 0.25 * (ax / dms) * 1000;
      vy = 0.75 * vy + 0.25 * (ay / dms) * 1000;
    }
    poke();
  });
  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size === 1) { const [p] = [...pointers.values()]; lastX = p.x; lastY = p.y; lastT = e.timeStamp; pinch = 0; pinchMid = null; vx = vy = 0; }
    else if (!pointers.size) {
      dragging = false; pinchMid = null;
      if (panning) { panning = false; vx = vy = 0; }
      if (e.type === "pointercancel" || e.timeStamp - lastT > 90) vx = vy = 0;
      vx = clamp(vx, -12, 12); vy = clamp(vy, -12, 12);
    }
    poke();
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  // Trackpad pinch only: a plain wheel over the figure scrolls the page
  stage.addEventListener("wheel", (e) => {
    if (!ready || !e.ctrlKey) return;
    e.preventDefault();
    zoomT = clamp(zoomT * Math.exp(-e.deltaY * 0.01), 1, 1.8);
    poke();
  }, { passive: false });
  stage.addEventListener("keydown", (e) => {
    if (!ready) return;
    const step = 0.26, turns = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (turns[e.key]) { target = null; rotateBy(...turns[e.key]); }
    else if (e.key === "+" || e.key === "=") zoomT = clamp(zoomT * 1.15, 1, 1.8);
    else if (e.key === "-") zoomT = clamp(zoomT / 1.15, 1, 1.8);
    else if (e.key === "Escape" || e.key === "0") resetView();
    else return;
    e.preventDefault();
    poke();
  });

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); dead = true; cancelAnimationFrame(raf);
    fig.classList.remove("is-3d", "is-ready"); canvas.remove(); hint.remove();
    pins.forEach((p) => { p.el.style.transform = ""; p.el.classList.remove("is-behind", "is-on"); });
  });

  new ResizeObserver(layout).observe(plate);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; wake(); }).observe(fig);
  document.addEventListener("visibilitychange", wake);
  reduce.addEventListener?.("change", wake);

  fig.classList.add("is-3d");
  layout();
  await M.labelReady;
  const reveal = () => {
    if (dead) return;
    ready = true;
    introStart = lastInput = performance.now();
    fig.classList.add("is-ready");
    wake();
  };
  renderer.compileAsync(scene, camera).then(reveal, reveal);
}

// ---- The model -------------------------------------------------------------
// Units are about 50 mm. x runs along the body (upstream is -x), y is up (the
// flat top goes against the pipe), +z is the labelled side.
function buildModel(THREE) {
  const group = new THREE.Group();
  const solids = [];
  const add = (geo, mat, parent = group) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); solids.push(m); return m; };

  const grain = grainMaps(THREE);   // fine satin grain on the moulding, for close-up definition
  const housing = new THREE.MeshPhysicalMaterial({ color: 0x202326, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, normalMap: grain.normal, normalScale: new THREE.Vector2(0.18, 0.18), roughnessMap: grain.rough });
  const lid = new THREE.MeshPhysicalMaterial({ color: 0x17191b, roughness: 0.36, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.35, normalMap: grain.normal, normalScale: new THREE.Vector2(0.12, 0.12) });
  const face = new THREE.MeshStandardMaterial({ color: 0x4a4f53, roughness: 0.7, metalness: 0 });
  const dome = new THREE.MeshPhysicalMaterial({ color: 0x0f1011, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd2a94f, roughness: 0.28, metalness: 1 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.3, metalness: 1 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x5a5f63, roughness: 0.35, metalness: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.7 });

  // The lid: a rounded slab in plan, its top the mounting face
  const L = 6.6, W = 2.6, R = 1.1, lidH = 0.78, lb = 0.2;
  const plan = roundedRect(THREE, L, W, R);
  const lidGeo = new THREE.ExtrudeGeometry(plan, { depth: lidH - 2 * lb, bevelEnabled: true, bevelThickness: lb, bevelSize: lb * 0.9, bevelSegments: 10, curveSegments: 64 });
  lidGeo.rotateX(-Math.PI / 2);   // extrude up the y axis
  lidGeo.computeBoundingBox();
  lidGeo.translate(0, -lidGeo.boundingBox.max.y, 0);
  add(lidGeo, lid);
  // The parting line round the lid, a fine dark seam
  const seamGeo = new THREE.ExtrudeGeometry(roundedRect(THREE, L + 2 * lb * 0.9 + 0.012, W + 2 * lb * 0.9 + 0.012, R + lb * 0.9), { depth: 0.022, bevelEnabled: false, curveSegments: 64 });
  seamGeo.rotateX(-Math.PI / 2);
  const seam = new THREE.Mesh(seamGeo, new THREE.MeshStandardMaterial({ color: 0x050606, roughness: 0.9 }));
  seam.position.y = -lidH * 0.52;
  group.add(seam);

  // Screw heads along the top
  const screw = new THREE.CylinderGeometry(0.11, 0.12, 0.05, 40);
  const recess = new THREE.CylinderGeometry(0.16, 0.16, 0.012, 32), slot = new THREE.BoxGeometry(0.15, 0.02, 0.03);
  const recessMat = new THREE.MeshStandardMaterial({ color: 0x080909, roughness: 0.8 });
  for (const x of [-1.9, -0.65, 0.65, 1.9]) for (const z of [-0.88, 0.88]) {
    add(recess, recessMat).position.set(x, 0.001, z);
    add(screw, darkSteel).position.set(x, 0.015, z);
    const sl = new THREE.Mesh(slot, recessMat); sl.position.set(x, 0.035, z); sl.rotation.y = (x * 7 + z) % Math.PI; group.add(sl);
  }

  // The body and keel: the side profile, extruded across
  const BW = 1.9, bb = 0.13, hw = BW / 2 - bb;
  // The body under the lid, rounded at its upstream end in plan like the lid
  const bodyPlan = roundedPoly(THREE, [[[-3.0, -hw], 0.75], [[3.2, -hw], 0.12], [[3.2, hw], 0.12], [[-3.0, hw], 0.75]]);
  const upper = new THREE.ExtrudeGeometry(bodyPlan, { depth: 0.95 - 2 * bb, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelSegments: 8, curveSegments: 48 });
  upper.rotateX(-Math.PI / 2);
  upper.computeBoundingBox();
  upper.translate(0, -0.5 - upper.boundingBox.max.y, 0);
  add(upper, housing);
  // The keel below it, from the side
  // The keel is shallower than the body is long: its drop below the body is scaled by KEEL
  const KEEL = 0.7, drop = (y) => -1.32 + (y + 1.32) * KEEL;
  const A = [-1.0, -1.32], B = [1.15, drop(-3.05)], C = [1.3, drop(-4.2)], D = [3.0, drop(-4.3)];
  const profile = roundedPoly(THREE, [
    [[-1.6, -0.9], 0.02], [[-1.6, -1.2], 0.02], [A, 0.32], [B, 0.12], [C, 0.16], [D, 0.26], [[3.2, drop(-2.3)], 0.2], [[3.2, -0.9], 0.02],
  ]);
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: BW - 2 * bb, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelSegments: 8, curveSegments: 32 });
  bodyGeo.translate(0, 0, -(BW - 2 * bb) / 2);
  add(bodyGeo, housing);
  const zFace = BW / 2;

  // The sloping face over the velocity radar
  const slope = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const nSlope = new THREE.Vector3(Math.sin(slope), -Math.cos(slope), 0);   // outward, down and upstream
  const slopeLen = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const panel = add(new THREE.BoxGeometry(slopeLen * 0.84, 0.05, BW * 0.8), face);
  panel.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0).addScaledVector(nSlope, bb + 0.005);
  panel.rotation.z = slope;
  // Rebates either side of it
  for (const z of [-1, 1]) {
    const lip = add(new THREE.BoxGeometry(slopeLen * 0.84, 0.03, 0.04), housing);
    lip.position.copy(panel.position).addScaledVector(nSlope, 0.02); lip.position.z = z * BW * 0.41;
    lip.rotation.z = slope;
  }

  // The dome over the depth radar, under the upstream end
  const domeY = -1.43, domeX = -1.95;
  const d = add(new THREE.SphereGeometry(0.56, 96, 48, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), dome);
  d.position.set(domeX, domeY, 0);
  const domeRing = add(new THREE.TorusGeometry(0.6, 0.05, 24, 96), housing);
  domeRing.rotation.x = Math.PI / 2; domeRing.position.set(domeX, domeY, 0);

  // The nose: dual ultrasonic transducers on its upstream face
  const nose = Math.atan2(C[1] - B[1], C[0] - B[0]);
  const nNose = new THREE.Vector3(Math.sin(nose), -Math.cos(nose), 0);       // outward, upstream
  const noseMid = new THREE.Vector3((B[0] + C[0]) / 2, (B[1] + C[1]) / 2 + 0.05, 0).addScaledVector(nNose, bb);
  const up = new THREE.Vector3(0, 1, 0);
  const qNose = new THREE.Quaternion().setFromUnitVectors(up, nNose);
  const usPos = [];
  const noseLen = Math.hypot(C[0] - B[0], C[1] - B[1]);
  const nosePanel = add(new THREE.BoxGeometry(noseLen * 0.9, 0.04, BW * 0.82), face);
  nosePanel.position.copy(noseMid).setY((B[1] + C[1]) / 2); nosePanel.rotation.z = nose;
  for (const z of [-0.36, 0.36]) {
    const seat = add(new THREE.BoxGeometry(0.72, 0.05, 0.34), rubber);
    seat.rotation.z = nose; seat.position.copy(noseMid).setZ(z).addScaledVector(nNose, 0.02);
    const el = add(new THREE.BoxGeometry(0.6, 0.05, 0.22), gold);
    el.rotation.z = nose; el.position.copy(noseMid).setZ(z).addScaledVector(nNose, 0.04);
    usPos.push(el.position.clone());
  }

  // The pressure port beneath the nose: a stainless disc with its holes
  const portX = 2.3, portY = C[1] + (D[1] - C[1]) * ((portX - C[0]) / (D[0] - C[0])) - bb;
  const holes = document.createElement("canvas");
  holes.width = holes.height = 512;
  const hc = holes.getContext("2d");
  hc.scale(2, 2); hc.fillStyle = "#c4c8cb"; hc.fillRect(0, 0, 256, 256);
  hc.fillStyle = "#111";
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (i * i + j * j > 10) continue; hc.beginPath(); hc.arc(128 + i * 30, 128 + j * 30, 9, 0, Math.PI * 2); hc.fill(); }
  const holeTex = new THREE.CanvasTexture(holes); holeTex.colorSpace = THREE.SRGBColorSpace;
  const portFace = add(new THREE.CircleGeometry(0.27, 40), new THREE.MeshStandardMaterial({ map: holeTex, roughness: 0.35, metalness: 0.9 }));
  portFace.rotation.x = Math.PI / 2; portFace.position.set(portX, portY - 0.035, 0);
  const portRing = add(new THREE.TorusGeometry(0.29, 0.035, 12, 48), steel);
  portRing.rotation.x = Math.PI / 2; portRing.position.set(portX, portY - 0.03, 0);

  // The cable gland and its ribbed boot on the downstream end, then the cable
  const gx = 3.2 + bb, gy = -1.62;
  const along = (geo) => { geo.rotateZ(-Math.PI / 2); return geo; };    // a y-axis part, turned to run along +x
  const hex = add(along(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 6)), rubber); hex.position.set(gx + 0.08, gy, 0);
  const nut = add(along(new THREE.CylinderGeometry(0.29, 0.31, 0.3, 36)), rubber); nut.position.set(gx + 0.31, gy, 0);
  const boot = [];
  for (let i = 0; i <= 240; i++) { const t = i / 240; boot.push(new THREE.Vector2(0.26 + (0.16 - 0.26) * t + 0.028 * Math.max(0, Math.sin(t * Math.PI * 18)), t * 1.05)); }
  const bootM = add(along(new THREE.LatheGeometry(boot, 64)), rubber); bootM.position.set(gx + 0.46, gy, 0);
  const cablePath = new THREE.CatmullRomCurve3([[gx + 1.4, gy], [gx + 2.0, gy + 0.05], [gx + 2.5, gy + 0.35], [gx + 2.75, gy + 1.0], [gx + 2.85, gy + 1.9]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const fade = document.createElement("canvas"); fade.width = 256; fade.height = 1;
  const fc = fade.getContext("2d"), fg = fc.createLinearGradient(0, 0, 256, 0);
  fg.addColorStop(0, "#fff"); fg.addColorStop(0.55, "#fff"); fg.addColorStop(1, "#000");
  fc.fillStyle = fg; fc.fillRect(0, 0, 256, 1);
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x111213, roughness: 0.55, alphaMap: new THREE.CanvasTexture(fade), transparent: true });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 160, 0.14, 32), cableMat);
  group.add(cable);
  const cableStart = add(along(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 32)), new THREE.MeshStandardMaterial({ color: 0x111213, roughness: 0.55 })); cableStart.position.set(gx + 1.4, gy, 0);

  // The label on the labelled side, its upstream edge cut parallel to the slope
  const lab = { x0: -0.35, x1: 2.95, y0: -2.18, y1: -0.82 };
  const lshape = new THREE.Shape();
  lshape.moveTo(lab.x0, lab.y1); lshape.lineTo(lab.x1, lab.y1); lshape.lineTo(lab.x1, lab.y0); lshape.lineTo(1.0, lab.y0); lshape.closePath();
  const lgeo = new THREE.ShapeGeometry(lshape);
  const pos = lgeo.attributes.position, uv = lgeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - lab.x0) / (lab.x1 - lab.x0), (pos.getY(i) - lab.y0) / (lab.y1 - lab.y0));
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 2048; labelCanvas.height = Math.round(2048 * (lab.y1 - lab.y0) / (lab.x1 - lab.x0));
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 16; holeTex.anisotropy = 16;
  const label = new THREE.Mesh(lgeo, new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.5, metalness: 0 }));
  label.position.z = zFace + 0.004; label.receiveShadow = true;
  group.add(label);
  const labelReady = drawLabel(labelCanvas).then(() => { labelTex.needsUpdate = true; });

  // Where the pins ride, each just proud of its sensor
  const anchor = (p) => { const o = new THREE.Object3D(); o.position.copy(p); group.add(o); return o; };
  const slopeMid = new THREE.Vector3((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0);
  const anchors = {
    1: anchor(slopeMid.clone().addScaledVector(nSlope, bb + 0.12)),
    2: anchor(new THREE.Vector3(domeX, domeY - 0.66, 0)),
    3: anchor(noseMid.clone().addScaledVector(nNose, 0.14)),
    4: anchor(new THREE.Vector3(portX, portY - 0.14, 0)),
  };

  // What each sensor sends out, shown when it is picked
  const beams = {
    1: beam(THREE, group, slopeMid.clone().addScaledVector(nSlope, bb + 0.03), nSlope.clone().add(new THREE.Vector3(-0.25, 0, 0)).normalize(), 4.2, 12, 6, RADAR),
    2: beam(THREE, group, new THREE.Vector3(domeX, domeY - 0.5, 0), new THREE.Vector3(0, -1, 0), 3.6, 7, 5, RADAR),
    3: beamPair(THREE, group, usPos.map((p) => p.clone().addScaledVector(nNose, 0.04)), nNose, 4.6, 4, SONIC),
    4: ripple(THREE, group, new THREE.Vector3(portX, portY - 0.05, 0), SONIC),
  };

  // Frame on the housing alone, so the trailing cable doesn't shrink it
  const box = new THREE.Box3();
  [lidGeo, upper, bodyGeo].forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  return { group, solids, anchors, beams, centre: sphere.center, radius: sphere.radius, labelReady };
}

// A rounded rectangle centred on the origin
function roundedRect(THREE, w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// A closed polygon with each corner rounded: [[x, y], radius]
function roundedPoly(THREE, pts) {
  const s = new THREE.Shape(), n = pts.length;
  const P = (i) => pts[(i + n) % n][0];
  const toward = (a, b, d) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [a[0] + dx / l * d, a[1] + dy / l * d]; };
  for (let i = 0; i < n; i++) {
    const [p, r] = pts[i], prev = P(i - 1), next = P(i + 1);
    const a = toward(p, prev, r), b = toward(p, next, r);
    if (i === 0) s.moveTo(...a); else s.lineTo(...a);
    s.quadraticCurveTo(p[0], p[1], ...b);
  }
  s.closePath();
  return s;
}

// A soft cone from `from` along `dir`: `a` degrees wide along the flow, `b` across
function beam(THREE, parent, from, dir, len, a, b, color) {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(1, 1, 96, 1, true);
  geo.translate(0, -0.5, 0);   // apex at the origin, opening down -y
  const fade = gradientTex(THREE);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, alphaMap: fade, side: THREE.DoubleSide, blending: THREE.NormalBlending, depthWrite: false });
  const cone = new THREE.Mesh(geo, mat);
  const rA = Math.tan(THREE.MathUtils.degToRad(a)) * len, rB = Math.tan(THREE.MathUtils.degToRad(b)) * len;
  cone.scale.set(rA, len, rB);
  const core = new THREE.Mesh(geo, mat.clone());
  core.scale.set(rA * 0.45, len, rB * 0.45);
  g.add(cone, core);
  g.position.copy(from);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  // Pulses running out along the beam
  const pulses = [0, 1, 2].map(() => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 12, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.NormalBlending, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    return ring;
  });
  g.visible = false;
  g.userData = {
    w: 0,
    update(w, t) {
      cone.material.opacity = 0.34 * w; core.material.opacity = 0.42 * w;
      pulses.forEach((ring, i) => {
        const f = (t * 0.6 + i / 3) % 1, d = f * len;
        ring.position.y = -d;
        ring.scale.set(rA * f + 0.001, rB * f + 0.001, 1);
        ring.material.opacity = w * 0.85 * Math.sin(Math.PI * f);
      });
    },
  };
  parent.add(g);
  return g;
}
function beamPair(THREE, parent, froms, dir, len, a, color) {
  const g = new THREE.Group();
  const kids = froms.map((p) => beam(THREE, g, p, dir, len, a, a, color));
  kids.forEach((k) => { k.visible = true; });
  g.visible = false;
  g.userData = { w: 0, update(w, t) { kids.forEach((k, i) => k.userData.update(w, t + i * 0.17)); } };
  parent.add(g);
  return g;
}
// Pressure reads the head of water over the port: rings spreading from it
function ripple(THREE, parent, at, color) {
  const g = new THREE.Group();
  g.position.copy(at);
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.NormalBlending, depthWrite: false }));
    m.rotation.x = Math.PI / 2;
    g.add(m);
    return m;
  });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.NormalBlending, depthWrite: false }));
  g.add(glow);
  g.visible = false;
  g.userData = {
    w: 0,
    update(w, t) {
      glow.material.opacity = 0.45 * w * (0.75 + 0.25 * Math.sin(t * 4));
      rings.forEach((m, i) => {
        const f = (t * 0.45 + i / 3) % 1;
        m.scale.setScalar(0.3 + f * 1.6);
        m.position.y = -f * 0.4;
        m.material.opacity = w * 0.75 * (1 - f);
      });
    },
  };
  parent.add(g);
  return g;
}
let gradCache;
function gradientTex(THREE) {
  if (gradCache) return gradCache;
  const c = document.createElement("canvas"); c.width = 1; c.height = 256;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
  // Cone uv v runs from the open end (0) to the apex (1)
  g.addColorStop(0, "#000"); g.addColorStop(0.45, "#777"); g.addColorStop(1, "#fff");
  x.fillStyle = g; x.fillRect(0, 0, 1, 256);
  return (gradCache = new THREE.CanvasTexture(c));
}

// The rating label, after the one on the product
async function drawLabel(cv) {
  const x = cv.getContext("2d"), W = cv.width, H = cv.height;
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#e3e6e6"); g.addColorStop(1, "#c9cdcd");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const logo = new Image();
  logo.src = new URL("../img/eds-logo-colour.png", import.meta.url).href;
  try { await logo.decode(); x.drawImage(logo, 0.08 * W, 0.07 * H, 0.34 * W, 0.34 * W * logo.naturalHeight / logo.naturalWidth); } catch { /* the label reads without it */ }
  x.strokeStyle = "rgba(29, 42, 42, .35)"; x.lineWidth = W * 0.003;
  x.beginPath(); x.moveTo(0.012 * W, 0.02 * H); x.lineTo(0.988 * W, 0.02 * H); x.lineTo(0.988 * W, 0.98 * H); x.lineTo(0.42 * W, 0.98 * H); x.stroke();
  const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  x.fillStyle = "#1d2a2a"; x.textAlign = "right"; x.textBaseline = "alphabetic";
  x.font = `700 ${Math.round(H * 0.2)}px ${font}`;
  x.fillText("E-Flow 3", 0.95 * W, 0.3 * H);
  x.font = `500 ${Math.round(H * 0.062)}px ${font}`;
  x.fillText("Dual mode sewer flowmeter", 0.95 * W, 0.4 * H);
  x.fillStyle = "#2b3636";
  x.font = `500 ${Math.round(H * 0.07)}px ${font}`;
  x.fillText("OUTPUT  RS485 Modbus RTU", 0.95 * W, 0.62 * H);
  x.font = `400 ${Math.round(H * 0.052)}px ${font}`;
  x.fillText("www.e-d-s.com.au", 0.95 * W, 0.88 * H);
}

// A fine, random grain as a normal map and a roughness map, tiled small, so
// the moulded plastic holds detail up close instead of looking airbrushed
function grainMaps(THREE) {
  const N = 512, h = new Float32Array(N * N);
  for (let i = 0; i < h.length; i++) h[i] = Math.random();
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // soften to a satin grain
    const i = y * N + x; h[i] = (h[i] * 2 + h[y * N + (x + 1) % N] + h[((y + 1) % N) * N + x]) / 4;
  }
  const nc = document.createElement("canvas"); nc.width = nc.height = N;
  const rc = document.createElement("canvas"); rc.width = rc.height = N;
  const nd = nc.getContext("2d").createImageData(N, N), rd = rc.getContext("2d").createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    const len = Math.hypot(dx * 4, dy * 4, 1), o = i * 4;
    nd.data[o] = (-dx * 4 / len * 0.5 + 0.5) * 255; nd.data[o + 1] = (-dy * 4 / len * 0.5 + 0.5) * 255; nd.data[o + 2] = (1 / len * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
    const r = 200 + (h[i] - 0.5) * 70; rd.data[o] = rd.data[o + 1] = rd.data[o + 2] = r; rd.data[o + 3] = 255;
  }
  nc.getContext("2d").putImageData(nd, 0, 0); rc.getContext("2d").putImageData(rd, 0, 0);
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 16; return t; };
  return { normal: tex(nc), rough: tex(rc) };
}
