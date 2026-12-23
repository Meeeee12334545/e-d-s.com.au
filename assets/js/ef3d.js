// The E-Flow 3 page in 3D. Each figure marked data-ef3d="name" becomes a
// scene from ef3d-<name>.js, built with the kit below: a sewer cut away like
// a section model on a table (road, base course, soil, bedding, a concrete
// pipe and manhole, wastewater that moves), with the same E-Flow 3 the
// "Four Sensors in One" band shows (buildModel in eflow-3d.js, reused as it
// is). Until a scene is ready, and wherever WebGL is missing, the figure keeps
// its drawing (.ef3d-static).
//
// One WebGL renderer draws every scene on screen, a scene at a time, and
// copies each frame into the scene's own canvas: one context, one studio
// light, one copy of the textures and the model, however many figures the
// page has. Nothing draws while its figure is off screen.

const figs = [...document.querySelectorAll("[data-ef3d]")];
const hasGL = (() => {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch { return false; }
})();

if (figs.length) {
  if (!hasGL || navigator.connection?.saveData) figs.forEach((f) => f.classList.add("is-static"));
  else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        load(e.target);
      }
    }, { rootMargin: "900px 0px" });
    figs.forEach((f) => io.observe(f));
  }
}

async function load(fig) {
  try {
    const K = await core();
    const mod = await import(`./ef3d-${fig.dataset.ef3d}.js`);
    await breath();
    await mod.default(K, fig);
  } catch (err) {
    console.warn(`3D (${fig.dataset.ef3d}):`, err);
    fig.classList.remove("is-3d", "is-ready");
    fig.classList.add("is-static");
    fig.querySelectorAll(".ef3d-canvas, .ef3d-labels, .ef3d-hint").forEach((n) => n.remove());
  }
}

/* ---- The shared renderer --------------------------------------------------- */

// The set-up is several pieces of work of 50 to 100 ms each. A pause between
// them hands the page back to the visitor (a scroll, a tap) instead of holding
// it for the sum.
const breath = () => new Promise((r) => (window.scheduler?.yield ? window.scheduler.yield().then(r) : setTimeout(r, 0)));

let corePromise = null;
const core = () => (corePromise ||= makeCore());

async function makeCore() {
  const THREE = await import("./vendor/three.module.min.js");
  const [{ buildModel, studioScene }, { makePost, makeMirror, makeGrab, sunShadows }, { textures, scenery, sewer, bore }] = await Promise.all([import("./eflow-3d.js"), import("./ef3d-post.js"), import("./ef3d-scenery.js")]);
  await breath();
  const gl = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  sunShadows(THREE);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // The product studio the model band uses, for reflections in the sensor, the
  // stainless, the iron and the water
  await breath();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const cubeRT = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 100, cubeRT).update(renderer, studioScene(THREE));
  const env = pmrem.fromCubemap(cubeRT.texture).texture;
  cubeRT.dispose();
  // What the water mirrors: not the studio but the pipe over it, dim stained
  // concrete with a little daylight from the manhole
  const sky = document.createElement("canvas"); sky.width = 256; sky.height = 128;
  const sc = sky.getContext("2d"), sg = sc.createLinearGradient(0, 0, 0, 128);
  sg.addColorStop(0, "#e4e6e0"); sg.addColorStop(0.18, "#9d9a90"); sg.addColorStop(0.42, "#5a574f"); sg.addColorStop(0.5, "#2c2b27"); sg.addColorStop(1, "#141412");
  sc.fillStyle = sg; sc.fillRect(0, 0, 256, 128);
  sc.fillStyle = "rgba(255,255,250,.55)"; sc.beginPath(); sc.ellipse(170, 10, 26, 8, 0, 0, 7); sc.fill();
  const skyTex = new THREE.CanvasTexture(sky); skyTex.mapping = THREE.EquirectangularReflectionMapping; skyTex.colorSpace = THREE.SRGBColorSpace;
  const sewerEnv = pmrem.fromEquirectangular(skyTex).texture;
  pmrem.dispose();
  await breath();

  // EVO AV's own scenes build their sensor themselves (evo-model.js)
  if (figs.every((f) => f.dataset.ef3d.startsWith("evo-"))) {
    const K = kit(THREE, renderer, env, null, {});
    K.sewerEnv = sewerEnv;
    K.mirror = (v, o) => (v.mirror = makeMirror(THREE, renderer, v, o));
    K.grab = (v, o) => (v.grab = makeGrab(THREE, renderer, v, o));
    textures(K);
    K.post = makePost(THREE, renderer);
    K.start = loop(THREE, renderer, gl, K, K.post);
    return K;
  }

  // E-Flow 3, built once. Its own beams, effects and rising cable belong to the
  // model band; here each scene draws the beams it needs and runs the cable
  // to its logger, so those come off the copy every scene clones.
  const proto = buildModel(THREE);
  await proto.labelReady;
  await breath();
  const drop = [...Object.values(proto.beams), ...(proto.fx?.objects || [])];
  proto.group.traverse((o) => { if (o.isMesh && o.geometry?.type === "TubeGeometry" && o.material?.alphaMap) drop.push(o); });
  drop.forEach((o) => o.parent?.remove(o));
  const anchorIdx = Object.fromEntries(Object.entries(proto.anchors).map(([n, a]) => [n, proto.group.children.indexOf(a)]));
  // Lit like the model band wherever it hangs: under the crown the ground's
  // shadow leaves only dim fill light, so the copy's own materials (the model
  // band keeps its own) take the studio's reflections at full strength. That
  // is the light a product shot is taken in, and it shows the housing's
  // shape, its label and its windows inside a dark pipe.
  const lit = new Map();
  proto.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const one = (m) => {
      if (!m.isMeshStandardMaterial) return m;
      if (!lit.has(m)) {
        const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
        const c = m.clone();
        c.envMap = env; c.envMapIntensity = (m.envMapIntensity ?? 1) * 1.6;
        // the moulded charcoal of the photographs, not the near black that a
        // dim pipe makes of the model band's studio colours (gloss parts kept)
        const dark = !!c.color && c.metalness < 0.5 && c.color.getHSL({}).l < 0.2;
        if (dark && c.roughness > 0.3) c.color.multiplyScalar(2.1);
        const kk = (dark ? 4.0 : 0.6).toFixed(2);   // the label and steel are bright already: they only take a little
        // a softbox beside the camera and a faint rim, on the sensor alone
        c.onBeforeCompile = (sh, r) => {
          before.call(m, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `{
            vec3 vd = normalize(vViewPosition), kd = normalize(vec3(-0.45, 0.55, 0.7));
            float nl = max(dot(normal, kd), 0.0), wrap = max((dot(normal, kd) + 0.35) / 1.35, 0.0);
            float sp = pow(max(dot(normal, normalize(kd + vd)), 0.0), 36.0);
            float rim = pow(1.0 - max(dot(normal, vd), 0.0), 3.0);
            outgoingLight += diffuseColor.rgb * (0.55 * nl + 0.35 * wrap) * ${kk} + vec3(0.11 * sp + 0.05 * rim);
          }
          #include <opaque_fragment>`);
        };
        c.customProgramCacheKey = () => key() + "|ef3d-key" + kk;
        lit.set(m, c);
      }
      return lit.get(m);
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });

  const K = kit(THREE, renderer, env, proto.group, anchorIdx);
  K.sewerEnv = sewerEnv;
  K.mirror = (v, o) => (v.mirror = makeMirror(THREE, renderer, v, o));
  await breath();
  scenery(K);
  K.sewer = (o) => sewer(K, o);
  K.bore = (o) => bore(K, o);
  K.post = makePost(THREE, renderer);
  K.start = loop(THREE, renderer, gl, K, K.post);
  return K;
}

// Resolves once the graphics card has done everything asked of it so far
// (textures uploaded, programs built). The first frame's calls that wait for
// an answer would otherwise hold the page still until it had: most of a
// second on a first visit. Asked without waiting, a frame at a time.
function caughtUp(renderer, limit = 4000) {
  const g = renderer.getContext();
  if (!g.fenceSync) return Promise.resolve();
  const sync = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), until = performance.now() + limit;
  g.flush();
  return new Promise((done) => {
    const ask = () => {
      if (g.isContextLost() || g.getSyncParameter(sync, g.SYNC_STATUS) === g.SIGNALED || performance.now() > until) { g.deleteSync(sync); done(); }
      else setTimeout(ask, 16);
    };
    setTimeout(ask, 0);
  });
}

// The frame loop: each scene on screen is drawn into the corner of the shared
// canvas and copied into its own
function loop(THREE, renderer, gl, K, post) {
  let raf = 0, last = 0, bufW = 0, bufH = 0;
  // A device that can't keep up draws fewer pixels: after a run of slow frames
  // the views drop a size, as far as half. Where that doesn't help (a phone
  // saving power runs at 30 frames a second whatever it draws) they go back.
  let runN = 0, runT = 0, before = 0, settled = false;
  const pace = (ms) => {
    if (settled || ms > 250) { runN = runT = 0; return; }
    runT += ms; if (++runN < 60) return;
    const avg = runT / runN; runN = runT = 0;
    let to = K.fine;
    if (before && avg > before * 0.92) { to = Math.min(1, K.fine / 0.8); settled = true; }
    else if (avg > 26 && K.fine > 0.52) { to = K.fine * 0.8; before = avg; }
    else before = 0;
    if (to !== K.fine) { K.fine = to; for (const v of K.views) if (!v.dead) v.size(); }
  };
  const frame = (now) => {
    raf = 0;
    const gap = now - last, dt = Math.min(0.05, Math.max(0, gap / 1000)); last = now;
    const live = [...K.views].filter((v) => v.ready && v.visible && !v.dead);
    if (!live.length || document.hidden) return;
    raf = 1; pace(gap);   // held, so a change of size doesn't start a second loop
    let W = 0, H = 0;
    for (const v of live) { W = Math.max(W, v.pw); H = Math.max(H, v.ph); }
    if (W > bufW || H > bufH) { bufW = Math.max(W, bufW); bufH = Math.max(H, bufH); renderer.setSize(bufW, bufH, false); }
    renderer.setScissorTest(true);
    for (const v of live) {
      if (!v.pw || !v.ph) continue;
      v.tick(dt, now / 1000);
      v.mirror?.render();
      v.grab?.render();
      if (post) post.draw(v);
      else {
        renderer.setViewport(0, 0, v.pw, v.ph);
        renderer.setScissor(0, 0, v.pw, v.ph);
        renderer.render(v.scene, v.camera);
      }
      v.ctx.clearRect(0, 0, v.pw, v.ph);
      v.ctx.drawImage(gl, 0, bufH - v.ph, v.pw, v.ph, 0, 0, v.pw, v.ph);
      v.after();
    }
    renderer.setScissorTest(false);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", wake);
  gl.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); cancelAnimationFrame(raf);
    for (const v of K.views) v.kill();
  });
  return wake;
}

/* ---- The kit ---------------------------------------------------------------- */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
export const COLOURS = { radar: 0x22d36c, sonic: 0x38bdf8, radarCss: "#22d36c", sonicCss: "#38bdf8" };

function kit(THREE, renderer, env, sensorProto, anchorIdx) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const views = new Set();
  const K = { THREE, renderer, env, V, views, reduce, clamp, ease, COLOURS, fine: 1 };

  /* geometry helpers */
  // A shape in the cut plane's terms, extruded: along x (shape is (back, y),
  // back = -z) or up y (shape is (x, back) in plan)
  const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); return s; };
  const arcPts = (cx, cy, r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  K.arcPts = arcPts;
  K.alongX = (pts, x0, x1, mat, parent) => {
    const g = new THREE.ExtrudeGeometry(shape(pts), { depth: x1 - x0, bevelEnabled: false, curveSegments: 48 });
    g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
    return K.mesh(g, mat, parent);
  };
  K.upY = (pts, y0, y1, mat, parent) => {
    const g = new THREE.ExtrudeGeometry(shape(pts), { depth: y1 - y0, bevelEnabled: false, curveSegments: 48 });
    g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    return K.mesh(g, mat, parent);
  };
  K.mesh = (g, mat, parent, shadow = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; parent?.add(m); return m; };
  // Half of a body of revolution about the y axis, the half behind the cut
  // (z <= 0), closed on the cut by its profile. `profile` is [[r, y], ...] round
  // a closed outline; capMat dresses the cut faces.
  K.halfRev = (profile, mat, capMat = mat, parent, seg = 72) => {
    const g = new THREE.Group();
    // an edge at a time, so each face is shaded flat and the corners stay crisp
    // (the profile runs anticlockwise in (r, y), so every face looks outward)
    g.userData.edges = profile.map((p, i) => {
      const q = profile[(i + 1) % profile.length];
      if (p[0] < 1e-6 && q[0] < 1e-6) return null;
      return K.mesh(new THREE.LatheGeometry([new THREE.Vector2(...p), new THREE.Vector2(...q)], seg, Math.PI / 2, Math.PI), mat, g);
    });
    const cap = new THREE.ShapeGeometry(new THREE.Shape(profile.map(([r, y]) => new THREE.Vector2(r, y))));
    const flip = (geo) => { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } return geo; };
    K.mesh(cap.clone(), capMat, g);
    K.mesh(flip(cap.clone().scale(-1, 1, 1)), capMat, g);
    parent?.add(g);
    return g;
  };
  // A cable or rod along points
  K.tube = (points, r, mat, parent, closed = false) => K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), closed, "catmullrom", 0.3), Math.max(24, points.length * 24), r, 14, closed), mat, parent);

  /* E-Flow 3 */
  // A copy of the model, in metres (it is 200 mm long), lid top at y 0, its
  // upstream end towards -x. anchors[n] are where the pins ride.
  // In the pipe scenes it is drawn a touch larger than life (as the install
  // scene's tablet is), so it reads beside a metre-wide pipe; the x-ray close
  // up shows it at its true size.
  K.SENSOR_TRUE = 0.2 / 6.96;
  K.SENSOR_SCALE = K.SENSOR_TRUE * 1.3;
  K.sensor = (scale = K.SENSOR_SCALE) => {
    const g = sensorProto.clone();
    g.scale.setScalar(scale);
    const anchors = Object.fromEntries(Object.entries(anchorIdx).map(([n, i]) => [n, g.children[i]]));
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    return { group: g, anchors };
  };
  // Where each sensor looks out, in the model's own units and directions
  // (from buildModel): the velocity radar under the slope aims upstream and
  // down, the depth radar straight down, the ultrasonic pair upstream
  K.SENSOR_AIM = {
    vel: { at: V(0.07, -1.95, 0), dir: V(-0.648, -0.762, 0).normalize() },
    dep: { at: V(-1.95, -1.98, 0), dir: V(0, -1, 0) },
    us: { at: V(0.98, -2.96, 0), dir: V(-0.983, -0.184, 0).normalize() },
    pr: { at: V(2.3, -3.48, 0), dir: V(0, -1, 0) },
  };

  /* views */
  // A view: a scene drawn into a canvas on a stage, turned by dragging round
  // a target (yaw about y, pitch above the horizon), with inertia and a gentle
  // sway when left alone. `frame` is how many metres across should fill the
  // stage's width at zoom 1. Labels are HTML placed on 3D points each frame.
  K.view = (fig, stage, o) => {
    const canvas = document.createElement("canvas");
    canvas.className = "ef3d-canvas"; canvas.setAttribute("aria-hidden", "true");
    const layer = document.createElement("div"); layer.className = "ef3d-labels";
    stage.append(canvas, layer);
    const camera = new THREE.PerspectiveCamera(o.fov || 30, 1, 0.02, 60);
    const v = {
      fig, stage, canvas, ctx: canvas.getContext("2d"), scene: o.scene, camera, layer,
      pw: 0, ph: 0, ready: false, visible: false, dead: false,
      target: V(...(o.target || [0, 0, 0])), yaw: o.yaw ?? -0.35, pitch: o.pitch ?? 0.22, zoom: 1, frame: o.frame || 3,
      limits: Object.assign({ yaw: [-0.9, 0.9], pitch: [0.02, 0.75], zoom: [1, 2.2] }, o.limits || {}),
      look: Object.assign({ ao: 1, aoRadius: 0.14, glow: 0.5, glowCut: 0.95, vignette: 0, grain: 0, dof: 0, focus: null }, o.look || {}),
      labels: [], update: o.update || (() => {}), onFrame: o.onFrame || (() => {}),
    };
    const home = { target: v.target.clone(), yaw: v.yaw, pitch: v.pitch, zoom: 1, frame: v.frame };
    let goal = null;           // an eased move of the camera: { from, to, t, dur }
    let vx = 0, vy = 0, drag = false, swayW = 0, lastInput = -1e9, touched = false;
    v.touched = () => touched;
    const pr = () => Math.min(2.5, (window.devicePixelRatio || 1) * ((window.devicePixelRatio || 1) < 2 ? 1.5 : 1.15));
    const size = () => {
      const W = stage.clientWidth, H = stage.clientHeight;
      if (!W || !H) return;
      const k = Math.min(pr(), Math.sqrt(3e6 / (W * H))) * K.fine;
      v.pw = Math.round(W * k); v.ph = Math.round(H * k);
      canvas.width = v.pw; canvas.height = v.ph;
      camera.aspect = W / H; camera.updateProjectionMatrix();
      K.start();
    };
    v.size = size;
    // the distance at which `frame` metres fill the width
    const dist = (frame) => (frame / 2) / Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    v.goTo = (to, dur = 1.4) => {
      goal = { from: { target: v.target.clone(), yaw: v.yaw, pitch: v.pitch, frame: v.frame }, to: { target: to.target ? V(...to.target) : v.target.clone(), yaw: to.yaw ?? v.yaw, pitch: to.pitch ?? v.pitch, frame: to.frame ?? v.frame }, t: 0, dur: reduce.matches ? dur * 0.6 : dur };
      vx = vy = 0; K.start();
    };
    v.home = (to) => { Object.assign(home, to, to.target ? { target: V(...to.target) } : {}); };
    v.tick = (dt, t) => {
      v.pre?.(dt, v);
      if (goal) {
        goal.t = Math.min(1, goal.t + dt / goal.dur);
        const k = 0.5 - 0.5 * Math.cos(Math.PI * goal.t);
        v.target.lerpVectors(goal.from.target, goal.to.target, k);
        v.yaw = goal.from.yaw + (goal.to.yaw - goal.from.yaw) * k;
        v.pitch = goal.from.pitch + (goal.to.pitch - goal.from.pitch) * k;
        v.frame = goal.from.frame + (goal.to.frame - goal.from.frame) * k;
        if (goal.t >= 1) goal = null;
      }
      if (!drag && (vx || vy)) {
        v.yaw = clamp(v.yaw + vx * dt, ...v.limits.yaw); v.pitch = clamp(v.pitch + vy * dt, ...v.limits.pitch);
        const k = Math.exp(-4 * dt); vx *= k; vy *= k; if (Math.hypot(vx, vy) < 0.01) vx = vy = 0;
      }
      const idle = !drag && !goal && !vx && !vy && performance.now() - lastInput > 2500 && o.sway !== false;
      swayW += ((idle ? 1 : 0) - swayW) * (1 - Math.exp(-dt * (idle ? 0.6 : 6)));
      const sw = reduce.matches ? 0.5 : 1, st = t * 0.32;
      const yaw = v.yaw + swayW * sw * 0.07 * Math.sin(st), pitch = v.pitch + swayW * sw * 0.025 * Math.sin(st * 1.3 + 1);
      const d = dist(v.frame) / v.zoom;
      camera.position.set(v.target.x + d * Math.cos(pitch) * Math.sin(yaw), v.target.y + d * Math.sin(pitch), v.target.z + d * Math.cos(pitch) * Math.cos(yaw));
      camera.lookAt(v.target);
      v.update(dt, t, v);
    };
    // labels: an element on a point (a Vector3, an Object3D, or a function
    // giving a Vector3), hidden while the point is off the stage or `when` says so
    const p = V();
    v.label = (el, at, { when, offset = [0, 0] } = {}) => {
      if (typeof el === "string") { const s = document.createElement("span"); s.className = "ef3d-tag"; s.textContent = el; el = s; }
      layer.append(el);
      const L = { el, at, when, offset };
      v.labels.push(L);
      return L;
    };
    v.after = () => {
      const W = stage.clientWidth, H = stage.clientHeight;
      for (const L of v.labels) {
        const at = typeof L.at === "function" ? L.at() : L.at;
        if (!at) { L.el.classList.remove("is-on"); continue; }
        if (at.isObject3D) at.getWorldPosition(p); else p.copy(at);
        p.project(camera);
        const on = p.z < 1 && Math.abs(p.x) < 1.02 && Math.abs(p.y) < 1.02 && (!L.when || L.when());
        L.el.classList.toggle("is-on", on);
        if (!on) continue;
        let x = (p.x * 0.5 + 0.5) * W + L.offset[0];
        const y = (-p.y * 0.5 + 0.5) * H + L.offset[1];
        // tags stay wholly on the stage, however it's turned or however narrow
        if (L.el.classList.contains("ef3d-tag")) {
          const w = L.el.offsetWidth, cl = L.el.classList;
          const k = cl.contains("r") ? 1 : cl.contains("c") || cl.contains("up") ? 0.5 : 0;
          x = Math.min(Math.max(x, 6 + k * w), W - 6 - (1 - k) * w);
        }
        L.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
      v.onFrame(v);
    };
    v.kill = () => { v.dead = true; fig.classList.remove("is-3d", "is-ready"); fig.classList.add("is-static"); };

    /* turning it */
    if (o.interactive !== false) {
      stage.tabIndex = 0;
      let lx = 0, ly = 0, lt = 0, pinch = 0;
      const pts = new Map();
      const poke = () => { lastInput = performance.now(); if (!touched) { touched = true; fig.classList.add("is-touched"); } goal = null; K.start(); };
      stage.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button, a")) return;
        stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 1) { drag = true; vx = vy = 0; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; }
        else { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
        poke();
      });
      stage.addEventListener("pointermove", (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) v.zoom = clamp(v.zoom * d / pinch, ...v.limits.zoom); pinch = d; poke(); return; }
        const dx = e.clientX - lx, dy = e.clientY - ly, dms = Math.max(1, e.timeStamp - lt);
        lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
        const ax = -dx * 0.005, ay = e.pointerType === "touch" ? 0 : dy * 0.004;
        v.yaw = clamp(v.yaw + ax, ...v.limits.yaw); v.pitch = clamp(v.pitch + ay, ...v.limits.pitch);
        vx = 0.7 * vx + 0.3 * (ax / dms) * 1000; vy = 0.7 * vy + 0.3 * (ay / dms) * 1000;
        poke();
      });
      const up = (e) => { if (!pts.delete(e.pointerId)) return; if (!pts.size) { drag = false; pinch = 0; if (e.timeStamp - lt > 90) vx = vy = 0; vx = clamp(vx, -5, 5); vy = clamp(vy, -3, 3); } poke(); };
      stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
      stage.addEventListener("dblclick", () => { v.goTo(home, 0.9); v.zoom = 1; });
      stage.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); v.zoom = clamp(v.zoom * Math.exp(-e.deltaY * 0.01), ...v.limits.zoom); poke(); }, { passive: false });
      stage.addEventListener("keydown", (e) => {
        const turn = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
        if (turn) { v.yaw = clamp(v.yaw + turn[0], ...v.limits.yaw); v.pitch = clamp(v.pitch + turn[1], ...v.limits.pitch); }
        else if (e.key === "+" || e.key === "=") v.zoom = clamp(v.zoom * 1.15, ...v.limits.zoom);
        else if (e.key === "-") v.zoom = clamp(v.zoom / 1.15, ...v.limits.zoom);
        else if (e.key === "0" || e.key === "Escape") { v.goTo(home, 0.9); v.zoom = 1; }
        else return;
        e.preventDefault(); poke();
      });
    }

    new ResizeObserver(size).observe(stage);
    new IntersectionObserver(([en]) => { v.visible = en.isIntersecting; K.start(); }, { rootMargin: "80px 0px" }).observe(stage);
    views.add(v);
    size();
    return v;
  };
  // Show the figure's views once their programs are compiled, so the first
  // frame on screen is a finished one
  K.reveal = async (fig, vs) => {
    await Promise.race([K.texturesReady(), new Promise((r) => setTimeout(r, 6000))]);
    for (const v of vs) { try { await (K.post ? K.post.compile(v) : renderer.compileAsync(v.scene, v.camera)); } catch { /* first frame compiles */ } }
    await caughtUp(renderer);
    fig.classList.add("is-3d");
    vs.forEach((v) => { v.ready = true; });
    K.start();
    requestAnimationFrame(() => requestAnimationFrame(() => fig.classList.add("is-ready")));
  };

  /* light */
  // Daylight over a section model on a table: a warm key from the front left
  // with soft shadows, a cool sky fill and the studio in the reflections
  K.light = (scene, { at = [-3, 6, 5], span = 3.2, target = [0, 0, 0], key = 2.9, env: e = 0.5, hemi: hk = 0.75, fill: fk = 0.5, warm = 0xfff1de, still = false } = {}) => {
    scene.environment = env;
    scene.environmentIntensity = e;
    const hemi = new THREE.HemisphereLight(0xe9f1f6, 0x75695a, hk);
    const sun = new THREE.DirectionalLight(warm, key);
    sun.position.set(...at); sun.target.position.set(...target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 30 });
    sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
    const fill = new THREE.DirectionalLight(0xdfeaf2, fk); fill.position.set(4, 2, 6);
    // a scene with nothing moving in it that casts a shadow draws its shadows once
    if (still) { sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; }
    scene.add(hemi, sun, sun.target, fill);
    return { hemi, sun, fill };
  };
  // A soft shadow on the page under a block of the given size
  K.floorShadow = (scene, w, d, y, x = 0, z = 0) => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x2 = c.getContext("2d"), g = x2.createRadialGradient(128, 128, 30, 128, 128, 128);
    g.addColorStop(0, "rgba(10,40,36,.34)"); g.addColorStop(0.55, "rgba(10,40,36,.12)"); g.addColorStop(1, "rgba(10,40,36,0)");
    x2.fillStyle = g; x2.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.45, d * 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y - 0.004, z); m.renderOrder = -1;
    scene.add(m);
    return m;
  };

  return K;
}
