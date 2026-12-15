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
    await mod.default(K, fig);
  } catch (err) {
    console.warn(`3D (${fig.dataset.ef3d}):`, err);
    fig.classList.remove("is-3d", "is-ready");
    fig.classList.add("is-static");
    fig.querySelectorAll(".ef3d-canvas, .ef3d-labels, .ef3d-hint").forEach((n) => n.remove());
  }
}

/* ---- The shared renderer --------------------------------------------------- */

let corePromise = null;
const core = () => (corePromise ||= makeCore());

async function makeCore() {
  const THREE = await import("./vendor/three.module.min.js");
  const { buildModel, studioScene } = await import("./eflow-3d.js");
  const gl = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // The product studio the model band uses, for reflections in the sensor, the
  // stainless, the iron and the water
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

  // EVO AV's own scenes build their sensor themselves (evo-model.js)
  if (figs.every((f) => f.dataset.ef3d.startsWith("evo-"))) {
    const K = kit(THREE, renderer, env, null, {});
    K.sewerEnv = sewerEnv;
    K.start = loop(THREE, renderer, gl, K);
    return K;
  }

  // E-Flow 3, built once. Its own beams, effects and rising cable belong to the
  // model band; here each scene draws the beams it needs and runs the cable
  // to its logger, so those come off the copy every scene clones.
  const proto = buildModel(THREE);
  await proto.labelReady;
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
  K.start = loop(THREE, renderer, gl, K);
  return K;
}

// The frame loop: each scene on screen is drawn into the corner of the shared
// canvas and copied into its own
function loop(THREE, renderer, gl, K) {
  let raf = 0, last = 0, bufW = 0, bufH = 0;
  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    const live = [...K.views].filter((v) => v.ready && v.visible && !v.dead);
    if (!live.length || document.hidden) return;
    let W = 0, H = 0;
    for (const v of live) { W = Math.max(W, v.pw); H = Math.max(H, v.ph); }
    if (W > bufW || H > bufH) { bufW = Math.max(W, bufW); bufH = Math.max(H, bufH); renderer.setSize(bufW, bufH, false); }
    renderer.setScissorTest(true);
    for (const v of live) {
      if (!v.pw || !v.ph) continue;
      v.tick(dt, now / 1000);
      renderer.setViewport(0, 0, v.pw, v.ph);
      renderer.setScissor(0, 0, v.pw, v.ph);
      renderer.render(v.scene, v.camera);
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
  const K = { THREE, renderer, env, V, views, reduce, clamp, ease, COLOURS };

  /* textures and materials */
  const texCache = new Map();
  K.tex = (name) => {
    if (texCache.has(name)) return texCache.get(name);
    const t = new THREE.TextureLoader().load(new URL(`../img/tex/${name}.webp`, import.meta.url).href);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    texCache.set(name, t);
    return t;
  };
  // Canvas textures: noise for cast concrete and cast iron, and a tiling
  // normal map for moving water
  const canvasTex = (n, draw, srgb = true) => {
    const c = document.createElement("canvas"); c.width = c.height = n;
    draw(c.getContext("2d"), n);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const cast = canvasTex(512, (x, n) => {
    x.fillStyle = "#b9b6ae"; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { const g = 150 + rnd() * 70 | 0; x.fillStyle = `rgba(${g},${g - 3},${g - 9},${0.08 + rnd() * 0.12})`; const s = 1 + rnd() * 3; x.fillRect(rnd() * n, rnd() * n, s, s); }
    for (let i = 0; i < 26; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const cx = rnd() * n, cy = rnd() * n, r = 30 + rnd() * 90; g.addColorStop(0, `rgba(${rnd() < .5 ? "120,112,96" : "205,202,194"},.16)`); g.addColorStop(1, "rgba(0,0,0,0)"); x.save(); x.translate(cx, cy); x.scale(r, r * (0.4 + rnd())); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
    for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(40,38,34,${0.25 + rnd() * 0.35})`; x.beginPath(); x.arc(rnd() * n, rnd() * n, 0.6 + rnd() * 1.6, 0, 7); x.fill(); }   // blowholes
  });
  const waterN = canvasTex(256, (x, n) => {
    // a tiling height field from whole-period sine waves, turned to normals
    const H = new Float32Array(n * n), waves = Array.from({ length: 14 }, () => [1 + (rnd() * 6 | 0), (rnd() * 7 | 0) - 3, rnd() * 6.28, 0.3 + rnd()]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let h = 0; for (const [a, b, p, k] of waves) h += k * Math.sin(((a * i + b * j) / n) * 6.2832 + p) / (a + Math.abs(b)); H[j * n + i] = h; }
    const img = x.createImageData(n, n), at = (i, j) => H[((j + n) % n) * n + ((i + n) % n)];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dx = (at(i + 1, j) - at(i - 1, j)) * 3, dy = (at(i, j + 1) - at(i, j - 1)) * 3, l = Math.hypot(dx, dy, 1), o = (j * n + i) * 4;
      img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }, false);
  K.waterNormal = waterN;

  // Triplanar: a texture laid by world position on every face, so extrusions,
  // revolved shells and cut faces all take it at one true scale (scale is
  // repeats a metre). `extra` is GLSL that may change diffuseColor, with the
  // world position in vP.
  K.triplanar = (mat, scale, extra = "", extraUniforms = {}) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tpScale = { value: scale };
      Object.assign(sh.uniforms, extraUniforms);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vN;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = (modelMatrix * vec4(transformed, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform float tpScale; varying vec3 vP; varying vec3 vN;\n${Object.keys(extraUniforms).map((k) => `uniform ${typeof extraUniforms[k].value === "number" ? "float" : "vec3"} ${k};`).join("\n")}`)
        .replace("#include <map_fragment>", `
          vec3 bw = pow(abs(vN), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec4 tx = texture2D(map, vP.zy * tpScale), ty = texture2D(map, vP.xz * tpScale), tz = texture2D(map, vP.xy * tpScale);
          diffuseColor *= tx * bw.x + ty * bw.y + tz * bw.z;
          float wetK = 0.0;
          ${extra}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor *= 1.0 - 0.55 * wetK;");
    };
    mat.customProgramCacheKey = () => `tp${scale}${extra.length}`;
    return mat;
  };
  const M = {};
  M.cut = K.triplanar(new THREE.MeshStandardMaterial({ map: K.tex("concrete"), roughness: 0.92, color: 0xf2f0ea }), 3.6);
  M.soil = K.triplanar(new THREE.MeshStandardMaterial({ map: K.tex("soil"), roughness: 1, color: 0xf4ece0 }), 1.1);
  M.gravel = K.triplanar(new THREE.MeshStandardMaterial({ map: K.tex("gravel"), roughness: 1 }), 2.4);
  M.asphalt = K.triplanar(new THREE.MeshStandardMaterial({ map: K.tex("asphalt"), roughness: 0.86, color: 0xd8d8d8 }), 1.6);
  // Cast concrete inside the pipe and shaft: stained and darker below the dry
  // weather line, a grease line at it, and wet near the water (uLevel)
  const stain = `
    float yy = vP.y;
    float below = smoothstep(uDry + 0.015, uDry - 0.02, yy);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.53, 0.43), below * 0.9);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.28, 0.21), exp(-pow((yy - uDry) / 0.011, 2.0)) * 0.55);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.84, 0.78), smoothstep(uDry + 0.25, uDry + 0.6, yy) * 0.6);
    wetK = smoothstep(uLevel + 0.05, uLevel - 0.01, yy);
    diffuseColor.rgb *= 1.0 - 0.3 * wetK;`;
  K.pipeMat = (dry = -0.2) => {
    const uniforms = { uDry: { value: dry }, uLevel: { value: -1 } };
    const m = K.triplanar(new THREE.MeshStandardMaterial({ map: cast, roughness: 0.9, color: 0xc9c4b8 }), 1.4, stain, uniforms);
    m.userData.uniforms = uniforms;
    // the uniforms object is handed to the shader, so setting .value moves it
    return m;
  };
  M.steel = new THREE.MeshStandardMaterial({ color: 0xc5cacd, metalness: 1, roughness: 0.32 });
  M.galv = new THREE.MeshStandardMaterial({ color: 0x9da3a6, metalness: 0.85, roughness: 0.5 });
  M.iron = new THREE.MeshStandardMaterial({ color: 0x3b3a38, metalness: 0.75, roughness: 0.55 });
  M.blackPoly = new THREE.MeshPhysicalMaterial({ color: 0x1b1d1f, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.5 });
  M.greyPoly = new THREE.MeshStandardMaterial({ color: 0x3d4245, roughness: 0.6 });
  M.cable = new THREE.MeshPhysicalMaterial({ color: 0x17181a, roughness: 0.45, sheen: 0.4, sheenColor: 0x555a5e });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xc8a25a, metalness: 1, roughness: 0.3 });
  M.paint = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.7 });
  K.M = M;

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

  /* beams */
  // A beam as light in the air or water: a cone of soft bands running out
  // from the sensor, elliptical when its two angles differ (24 by 12 degrees
  // for the velocity radar). Additive, and it fades at both ends.
  const BEAM_V = `varying float vT; varying vec3 vNw; varying vec3 vVw;
    void main(){ vT = -position.y; vec4 w = modelMatrix * vec4(position, 1.0); vNw = normalize(mat3(modelMatrix) * normal); vVw = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const BEAM_F = `uniform vec3 uColor; uniform float uOn, uTime, uLen, uSpeed; varying float vT; varying vec3 vNw; varying vec3 vVw;
    void main(){
      float edge = 1.0 - abs(dot(normalize(vNw), normalize(vVw)));
      float body = 0.10 + 0.55 * pow(edge, 2.2);
      float band = pow(0.5 + 0.5 * sin((vT * uLen * 38.0 - uTime * uSpeed) ), 6.0);
      float fade = smoothstep(0.0, 0.08, vT) * (1.0 - smoothstep(0.94, 1.0, vT));
      float a = (body + band * 0.55) * fade * uOn;
      gl_FragColor = vec4(uColor * a, a);
    }`;
  K.beam = (parent, { color = COLOURS.radar, half = [12, 6], speed = 7 } = {}) => {
    const g = new THREE.CylinderGeometry(0.0, 1, 1, 64, 1, true); g.translate(0, -0.5, 0);
    const mat = new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(color) }, uOn: { value: 0 }, uTime: { value: 0 }, uLen: { value: 1 }, uSpeed: { value: speed } } });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; parent.add(m);
    const ta = Math.tan(THREE.MathUtils.degToRad(half[0])), tb = Math.tan(THREE.MathUtils.degToRad(half[1]));
    const q = new THREE.Quaternion(), down = V(0, -1, 0);
    // place from a world point along a world direction for a length
    m.userData.set = (from, dir, len, on, t) => {
      m.visible = on > 0.004 && len > 0.01;
      if (!m.visible) return;
      m.position.copy(from); q.setFromUnitVectors(down, dir); m.quaternion.copy(q);
      m.scale.set(ta * len, len, tb * len);
      mat.uniforms.uOn.value = on; mat.uniforms.uTime.value = t; mat.uniforms.uLen.value = len;
    };
    return m;
  };
  // Where a beam lands on the water: a soft ring that pulses
  const FOOT_F = `uniform vec3 uColor; uniform float uOn, uTime; varying vec2 vUv;
    void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p); float ring = exp(-pow((r - 0.86) / 0.07, 2.0)); float fill = (1.0 - smoothstep(0.0, 1.0, r)) * 0.35; float pulse = exp(-pow((r - fract(uTime * 0.7)) / 0.08, 2.0)) * 0.6 * (1.0 - r);
      float a = (ring * 0.9 + fill + pulse) * uOn * step(r, 1.0); gl_FragColor = vec4(uColor * a, a); }`;
  K.footprint = (parent, color = COLOURS.radar) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: FOOT_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(color) }, uOn: { value: 0 }, uTime: { value: 0 } } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; parent.add(m);
    m.userData.set = (x, y, z, rx, rz, on, t) => { m.visible = on > 0.004; m.position.set(x, y + 0.002, z); m.scale.set(rx * 2, rz * 2, 1); mat.uniforms.uOn.value = on; mat.uniforms.uTime.value = t; };
    return m;
  };
  // Pressure: rings spreading from the port
  K.ripples = (parent, color = COLOURS.sonic) => {
    const g = new THREE.Group(); parent.add(g);
    const rings = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = Math.PI / 2; g.add(m); return m; });
    g.userData.set = (p, r, on, t) => {
      g.visible = on > 0.004; g.position.copy(p);
      rings.forEach((m, i) => { const k = (t * 0.6 + i / 3) % 1; m.scale.setScalar(r * (0.25 + k)); m.material.opacity = on * (1 - k) * 0.9; });
    };
    return g;
  };

  /* water */
  // The cut face of the water: murky wastewater, lighter near the surface,
  // with suspended solids carried along at the speed of the flow at their
  // depth (uProfile: 0 open channel, 1 pipe full), and still in the shaft
  const SEC_F = `uniform float uTime, uLevel, uInv, uCrown, uSpeed, uShaft0, uShaft1; varying vec3 vP;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float speed(float y, float x){
      bool shaft = x > uShaft0 && x < uShaft1 && y > uCrown;
      if (shaft) return 0.04;
      if (uLevel < uCrown) { float z = clamp((y - uInv) / max(0.01, uLevel - uInv), 0.0, 1.0); return pow(z, 0.17) - 0.9 * pow(max(0.0, z - 0.82), 2.0); }
      float z = clamp((y - uInv) / (uCrown - uInv), 0.0, 1.0); return pow(max(0.0, 1.0 - abs(2.0 * z - 1.0)), 0.143);
    }
    void main(){
      float top = uLevel, d = top - vP.y;
      if (d < 0.0) discard;
      float s = speed(vP.y, vP.x);
      vec3 deep = vec3(0.03, 0.042, 0.034), shallow = vec3(0.11, 0.15, 0.115);
      vec3 c = mix(shallow, deep, smoothstep(0.0, 0.55, d));
      // turbidity drifting with the flow
      float flowX = vP.x - uTime * uSpeed * s;
      c *= 0.88 + 0.22 * noise(vec2(flowX * 7.0, vP.y * 16.0)) + 0.1 * noise(vec2(flowX * 22.0, vP.y * 40.0));
      // suspended solids: specks in cells, each moving with its depth
      vec2 g = vec2(flowX * 70.0, vP.y * 70.0), id = floor(g), f = fract(g) - 0.5;
      float h = hash(id), r = 0.09 + 0.18 * hash(id + 3.1);
      // edges a pixel soft, and specks smaller than a pixel faded out, so they drift rather than twinkle
      float px = max(fwidth(g.x), fwidth(g.y));
      float speck = step(0.86, h) * smoothstep(r + px * 0.6, max(0.0, r - px * 0.6), length(f + (vec2(hash(id + 7.0), hash(id + 9.0)) - 0.5) * 0.5));
      speck *= smoothstep(0.35, 0.9, r / px);
      c = mix(c, vec3(0.2, 0.16, 0.1), speck * 0.8);
      // streaks along the flow, faster water brighter
      c += vec3(0.025, 0.035, 0.03) * s * smoothstep(0.6, 1.0, noise(vec2(flowX * 2.5, vP.y * 90.0))) * (1.0 - smoothstep(0.4, 0.9, fwidth(vP.y * 90.0)));
      // the meniscus line at the top and a darker bed
      c = mix(c, vec3(0.36, 0.42, 0.37), exp(-d / 0.004) * 0.7);
      c *= 1.0 - 0.35 * smoothstep(0.03, 0.0, vP.y - uInv);
      gl_FragColor = vec4(c, 0.95);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  K.sectionMat = () => new THREE.ShaderMaterial({
    vertexShader: "varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: SEC_F, transparent: true, depthWrite: true,
    uniforms: { uTime: { value: 0 }, uLevel: { value: 0 }, uInv: { value: -0.3 }, uCrown: { value: 0.3 }, uSpeed: { value: 0.6 }, uShaft0: { value: 0 }, uShaft1: { value: 0 } },
  });
  // The surface: reflective, murky, rippled by two layers of the normal map
  // moving downstream (+x), with a little foam carried along
  K.surfaceMat = () => {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x3c483f, roughness: 0.16, metalness: 0, normalMap: waterN, normalScale: new THREE.Vector2(0.42, 0.42), transparent: true, opacity: 0.97, envMap: K.sewerEnv, envMapIntensity: 1 });
    const u = { uT: { value: 0 }, uFlow: { value: 0.6 } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform float uT, uFlow; varying vec3 vWp;
          float wh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec2 fp = vec2(vWp.x - uT * uFlow, vWp.z);
          // the foam's fine detail fades out where it would be finer than a pixel
          vec2 fq = fp * vec2(11.0, 27.0);
          float fine = 1.0 - smoothstep(0.35, 0.9, max(length(fwidth(fq)), 0.0));
          float foam = smoothstep(0.78, 0.98, wn(fp * vec2(4.0, 11.0)) * mix(0.55, wn(fq + 4.0), fine) * 1.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.48, 0.4), foam * 0.35);`)
        .replace("#include <normal_fragment_maps>", `
          vec2 wuv = vec2(vWp.x, -vWp.z);
          vec3 n1 = texture2D(normalMap, wuv * 4.5 + vec2(-uT * uFlow * 4.5, 0.0)).xyz * 2.0 - 1.0;
          vec3 n2 = texture2D(normalMap, wuv * vec2(9.1, 11.3) + vec2(-uT * uFlow * 8.4, uT * 0.08)).xyz * 2.0 - 1.0;
          vec3 mapN = normalize(vec3((n1.xy + n2.xy * 0.45) * normalScale, 1.0));
          normal = normalize(tbn * mapN);
          // ripples finer than a pixel would sparkle: widen the highlight there instead
          roughnessFactor = max(roughnessFactor, min(0.55, length(fwidth(mapN.xy)) * 3.0));`);
    };
    mat.userData.u = u;
    return mat;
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
      const k = Math.min(pr(), Math.sqrt(4.5e6 / (W * H)));
      v.pw = Math.round(W * k); v.ph = Math.round(H * k);
      canvas.width = v.pw; canvas.height = v.ph;
      camera.aspect = W / H; camera.updateProjectionMatrix();
      K.start();
    };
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
    for (const v of vs) { try { await renderer.compileAsync(v.scene, v.camera); } catch { /* first frame compiles */ } }
    fig.classList.add("is-3d");
    vs.forEach((v) => { v.ready = true; });
    K.start();
    requestAnimationFrame(() => requestAnimationFrame(() => fig.classList.add("is-ready")));
  };

  /* light */
  // Daylight over a section model on a table: a warm key from the front left
  // with soft shadows, a cool sky fill and the studio in the reflections
  K.light = (scene, { at = [-3, 6, 5], span = 3.2, target = [0, 0, 0], key = 2.4 } = {}) => {
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    const hemi = new THREE.HemisphereLight(0xf2f6f8, 0x6b6258, 0.9);
    const sun = new THREE.DirectionalLight(0xfff4e6, key);
    sun.position.set(...at); sun.target.position.set(...target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 30 });
    sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
    const fill = new THREE.DirectionalLight(0xdfeaf2, 0.6); fill.position.set(4, 2, 6);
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

  K.sewer = (o) => sewer(K, o);
  return K;
}

/* ---- The sewer, cut away ------------------------------------------------------ */
// A 600 mm concrete sewer running along x (flow towards +x) into a 1050 mm
// manhole, cut on the plane z = 0 so the near half is gone, in a block of the
// ground: asphalt, base course, soil, and gravel bedding round the pipe. The
// manhole has a benched channel, a cover slab, a riser and an iron frame and
// cover at the road. Origin on the pipe's axis; metres.
function sewer(K, o = {}) {
  const { THREE, V, M } = K;
  const Ri = 0.3, Ro = 0.36, Rsi = 0.525, Rso = 0.6;
  const L = o.L ?? 2.2, D = o.D ?? 1.5, sx = o.sx ?? 0.95, G = o.G ?? 1.9, base = -0.62, bottom = -0.95;
  const yS = G - 0.62, slab = 0.15, riserR = [0.31, 0.39], frameR = 0.42;
  const shaft = o.shaft !== false;
  const group = new THREE.Group();
  const pipeMat = K.pipeMat(o.dry ?? -0.19);
  const u = pipeMat.userData.uniforms;

  // the ground, in layers, with the pipe and the shaft taken out of it
  const back = (pts) => pts.map(([a, b]) => [a, b]);
  const xa = shaft ? sx - Rso : L, xb = shaft ? sx + Rso : L;
  // under the pipe band
  K.upY(back([[-L, 0], [L, 0], [L, D], [-L, D]]), bottom, base, M.soil, group);
  // the pipe band: bedding gravel to the springline, soil above, either side of the manhole base
  const lower = [[0, base], [D, base], [D, 0], ...K.arcPts(0, 0, Ro, Math.PI, 1.5 * Math.PI, 24).map(([z, y]) => [-z, y])];
  const upperB = [[D, 0], [D, Ro], [0, Ro], ...K.arcPts(0, 0, Ro, 0.5 * Math.PI, Math.PI, 24).map(([z, y]) => [-z, y])];
  const along = (pts, x0, x1, mat) => { if (x1 > x0 + 0.001) K.alongX(pts.map(([a, b]) => [a, b]), x0, x1, mat, group); };
  // alongX's shape is (back, y): back distance into the block, then up
  for (const [x0, x1] of [[-L, xa], [xb, L]]) { along(lower, x0, x1, M.gravel); along(upperB, x0, x1, M.soil); }
  // above the pipe: soil, base course and asphalt round the shaft, riser and frame
  const plan = (r) => shaft
    ? [[-L, 0], [sx - r, 0], ...K.arcPts(sx, 0, r, Math.PI, 2 * Math.PI, 40).map(([x, z]) => [x, -z]).slice(1, -1), [sx + r, 0], [L, 0], [L, D], [-L, D]]
    : [[-L, 0], [L, 0], [L, D], [-L, D]];
  // upY's shape is (x, back)
  const slabY = (r, y0, y1, mat) => K.upY(plan(r).map(([x, b]) => [x, b < 0 ? -b : b]), y0, y1, mat, group);
  slabY(Rso, Ro, yS + slab, M.soil);
  slabY(riserR[1], yS + slab, G - 0.36, M.soil);
  slabY(riserR[1], G - 0.36, G - 0.06, M.gravel);
  slabY(frameR, G - 0.06, G, M.asphalt);

  // the pipes, with a socket joint on the upstream length
  const pipe = (x0, x1) => {
    const g = K.halfRev([[Ri, -(x1 - x0) / 2], [Ro, -(x1 - x0) / 2], [Ro, (x1 - x0) / 2], [Ri, (x1 - x0) / 2]], pipeMat, M.cut, null, 80);
    g.rotation.z = -Math.PI / 2; g.position.x = (x0 + x1) / 2; group.add(g); return g;
  };
  pipe(-L, xa);
  if (shaft) pipe(xb, L);
  const jx = o.joint ?? -1.35;
  // the socket's cut face lies in the same plane as the ground's round it:
  // drawn a hair forward, so the two never take turns (z-fighting)
  const jointCap = Object.assign(M.cut.clone(), { onBeforeCompile: M.cut.onBeforeCompile, customProgramCacheKey: M.cut.customProgramCacheKey }); jointCap.polygonOffset = true; jointCap.polygonOffsetFactor = -1; jointCap.polygonOffsetUnits = -4;
  const joint = K.halfRev([[Ro - 0.002, -0.08], [Ro + 0.05, -0.08], [Ro + 0.05, 0.08], [Ro - 0.002, 0.08]], M.cut, jointCap, null, 80);
  joint.rotation.z = -Math.PI / 2; joint.position.x = jx; group.add(joint);
  const gg = new THREE.TorusGeometry(Ri + 0.001, 0.0025, 6, 80, Math.PI); gg.rotateY(Math.PI / 2); gg.rotateX(-Math.PI / 2);   // the back half, round the pipe's axis
  const groove = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: 0x6d685f, roughness: 1 })); groove.position.x = jx; group.add(groove);

  // the manhole
  if (shaft) {
    // base: concrete round a benched U channel, benching at the pipe soffit
    const U = [[0, base], [D, base], [D, Ri], [Ri, Ri], [Ri, 0], ...K.arcPts(0, 0, Ri, 0, -0.5 * Math.PI, 24).map(([z, y]) => [z, y])];
    // shape is (back, y): the channel side wall is at back = Ri
    K.alongX(U.map(([a, b]) => [a, b]), sx - Rso, sx + Rso, pipeMat, group);
    // cut faces of the base dressed as cut concrete: a thin plate on the cut
    const cu = K.mesh(new THREE.PlaneGeometry(2 * Rso, -Ri - base), M.cut, group); cu.position.set(sx, (base - Ri) / 2, 0.0008);
    // the shaft wall, cover slab, riser, frame and cover
    const wall = K.halfRev([[Rsi, Ri], [Rso, Ri], [Rso, yS], [Rsi, yS]], pipeMat, M.cut);
    wall.position.x = sx; group.add(wall);
    const sl = K.halfRev([[riserR[0], yS], [Rso, yS], [Rso, yS + slab], [riserR[0], yS + slab]], M.cut, M.cut);
    sl.position.x = sx; group.add(sl);
    const ri = K.halfRev([[riserR[0], yS + slab], [riserR[1], yS + slab], [riserR[1], G - 0.07], [riserR[0], G - 0.07]], M.cut, M.cut);
    ri.position.x = sx; group.add(ri);
    const fr = K.halfRev([[0.3, G - 0.075], [frameR, G - 0.075], [frameR, G - 0.005], [0.335, G - 0.005], [0.335, G - 0.02], [0.3, G - 0.02]], M.iron, M.iron);
    fr.position.x = sx; group.add(fr);
    // the cover: cast iron with a raised grid, cut through like the rest
    const pattern = document.createElement("canvas"); pattern.width = pattern.height = 512;
    const px = pattern.getContext("2d"); px.fillStyle = "#000"; px.fillRect(0, 0, 512, 512); px.fillStyle = "#fff";
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2 === 0) { px.save(); px.translate(16 + i * 32, 16 + j * 32); px.rotate(Math.PI / 4); px.fillRect(-7, -7, 14, 14); px.restore(); }
    const bump = new THREE.CanvasTexture(pattern);
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x45433f, metalness: 0.7, roughness: 0.6, bumpMap: bump, bumpScale: 4 });
    const cover = K.halfRev([[0, G - 0.035], [0.332, G - 0.035], [0.332, G - 0.002], [0, G - 0.002]], M.iron, M.iron);
    cover.position.x = sx; group.add(cover);
    // its top, patterned in plan
    const lidTop = new THREE.CircleGeometry(0.332, 72, 0, Math.PI); lidTop.rotateX(-Math.PI / 2);
    { const P = lidTop.attributes.position, UV = lidTop.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, 0.5 + P.getX(i) / 0.7, 0.5 + P.getZ(i) / 0.7); }
    K.mesh(lidTop, coverMat, group).position.set(sx, G - 0.0015, 0);
    // step irons up the back wall
    for (let y = Ri + 0.32; y < yS - 0.1; y += 0.3) {
      const a = Math.PI * 0.62, w = 0.15, r = Rsi;
      const p0 = V(sx + r * Math.cos(a), y, -r * Math.sin(a));
      const t = V(-Math.sin(a), 0, -Math.cos(a)), n = V(-Math.cos(a), 0, Math.sin(a));
      K.tube([p0.clone().addScaledVector(t, -w / 2).addScaledVector(n, -0.01), p0.clone().addScaledVector(t, -w / 2).addScaledVector(n, 0.11), p0.clone().addScaledVector(t, w / 2).addScaledVector(n, 0.11), p0.clone().addScaledVector(t, w / 2).addScaledVector(n, -0.01)], 0.011, M.galv, group);
    }
  }

  // a lane line on the road, for scale
  const line = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.1), M.paint);
  line.rotation.x = -Math.PI / 2; line.position.set(-1.35, G + 0.001, -0.95); line.receiveShadow = true; group.add(line);
  line.visible = false;
  // dashes wholly on the block, and clear of the manhole frame
  for (const x of [-1.35, 0.05, 1.6]) {
    if (x - 0.3 < -L + 0.04 || x + 0.3 > L - 0.04 || (shaft && Math.abs(x - sx) < frameR + 0.32)) continue;
    const l = line.clone(); l.visible = true; l.position.x = x; group.add(l);
  }

  // the bore going on past the block: dark, so daylight on the inside of an
  // open pipe end doesn't read as a bright crescent
  if (o.ends !== false) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g2 = c.getContext("2d"), rg = g2.createRadialGradient(64, 64, 6, 64, 64, 64);
    rg.addColorStop(0, "#151714"); rg.addColorStop(0.7, "#2c2d29"); rg.addColorStop(1, "#57544c");
    g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const endMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    const disc = new THREE.CircleGeometry(Ri, 48, -Math.PI / 2, Math.PI); disc.rotateY(Math.PI / 2);   // the back half (z < 0), in a plane across the pipe
    for (const x of [-L, L]) { const m = new THREE.Mesh(disc, endMat); m.position.x = x + (x < 0 ? 0.004 : -0.004); group.add(m); }
  }

  /* E-Flow 3 at the crown, on its stainless saddle */
  const ex = o.sensorX ?? (shaft ? sx - Rsi - 0.42 : 0);
  const S = K.sensor();
  S.group.position.set(ex, Ri - 0.012, 0);
  group.add(S.group);
  // a stainless band hugging the crown (an arc of a cylinder about x), and the plate the sensor bolts to
  const k = K.SENSOR_SCALE / K.SENSOR_TRUE;   // the saddle sized to the sensor
  const sg = new THREE.CylinderGeometry(Ri - 0.002, Ri - 0.002, 0.26 * k, 48, 1, true, Math.PI / 2 - 0.26, 0.52); sg.rotateZ(Math.PI / 2);
  const saddle = K.mesh(sg, new THREE.MeshStandardMaterial({ color: 0xc5cacd, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }), group);
  saddle.position.x = ex;
  K.mesh(new THREE.BoxGeometry(0.2 * k, 0.01, 0.07 * k), M.steel, group).position.set(ex, Ri - 0.008, 0);
  const bolt = new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12);
  for (const dx of [-0.11 * k, 0.11 * k]) for (const a of [-0.17 * k, 0.17 * k]) { const b = K.mesh(bolt, M.steel, group); b.position.set(ex + dx, (Ri - 0.006) * Math.cos(a), -(Ri - 0.006) * Math.sin(a)); b.rotation.x = a; }
  const toWorld = (local) => S.group.localToWorld(local.clone());

  /* the cable: from the gland along the crown, into the manhole and up the wall to the logger */
  const gland = V(ex + (4.13 * K.SENSOR_SCALE), Ri - 0.012 - 1.62 * K.SENSOR_SCALE, 0);
  const la = Math.PI * 0.36, loggerY = yS - 0.24;
  const wallPt = (a, y, off = 0.012) => V(sx - (Rsi - off) * Math.cos(a), y, -(Rsi - off) * Math.sin(a));
  let cablePts = [gland, V(gland.x + 0.05, gland.y + 0.005, -0.03), V(gland.x + 0.1, Ri - 0.018, -0.07), V(sx - Rsi - 0.02, Ri - 0.02, -0.08)];
  let logger = null;
  if (shaft && o.logger !== false) {
    // up the wall beside the logger, over its lid and into a connector on top
    const conn = V(sx - (Rsi - 0.105) * Math.cos(la) - 0.03, loggerY + 0.047, -(Rsi - 0.105) * Math.sin(la) + 0.03);
    cablePts.push(V(sx - Rsi + 0.02, Ri + 0.02, -0.1), wallPt(la * 0.75, Ri + 0.12), wallPt(la + 0.24, Ri + 0.32), wallPt(la + 0.24, loggerY - 0.05), wallPt(la + 0.2, loggerY + 0.07, 0.03), conn.clone().add(V(0.015, 0.07, 0)), conn.clone().add(V(0, 0.02, 0)), conn);
    // Hawk 4G: a black body under a flanged lid with a handle and a stub
    // antenna, hung from a stainless bracket on the wall
    logger = new THREE.Group();
    const lx = sx - (Rsi - 0.105) * Math.cos(la), lz = -(Rsi - 0.105) * Math.sin(la);
    logger.position.set(lx, loggerY, lz);
    const body = K.mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 48), M.blackPoly, logger); body.position.y = -0.12;
    K.mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.022, 48), M.greyPoly, logger).position.y = 0.006;
    K.mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.018, 48), M.blackPoly, logger).position.y = 0.026;
    K.tube([[-0.05, 0.035, 0], [-0.05, 0.075, 0], [0.05, 0.075, 0], [0.05, 0.035, 0]], 0.008, M.blackPoly, logger);
    const ant = K.mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.11, 16), M.blackPoly, logger); ant.position.set(0.03, 0.09, 0.03);
    const tip = K.mesh(new THREE.SphereGeometry(0.0075, 16, 8), M.blackPoly, logger); tip.position.set(0.03, 0.146, 0.03);
    for (const [dx, dz] of [[-0.03, 0.03], [0, 0.04]]) K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 16), M.brass, logger).position.set(dx, 0.04, dz);
    const brk = new THREE.Group(); logger.add(brk);
    K.mesh(new THREE.BoxGeometry(0.12, 0.2, 0.004), M.steel, brk).position.set(0, 0.06, -0.1);
    K.mesh(new THREE.BoxGeometry(0.12, 0.004, 0.06), M.steel, brk).position.set(0, -0.0, -0.075);
    brk.rotation.y = Math.atan2(-(lx - sx), -lz);   // the plate (local -z) against the wall
    group.add(logger);
  }
  const cable = K.tube(cablePts, 0.0055, M.cable, group);
  // stainless saddle clips along the shaft wall
  if (shaft && o.logger !== false) for (let y = Ri + 0.3; y < loggerY - 0.1; y += 0.24) { const a = la + 0.24; const c = K.tube([wallPt(a - 0.045, y, 0.002), wallPt(a - 0.045, y, 0.013), wallPt(a + 0.045, y, 0.013), wallPt(a + 0.045, y, 0.002)], 0.0035, M.steel, group); c.castShadow = false; }

  /* the water */
  const sec = K.sectionMat(), surf = K.surfaceMat();
  Object.assign(sec.uniforms, { uInv: { value: -Ri }, uCrown: { value: Ri }, uShaft0: { value: shaft ? sx - Rsi : 9 }, uShaft1: { value: shaft ? sx + Rsi : 9 } });
  const secMesh = new THREE.Mesh(new THREE.BufferGeometry(), sec); secMesh.renderOrder = 2; group.add(secMesh);
  const topMesh = new THREE.Mesh(new THREE.BufferGeometry(), surf); topMesh.renderOrder = 3; topMesh.receiveShadow = true; group.add(topMesh);
  const quads = (list, fn) => {
    const pos = [], uv = [], nrm = [], idx = [];
    for (const q of list) { const b = pos.length / 3; q.forEach((p) => { pos.push(...p); uv.push(p[0], -p[2]); nrm.push(...fn); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.setIndex(idx);
    return g;
  };
  let level = -1;
  const setLevel = (h) => {
    h = Math.max(0.01, h);
    if (Math.abs(h - level) < 0.0008) return;
    level = h;
    const yw = -Ri + h, top = Math.min(yw, Ri), z = 0.0012;
    // the cut: the pipe band, and the shaft above the benching when surcharged
    const faces = [[[-L, -Ri, z], [L, -Ri, z], [L, top, z], [-L, top, z]]];
    if (shaft && yw > Ri) faces.push([[sx - Rsi, Ri, z], [sx + Rsi, Ri, z], [sx + Rsi, yw, z], [sx - Rsi, yw, z]]);
    secMesh.geometry.dispose(); secMesh.geometry = quads(faces, [0, 0, 1]);
    // the surface
    const tops = [];
    if (yw < Ri - 0.004) {
      const w = Math.sqrt(Ri * Ri - yw * yw), wc = yw > 0 ? Ri : w;
      if (shaft) { tops.push([[-L, yw, 0], [sx - Rsi, yw, 0], [sx - Rsi, yw, -w], [-L, yw, -w]], [[sx - Rsi, yw, 0], [sx + Rsi, yw, 0], [sx + Rsi, yw, -wc], [sx - Rsi, yw, -wc]], [[sx + Rsi, yw, 0], [L, yw, 0], [L, yw, -w], [sx + Rsi, yw, -w]]); }
      else tops.push([[-L, yw, 0], [L, yw, 0], [L, yw, -w], [-L, yw, -w]]);
    }
    let g = quads(tops, [0, 1, 0]);
    if (shaft && yw >= Ri - 0.004) {
      const disc = new THREE.CircleGeometry(Rsi - 0.002, 64, 0, Math.PI); disc.rotateX(-Math.PI / 2); disc.translate(sx, Math.max(yw, Ri + 0.003), 0);
      const P = disc.attributes.position, UV = disc.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, P.getX(i), -P.getZ(i));
      g = disc;
    }
    topMesh.geometry.dispose(); topMesh.geometry = g;
    sec.uniforms.uLevel.value = yw; u.uLevel.value = yw;
  };
  setLevel(o.level ?? 0.2);

  /* the beams */
  const beams = {
    vel: K.beam(group, { color: K.COLOURS.radar, half: [12, 6] }),
    dep: K.beam(group, { color: K.COLOURS.radar, half: [3.5, 3.5], speed: 9 }),
    us1: K.beam(group, { color: K.COLOURS.sonic, half: [2.5, 2.5], speed: 10 }),
    us2: K.beam(group, { color: K.COLOURS.sonic, half: [2.5, 2.5], speed: 10 }),
  };
  const foot = { vel: K.footprint(group), dep: K.footprint(group) };
  const ripple = K.ripples(group);
  const A = K.SENSOR_AIM, w = V(), d = V();
  const aim = (k, off = V()) => { w.copy(A[k].at).add(off); S.group.localToWorld(w); d.copy(A[k].dir).transformDirection(S.group.matrixWorld); return [w.clone(), d.clone()]; };
  // radar and sonic, 0 to 1: how strongly each pair is shown
  let radarOn = 0, sonicOn = 0;
  const update = (t) => {
    S.group.updateMatrixWorld();
    const yw = -Ri + level;
    sec.uniforms.uTime.value = t; surf.userData.u.uT.value = t;
    // radar to the surface while it's below the faces
    const [vf, vd] = aim("vel"), [df, dd] = aim("dep");
    const lenV = vd.y < 0 ? (yw - vf.y) / vd.y : 0, lenD = (yw - df.y) / dd.y;
    const rOn = radarOn * (yw < vf.y - 0.01 ? 1 : 0);
    beams.vel.userData.set(vf, vd, Math.max(0, lenV) * 1.03, rOn, t);
    beams.dep.userData.set(df, dd, Math.max(0, lenD) * 1.03, rOn * (yw < df.y - 0.01 ? 1 : 0), t);
    if (lenV > 0) { const hit = vf.clone().addScaledVector(vd, lenV); foot.vel.userData.set(hit.x, yw, hit.z, Math.tan(0.21) * lenV / Math.abs(vd.y) * 0.9, Math.tan(0.105) * lenV, rOn, t); } else foot.vel.visible = false;
    if (lenD > 0) foot.dep.userData.set(df.x, yw, df.z, Math.tan(0.061) * lenD, Math.tan(0.061) * lenD, rOn * (yw < df.y - 0.01 ? 1 : 0), t + 0.4);
    // ultrasonic into the water once it covers the windows, pressure always reading
    const [uf, ud] = aim("us");
    const wet = yw > uf.y + 0.01 ? 1 : 0;
    const off = 0.255 * K.SENSOR_SCALE;   // the windows sit 0.34 either side, narrowed by the body's taper
    beams.us1.userData.set(uf.clone().setZ(uf.z - off), ud, 0.75, sonicOn * wet, t);
    beams.us2.userData.set(uf.clone().setZ(uf.z + off), ud, 0.7, sonicOn * wet, t + 0.3);
    const [pf] = aim("pr");
    ripple.userData.set(pf, 0.06, sonicOn * (yw > pf.y ? 1 : 0.5), t);
  };
  return {
    group, Ri, Ro, Rsi, Rso, L, D, sx, G, yS, base, bottom, sensorX: ex, sensor: S, logger, cable, pipeMat,
    get level() { return level; }, setLevel, update,
    show(r, s) { radarOn = r; sonicOn = s; },
    // the top of the water, in world y
    surfaceY: () => -Ri + level,
    anchor: (n) => S.anchors[n],
    toWorld,
  };
}
