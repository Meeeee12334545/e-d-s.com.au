// How the E-Flow 3 page's 3D scenes (ef3d.js) are finished. A scene is drawn
// in linear light into a buffer with its depth; from the depth comes ambient
// occlusion, the soft shade where things meet (a pipe's joint, a stone in its
// bed, a sensor on its bracket); then the two are put together, with a little
// glow round the beams and, for the scenes that fill their frame like a
// photograph, a lens's vignette. The stage stays see-through where nothing is
// drawn, so a scene still floats on the page.
//
// Also the water's reflections: the scene drawn again from below the surface,
// for the scenes close enough to the water to see themselves in it.

const QUAD_V = "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }";

// Positions from depth, shared by the shade and its blur
const DEPTH = `uniform sampler2D tDepth; uniform vec2 uBuf, uView; uniform vec4 uP; uniform vec2 uNF;
  float zAt(vec2 px){ float d = texture2D(tDepth, px / uBuf).r; return d >= 1.0 ? 1e4 : uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
  vec3 posAt(vec2 px, float z){ vec2 n = px / uView * 2.0 - 1.0; return vec3((n.x + uP.z) * z / uP.x, (n.y + uP.w) * z / uP.y, -z); }`;

const AO_F = `${DEPTH}
  uniform float uR, uK; uniform float uTaps;
  void main(){
    vec2 px = gl_FragCoord.xy * 2.0;
    float z = zAt(px);
    if (z > 9e3) { gl_FragColor = vec4(1.0); return; }
    vec3 P = posAt(px, z);
    // the surface's own slope, from whichever neighbours lie on it
    vec2 e = vec2(1.5, 0.0);
    float zl = zAt(px - e), zr = zAt(px + e), zd = zAt(px - e.yx), zu = zAt(px + e.yx);
    vec3 dx = abs(zl - z) < abs(zr - z) ? P - posAt(px - e, zl) : posAt(px + e, zr) - P;
    vec3 dy = abs(zd - z) < abs(zu - z) ? P - posAt(px - e.yx, zd) : posAt(px + e.yx, zu) - P;
    vec3 n = normalize(cross(dx, dy));
    float rad = clamp(uR * uP.y * 0.5 * uView.y / z, 4.0, 0.22 * uView.y);
    float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float sum = 0.0, r2 = uR * uR;
    for (float i = 0.0; i < 18.0; i++) {
      if (i >= uTaps) break;
      float a = (i + 0.5) / uTaps, th = a * 43.98 + spin;
      vec2 q = px + vec2(cos(th), sin(th)) * rad * (0.06 + 0.94 * a * a);
      if (q.x < 0.0 || q.y < 0.0 || q.x > uView.x || q.y > uView.y) continue;
      float zq = zAt(q); if (zq > 9e3) continue;
      vec3 v = posAt(q, zq) - P; float vv = dot(v, v), vn = dot(v, n) - 0.0012 * z;
      float f = max(0.0, 1.0 - vv / r2);
      sum += f * f * max(0.0, vn) / sqrt(vv + 1e-6);
    }
    float ao = clamp(1.0 - uK * 2.6 * sum / uTaps, 0.0, 1.0);
    gl_FragColor = vec4(ao, 0.0, 0.0, 1.0);
  }`;

const OUT_F = `${DEPTH}
  uniform sampler2D tColor, tAO, tGlow; uniform float uHasAO, uGlow, uVig, uGrain, uDof, uFocus;
  void main(){
    vec2 px = gl_FragCoord.xy;
    vec4 c = texture2D(tColor, px / uBuf);
    if (uDof > 0.0) {
      // a lens focused on the sensor: what's nearer or further goes soft
      float zc = zAt(px), most = uDof * uView.y, cc = min(1.0, abs(zc - uFocus) / zc * 1.25) * most;
      vec3 sum = c.rgb; float n = 1.0; vec2 dir = vec2(1.0, 0.0);
      if (cc > 0.6) for (float i = 0.0; i < 16.0; i++) {
        float r = sqrt((i + 0.5) / 16.0) * most; vec2 q = px + dir * r; dir = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * dir;
        if (q.x < 0.0 || q.y < 0.0 || q.x > uView.x || q.y > uView.y) continue;
        float zq = zAt(q), cq = min(1.0, abs(zq - uFocus) / zq * 1.25) * most; if (zq > zc) cq = min(cq, cc * 1.5);
        float k = smoothstep(r - 1.0, r + 1.0, cq); vec3 t = texture2D(tColor, q / uBuf).rgb; sum += min(t, vec3(6.0)) * k; n += k;
      }
      c.rgb = sum / n;
    }
    float ao = 1.0;
    if (uHasAO > 0.5) {
      // the shade is worked out at half size: gather it back, from the same surface only
      float z = zAt(px), w = 1e-4, s = 1e-4;
      // how the surface itself falls away from the eye, so a wall seen along its length still counts as one
      float zl = zAt(px - vec2(1.0, 0.0)), zr = zAt(px + vec2(1.0, 0.0)), zd = zAt(px - vec2(0.0, 1.0)), zu = zAt(px + vec2(0.0, 1.0));
      vec2 sl = vec2(abs(zl - z) < abs(zr - z) ? z - zl : zr - z, abs(zd - z) < abs(zu - z) ? z - zd : zu - z);
      vec2 base = floor(px * 0.5 - 1.5) + 0.5;
      for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
        vec2 q = base + vec2(float(i), float(j));
        vec2 full = q * 2.0;
        if (full.x < 0.0 || full.y < 0.0 || full.x > uView.x || full.y > uView.y) continue;
        float k = 1.0 / (1e-3 + abs(zAt(full) - z - dot(sl, full - px)) / z * 60.0);
        s += texture2D(tAO, full / uBuf).r * k; w += k;
      }
      ao = s / w;
    }
    vec3 col = c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
    // light coming from the thing itself (a beam, a screen) isn't shaded; pale things bounce some light back into their corners
    float l = max(col.r, max(col.g, col.b));
    ao = mix(ao, 1.0, smoothstep(0.9, 1.8, l));
    vec3 a3 = vec3(ao) * mix(vec3(1.0), 1.0 + 0.35 * clamp(col, 0.0, 1.0), 1.0 - ao);
    col *= a3;
    if (uGlow > 0.0) { vec4 g = texture2D(tGlow, px / uBuf); col += g.rgb * uGlow; c.a = max(c.a, min(1.0, max(g.r, max(g.g, g.b)) * uGlow)); }
    if (uVig > 0.0) {
      vec2 q = px / uView - 0.5; col *= 1.0 - uVig * smoothstep(0.12, 0.62, dot(q, q) * 1.6);
      float gr = fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; col *= 1.0 + gr * uGrain;
    }
    gl_FragColor = vec4(col, c.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }`;

// The glow: only what's brighter than white is, spread wide at a quarter size
const GLOW_F = `uniform sampler2D tSrc; uniform vec2 uBuf, uView, uDir; uniform float uScale, uCut;
  void main(){
    vec3 s = vec3(0.0); float w = 0.0;
    for (int i = -6; i <= 6; i++) {
      float k = exp(-float(i * i) / 14.0);
      vec2 q = clamp(gl_FragCoord.xy * uScale + uDir * float(i), vec2(0.5), uView - 0.5);
      vec3 c = texture2D(tSrc, q / uBuf).rgb; if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c = min(c * max(0.0, l - uCut) / max(l, 1e-4), vec3(3.0)); }
      s += c * k; w += k;
    }
    gl_FragColor = vec4(s / w, 1.0);
  }`;

// Shadows as the sun and a lamp throw them: sharp where a thing touches what
// it shades, softer the further its shadow falls. A few looks for what stands
// in the way say how far off it is, and that sets how wide the edge is. Takes
// the place of three's soft filter, which only these scenes use.
const SUN_F = `
  {
    vec2 tx = 1.0 / shadowMapSize;
    float spin = 0.35 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), z = shadowCoord.z, w = shadowCoord.w, wide, found = 0.0, sum = 0.0;
    // the surface's own slope across the map, so it doesn't shade itself
    vec2 grad = vec2(0.0); float det = scX.x * scY.y - scX.y * scY.x;
    if (abs(det) > 1e-12) grad = clamp(vec2(scY.y * scX.z - scX.y * scY.z, scX.x * scY.z - scY.x * scX.z) / det, -4.0, 4.0);
    bool lamp = w != 1.0;
    wide = lamp ? 0.035 / w : shadowRadius * 0.0030;
    for (int i = 0; i < 9; i++) {
      float f = (float(i) + 0.5) / 9.0, a = float(i) * 2.39996 + spin; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * wide;
      float d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + o)); if (d < z + min(0.0, dot(grad, o)) - 0.0002) { sum += d; found += 1.0; }
    }
    if (found < 0.5) shadow = 1.0;
    else {
      float d = sum / found, r;
      if (lamp) { float fr = 6.0, nr = fr * (1.0 - z) / max(1e-4, fr / w - z), dB = fr * nr / max(1e-4, fr - d * (fr - nr)); r = clamp((w - dB) / dB * 0.05 / w, tx.x * 1.4, wide); }
      else r = clamp((z - d) * shadowRadius * 0.055, tx.x * 1.4, wide);
      sum = 0.0;
      for (int i = 0; i < 20; i++) {
        float f = (float(i) + 0.5) / 20.0, a = float(i) * 2.39996 + spin; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * r;
        sum += texture2DCompare(shadowMap, shadowCoord.xy + o, z + min(0.0, dot(grad, o)));
      }
      shadow = sum / 20.0;
    }
  }
`;
export function sunShadows(THREE) {
  const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment, a = s.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )"), b = s.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )");
  if (a < 0 || b < a || s.includes("scX")) return;
  C.shadowmap_pars_fragment = (s.slice(0, a) + "#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n" + SUN_F + s.slice(b)).replace("shadowCoord.z += shadowBias;", "shadowCoord.z += shadowBias;\n#if defined( SHADOWMAP_TYPE_PCF_SOFT )\nvec3 scX = dFdx(shadowCoord.xyz), scY = dFdy(shadowCoord.xyz);\n#endif");
}

export function makePost(THREE, renderer) {
  const gl = renderer.getContext();
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
  const small = matchMedia("(pointer: coarse)").matches;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.BufferGeometry(), null); quad.frustumCulled = false; scene.add(quad);
  quad.geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const shared = { tDepth: { value: null }, uBuf: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector4() }, uNF: { value: new THREE.Vector2() } };
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD_V, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const ao = pass(AO_F, { ...shared, uR: { value: 0.15 }, uK: { value: 1 }, uTaps: { value: small ? 9 : 14 } });
  const glow = pass(GLOW_F, { tSrc: { value: null }, uBuf: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2() }, uScale: { value: 1 }, uCut: { value: 0 } });
  const out = pass(OUT_F, { ...shared, tColor: { value: null }, tAO: { value: null }, tGlow: { value: null }, uHasAO: { value: 1 }, uGlow: { value: 0 }, uVig: { value: 0 }, uGrain: { value: 0 }, uDof: { value: 0 }, uFocus: { value: 1 } }), at = new THREE.Vector3();
  out.toneMapped = true;
  let W = 0, H = 0, rt = null, aoRT = null, gA = null, gB = null;
  const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  const fit = (w, h) => {
    if (w <= W && h <= H) return;
    W = Math.max(W, w); H = Math.max(H, h); W += W % 4; H += H % 4;
    for (const t of [rt, aoRT, gA, gB]) t?.dispose();
    rt?.depthTexture?.dispose();
    rt = target(W, H, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    aoRT = target(W / 2, H / 2, { type: THREE.UnsignedByteType });
    gA = target(W / 4, H / 4); gB = target(W / 4, H / 4);
  };
  const run = (mat, to, w, h) => {
    if (to) { to.viewport.set(0, 0, w, h); to.scissor.set(0, 0, w, h); to.scissorTest = true; }
    quad.material = mat; renderer.setRenderTarget(to); renderer.render(scene, cam);
  };
  return {
    // Compile a view's programs as draw() will use them. A program made for
    // the canvas (tone mapped, sRGB) is not the one a render target takes, so
    // compiling without the target bound left every material to compile again,
    // all at once, in the first frame: over a second with the page frozen.
    compile(v) {
      fit(Math.max(4, v.pw), Math.max(4, v.ph));
      renderer.setRenderTarget(rt);
      try { return renderer.compileAsync(v.scene, v.camera); } finally { renderer.setRenderTarget(null); }
    },
    // Draw a view, finished, into the corner of the canvas
    draw(v) {
      fit(v.pw, v.ph);
      const { pw, ph, camera } = v, look = v.look;
      rt.viewport.set(0, 0, pw, ph); rt.scissor.set(0, 0, pw, ph); rt.scissorTest = true;
      renderer.setRenderTarget(rt); renderer.render(v.scene, camera);
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      const e = camera.projectionMatrix.elements;
      shared.tDepth.value = rt.depthTexture; shared.uBuf.value.set(W, H); shared.uView.value.set(pw, ph);
      shared.uP.value.set(e[0], e[5], e[8], e[9]); shared.uNF.value.set(camera.near, camera.far);
      ao.uniforms.uR.value = look.aoRadius; ao.uniforms.uK.value = look.ao;
      run(ao, aoRT, Math.ceil(pw / 2), Math.ceil(ph / 2));
      if (look.glow > 0) {
        const u = glow.uniforms, gw = Math.ceil(pw / 4), gh = Math.ceil(ph / 4);
        u.tSrc.value = rt.texture; u.uBuf.value.set(W, H); u.uView.value.set(pw, ph); u.uDir.value.set(4, 0); u.uScale.value = 4; u.uCut.value = look.glowCut; run(glow, gA, gw, gh);
        u.tSrc.value = gA.texture; u.uBuf.value.set(W / 4, H / 4); u.uView.value.set(gw, gh); u.uDir.value.set(0, 1); u.uScale.value = 1; u.uCut.value = 0; run(glow, gB, gw, gh);
      }
      const o = out.uniforms;
      o.tColor.value = rt.texture; o.tAO.value = aoRT.texture; o.tGlow.value = gB.texture; o.uGlow.value = look.glow; o.uVig.value = look.vignette; o.uGrain.value = look.grain;
      o.uDof.value = small ? 0 : look.dof; if (look.dof > 0) o.uFocus.value = Math.max(0.05, -at.copy(look.focus).applyMatrix4(camera.matrixWorldInverse).z);
      renderer.setRenderTarget(null); renderer.setViewport(0, 0, pw, ph); renderer.setScissor(0, 0, pw, ph);
      quad.material = out; renderer.render(scene, cam);
      renderer.shadowMap.autoUpdate = auto;
    },
  };
}

// What the water at height y() shows: the scene from the camera's mirror
// image below it, clipped at the surface. `hide` are the parts that are the
// water itself.
export function makeMirror(THREE, renderer, v, { y, hide = [], scale = 0.5 }) {
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 2 });
  const cam = new THREE.PerspectiveCamera(), m = new THREE.Matrix4(), plane = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4();
  const look = new THREE.Vector3(), eye = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3();
  return {
    texture: rt.texture, matrix: m,
    render() {
      const c = v.camera, h = y(); c.updateMatrixWorld();
      eye.setFromMatrixPosition(c.matrixWorld);
      if (eye.y < h + 0.002) return;
      const w = Math.max(16, Math.round(v.pw * scale)), t = Math.max(16, Math.round(v.ph * scale));
      if (rt.width !== w || rt.height !== t) rt.setSize(w, t);
      // a camera as far below the surface as this one is above it, looking up
      // at the mirror image of what this one looks at
      dir.set(0, 0, -1).transformDirection(c.matrixWorld);
      look.copy(eye).add(dir); look.y = 2 * h - look.y; eye.y = 2 * h - eye.y;
      cam.position.copy(eye); cam.lookAt(look);
      cam.near = c.near; cam.far = c.far; cam.fov = c.fov; cam.aspect = c.aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // the near plane laid along the water, so nothing under it gets in
      plane.set(up.set(0, 1, 0), -h + 0.001).applyMatrix4(cam.matrixWorldInverse);
      cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const P = cam.projectionMatrix.elements;
      q.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
      cp.multiplyScalar(2 / cp.dot(q));
      P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const was = hide.map((o) => o.visible), auto = renderer.shadowMap.autoUpdate; hide.forEach((o) => { o.visible = false; });
      renderer.shadowMap.autoUpdate = false;
      rt.viewport.set(0, 0, w, t); renderer.setRenderTarget(rt); renderer.render(v.scene, cam); renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = auto; hide.forEach((o, i) => { o.visible = was[i]; });
    },
  };
}

// What lies under the water, as the eye would see it with the surface taken
// away: the scene drawn once more without its water surfaces (`hide`), with
// its depth, so the surface can bend that picture the way water does.
export function makeGrab(THREE, renderer, v, { hide = [], scale = 0.7 }) {
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) });
  const res = new THREE.Vector2(1, 1);
  return {
    texture: rt.texture, depth: rt.depthTexture, res, inverse: v.camera.projectionMatrixInverse, proj: v.camera.projectionMatrix, world: v.camera.matrixWorld,
    render() {
      const w = Math.max(16, Math.round(v.pw * scale)), t = Math.max(16, Math.round(v.ph * scale));
      if (rt.width !== w || rt.height !== t) rt.setSize(w, t);
      res.set(v.pw, v.ph);
      v.camera.updateMatrixWorld();
      const was = hide.map((o) => o.visible), auto = renderer.shadowMap.autoUpdate; hide.forEach((o) => { o.visible = false; });
      renderer.shadowMap.autoUpdate = false;
      rt.viewport.set(0, 0, w, t); rt.scissor.set(0, 0, w, t); rt.scissorTest = true;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(v.scene, v.camera); renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = auto; hide.forEach((o, i) => { o.visible = was[i]; });
    },
  };
}
