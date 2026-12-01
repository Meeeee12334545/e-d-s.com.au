// Product models in 3D. On products/e-flow-3.html (data-model3d="eflow") the
// "Four Sensors in One" figure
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
//
// On products/evo-av.html (data-model3d="evo") the same viewer shows EVO AV,
// whose outer form is EDS's CAD packed by tools/evo_model.py into
// assets/models/evo-av.bin (fetched with Three.js); its cable elbow and cable
// are drawn here. Each model brings its own views, hint and accessible name.

const fig = document.querySelector("[data-model3d]");
const stage = fig?.querySelector(".anat-img");
const hasGL = (() => {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch { return false; }
})();

if (fig && stage && hasGL && !navigator.connection?.saveData) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    start().catch((err) => { console.warn("3D model:", err); fig.classList.remove("is-3d"); });
  }, { rootMargin: "600px 0px" });
  io.observe(fig);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const RADAR = 0x45c97a, SONIC = 0x38bdf8;   // radar pair green, ultrasonic and pressure blue

async function start() {
  const THREE = await import("./vendor/three.module.min.js");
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
  // The studio is captured at 1024 px a face, so reflections in the dome, the
  // gold and the clear coat stay crisp rather than PMREM's default 256
  const studio = studioScene(THREE);
  const cubeRT = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 100, cubeRT).update(renderer, studio);
  scene.environment = pmrem.fromCubemap(cubeRT.texture).texture;
  cubeRT.dispose(); pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 5, 6);
  const rim = new THREE.DirectionalLight(0xffffff, 2.4);
  rim.position.set(2, 3, -6);
  const under = new THREE.DirectionalLight(0xdff3ef, 0.7);
  under.position.set(0, -6, 2);
  // Real shadows from the key light: the lid shades the body, the nose shades the port
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;   // soft-edged, so creases darken gently like real occlusion
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 5; key.shadow.blurSamples = 8;
  // A broad overhead light whose very soft shadow fills the creases: under the
  // lid overhang, where the keel meets the body, round the dome and the gland
  const top = new THREE.DirectionalLight(0xffffff, 0.9);
  top.position.set(0.6, 9, 1.2);
  top.castShadow = true;
  top.shadow.mapSize.set(1024, 1024);
  Object.assign(top.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
  top.shadow.bias = -0.0004; top.shadow.normalBias = 0.03; top.shadow.radius = 7; top.shadow.blurSamples = 10;
  scene.add(key, top, rim, under);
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
  const M = fig.dataset.model3d === "evo" ? await buildEvo(THREE) : buildModel(THREE);
  holder.add(M.group);
  holder.position.copy(M.centre).add(new THREE.Vector3(M.offset ?? 0.5, 0, 0)).multiplyScalar(-1);   // E-Flow 3 sits a touch right of the body, to balance the cable rising beside it
  // How far below the centre the floor lies: a flat sensor sits much nearer it
  const floorY = M.floor ?? M.radius * 0.74;
  shadow.scale.set(M.radius * 1.9, M.radius * 0.55, 1);
  shadow.position.set(0, -floorY - M.radius * 0.06, -0.5);
  shadow.material.opacity = 0.45;   // a faint ambient pool; the contact shadow below carries the shape
  // A contact shadow, as in a product shot: each frame the sensor's outline seen
  // from above is drawn into a small texture and blurred, and that lies under
  // the sensor, so the shadow has its shape and turns with it
  const SS = 512, CW = M.radius * 1.4, CD = M.radius * 0.9;   // with room round the outline, so the blur never meets an edge
  const rtA = new THREE.WebGLRenderTarget(SS, SS), rtB = new THREE.WebGLRenderTarget(SS, SS);
  const topCam = new THREE.OrthographicCamera(-CW, CW, CD * 1.8, -CD * 1.8, 0.1, 40);   // drawn deeper than the plane, so the shadow is foreshortened front to back and stays on the canvas
  topCam.up.set(0, 0, -1);
  const silhouette = new THREE.MeshBasicMaterial({ color: 0xffffff });   // white: an alpha map reads the green channel
  const blur = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ float w[5]; w[0]=0.227027; w[1]=0.1945946; w[2]=0.1216216; w[3]=0.054054; w[4]=0.016216; vec4 c = texture2D(tex, vUv) * w[0]; for (int i = 1; i < 5; i++) { c += texture2D(tex, vUv + dir * float(i)) * w[i]; c += texture2D(tex, vUv - dir * float(i)) * w[i]; } gl_FragColor = c; }",
    depthTest: false, depthWrite: false,
  });
  const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur));
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, CD * 2), new THREE.MeshBasicMaterial({ color: 0x0e1716, transparent: true, opacity: 0.2, depthWrite: false }));
  contact.material.alphaMap = rtA.texture;   // the silhouette's coverage is the shadow
  contact.rotation.x = -Math.PI / 2 + 0.16;   // a floor seen from near eye level, so it lies flat
  scene.add(contact);
  const clearColour = new THREE.Color();
  function drawContact() {
    contact.position.set(panX, panY - floorY, -0.5);
    topCam.position.set(panX, 20, 0); topCam.lookAt(panX, 0, 0);
    const hidden = [shadow, contact, ...Object.values(M.beams), ...(M.fx?.objects || [])].map((o) => [o, o.visible]);
    hidden.forEach(([o]) => { o.visible = false; });
    renderer.getClearColor(clearColour); const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    scene.overrideMaterial = silhouette;
    renderer.shadowMap.autoUpdate = false;   // the outline needs no shadows: don't redraw the shadow maps for it
    renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(scene, topCam);
    scene.overrideMaterial = null;
    for (const spread of [3, 6, 11]) {   // widening passes: a soft, deep blur from a cheap kernel
      blur.uniforms.tex.value = rtA.texture; blur.uniforms.dir.value.set(spread / SS, 0);
      renderer.setRenderTarget(rtB); renderer.render(quadScene, quadCam);
      blur.uniforms.tex.value = rtB.texture; blur.uniforms.dir.value.set(0, spread / SS);
      renderer.setRenderTarget(rtA); renderer.render(quadScene, quadCam);
    }
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    renderer.setClearColor(clearColour, alpha);
    hidden.forEach(([o, v]) => { o.visible = v; });
  }

  // Views, as [pitch, yaw]: how the model sits by default and to face each sensor
  const VIEWS = M.views || { 0: [-0.16, 0.42], 1: [-0.45, 0.7], 2: [-0.9, 0.3], 3: [-0.22, 0.82], 4: [-0.95, -0.4], "1,2": [-0.62, 0.5], "3,4": [-0.7, 0.85] };   // "1,2": a pair shown together
  const viewQ = (n) => new THREE.Quaternion().setFromEuler(new THREE.Euler(VIEWS[n][0], VIEWS[n][1], 0, "XYZ"));
  spin.quaternion.copy(viewQ(0));
  let target = null;     // quaternion the spin is easing to, if any
  let active = [];       // the sensors picked: none, one, or a pair
  let cycle = null;      // pairs the view takes turns between until someone takes over: { groups, i, at }

  // Pins: the figure's own numbered spans, now placed by projection
  const pins = [...stage.querySelectorAll(".anat-pin")].map((el) => ({ el, n: +el.textContent.trim() }));
  const keyItems = [...fig.querySelectorAll(".anat-pair li")];

  // Hint
  const hint = document.createElement("p");
  hint.className = "anat-hint";
  const [tapHint, pickHint] = M.hint || ["Tap a sensor to see it work.", "Pick a sensor to see it work."];
  hint.textContent = matchMedia("(pointer: coarse)").matches ? `Drag to turn, two fingers to move or zoom. ${tapHint}` : `Drag to turn, right-drag to move. ${pickHint}`;
  plate.after(hint);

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
    // Supersampled (2x to 3x), within a budget of about 10 million pixels so a big
    // canvas stays smooth
    renderer.setPixelRatio(Math.min(clamp((window.devicePixelRatio || 1) * 1.5, 2, 3), Math.sqrt(10e6 / (W * H))));
    renderer.setSize(W, H, false);
    const c = canvas.getBoundingClientRect(), s = stage.getBoundingClientRect();
    const sx = s.left - c.left + s.width / 2, sy = s.top - c.top + s.height / 2;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - sx, H / 2 - sy, W, H);
    // On-screen diameter of the body's sphere, from the stage's width alone, so the
    // model is the same size in any window of the same width, whatever its height
    const fitPx = s.width * (s.width < 700 ? 0.86 : 0.7);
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
    shadow.position.x = panX; shadow.position.y = panY - floorY - M.radius * 0.06;
    pivot.scale.setScalar(0.92 + 0.08 * intro);

    // Taking turns between the pairs, while nobody has a hand on it (the clock
    // only runs while the model is drawn, so it waits off screen)
    if (cycle && !dragging) {
      cycle.at += dt;
      if (cycle.at > 5.5) { cycle.at = 0; cycle.i = (cycle.i + 1) % cycle.groups.length; show(cycle.groups[cycle.i]); }
    }

    // Beams for the chosen sensors fade in and pulse
    beamT += dt;
    for (const [n, b] of Object.entries(M.beams)) {
      const on = active.includes(+n);
      b.userData.w += ((on ? 1 : 0) - b.userData.w) * (1 - Math.exp(-dt * 5));
      b.visible = b.userData.w > 0.01;
      if (b.visible) b.userData.update(b.userData.w, beamT);
    }
    if (M.fx) {
      const W = (n) => M.beams[n]?.userData.w || 0;
      M.fx.update(Math.max(W(1), W(2)), Math.max(W(3), W(4)), beamT, dt, renderer.getPixelRatio());
    }

    drawContact();
    renderer.render(scene, camera);
    placePins();
    if (visible && !dead && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && visible && ready && !dead && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  const poke = () => { lastInput = performance.now(); cycle = null; fig.classList.add("is-touched"); wake(); };   // any hand on it ends the cycle

  // Choosing a sensor
  function show(ns) {
    active = [].concat(ns || []).filter(Boolean);
    target = viewQ(VIEWS[active.join(",")] ? active.join(",") : active[0] || 0);
    vx = vy = 0;
    pins.forEach((p) => p.el.classList.toggle("is-on", active.includes(p.n)));
    keyItems.forEach((li) => {
      const b = li.querySelector("button");
      const on = !!b && active.includes(+b.dataset.n);
      li.classList.toggle("is-on", on);
      b?.setAttribute("aria-pressed", String(on));
    });
    fig.querySelectorAll(".anat-pair").forEach((pair) => {
      const ns = [...pair.querySelectorAll(".anat-pick")].map((b) => +b.dataset.n);
      pair.classList.toggle("is-on", ns.length > 0 && ns.every((n) => active.includes(n)));
    });
  }
  function select(n) { show(active.length === 1 && active[0] === n ? [] : [n]); poke(); }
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
  // A part the page picks to start on (data-selected), facing it from the first frame
  const first = +fig.dataset.selected || 0;
  if (VIEWS[first]) { show(first); spin.quaternion.copy(target); target = null; }
  // Or pairs to take turns between (data-cycle="1,2;3,4"): normal flow, then
  // surcharge, a few seconds each, until someone turns it or picks a sensor
  const groups = (fig.dataset.cycle || "").split(";").map((g) => g.split(",").map(Number).filter(Boolean)).filter((g) => g.length);
  if (groups.length > 1) {
    show(groups[0]); spin.quaternion.copy(target); target = null;
    cycle = { groups, i: 0, at: 0 };
  }

  // Drag to turn (one pointer), pinch to zoom (two)
  stage.querySelector("img")?.setAttribute("draggable", "false");
  stage.addEventListener("dragstart", (e) => e.preventDefault());
  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", M.label || "3D model of E-Flow 3. Drag, or use the arrow keys, to turn it. Right-drag or shift-drag to move it, double-click to reset. Pick a sensor in the list to turn the model to it.");
  const pointers = new Map();
  let lastX = 0, lastY = 0, lastT = 0, pinch = 0, pinchMid = null, travel = 0;
  // Moving it: screen pixels to world units at the model's distance, kept on the plate
  const panBy = (dx, dy) => {
    const u = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / (canvas.clientHeight || 1);
    const lim = M.radius * 0.9;
    panTX = clamp(panTX + dx * u, -lim * 1.6, lim * 1.6); panTY = clamp(panTY - dy * u, -lim, lim);
  };
  const resetView = () => { show([]); zoomT = 1; panTX = panTY = 0; vx = vy = 0; };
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
  const scuff = scratchMap(THREE);   // faint micro-scratches in the clear coat, seen only where it catches the light
  const housing = new THREE.MeshPhysicalMaterial({ color: 0x272a2d, map: grain.tone, roughness: 0.58, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.55, normalMap: grain.normal, normalScale: new THREE.Vector2(0.2, 0.2), roughnessMap: grain.rough , clearcoatNormalMap: scuff, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35) });
  const lid = new THREE.MeshPhysicalMaterial({ color: 0x1f2124, map: grain.tone, roughness: 0.48, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4, normalMap: grain.normal, normalScale: new THREE.Vector2(0.14, 0.14), roughnessMap: grain.rough , clearcoatNormalMap: scuff, clearcoatNormalScale: new THREE.Vector2(0.35, 0.35) });
  const face = new THREE.MeshStandardMaterial({ color: 0x6b7175, roughness: 0.55, metalness: 0 });   // the windows' lighter grey, as in the photo
  const dome = new THREE.MeshPhysicalMaterial({ color: 0x0f1011, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  // Brushed: the highlight stretches along the grain, as on real plated and machined parts
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd2a94f, roughness: 0.3, metalness: 1, anisotropy: 0.7, anisotropyRotation: Math.PI / 2 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xb9bec2, roughness: 0.28, metalness: 1, anisotropy: 0.6 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x5a5f63, roughness: 0.35, metalness: 1 });
  // the lofted keel carries its own colours: housing black, and the sloping
  // window's lighter grey where the chamfer runs
  const keelMat = housing.clone(); keelMat.vertexColors = true; keelMat.color.set(0xffffff);
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.72, normalMap: grain.normal, normalScale: new THREE.Vector2(0.3, 0.3) });

  // The lid, after EDS's CAD: a taller pillow-edged slab in plan, a flat top
  // plate with six threaded brass inserts for the bracket, short vertical grip
  // slots along its sides and a parting band near its base
  const lidH = 1.05, lbt = 0.34, lbs = 0.3;              // height, edge rounding up and across
  const L = 6.96 - 2 * lbs, W = 2.96 - 2 * lbs, R = 0.95; // outer size stays 6.96 by 2.96
  const plan = roundedRect(THREE, L, W, R);
  const lidGeo = new THREE.ExtrudeGeometry(plan, { depth: lidH - 2 * lbt, bevelEnabled: true, bevelThickness: lbt, bevelSize: lbs, bevelSegments: 16, curveSegments: 96 });
  lidGeo.rotateX(-Math.PI / 2);   // extrude up the y axis
  lidGeo.computeBoundingBox();
  lidGeo.translate(0, -lidGeo.boundingBox.max.y, 0);
  add(lidGeo, lid);
  const seamGeo = new THREE.ExtrudeGeometry(roundedRect(THREE, L + 2 * lbs + 0.012, W + 2 * lbs + 0.012, R + lbs), { depth: 0.022, bevelEnabled: false, curveSegments: 64 });
  seamGeo.rotateX(-Math.PI / 2);
  const seam = new THREE.Mesh(seamGeo, new THREE.MeshStandardMaterial({ color: 0x050606, roughness: 0.9 }));
  seam.position.y = -lidH * 0.8;   // the groove low on the lid, as in the photograph
  group.add(seam);
  // The top plate and its inserts
  const plateMat = lid.clone(); plateMat.roughness = 0.34; plateMat.clearcoatNormalScale = new THREE.Vector2(0.06, 0.06);   // a big flat face shows scratches most, so fewer here
  add(roundedBox(THREE, 4.9, 0.04, 1.8, 0.28), plateMat).position.set(0.05, 0.006, 0);
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8874a, roughness: 0.32, metalness: 1, anisotropy: 0.4 });
  const insert = new THREE.CylinderGeometry(0.1, 0.1, 0.03, 40), bore = new THREE.CylinderGeometry(0.058, 0.058, 0.034, 24);
  const boreMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.7 });
  for (const x of [-1.5, 0.05, 1.6]) for (const z of [-0.46, 0.46]) {
    add(insert, brass).position.set(x, 0.033, z);
    add(bore, boreMat).position.set(x, 0.035, z);
  }
  // Grip slots down each long side
  const slotGeo = roundedBox(THREE, 0.1, 0.03, 0.3, 0.045); slotGeo.rotateX(Math.PI / 2);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.75 });
  const wallZ = W / 2 + lbs;
  for (let x = -2.4; x <= 2.41; x += 0.8) for (const side of [-1, 1]) add(slotGeo, slotMat).position.set(x, -lidH / 2, side * (wallZ - 0.006));

  // The body and keel: the side profile, extruded across
  const BW = 1.9, bb = 0.13, hw = BW / 2 - bb;
  // The body under the lid, rounded at its upstream end in plan like the lid
  const bodyPlan = roundedPoly(THREE, [[[-3.0, -hw], 0.75], [[3.12, -hw], 0.12], [[3.12, hw], 0.12], [[-3.0, hw], 0.75]]);   // its end stays inside the keel's back face
  const upper = new THREE.ExtrudeGeometry(bodyPlan, { depth: 0.95 - 2 * bb, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelSegments: 8, curveSegments: 48 });
  upper.rotateX(-Math.PI / 2);
  upper.computeBoundingBox();
  upper.translate(0, -0.5 - upper.boundingBox.max.y, 0);
  add(upper, housing).userData.taper = true;
  // a moulded fillet where the body meets the underside of the lid
  { const pts = bodyPlan.getPoints(48), n = pts.length, ring = [];
    for (let i = 0; i < n; i++) {
      const a0 = pts[(i - 1 + n) % n], a1 = pts[(i + 1) % n], tx = a1.x - a0.x, ty = a1.y - a0.y, l = Math.hypot(tx, ty) || 1;
      ring.push(new THREE.Vector3(pts[i].x + (ty / l) * (bb - 0.02), -lidH - 0.015, -(pts[i].y - (tx / l) * (bb - 0.02))));
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 192, 0.12, 12, true), housing); }
  // The keel below it, from the side, measured off the product photograph
  // (scaled to the lid's length; each point sits a bevel inside the outline):
  // the sloping window from the pod's underside down to the nose at about
  // 33 degrees, the nose's short steep front, a flat bottom and a well
  // rounded corner up into a back face nearly flush with the lid's end
  const A = [-0.7, -2.2], B = [1.4, -3.6], C = [1.72, -4.15], D = [3.28, -4.2];
  const profile = roundedPoly(THREE, [
    [[-1.0, -0.9], 0.02], [[-1.0, -2.0], 0.02], [A, 0.35], [B, 0.14], [C, 0.2], [D, 0.5], [[3.28, -0.9], 0.02],
  ]);
  // a deeper rounding across its side edges than out, as a moulding has
  const bt = 0.24;
  const bodyGeo = keelHull(THREE, { BW, lidH, top: -0.9,
    // the outline seen from the side, measured off the photograph (200 mm long)
    outline: roundedPoly(THREE, [[[-1.0, -0.9], 0.02], [[-1.0, -2.3], 0.02], [[-0.68, -2.34], 0.35], [[1.45, -3.73], 0.15], [[1.8, -4.27], 0.2], [[3.41, -4.33], 0.55], [[3.41, -0.9], 0.02]]),
    // the sloping window's upper edge on each side: from just under the lid
    // down to the top of the nose, where the photo's light band begins
    chamfer: [[-0.87, -1.16], [1.45, -3.03]], chamferTo: 0.5,
    colours: [0x272a2d, 0x6b7175] });
  add(bodyGeo, keelMat);
  const zFace = BW / 2;
  // The pod under the upstream end that carries the dome, from the photograph:
  // flush with the lid's end, down to about half the unit's height, its
  // bottom corner a big round, running back to where the sloping window starts
  { const podProfile = roundedPoly(THREE, [[[-3.22, -0.6], 0.02], [[-3.22, -2.19], 0.95], [[-0.95, -2.19], 0.02], [[-0.95, -0.6], 0.02]]);   // ends where the sloping window begins
    const pod = new THREE.ExtrudeGeometry(podProfile, { depth: BW - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: bb, bevelSegments: 12, curveSegments: 48 });
    pod.translate(0, 0, -(BW - 2 * bt) / 2);
    add(pod, housing).userData.taper = true; }

  // The sloping face over the velocity radar
  const slope = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const nSlope = new THREE.Vector3(Math.sin(slope), -Math.cos(slope), 0);   // outward, down and upstream
  const slopeLen = Math.hypot(B[0] - A[0], B[1] - A[1]);
  // (the window itself is the lofted keel's light chamfer)

  // The dome over the depth radar, under the upstream end
  // a shallow gloss cap set into the pod's underside, as in the photograph
  const podBottom = -2.32, domeR = 0.62, domeCap = 0.4, domeA = Math.acos((domeR - domeCap) / domeR);
  const domeX = -1.9, domeY = podBottom + domeR - domeCap, domeBottom = podBottom - domeCap;
  const d = add(new THREE.SphereGeometry(domeR, 96, 48, 0, Math.PI * 2, Math.PI - domeA, domeA), dome);
  d.position.set(domeX, domeY, 0);
  const domeRing = add(new THREE.TorusGeometry(domeR * Math.sin(domeA) + 0.02, 0.045, 24, 96), housing);
  domeRing.rotation.x = Math.PI / 2; domeRing.position.set(domeX, podBottom - 0.005, 0);

  // The nose: a grey face on its upstream side, carrying the ultrasonic pair
  const nose = Math.atan2(C[1] - B[1], C[0] - B[0]);
  const nNose = new THREE.Vector3(Math.sin(nose), -Math.cos(nose), 0);       // outward, upstream
  const noseMid = new THREE.Vector3((B[0] + C[0]) / 2, (B[1] + C[1]) / 2 + 0.05, 0).addScaledVector(nNose, bb);
  const up = new THREE.Vector3(0, 1, 0);
  const qNose = new THREE.Quaternion().setFromUnitVectors(up, nNose);
  const noseLen = Math.hypot(C[0] - B[0], C[1] - B[1]);
  const nosePanel = add(roundedBox(THREE, noseLen * 0.9, 0.05, BW * 0.82, 0.05), face);
  nosePanel.position.copy(noseMid).setY((B[1] + C[1]) / 2); nosePanel.rotation.z = nose; nosePanel.userData.taper = true;

  // The pressure port beneath the nose: a stainless disc with its holes
  const portX = 2.3, portY = C[1] + (D[1] - C[1]) * ((portX - C[0]) / (D[0] - C[0])) - bb;
  const holes = document.createElement("canvas");
  holes.width = holes.height = 1024;
  const hc = holes.getContext("2d");
  hc.scale(4, 4); hc.fillStyle = "#c4c8cb"; hc.fillRect(0, 0, 256, 256);
  hc.fillStyle = "#111";
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (i * i + j * j > 10) continue; hc.beginPath(); hc.arc(128 + i * 30, 128 + j * 30, 9, 0, Math.PI * 2); hc.fill(); }
  const holeTex = new THREE.CanvasTexture(holes); holeTex.colorSpace = THREE.SRGBColorSpace;
  const portFace = add(new THREE.CircleGeometry(0.27, 40), new THREE.MeshStandardMaterial({ map: holeTex, roughness: 0.35, metalness: 0.9 }));
  portFace.rotation.x = Math.PI / 2; portFace.position.set(portX, portY - 0.035, 0);
  const portRing = add(new THREE.TorusGeometry(0.29, 0.035, 12, 48), steel);
  portRing.rotation.x = Math.PI / 2; portRing.position.set(portX, portY - 0.03, 0);

  // The cable gland and its ribbed boot on the downstream end, then the cable
  const gx = 3.28 + bb, gy = -2.2;   // halfway down the back face, as in the photograph
  const along = (geo) => { geo.rotateZ(-Math.PI / 2); return geo; };    // a y-axis part, turned to run along +x
  // a small, low-profile gland: the unit is 200 mm long, so a unit here is about 29 mm
  const hex = add(along(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 6)), rubber); hex.position.set(gx + 0.045, gy, 0);
  const nut = add(along(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 36)), rubber); nut.position.set(gx + 0.17, gy, 0);
  const boot = [];
  for (let i = 0; i <= 240; i++) { const t = i / 240; boot.push(new THREE.Vector2(0.18 + (0.12 - 0.18) * t + 0.016 * Math.max(0, Math.sin(t * Math.PI * 12)), t * 0.55)); }
  const bootM = add(along(new THREE.LatheGeometry(boot, 64)), rubber); bootM.position.set(gx + 0.25, gy, 0);
  // The cable as installed: out of the boot, a smooth bend, then straight up
  // past the lid towards the logger at the top of the manhole. It thins out
  // softly above the sensor, well before the edge of the canvas
  const cablePath = new THREE.CatmullRomCurve3([
    [gx + 0.78, gy, 0], [gx + 1.08, gy + 0.05, 0], [gx + 1.32, gy + 0.3, 0], [gx + 1.44, gy + 0.8, 0], [gx + 1.47, gy + 1.7, 0], [gx + 1.48, gy + 2.9, 0], [gx + 1.49, gy + 4.4, 0],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const fade = document.createElement("canvas"); fade.width = 512; fade.height = 1;
  const fc = fade.getContext("2d"), fg = fc.createLinearGradient(0, 0, 512, 0);
  for (let k = 0; k <= 10; k++) { const t = k / 10, a = t < 0.5 ? 1 : 1 - Math.pow((t - 0.5) / 0.5, 1.4); fg.addColorStop(t, `rgb(${Math.round(a * 255)},${Math.round(a * 255)},${Math.round(a * 255)})`); }
  fc.fillStyle = fg; fc.fillRect(0, 0, 512, 1);
  const print = document.createElement("canvas"); print.width = 2048; print.height = 64;
  const pc = print.getContext("2d");
  pc.fillStyle = "#151617"; pc.fillRect(0, 0, 2048, 64);
  pc.fillStyle = "#3f4345"; pc.font = '600 18px "Helvetica Neue", Arial, sans-serif'; pc.textBaseline = "middle";
  for (let i = 0; i < 4; i++) pc.fillText("EDS  E-FLOW 3  SENSOR CABLE", 40 + i * 520, 32);
  const printTex = new THREE.CanvasTexture(print); printTex.colorSpace = THREE.SRGBColorSpace; printTex.anisotropy = 16;
  printTex.wrapS = printTex.wrapT = THREE.RepeatWrapping; printTex.repeat.set(2, 1);
  const cableMat = new THREE.MeshPhysicalMaterial({ map: printTex, roughness: 0.5, sheen: 0.4, sheenRoughness: 0.6, sheenColor: 0x555a5e, alphaMap: new THREE.CanvasTexture(fade), transparent: true, depthWrite: false });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 240, 0.11, 32), cableMat);
  cable.castShadow = true; group.add(cable);
  const cableStart = add(along(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 32)), new THREE.MeshPhysicalMaterial({ map: printTex, roughness: 0.5 })); cableStart.position.set(gx + 0.8, gy, 0);
  // The label on the labelled side, its upstream edge cut parallel to the slope
  const lab = { x0: 0.05, x1: 3.05, y0: -2.42, y1: -1.18, xb: 1.25 };   // where the photo has it; xb: its bottom-left, on the cut
  const lshape = roundedPoly(THREE, [[[lab.x0, lab.y1], 0.05], [[lab.x1, lab.y1], 0.06], [[lab.x1, lab.y0], 0.06], [[lab.xb, lab.y0], 0.05]]);
  const lgeo = new THREE.ExtrudeGeometry(lshape, { depth: 0.012, bevelEnabled: false, curveSegments: 12 });   // a real label has an edge
  const pos = lgeo.attributes.position, uv = lgeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - lab.x0) / (lab.x1 - lab.x0), (pos.getY(i) - lab.y0) / (lab.y1 - lab.y0));
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 4096; labelCanvas.height = Math.round(4096 * (lab.y1 - lab.y0) / (lab.x1 - lab.x0));
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = 16; holeTex.anisotropy = 16;
  // Moulded lettering on the far side, raised from the housing like the real moulding
  const mould = document.createElement("canvas"); mould.width = 2048; mould.height = 512;
  const mc = mould.getContext("2d");
  mc.fillStyle = "#000"; mc.fillRect(0, 0, 2048, 512);
  mc.fillStyle = "#fff"; mc.textAlign = "center"; mc.textBaseline = "middle";
  mc.font = '700 210px "Helvetica Neue", Arial, sans-serif'; mc.fillText("E-FLOW 3", 1024, 200);
  mc.font = '600 80px "Helvetica Neue", Arial, sans-serif'; mc.fillText("ENVIRONMENTAL DATA SERVICES", 1024, 400);
  mc.filter = "blur(3px)"; mc.drawImage(mould, 0, 0);
  const mouldTex = new THREE.CanvasTexture(mould);
  const mouldMat = housing.clone();
  Object.assign(mouldMat, { bumpMap: mouldTex, bumpScale: 3, transparent: true, alphaMap: mouldTex, normalMap: null, map: null, polygonOffset: true, polygonOffsetFactor: -2 });
  const mouldPlate = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), mouldMat);
  mouldPlate.position.set(1.75, -1.85, -zFace - 0.003); mouldPlate.rotation.y = Math.PI;
  group.add(mouldPlate); mouldPlate.userData.taper = true;
  const label = new THREE.Mesh(lgeo, [new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.42, metalness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.25, clearcoatNormalMap: scuff, clearcoatNormalScale: new THREE.Vector2(0.15, 0.15), normalMap: grain.normal, normalScale: new THREE.Vector2(0.06, 0.06) }), new THREE.MeshStandardMaterial({ color: 0xb9bdbd, roughness: 0.5 })]);
  label.position.z = zFace + 0.001; label.receiveShadow = label.castShadow = true;
  group.add(label); label.userData.taper = true;
  const labelReady = drawLabel(labelCanvas, (lab.xb - lab.x0) / (lab.x1 - lab.x0)).then(() => { labelTex.needsUpdate = true; });

  // The body draws in as it goes down, as in the CAD: below the lid every part
  // on the housing is narrowed across (z) in proportion to its depth, and its
  // normals are corrected so the light still falls true
  // a hull's curve rather than a straight draft: full under the lid, drawing
  // in faster towards the nose
  const y0 = -lidH, span = 3.2, taperK = 0.3, pw = 1.6;
  const uOf = (y) => Math.min(1.25, Math.max(0, (y0 - y) / span));
  const f = (y) => 1 - taperK * Math.pow(uOf(y), pw);
  const dfdy = (y) => (y >= y0 ? 0 : (taperK * pw * Math.pow(Math.max(1e-4, uOf(y)), pw - 1)) / span);
  const taper = (mesh) => {
    mesh.updateMatrix();
    const g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrix);
    mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1, 1); mesh.quaternion.identity();
    const P = g.attributes.position, N = g.attributes.normal, n = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i), z = P.getZ(i), k = f(y);
      if (N) {
        const dk = dfdy(y);
        n.set(N.getX(i), N.getY(i) - (z * dk / k) * N.getZ(i), N.getZ(i) / k).normalize();
        N.setXYZ(i, n.x, n.y, n.z);
      }
      P.setZ(i, z * k);
    }
    mesh.geometry = g;
  };
  for (const m of [...solids, label, mouldPlate]) if (m.userData.taper) taper(m);
  // The dual Doppler ultrasonic transducers: two round windows side by side,
  // low on the angled upstream face of the nose, as in the product photograph,
  // looking upstream into the flow when the pipe runs full
  const usPos = [];
  const winAt = noseMid.clone().addScaledVector(new THREE.Vector3(Math.cos(nose), Math.sin(nose), 0), 0.12);   // a little below the middle of the face
  for (const side of [-1, 1]) {
    const at = winAt.clone().setZ(side * 0.34 * f(winAt.y));
    const ring = add(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 48), rubber); ring.quaternion.copy(qNose); ring.position.copy(at).addScaledVector(nNose, 0.025);
    const win = add(new THREE.CylinderGeometry(0.16, 0.16, 0.045, 48), gold); win.quaternion.copy(qNose); win.position.copy(at).addScaledVector(nNose, 0.04);
    usPos.push(win.position.clone());
  }

  // Where the pins ride, each just proud of its sensor
  const anchor = (p) => { const o = new THREE.Object3D(); o.position.copy(p); group.add(o); return o; };
  const slopeMid = new THREE.Vector3((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0);
  const anchors = {
    1: anchor(slopeMid.clone().addScaledVector(nSlope, bb + 0.12)),
    2: anchor(new THREE.Vector3(domeX, domeBottom - 0.1, 0)),
    3: anchor(winAt.clone().addScaledVector(nNose, 0.18)),
    4: anchor(new THREE.Vector3(portX, portY - 0.14, 0)),
  };

  // What each sensor sends out, shown when it is picked
  // The radar pair lands exactly on the water surface below (its footprints
  // sit at 0.8 of a beam's length)
  const ySurf = -5.6;
  const vFrom = slopeMid.clone().addScaledVector(nSlope, bb + 0.03), vDir = nSlope.clone().add(new THREE.Vector3(-0.25, 0, 0)).normalize();
  const dFrom = new THREE.Vector3(domeX, domeBottom - 0.02, 0), dDir = new THREE.Vector3(0, -1, 0);
  const toSurf = (from, dir) => (ySurf - from.y) / dir.y / 0.8;
  const beams = {
    1: beam(THREE, group, vFrom, vDir, toSurf(vFrom, vDir), 12, 6, RADAR),
    2: beam(THREE, group, dFrom, dDir, toSurf(dFrom, dDir), 7, 5, RADAR),
    3: beamPair(THREE, group, usPos.map((p) => p.clone().addScaledVector(nNose, 0.04)), nNose, 4.6, 4, SONIC),
    4: ripple(THREE, group, new THREE.Vector3(portX, portY - 0.05, 0), SONIC),
  };

  // Frame on the housing alone, so the trailing cable doesn't shrink it
  const box = new THREE.Box3();
  [lidGeo, upper, bodyGeo].forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  // The water the sensors measure, the flow it carries and the data going
  // up the cable, shown while a pair is measuring
  const vHit = vFrom.clone().addScaledVector(vDir, toSurf(vFrom, vDir) * 0.8), dHit = dFrom.clone().addScaledVector(dDir, toSurf(dFrom, dDir) * 0.8);
  const fx = measureFx(THREE, group, {
    ySurf, vHit, dHit, vFoot: [Math.tan(THREE.MathUtils.degToRad(12)) * toSurf(vFrom, vDir) * 0.8 / Math.abs(vDir.y), Math.tan(THREE.MathUtils.degToRad(6)) * toSurf(vFrom, vDir) * 0.8],
    us: usPos.map((p) => p.clone().addScaledVector(nNose, 0.04)), usDir: nNose.clone(), usLen: 4.6, usHalf: THREE.MathUtils.degToRad(7),
    cable: cablePath, colours: { radar: RADAR, sonic: SONIC },
  });
  return { group, solids, anchors, beams, fx, centre: sphere.center, radius: sphere.radius, labelReady };
}

// ---- EVO AV ------------------------------------------------------------------
// The outer form from EDS's CAD (tools/evo_model.py), in millimetres: x along
// the body with the nose at -x, y up from the underside, z across. The cad
// group scales it to model units; anchors and beams sit in model units.
async function buildEvo(THREE) {
  const res = await fetch(new URL("../models/evo-av.bin", import.meta.url));
  if (!res.ok) throw new Error(`EVO AV model: ${res.status}`);
  const buf = await res.arrayBuffer(), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x314f5645) throw new Error("EVO AV model: not an EVO1 file");
  const hl = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)).replace(/\0+$/, ""));
  let at = 8 + hl;
  const take = (Type, n) => { const a = new Type(buf, at, n); at += Math.ceil(a.byteLength / 4) * 4; return a; };

  const S = 0.03;   // millimetres to model units: the body is about 6.5 long
  const w = (x, y, z) => new THREE.Vector3(x * S, y * S, z * S);
  const group = new THREE.Group(), cad = new THREE.Group();
  cad.scale.setScalar(S); group.add(cad);
  const solids = [];
  const add = (geo, mat, parent = cad) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); solids.push(m); return m; };

  // Gloss black mouldings and the yellow acoustic windows, as in EDS's renders
  const body = new THREE.MeshPhysicalMaterial({ color: 0x18191b, roughness: 0.42, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const front = new THREE.MeshPhysicalMaterial({ color: 0x141516, roughness: 0.32, metalness: 0, clearcoat: 0.75, clearcoatRoughness: 0.16 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xf2d61c, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45 });
  const mats = { body, front, windows: yellow };
  const parts = {};
  for (const p of head.parts) {
    const pos = take(Float32Array, p.vertices * 3), nor = take(Int8Array, p.vertices * 3), idx = take(p.index32 ? Uint32Array : Uint16Array, p.indices);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    parts[p.name] = add(g, mats[p.name] || body);
  }

  // The cable gland and elbow at the rear, then the cable leaving across the
  // flow (to -z, the side in view) and settling on the invert
  const rearX = parts.body.geometry.boundingBox.max.x, gy = 16, side = -1;
  const along = (geo) => { geo.rotateZ(-Math.PI / 2); return geo; };
  const boss = add(along(new THREE.CylinderGeometry(9.5, 9.5, 6, 48)), front); boss.position.set(rearX + 3, gy, 0);
  const elbowPath = new THREE.CatmullRomCurve3([[rearX + 5, gy, 0], [rearX + 11, gy, 0], [rearX + 17.5, gy, side * 3], [rearX + 20.5, gy, side * 10], [rearX + 21, gy, side * 17]].map((p) => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(elbowPath, 48, 8.4, 40), front);
  const cap = add(new THREE.SphereGeometry(8.4, 40, 20), front); cap.position.set(rearX + 5, gy, 0);
  const lip = add(new THREE.CylinderGeometry(6, 8.4, 5, 40), front); lip.rotation.x = side * Math.PI / 2; lip.position.set(rearX + 21, gy, side * 19.5);
  const cablePath = new THREE.CatmullRomCurve3([[rearX + 21, gy, side * 20], [rearX + 21, gy - 1, side * 40], [rearX + 22, 6, side * 70], [rearX + 30, 4, side * 105], [rearX + 52, 4, side * 135], [rearX + 90, 4, side * 155], [rearX + 140, 4, side * 165]].map((p) => new THREE.Vector3(...p)));
  const fade = document.createElement("canvas"); fade.width = 512; fade.height = 1;
  const fc = fade.getContext("2d"), fg = fc.createLinearGradient(0, 0, 512, 0);
  for (let k = 0; k <= 10; k++) { const t = k / 10, a = t < 0.45 ? 1 : 1 - Math.pow((t - 0.45) / 0.55, 1.3); fg.addColorStop(t, `rgb(${Math.round(a * 255)},${Math.round(a * 255)},${Math.round(a * 255)})`); }
  fc.fillStyle = fg; fc.fillRect(0, 0, 512, 1);
  const cableMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1d1f, roughness: 0.55, sheen: 0.4, sheenRoughness: 0.6, sheenColor: 0x4a4f52, alphaMap: new THREE.CanvasTexture(fade), transparent: true, depthWrite: false });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cablePath, 200, 4, 24), cableMat);
  cable.castShadow = true; cad.add(cable);

  // Where the pins ride
  const win = parts.windows.geometry, wn = win.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < wn.count; i++) n.x += wn.getX(i), n.y += wn.getY(i);   // the windows face up and upstream
  n.z = 0; n.normalize();
  const wc = win.boundingBox.getCenter(new THREE.Vector3());
  const anchor = (p) => { const o = new THREE.Object3D(); o.position.copy(p); group.add(o); return o; };
  const bb = parts.body.geometry.boundingBox;
  // A point just above the surface, found by dropping a ray on to the mouldings
  cad.updateMatrixWorld(true);
  const drop = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const onTop = (x, z, lift) => { drop.set(w(x, 200, z), down); const hit = drop.intersectObjects([parts.body, parts.front], false)[0]; return w(x, (hit ? hit.point.y / S : 30) + lift, z); };
  const anchors = {
    1: anchor(w(wc.x + n.x * 6, wc.y + n.y * 6, 0)),
    2: anchor(w(10, -6, 0)),
    3: anchor(onTop(22, 0, 5)),   // where the front runs up into the top
    4: anchor(w(70, 9, side * (bb.max.z + 2))),
    5: anchor(w(rearX + 22, gy + 10, side * 12)),
  };

  // What the sensor sends out: the twin beams up and upstream through the flow,
  // and the head of water read by the pressure port
  const up = new THREE.Vector3(n.x, n.y, 0).normalize();
  const beams = {
    1: beamPair(THREE, group, [-10, 10].map((z) => w(wc.x + n.x * 3, wc.y + n.y * 3, z)), new THREE.Vector3(-0.82, 0.57, 0).lerp(up, 0.25).normalize(), 5.2, 3.5, SONIC),
    2: ripple(THREE, group, w(10, -2, 0), SONIC),
  };
  beams[2].scale.set(0.65, -0.65, 0.65);   // the rings rise: it reads the water above it

  // Frame on the sensor alone, so the trailing cable doesn't shrink it
  const box = new THREE.Box3();
  for (const m of Object.values(parts)) box.union(m.geometry.boundingBox);
  box.max.x = rearX + 26;
  box.min.multiplyScalar(S); box.max.multiplyScalar(S);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  return {
    group, solids, anchors, beams, centre: sphere.center, radius: sphere.radius,
    offset: 0, floor: sphere.radius * 0.3,
    views: { 0: [0.36, 2.5], 1: [0.24, 1.9], 2: [-0.75, 1.95], 3: [0.14, 2.95], 4: [0.4, 3.35], 5: [0.42, -1.95] },   // as [pitch, yaw]: it sits on the invert, so a positive pitch looks down on it
    hint: ["Tap a part to look closer.", "Pick a part to look closer."],
    label: "3D model of EVO AV. Drag, or use the arrow keys, to turn it. Right-drag or shift-drag to move it, double-click to reset. Pick a part in the list to turn the model to it.",
  };
}

// The keel as one shaped surface, lofted along its length: at each station
// a cross-section whose sides draw in like a hull below the lid, with a
// chamfer down each lower edge over the sloping window (from `chamfer`'s upper
// line down to the outline, narrowing to `chamferTo` of the width) and
// rounded bottom corners. The chamfer is coloured as the window; the back
// end is capped. `outline` is the side view's shape (with its bottom edge).
function keelHull(THREE, o) {
  const pts = o.outline.getPoints(80).map((p) => [p.x, p.y]);
  const xs0 = Math.min(...pts.map((p) => p[0])), xs1 = Math.max(...pts.map((p) => p[0]));
  const bottom = (x) => {   // lowest point of the outline at x
    let y = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ax - x) * (bx - x) <= 0 && ax !== bx) y = Math.min(y, ay + ((x - ax) / (bx - ax)) * (by - ay));
      else if (ax === bx && Math.abs(ax - x) < 1e-6) y = Math.min(y, ay, by);
    }
    return y;
  };
  const [[c0x, c0y], [c1x, c1y]] = o.chamfer;
  const upper = (x) => c0y + ((x - c0x) / (c1x - c0x)) * (c1y - c0y);
  const y0 = -o.lidH, span = 3.2, K = 0.3, pw = 1.6;
  const hull = (y) => 1 - K * Math.pow(Math.min(1.25, Math.max(0, (y0 - y) / span)), pw);
  const half = o.BW / 2;
  const cA = new THREE.Color(o.colours[0]), cB = new THREE.Color(o.colours[1]);
  // stations: fine where the outline turns
  const xs = []; for (let x = xs0; x <= xs1 + 1e-6; x += 0.025) xs.push(Math.min(x, xs1 - 1e-4));
  const NS = 34, NA = 7;   // samples down each side, round each bottom corner
  const pos = [], col = [], uv = [], idx = [];
  let ring = 0;
  const section = (x) => {
    const yb = bottom(x), yt = o.top, inCh = x >= c0x - 0.05 && x <= c1x;
    const w = (y) => {
      let k = hull(y);
      if (inCh) { const u = upper(x), t = Math.min(1, Math.max(0, (u - y) / Math.max(0.05, u - yb))); k *= 1 - (1 - o.chamferTo) * t; }
      return half * k;
    };
    const tint = (y) => { if (!inCh) return 0; const u = upper(x); return Math.min(1, Math.max(0, (u - y) / 0.04 + 0.5)); };
    const rc = Math.min(0.22, (yt - yb) * 0.3), out = [];
    for (let i = 0; i <= NS; i++) { const y = yt + (yb + rc - yt) * (i / NS); out.push([w(y), y, tint(y)]); }
    const wb = w(yb + rc);
    for (let i = 1; i <= NA; i++) { const a = (i / NA) * Math.PI / 2; out.push([wb - rc + rc * Math.cos(a), yb + rc - rc * Math.sin(a), tint(yb)]); }
    const r = out.slice(), l = out.slice().reverse().map(([z, y, t]) => [-z, y, t]);
    return [...r, ...l];
  };
  let per = 0;
  for (const x of xs) {
    const sec = section(x); per = sec.length;
    for (const [z, y, t] of sec) {
      pos.push(x, y, z); uv.push(x, y + z * 0.5);
      const c = cA.clone().lerp(cB, t); col.push(c.r, c.g, c.b);
    }
    if (ring > 0) for (let i = 0; i < per - 1; i++) { const a = (ring - 1) * per + i, b = a + per; idx.push(a, a + 1, b, a + 1, b + 1, b); }   // wound to face out
    ring++;
  }
  // cap the back end, on vertices of its own so its edge stays crisp
  const xe = xs[xs.length - 1], sec = section(xe), cap = pos.length / 3;
  for (const [z, y] of sec) { pos.push(xe, y, z); uv.push(z, y); col.push(cA.r, cA.g, cA.b); }
  const cy = sec.reduce((a, p) => a + p[1], 0) / sec.length, ci = pos.length / 3;
  pos.push(xe, cy, 0); uv.push(0, cy); col.push(cA.r, cA.g, cA.b);
  for (let i = 0; i < per - 1; i++) idx.push(ci, cap + i, cap + i + 1);
  idx.push(ci, cap + per - 1, cap);   // and across the top, closing it
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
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

// A sensor's signal drawn like an instrument display: a cone that glows at
// its edges (fresnel) with fine scan lines sweeping out along it, crisp edge
// lines and a dashed axis from the emitter, range rings at even steps, a ring
// that travels out with each pulse, and a footprint with a crosshair where it
// lands. `a` degrees wide along the flow, `b` across.
const BEAM_VERT = `
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`;
const BEAM_FRAG = `
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){
    float d = 1.0 - vUv.y;                                     // 0 at the emitter, 1 at the open end
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
    float scan = pow(0.5 + 0.5 * sin(6.2831 * (d * 10.0 - uTime * 1.4)), 48.0);
    float meridian = pow(abs(sin(vUv.x * 3.14159 * 18.0)), 90.0);
    float fade = smoothstep(1.0, 0.6, d) * smoothstep(0.0, 0.04, d);
    float grat = pow(0.5 + 0.5 * cos(6.2831 * d * 28.0), 160.0);          // a fine graticule of range rings
    float a = (0.04 + 0.55 * rim + 0.65 * scan + 0.14 * meridian + 0.22 * grat) * fade * uOpacity;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), scan * 0.3), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const lineMat = (THREE, color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity: 0, depthWrite: false });
const strip = (THREE, a, b, r) => new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 6, false);
const ellipse = (THREE, rx, rz, y, r, seg = 96) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: seg }, (_, k) => { const t = (k / seg) * Math.PI * 2; return new THREE.Vector3(Math.cos(t) * rx, y, Math.sin(t) * rz); }), true), seg, r, 6, true);
function beam(THREE, parent, from, dir, len, a, b, color) {
  const g = new THREE.Group();
  const rA = Math.tan(THREE.MathUtils.degToRad(a)) * len, rB = Math.tan(THREE.MathUtils.degToRad(b)) * len;
  const geo = new THREE.ConeGeometry(1, 1, 128, 1, true);
  geo.translate(0, -0.5, 0);   // apex at the origin, opening down -y
  const body = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 }, uTime: { value: 0 } },
    vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(geo, body);
  cone.scale.set(rA, len, rB);
  g.add(cone);
  const lines = lineMat(THREE, color, 0.85), faint = lineMat(THREE, color, 0.85), bright = lineMat(THREE, color, 1), white = lineMat(THREE, 0xffffff);
  const reach = 0.8;                       // the lines stop where the cone has faded
  const L = len * reach, r = Math.max(0.0045, len * 0.0012);
  const O = new THREE.Vector3(), at = (x, y, z) => new THREE.Vector3(x, y, z);
  const line = (p0, p1, m = lines, w = r) => g.add(new THREE.Mesh(strip(THREE, p0, p1, w), m));
  const dashed = (rx, rz, y, m, n = 36) => { for (let k = 0; k < n; k += 2) { const t0 = (k / n) * Math.PI * 2, t1 = ((k + 1) / n) * Math.PI * 2; line(at(Math.cos(t0) * rx, y, Math.sin(t0) * rz), at(Math.cos(t1) * rx, y, Math.sin(t1) * rz), m, r * 0.8); } };
  // the cone's edges
  for (const [x, z] of [[rA, 0], [-rA, 0], [0, rB], [0, -rB]]) line(O, at(x * reach, -L, z * reach));
  // a ruler along one edge: a tick every tenth, longer every half
  for (let k = 1; k < 8; k++) { const f = k / 10, x = rA * f, y = -len * f, tk = (k % 5 === 0 ? 0.09 : 0.045) * len * 0.25; line(at(x, y, 0), at(x + tk, y + tk * 0.15, 0), faint); }
  // the dashed axis
  for (let s0 = 0.06; s0 < reach - 0.04; s0 += 0.07) line(at(0, -len * s0, 0), at(0, -len * (s0 + 0.03), 0), lines, r * 0.8);
  // range rings
  for (const f of [0.2, 0.4, 0.6]) g.add(new THREE.Mesh(ellipse(THREE, rA * f, rB * f, -len * f, r * 0.7), faint));
  // the aperture: an arc with ticks across the opening, near the emitter
  { const f = 0.13, n = 12; for (let k = 0; k < n; k++) { const u0 = -1 + (2 * k) / n, u1 = -1 + (2 * (k + 1)) / n; line(at(rA * f * u0, -len * f * (1 + 0.02 * (1 - u0 * u0)), 0), at(rA * f * u1, -len * f * (1 + 0.02 * (1 - u1 * u1)), 0), lines, r * 0.8); }
    for (const u of [-1, -0.5, 0, 0.5, 1]) { const x = rA * f * u, y = -len * f; line(at(x, y, 0), at(x * 1.06, y * 1.06, 0), lines, r * 0.8); } }
  // the footprint where it lands: a double ring, a dashed inner ring, a
  // crosshair open at its centre and four corner brackets
  const foot = new THREE.Mesh(ellipse(THREE, rA * reach, rB * reach, -L, r * 1.2), bright);
  g.add(foot);
  g.add(new THREE.Mesh(ellipse(THREE, rA * reach * 0.93, rB * reach * 0.93, -L, r * 0.6), faint));
  dashed(rA * reach * 0.5, rB * reach * 0.5, -L, faint);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(at(x * rA * reach * 0.12, -L, z * rB * reach * 0.12), at(x * rA * reach * 0.42, -L, z * rB * reach * 0.42), bright);
  // corner brackets on their own, so they can close in as the beam locks on
  const brk = new THREE.Group(); brk.position.y = -L; g.add(brk);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const cx = sx * rA * reach * 1.12, cz = sz * rB * reach * 1.12, lx = rA * reach * 0.22, lz = rB * reach * 0.22;
    brk.add(new THREE.Mesh(strip(THREE, at(cx, 0, cz), at(cx - sx * lx, 0, cz), r * 1.1), bright), new THREE.Mesh(strip(THREE, at(cx, 0, cz), at(cx, 0, cz - sz * lz), r * 1.1), bright));
  }
  // a pulse ring that travels out to the footprint
  const pulse = new THREE.Mesh(ellipse(THREE, rA, rB, 0, r * 1.5), white.clone());
  pulse.material.color.set(color).lerp(new THREE.Color(0xffffff), 0.35);
  g.add(pulse);
  // the emitter: a bright point in two fine rings
  const dot = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.028, len * 0.007), 16, 12), white);
  g.add(dot);
  for (const k of [2.2, 3.6]) { const er = Math.max(0.028, len * 0.007) * k; const m = new THREE.Mesh(ellipse(THREE, er, er, 0, r * 0.6, 48), lines); m.rotation.x = Math.PI / 2; m.rotation.x = 0; g.add(m); }
  g.position.copy(from);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  g.visible = false;
  // Picked, it acquires: the beam reaches out to its target, the brackets
  // close in from wide to tight, and it locks with a flash, then measures
  let armed = false, t0 = 0;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  g.userData = {
    w: 0, landing: () => { g.updateWorldMatrix(true, false); return g.localToWorld(new THREE.Vector3(0, -L, 0)); },
    update(w, t) {
      if (w > 0.03 && !armed) { armed = true; t0 = t; }
      if (w <= 0.03) armed = false;
      const age = t - t0, grow = ease(age / 0.6), lock = ease((age - 0.5) / 0.45), flash = Math.exp(-(((age - 0.98) * 7) ** 2));
      g.scale.setScalar(Math.max(0.02, grow));
      const sb = 1 + 1.8 * (1 - lock); brk.scale.set(sb, 1, sb); brk.rotation.y = (1 - lock) * 0.6;
      body.uniforms.uOpacity.value = 0.55 * w; body.uniforms.uTime.value = t;
      lines.opacity = 0.75 * w; faint.opacity = 0.35 * w; white.opacity = w;
      bright.opacity = Math.min(1, w * (0.9 + 0.6 * flash));
      const f = (t * 0.55) % 1, k = f * reach;
      pulse.position.y = -len * k; pulse.scale.set(k + 0.001, 1, k + 0.001);
      pulse.material.opacity = w * Math.sin(Math.PI * f) * 0.95 * lock;
      foot.material.opacity = Math.min(1, w * (lock * (0.7 + 0.3 * Math.max(0, Math.cos(Math.PI * 2 * f))) + 1.2 * flash));
    },
  };
  parent.add(g);
  return g;
}
// What the sensors measure, made visible: a holographic water surface under
// the sensor in normal flow (a fine grid, flow lines streaming downstream and
// a measuring ring where each radar lands); particles carried by the flow,
// lying on the surface in normal flow and through the full pipe in surcharge,
// that light up as a sensor picks them up; and pulses of data running up the
// cable to the logger. No figures, only the act of measuring.
const SURF_VERT = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SURF_FRAG = `
  uniform float uTime, uOpacity; uniform vec3 uColor, uHot; uniform vec2 uHalf, uV, uD, uVr;
  varying vec2 vP;
  float grid(vec2 p, float s, float w){ vec2 g = abs(fract(p / s - 0.5) - 0.5) * s; return 1.0 - smoothstep(0.0, w, min(g.x, g.y)); }
  float target(vec2 p, vec2 c, vec2 r){ float d = length((p - c) / r); float ring = exp(-pow((d - fract(uTime * 0.9) * 1.6) * 9.0, 2.0)) * step(d, 1.6); return ring * 0.9 + smoothstep(1.05, 0.0, d) * 0.28 + exp(-pow((d - 1.0) * 26.0, 2.0)) * 0.8; }
  void main(){
    vec2 e = vP / uHalf; float edge = smoothstep(1.0, 0.55, length(e));
    float minor = grid(vP, 0.25, 0.008), major = grid(vP, 1.0, 0.016);
    float lane = 1.0 - smoothstep(0.0, 0.025, abs(fract(vP.y * 1.6 + 0.5) - 0.5));
    float flow = pow(0.5 + 0.5 * sin(vP.x * 2.2 - uTime * 3.2 + floor(vP.y * 1.6) * 1.9), 26.0) * lane;
    float hot = target(vP, uV, uVr) + target(vP, uD, vec2(0.42, 0.34));
    float a = uOpacity * edge * (0.05 + 0.16 * minor + 0.32 * major + 0.7 * flow) + uOpacity * hot * smoothstep(0.0, 0.3, edge + 0.3);
    gl_FragColor = vec4(mix(uColor, uHot, clamp(hot, 0.0, 1.0)), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const DOT_VERT = `attribute float aLit; uniform float uPx; varying float vLit; void main(){ vLit = aLit; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (2.2 + 4.8 * aLit) * uPx * 18.0 / -mv.z; gl_Position = projectionMatrix * mv; }`;
const DOT_FRAG = `uniform vec3 uBase, uLit; uniform float uOpacity; varying float vLit;
  void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard; float core = smoothstep(0.5, 0.15, d);
    gl_FragColor = vec4(mix(uBase, uLit, vLit), uOpacity * core * (0.35 + 0.65 * vLit));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
function measureFx(THREE, parent, o) {
  const objects = [];
  const radar = new THREE.Color(o.colours.radar), sonic = new THREE.Color(o.colours.sonic);
  // the water surface
  const W = 11.5, H = 5, cx = -0.6;
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 1), new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0x2b8f86) }, uHot: { value: radar.clone() }, uHalf: { value: new THREE.Vector2(W / 2, H / 2) },
      uV: { value: new THREE.Vector2(o.vHit.x - cx, 0) }, uD: { value: new THREE.Vector2(o.dHit.x - cx, 0) }, uVr: { value: new THREE.Vector2(o.vFoot[0], o.vFoot[1]) } },
    vertexShader: SURF_VERT, fragmentShader: SURF_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  surf.rotation.x = -Math.PI / 2; surf.position.set(cx, o.ySurf, 0);
  parent.add(surf); objects.push(surf);
  // particles in the flow: each has a place across the pipe and a depth, and
  // lies on the surface in normal flow or anywhere in the full pipe in surcharge
  const N = 420, x0 = -7, x1 = 7.8, pos = new Float32Array(N * 3), lit = new Float32Array(N), seed = [];
  for (let i = 0; i < N; i++) seed.push({ x: x0 + Math.random() * (x1 - x0), z: (Math.random() - 0.5) * 4.2, d: Math.random(), v: 0.8 + Math.random() * 0.7 });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("aLit", new THREE.BufferAttribute(lit, 1));
  const dotMat = new THREE.ShaderMaterial({ uniforms: { uPx: { value: 2 }, uOpacity: { value: 0 }, uBase: { value: new THREE.Color(0x2b6f69) }, uLit: { value: radar.clone() } }, vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, transparent: true, depthWrite: false });
  const dots = new THREE.Points(geo, dotMat); dots.frustumCulled = false;
  parent.add(dots); objects.push(dots);
  // data pulses up the cable
  const packets = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); parent.add(m); objects.push(m); return m; });
  const v = new THREE.Vector3(), rel = new THREE.Vector3();
  const vr = o.vFoot, top = -0.3;
  return {
    objects,
    update(rW, uW, t, dt, px) {
      const any = Math.max(rW, uW), mixU = uW / Math.max(1e-3, rW + uW);
      surf.visible = rW > 0.01; dots.visible = packets[0].visible = any > 0.01;
      packets.forEach((m) => { m.visible = any > 0.01; });
      surf.material.uniforms.uTime.value = t; surf.material.uniforms.uOpacity.value = rW * (1 - mixU * 0.8);
      dotMat.uniforms.uPx.value = px; dotMat.uniforms.uOpacity.value = any;
      dotMat.uniforms.uLit.value.copy(radar).lerp(sonic, mixU);
      for (let i = 0; i < N; i++) {
        const p = seed[i];
        p.x += p.v * dt; if (p.x > x1) p.x = x0;
        const y = o.ySurf + 0.02 + mixU * p.d * (top - o.ySurf);
        pos[i * 3] = p.x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = p.z;
        // picked up: in the velocity radar's footprint on the surface, or in an ultrasonic beam
        let hit = 0;
        if (rW > 0.05 && mixU < 0.5) { const dx = (p.x - o.vHit.x) / vr[0], dz = p.z / vr[1]; if (dx * dx + dz * dz < 1) hit = 1; }
        if (uW > 0.05) for (const s of o.us) {
          v.set(p.x, y, p.z); rel.copy(v).sub(s); const along = rel.dot(o.usDir);
          if (along > 0 && along < o.usLen && rel.addScaledVector(o.usDir, -along).length() < Math.tan(o.usHalf) * along + 0.08) hit = 1;
        }
        lit[i] = hit ? 1 : Math.max(0, lit[i] - dt * 2.2);
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.aLit.needsUpdate = true;
      packets.forEach((m, k) => {
        const f = (t * 0.35 + k / packets.length) % 1;
        o.cable.getPointAt(f, m.position);
        m.material.opacity = any * (f < 0.5 ? 1 : Math.max(0, 1 - (f - 0.5) / 0.3)) * 0.95;
        m.material.color.copy(radar).lerp(sonic, mixU).lerp(new THREE.Color(0xffffff), 0.45);
      });
    },
  };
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
// Pressure reads the head of water over the port: crisp rings spreading from
// it over a fixed scale of ticks, like a gauge, and a steady centre mark
function ripple(THREE, parent, at, color) {
  const g = new THREE.Group();
  g.position.copy(at);
  const r = 0.009;
  const ringMat = () => lineMat(THREE, color, 0.9);
  const rings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(ellipse(THREE, 1, 1, 0, r), ringMat()); g.add(m); return m; });
  const scaleMat = lineMat(THREE, color, 0.85);
  g.add(new THREE.Mesh(ellipse(THREE, 1.05, 1.05, -0.01, r * 0.8), scaleMat));
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2, long = k % 6 === 0 ? 0.16 : 0.08, c = Math.cos(t), sn = Math.sin(t);
    g.add(new THREE.Mesh(strip(THREE, new THREE.Vector3(c * 1.05, -0.01, sn * 1.05), new THREE.Vector3(c * (1.05 + long), -0.01, sn * (1.05 + long)), r * 0.8), scaleMat));
  }
  for (let k = 0; k < 72; k++) { if (k % 3 === 0) continue; const t = (k / 72) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t); g.add(new THREE.Mesh(strip(THREE, new THREE.Vector3(c * 1.05, -0.01, sn * 1.05), new THREE.Vector3(c * 1.09, -0.01, sn * 1.09), r * 0.5), scaleMat)); }
  for (let k = 0; k < 40; k += 2) { const t0 = (k / 40) * Math.PI * 2, t1 = ((k + 1) / 40) * Math.PI * 2; g.add(new THREE.Mesh(strip(THREE, new THREE.Vector3(Math.cos(t0) * 0.55, -0.01, Math.sin(t0) * 0.55), new THREE.Vector3(Math.cos(t1) * 0.55, -0.01, Math.sin(t1) * 0.55), r * 0.6), scaleMat)); }
  const centre = lineMat(THREE, 0xffffff);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), centre);
  g.add(dot);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.add(new THREE.Mesh(strip(THREE, new THREE.Vector3(x * 0.08, -0.005, z * 0.08), new THREE.Vector3(x * 0.3, -0.005, z * 0.3), r), scaleMat));   // crosshair, open at its centre
  g.visible = false;
  g.userData = {
    w: 0,
    update(w, t) {
      scaleMat.opacity = 0.6 * w; centre.opacity = w * (0.7 + 0.3 * Math.sin(t * 5));
      rings.forEach((m, i) => {
        const f = (t * 0.4 + i / 4) % 1;
        m.scale.setScalar(0.12 + f * 0.93);
        m.material.opacity = w * 0.9 * (1 - f) * Math.min(1, f * 6);
      });
    },
  };
  parent.add(g);
  return g;
}

// The rating plate, after the one on the product: a teal header with the
// logo and name, ruled fields from the datasheet, the serial with its barcode.
// `cut` is where the upstream edge meets the bottom, as a share of the width.
async function drawLabel(cv, cut) {
  const x = cv.getContext("2d"), W = cv.width, H = cv.height;
  const left = (v) => cut * v * W;   // the slanted upstream edge at height v (0 top, 1 bottom)
  const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  const ink = "#1b2626", soft = "#44504f", teal = "#2f8a83";
  const plate = () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H); x.lineTo(cut * W, H); x.closePath(); };

  // Satin silver polyester
  const g = x.createLinearGradient(0, 0, W * 0.6, H * 1.4);
  g.addColorStop(0, "#eceeee"); g.addColorStop(0.55, "#dcdfdf"); g.addColorStop(1, "#c9cdcd");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); plate(); x.clip();

  // Header band
  const hb = 0.3 * H;
  const hg = x.createLinearGradient(0, 0, 0, hb);
  hg.addColorStop(0, "#3d9991"); hg.addColorStop(1, teal);
  x.fillStyle = hg; x.fillRect(0, 0, W, hb);
  const logo = new Image();
  logo.src = new URL("../img/eds-logo-white-large.png", import.meta.url).href;
  try { await logo.decode(); const lw = 0.25 * W; x.drawImage(logo, left(0.04) + 0.05 * W, 0.05 * H, lw, lw * logo.naturalHeight / logo.naturalWidth); } catch { /* the plate reads without it */ }
  x.fillStyle = "#fff"; x.textAlign = "right"; x.textBaseline = "alphabetic";
  x.font = `700 ${Math.round(H * 0.155)}px ${font}`;
  x.fillText("E-Flow 3", 0.955 * W, 0.17 * H);
  x.font = `500 ${Math.round(H * 0.05)}px ${font}`;
  x.fillText("DUAL MODE SEWER FLOWMETER", 0.955 * W, 0.25 * H);

  // Ruled fields
  const rows = [
    ["MODEL", "E-Flow 3"],
    ["SUPPLY", "8 to 15 VDC, 150 mA at 12 VDC"],
    ["OUTPUT", "RS485 Modbus RTU"],
    ["SENSORS", "24 + 120 GHz radar, 1 MHz Doppler, pressure"],
  ];
  const col = 0.585 * W, top = 0.36, step = 0.105;
  rows.forEach(([k, v], i) => {
    const y = (top + step * (i + 0.72)) * H;
    x.textAlign = "right"; x.fillStyle = soft; x.font = `600 ${Math.round(H * 0.046)}px ${font}`;
    x.fillText(k, col - 0.018 * W, y);
    x.textAlign = "left"; x.fillStyle = ink; x.font = `500 ${Math.round(H * 0.05)}px ${font}`;
    x.fillText(v, col + 0.012 * W, y, 0.955 * W - col - 0.012 * W);
    x.strokeStyle = "rgba(27, 38, 38, .22)"; x.lineWidth = 2;
    const ry = (top + step * (i + 1)) * H;
    x.beginPath(); x.moveTo(left(top + step * (i + 1)) + 0.04 * W, ry); x.lineTo(0.955 * W, ry); x.stroke();
  });

  // Serial and barcode, then the maker
  const sy = (top + step * 4 + 0.065) * H;
  x.textAlign = "left"; x.fillStyle = soft; x.font = `600 ${Math.round(H * 0.042)}px ${font}`;
  x.fillText("S/N", col + 0.012 * W, sy);
  x.fillStyle = ink; x.font = `600 ${Math.round(H * 0.046)}px "Geist Mono", ui-monospace, Menlo, monospace`;
  x.fillText("EF3 26 00142", col + 0.06 * W, sy);
  let bx = col + 0.012 * W; const bw = 0.955 * W - bx, by = sy + 0.018 * H, bh = 0.05 * H;
  let seed = 7;
  x.fillStyle = ink;
  while (bx < col + 0.012 * W + bw) { seed = (seed * 9301 + 49297) % 233280; const w = 2 + (seed % 4) * 2; if (seed % 3) x.fillRect(bx, by, w, bh); bx += w + 2 + (seed % 2) * 2; }
  x.textAlign = "right"; x.fillStyle = soft; x.font = `500 ${Math.round(H * 0.036)}px ${font}`;
  x.fillText("Environmental Data Services  ·  www.e-d-s.com.au", 0.955 * W, 0.965 * H);

  // Printed keyline, inset from the edge and following the cut
  x.restore();
  const k = 0.012 * W;
  x.strokeStyle = "rgba(27, 38, 38, .55)"; x.lineWidth = 3;
  x.beginPath(); x.moveTo(k * 1.2, k); x.lineTo(W - k, k); x.lineTo(W - k, H - k); x.lineTo(cut * W + k * 0.4, H - k); x.closePath(); x.stroke();
}

// A fine, random grain as a normal map and a roughness map, tiled small, so
// the moulded plastic holds detail up close instead of looking airbrushed
function grainMaps(THREE) {
  const N = 1024, h = new Float32Array(N * N);
  for (let i = 0; i < h.length; i++) h[i] = Math.random();
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // soften to a satin grain
    const i = y * N + x; h[i] = (h[i] * 2 + h[y * N + (x + 1) % N] + h[((y + 1) % N) * N + x]) / 4;
  }
  const nc = document.createElement("canvas"); nc.width = nc.height = N;
  const rc = document.createElement("canvas"); rc.width = rc.height = N;
  const tc = document.createElement("canvas"); tc.width = tc.height = N;
  const td = tc.getContext("2d").createImageData(N, N);
  const nd = nc.getContext("2d").createImageData(N, N), rd = rc.getContext("2d").createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    const len = Math.hypot(dx * 4, dy * 4, 1), o = i * 4;
    nd.data[o] = (-dx * 4 / len * 0.5 + 0.5) * 255; nd.data[o + 1] = (-dy * 4 / len * 0.5 + 0.5) * 255; nd.data[o + 2] = (1 / len * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
    const r = 205 + (h[i] - 0.5) * 60; rd.data[o] = rd.data[o + 1] = rd.data[o + 2] = r; rd.data[o + 3] = 255;
    const t = 248 + (h[i] - 0.5) * 8; td.data[o] = td.data[o + 1] = td.data[o + 2] = t; td.data[o + 3] = 255;
  }
  nc.getContext("2d").putImageData(nd, 0, 0); rc.getContext("2d").putImageData(rd, 0, 0); tc.getContext("2d").putImageData(td, 0, 0);
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 16; return t; };
  const tone = tex(tc); tone.colorSpace = THREE.SRGBColorSpace;
  return { normal: tex(nc), rough: tex(rc), tone };
}

// A box with rounded edges: x long, y thin, z across, centred on the origin
function roundedBox(THREE, w, h, d, r) {
  const b = Math.min(r, h / 2 - 0.001);
  const geo = new THREE.ExtrudeGeometry(roundedRect(THREE, w - 2 * b, d - 2 * b, Math.min(r, (d - 2 * b) / 2 - 0.001)), { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 12 });
  geo.translate(0, 0, -(h - 2 * b) / 2);
  geo.rotateX(Math.PI / 2);   // extrusion along y
  return geo;
}

// A product photographer's studio, for reflections: a big softbox overhead,
// tall strip lights either side, a rim strip behind and a pale floor bounce,
// so the black moulding shows long crisp highlights along its edges
function studioScene(THREE) {
  const scene = new THREE.Scene();
  const light = (k) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(k) });
  const room = new THREE.Mesh(new THREE.BoxGeometry(24, 24, 24), new THREE.MeshBasicMaterial({ color: 0x2a2c2e, side: THREE.BackSide }));
  scene.add(room);
  const panel = (w, h, k, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), light(k));
    m.position.set(...pos); m.lookAt(...look);
    scene.add(m);
  };
  panel(10, 5, 5, [0, 9, 1], [0, 0, 0]);        // softbox overhead
  panel(1.4, 10, 7, [-9, 1, 3], [0, 0, 0]);     // key strip, left front
  panel(1.2, 10, 4, [9, 1, 2], [0, 0, 0]);      // fill strip, right
  panel(12, 1.2, 6, [0, 3, -9], [0, 0, 0]);     // rim strip behind
  // Graded softboxes, bright at one end and falling away, so flat faces pick up
  // the soft gradients of a real product shot rather than a flat sheen
  const ramp = (horizontal) => {
    const c = document.createElement("canvas"); c.width = horizontal ? 256 : 1; c.height = horizontal ? 1 : 256;
    const x = c.getContext("2d"), g = horizontal ? x.createLinearGradient(0, 0, 256, 0) : x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#fff"); g.addColorStop(0.35, "#9a9a9a"); g.addColorStop(1, "#050505");
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const graded = (w, h, k, pos, look, horizontal) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ramp(horizontal), color: new THREE.Color().setScalar(k) }));
    m.position.set(...pos); m.lookAt(...look);
    scene.add(m);
  };
  graded(16, 7, 2.2, [0, 1, 10], [0, 0, 0], true);     // camera side, brighter to the left
  graded(9, 12, 1.6, [-7, 2, -6], [0, 0, 0], false);   // behind left, brighter at the top
  panel(16, 16, 0.9, [0, -9, 0], [0, 0, 0]);    // pale floor bounce, as off a white page
  return scene;
}

// Fine, random hairline scratches as a normal map for the clear coat: the
// light handling leaves on moulded plastic, invisible until a highlight runs over it
function scratchMap(THREE) {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, N, N);
  x.strokeStyle = "rgba(255, 255, 255, .5)"; x.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const sx = Math.random() * N, sy = Math.random() * N, a = Math.random() * Math.PI, l = 20 + Math.random() * 120, bend = (Math.random() - 0.5) * 30;
    x.lineWidth = 0.6 + Math.random() * 1.2;
    x.beginPath(); x.moveTo(sx, sy);
    x.quadraticCurveTo(sx + Math.cos(a) * l / 2 + bend, sy + Math.sin(a) * l / 2 - bend, sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    x.stroke();
  }
  const h = x.getImageData(0, 0, N, N).data, out = x.createImageData(N, N), H = (px, py) => h[(((py + N) % N) * N + (px + N) % N) * 4] / 255;
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const dx = (H(px + 1, py) - H(px - 1, py)) * 2, dy = (H(px, py + 1) - H(px, py - 1)) * 2, len = Math.hypot(dx, dy, 1), o = (py * N + px) * 4;
    out.data[o] = (-dx / len * 0.5 + 0.5) * 255; out.data[o + 1] = (-dy / len * 0.5 + 0.5) * 255; out.data[o + 2] = (1 / len * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.6, 0.6); t.anisotropy = 16;
  return t;
}
