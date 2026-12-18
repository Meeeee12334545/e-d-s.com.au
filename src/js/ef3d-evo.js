// The kit the EVO AV scenes share (ef3d-evo-*.js): a 450 mm concrete sewer cut
// open along its length, a stainless pipe ring, wastewater with depth to it,
// and EVO AV on the invert, with everything the flow carries passing over it.
//
// Metres. x runs downstream, y is up from the invert, z is towards the viewer.
// The toe of the sensor is at x = 0. The near side is cut away on z = zc.

import { EVO, buildEvo, evoTop, evoHalf } from "./evo-model.js";

export { EVO };
export const MM = 0.001;
export const R = 0.225, WALL = 0.042, BASE = 0;   // BASE: the sensor's height off the invert. None: the toe sits flush on the pipe, by design

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const NOISE = `
  float sbH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float sbN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(sbH(i), sbH(i + vec3(1,0,0)), f.x), mix(sbH(i + vec3(0,1,0)), sbH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(sbH(i + vec3(0,0,1)), sbH(i + vec3(1,0,1)), f.x), mix(sbH(i + vec3(0,1,1)), sbH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/* ---- water ------------------------------------------------------------------ */

// The surface's swell, in metres: still water unless a scene raises sbW. The
// same sum in GLSL and here, so a page can lay things along the waterline.
const WAVE_OWN = "float sbWv(float x, float z){ return sbW * (0.55 * sin(x * 15.0 - sbT * 2.4) + 0.3 * sin(x * 33.0 - sbT * 3.7 + z * 11.0) + 0.15 * sin(x * 61.0 - sbT * 5.1 - z * 17.0)); }";
export const swell = (amp, x, z, t) => amp * (0.55 * Math.sin(x * 15 - t * 2.4) + 0.3 * Math.sin(x * 33 - t * 3.7 + z * 11) + 0.15 * Math.sin(x * 61 - t * 5.1 - z * 17));

// One body of water, shared by everything in it. Whatever lies below the
// surface is seen through the water between it and the eye: light is lost
// along that path (red first) and the murk's own colour takes its place, so
// the far wall fades and the near face of the sensor stays clear, as in a
// glass-sided flume. Light through the ripples plays on faces turned up to
// it and stands in the water as faint shafts.
//
// The surface is a real one. It rises and falls with a low swell that runs
// downstream, lifts a little ahead of the sensor and dips over it. Looking
// down through it bends the view as water does (1.333), so a cable looks
// broken where it goes in; at a glancing angle it mirrors the pipe above.
// Both pictures are drawn each frame (ef3d-post.js: makeGrab, makeMirror)
// once a scene has called optics().
const WAVE = `
  ${WAVE_OWN}
  float sbSwell(vec2 p){
    float a = 0.0004 * sbAmp, t = sbT;
    float h = a * (sin(p.x * 38.0 - t * 2.1 + p.y * 9.0) + 0.6 * sin(p.x * 71.0 - t * 3.4 - p.y * 23.0 + 1.7) + 0.5 * sin(p.x * 17.0 - t * 1.2 + p.y * 4.0 + 4.0));
    if (sbBody > 0.5) {
      // the sensor's own mark on the surface, greater the shallower it runs: up a little ahead of it, down over it, a few standing ripples behind
      float k = min(0.0022, 0.008 * pow(0.037 / max(sbY, 0.02), 2.0)) * smoothstep(0.042, 0.065, sbY) * min(1.5, sbAmp);
      float across = exp(-pow(p.y / 0.09, 2.0));
      h += k * across * (0.6 * exp(-pow((p.x + 0.03) / 0.07, 2.0)) - exp(-pow((p.x - 0.11) / 0.09, 2.0)));
      h += k * 0.22 * across * smoothstep(0.15, 0.26, p.x) * exp(-max(0.0, p.x - 0.2) / 0.16) * sin((p.x - 0.2) * 150.0 - abs(p.y) * 55.0 - t * 0.6);
    }
    return h + sbWv(p.x, p.y);   // and whatever swell the scene itself has raised
  }`;
const WAVE_U = "uniform float sbY, sbT, sbAmp, sbBody, sbW;";
export function makeWater(K, { level = 0.15, zc = 0.07, x0 = -1, x1 = 1, murk = [0.040, 0.165, 0.146], absorb = [5.6, 2.1, 2.3], caustic = 1, body = false } = {}) {
  const { THREE } = K;
  const u = {
    sbY: { value: level }, sbZ: { value: zc }, sbX: { value: new THREE.Vector2(x0, x1) }, sbT: { value: 0 }, sbF: { value: 0.16 },
    sbMurk: { value: new THREE.Vector3(...murk) }, sbAbs: { value: new THREE.Vector3(...absorb) }, sbC: { value: caustic },
    sbW: { value: 0 }, sbAmp: { value: 1 }, sbBody: { value: body ? 1 : 0 }, sbWall: { value: -99 },
    sbOn: { value: 0 }, sbGrab: { value: null }, sbGrabZ: { value: null }, sbRes: { value: new THREE.Vector2(1, 1) }, sbPI: { value: new THREE.Matrix4() }, sbP: { value: new THREE.Matrix4() }, sbCW: { value: new THREE.Matrix4() },
    sbMir: { value: null }, sbMirM: { value: new THREE.Matrix4() }, sbHasMir: { value: 0 },
  };
  const DECL = `uniform float sbZ, sbF, sbC; ${WAVE_U} uniform vec2 sbX; uniform vec3 sbMurk, sbAbs; varying vec3 vSb;${NOISE}${WAVE}
    float sbCaus(vec2 p, float t){ p = mod(p, 6.28318) - 250.0; vec2 i = p; float c = 1.0; for (int n = 1; n < 4; n++){ float tt = t * (1.0 - 2.6 / float(n)); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.02), p.y / (cos(i.y + tt) / 0.02))); } c /= 3.0; c = 1.17 - pow(c, 1.4); return min(1.6, pow(abs(c), 8.0)); }
    // shafts of light standing in the water under the ripples, leaning the way the sun does
    float sbRay(vec3 p){ float dn = sbY - p.y; vec2 q = vec2(p.x + dn * 0.32, p.z - dn * 0.5); float n = sbN(vec3(q.x * 46.0 - sbT * sbF * 30.0, q.y * 46.0, sbT * 0.22)) * 0.65 + sbN(vec3(q.x * 110.0 - sbT * sbF * 70.0, q.y * 110.0, sbT * 0.4 + 3.0)) * 0.35; return smoothstep(0.42, 0.85, n) * exp(-dn * 9.0); }
    vec3 sbMurkAt(vec3 p, float far){
      float d = clamp((sbY - p.y) / max(sbY, 0.02), 0.0, 1.0);
      float n = sbN(vec3(p.x - sbT * sbF, p.y * 1.6, p.z) * 9.0) * 0.65 + sbN(vec3(p.x - sbT * sbF, p.y * 2.2, p.z) * 26.0) * 0.35;
      return sbMurk * mix(1.5, 0.62, smoothstep(0.0, 1.0, d)) * (0.84 + 0.32 * n);
    }
    vec3 sbThrough(vec3 col, vec3 p){
      if (p.y > sbY + sbSwell(p.xz)) return col;
      vec3 rd = p - cameraPosition;
      float tz = cameraPosition.z > sbZ ? (sbZ - cameraPosition.z) / min(rd.z, -1e-5) : 0.0;
      float ty = cameraPosition.y > sbY ? (sbY - cameraPosition.y) / min(rd.y, -1e-5) : 0.0;
      float tx = cameraPosition.x < sbX.x ? (sbX.x - cameraPosition.x) / max(rd.x, 1e-5) : (cameraPosition.x > sbX.y ? (sbX.y - cameraPosition.x) / min(rd.x, -1e-5) : 0.0);
      float t = clamp(max(tz, max(ty, tx)), 0.0, 1.0), path = length(rd) * (1.0 - t);
      vec3 tr = exp(-path * sbAbs);
      float ray = 0.5 * (sbRay(cameraPosition + rd * mix(t, 1.0, 0.3)) + sbRay(cameraPosition + rd * mix(t, 1.0, 0.72)));
      return col * tr + sbMurkAt(cameraPosition + rd * mix(t, 1.0, 0.35), path) * (1.0 + 0.9 * sbC * ray) * (1.0 - tr);
    }`;
  // Put a material under the water. Safe to call once per material.
  const submerge = (mat, { light = 1 } = {}) => {
    if (mat.userData.sub) return mat;
    mat.userData.sub = true;
    const before = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat);
    const k = key();
    mat.onBeforeCompile = (sh, r) => {
      before?.call(mat, sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSb;")
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 sbw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            sbw = instanceMatrix * sbw;
          #endif
          vSb = (modelMatrix * sbw).xyz;`);
      const lit = mat.isMeshStandardMaterial;
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${DECL}`)
        .replace("#include <opaque_fragment>", `
          if (vSb.y < sbY + sbSwell(vSb.xz)) {
            ${lit ? `vec3 sbNw = inverseTransformDirection(normal, viewMatrix);
            // under water a thing mirrors the water round it, not the room above
            outgoingLight = max(outgoingLight - reflectedLight.indirectSpecular * (1.0 - vec3(0.24, 0.42, 0.40)), vec3(0.0));
            // the ripples' light falls only where the sun does
            float sbSun = dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(dot(diffuseColor.rgb, vec3(0.3333)), 0.02);
            sbSun = mix(smoothstep(0.08, 0.3, sbSun), 1.0, metalnessFactor);
            float sbUp = smoothstep(0.1, 0.9, sbNw.y) * smoothstep(sbY, sbY - 0.02, vSb.y);
            vec2 sbCp = vSb.xz * 46.0 - vec2(sbT * 0.35, 0.0);
            float sbCz = sbC * ${light.toFixed(2)} * sbUp * sbSun * (0.7 * sbCaus(sbCp, sbT * 0.6) + 0.45 * sbCaus(sbCp * 1.9 + 11.0, sbT * 0.83 + 2.0));
            outgoingLight += sbCz * (diffuseColor.rgb * 1.1 + 0.012);` : ""}
            outgoingLight = sbThrough(outgoingLight, vSb);
          }
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => `${k}|sub${light}`;
    return mat;
  };

  // The surface. Black of itself: all it shows is what is under it, bent, and
  // what is over it, mirrored, in the share water gives each at that angle,
  // with the sun glinting off the ripples and the odd fleck of scum riding by
  const top = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, ior: 1.333, normalMap: ripple(K), normalScale: new THREE.Vector2(0.26, 0.26), transparent: true, opacity: 1, envMap: K.env, envMapIntensity: 0.36, depthWrite: false });
  top.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${WAVE_U} varying vec3 vSb;${WAVE}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSb = (modelMatrix * vec4(transformed, 1.0)).xyz; { float sbH = sbSwell(vSb.xz); transformed.y += sbH; vSb.y += sbH; }");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${DECL}
        uniform float sbOn, sbHasMir, sbWall; uniform sampler2D sbGrab, sbGrabZ, sbMir; uniform vec2 sbRes; uniform mat4 sbPI, sbP, sbCW, sbMirM;
        vec3 sbWorld(vec2 uv){ vec4 q = sbPI * vec4(uv * 2.0 - 1.0, texture2D(sbGrabZ, uv).r * 2.0 - 1.0, 1.0); return (sbCW * (q / q.w)).xyz; }
        vec2 sbScreen(vec3 w){ vec4 c = sbP * viewMatrix * vec4(w, 1.0); return c.xy / c.w * 0.5 + 0.5; }
        float sbFoam = 0.0;`)
      .replace("#include <normal_fragment_maps>", `
        vec2 wuv = vec2(vSb.x, -vSb.z); float sbFl = sbT * sbF;
        vec3 n1 = texture2D(normalMap, wuv * vec2(5.0, 8.0) + vec2(-sbFl * 5.0, 0.0)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(normalMap, wuv * vec2(13.1, 19.3) + vec2(-sbFl * 13.1, sbT * 0.05)).xyz * 2.0 - 1.0;
        vec3 n3 = texture2D(normalMap, wuv * vec2(37.0, 53.0) + vec2(-sbFl * 37.0, -sbT * 0.09)).xyz * 2.0 - 1.0;
        float sbPx = fwidth(vSb.x) + fwidth(vSb.z);
        vec2 sl = (n1.xy + n2.xy * 0.5 + n3.xy * 0.35 * (1.0 - smoothstep(0.0004, 0.0016, sbPx))) * normalScale * (0.55 + 0.45 * sbAmp);
        float sbE = 0.002, sbH0 = sbSwell(vSb.xz);
        vec2 gw = vec2(sbSwell(vSb.xz + vec2(sbE, 0.0)) - sbH0, sbSwell(vSb.xz + vec2(0.0, sbE)) - sbH0) / sbE;
        // it climbs the wall it meets
        float men = exp(-max(0.0, vSb.z - sbWall) / 0.0022);
        vec3 sbNw = normalize(vec3(sl.x - gw.x, 1.0, -sl.y - gw.y + 1.5 * men));
        normal = normalize((viewMatrix * vec4(sbNw, 0.0)).xyz);
        roughnessFactor = max(roughnessFactor, min(0.5, length(fwidth(sl)) * 2.5));
        // scum and fine froth, in patches drawn out along the flow
        vec2 fp = wuv + vec2(-sbFl, 0.0);
        float f1 = sbN(vec3(fp.x * 14.0, fp.y * 34.0, 3.0)), f2 = sbN(vec3(fp.x * 90.0, fp.y * 150.0, 7.0)), f3 = sbN(vec3(fp * 420.0, 1.0));
        sbFoam = smoothstep(0.66, 0.8, f1 * 0.72 + f2 * 0.28) * (0.45 + 0.55 * smoothstep(0.3, 0.6, f3)) * (1.0 - smoothstep(0.001, 0.004, sbPx) * 0.6);
        sbFoam = max(sbFoam, men * 0.35 * smoothstep(0.35, 0.7, f2));
        roughnessFactor = mix(roughnessFactor, 0.6, sbFoam);`)
      .replace("#include <opaque_fragment>", `
        vec3 sbV = normalize(cameraPosition - vSb), sbN2 = inverseTransformDirection(normal, viewMatrix);
        float sbFr = 0.02 + 0.98 * pow(1.0 - clamp(dot(sbV, sbN2), 0.0, 1.0), 5.0);
        if (sbOn > 0.5) {
          vec2 suv = gl_FragCoord.xy / sbRes, ruv = suv;
          // the ray on into the water, bent at the surface, as far as the bed lies under it
          vec3 rr = refract(-sbV, sbN2, 0.7502);
          float dn = clamp(vSb.y - sbWorld(suv).y, 0.0, 0.35);
          for (int i = 0; i < 2; i++) {
            vec2 q = sbScreen(vSb + rr * dn / max(-rr.y, 0.2));
            if (q.x < 0.002 || q.y < 0.002 || q.x > 0.998 || q.y > 0.998) break;
            float y = sbWorld(q).y;
            if (y > vSb.y + 0.001) break;   // that is something out of the water: keep to what was found
            ruv = q; dn = clamp(vSb.y - y, 0.0, 0.35);
          }
          vec3 under = texture2D(sbGrab, ruv).rgb;
          vec4 over = vec4(0.0);
          if (sbHasMir > 0.5) { vec4 mc = sbMirM * vec4(vSb + vec3(sbN2.x, 0.0, sbN2.z) * 0.05, 1.0); vec2 mq = mc.xy / mc.w; if (mc.w > 0.0 && mq.x > 0.0 && mq.y > 0.0 && mq.x < 1.0 && mq.y < 1.0) over = texture2D(sbMir, mq); }
          // the room's own light where nothing stands over the water
          vec3 sky = min(reflectedLight.indirectSpecular, vec3(0.8)) * (1.0 - over.a);
          outgoingLight = under * (1.0 - sbFr) + min(over.rgb, vec3(4.0)) * sbFr + sky + reflectedLight.directSpecular;
          vec3 scum = vec3(0.50, 0.47, 0.37) * (0.55 + 0.75 * dot(reflectedLight.directSpecular, vec3(0.3333)));
          outgoingLight = mix(outgoingLight, scum, sbFoam * 0.5);
          diffuseColor.a = 1.0;
        } else {
          outgoingLight += sbMurk * 0.9;
          diffuseColor.a = mix(0.3, 0.9, clamp(sbFr * 1.4, 0.0, 1.0));
        }
        #include <opaque_fragment>`);
  };
  top.customProgramCacheKey = () => "evo-top2";

  // The face of the cut: next to nothing, with the bright line where the
  // surface meets the glass, rising and falling as the surface does
  const face = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: "varying vec3 vSb; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vSb = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${DECL}
      void main(){
        float d = sbY + sbSwell(vec2(vSb.x, sbZ)) - vSb.y; if (d < 0.0) discard;
        float px = fwidth(vSb.y);
        float line = exp(-pow(d / max(0.0009, px * 1.1), 2.0));
        float under = exp(-d / 0.009) * 0.2;
        gl_FragColor = vec4(mix(vec3(0.34, 0.60, 0.54), vec3(0.84, 0.96, 0.93), line), clamp(line * 0.8 + under + 0.025, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // What is seen looking along the water to its far end: nothing but murk
  const end = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: u,
    vertexShader: "varying vec3 vSb; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vSb = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${DECL} void main(){ if (vSb.y > sbY + sbSwell(vSb.xz)) discard; gl_FragColor = vec4(sbThrough(sbMurkAt(vSb, 1.0), vSb), 1.0); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  // Give the surface its two pictures for this view. `hide` is the water's own
  // surfaces, left out of both
  const optics = (v, hide) => {
    if (!K.grab) return;
    const g = K.grab(v, { hide });
    u.sbGrab.value = g.texture; u.sbGrabZ.value = g.depth; u.sbRes.value = g.res; u.sbPI.value = g.inverse; u.sbP.value = g.proj; u.sbCW.value = g.world; u.sbOn.value = 1;
    if (K.mirror) { const m = K.mirror(v, { y: () => u.sbY.value, hide, scale: 0.5 }); u.sbMir.value = m.texture; u.sbMirM.value = m.matrix; u.sbHasMir.value = 1; }
  };
  return { u, submerge, top, face, end, optics, set level(v) { u.sbY.value = v; }, get level() { return u.sbY.value; } };
}

/* ---- the pipe ---------------------------------------------------------------- */

// The wall of a round pipe between two angles, cut on the plane z = zc, with
// smooth normals. Angles run from the invert (0) round the back to the crown.
export function shell(THREE, { r, t, x0, x1, zc, top = null, seg = 96 }) {
  const pos = [], nor = [], uv = [], idx = [];
  const A0 = (rad) => -Math.asin(clamp(zc / rad, -1, 1));
  const A1 = (rad) => (top == null ? Math.PI + Math.asin(clamp(zc / rad, -1, 1)) : Math.acos(clamp((r - top) / rad, -1, 1)));
  const P = (rad, a) => [r - rad * Math.cos(a), -rad * Math.sin(a)];   // [y, z]
  const push = (x, y, z, n, u, v) => { pos.push(x, y, z); nor.push(...n); uv.push(u, v); return pos.length / 3 - 1; };
  const ring = (rad, s) => {
    const a0 = A0(rad), a1 = A1(rad), rows = [];
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, [y, z] = P(rad, a), n = [0, s * Math.cos(a), s * Math.sin(a)]; rows.push([push(x0, y, z, n, 0, a * rad), push(x1, y, z, n, x1 - x0, a * rad)]); }
    for (let i = 0; i < seg; i++) { const [a, b] = rows[i], [c, d] = rows[i + 1]; s > 0 ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  };
  ring(r, 1); const inner = idx.length; ring(r + t, -1);
  const skin = idx.length;   // three groups: the bore, the sawn faces, the outside
  const quad = (a, b, c, d, n) => { const i = [a, b, c, d].map((p) => push(...p, n, p[0], p[1])); idx.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  // the two long cut edges
  for (const [A, up] of [[A0, 0], [A1, 1]]) {
    const [yi, zi] = P(r, A(r)), [yo, zo] = P(r + t, A(r + t));
    const n = top != null && up ? [0, 1, 0] : [0, 0, 1];
    const q = [[x0, yi, zi], [x1, yi, zi], [x1, yo, zo], [x0, yo, zo]];
    const e1 = [0, q[2][1] - q[1][1], q[2][2] - q[1][2]], cr = [0, -(x1 - x0) * e1[2], (x1 - x0) * e1[1]];
    cr[1] * n[1] + cr[2] * n[2] > 0 ? quad(...q, n) : quad(q[3], q[2], q[1], q[0], n);
  }
  // the two ends
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const rows = [];
    for (let i = 0; i <= seg; i++) { const f = i / seg, ai = A0(r) + (A1(r) - A0(r)) * f, ao = A0(r + t) + (A1(r + t) - A0(r + t)) * f; const [yi, zi] = P(r, ai), [yo, zo] = P(r + t, ao); rows.push([push(x, yi, zi, [s, 0, 0], yi, zi), push(x, yo, zo, [s, 0, 0], yo, zo)]); }
    for (let i = 0; i < seg; i++) { const [a, b] = rows[i], [c, d] = rows[i + 1]; s < 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.addGroup(0, inner, 0); g.addGroup(inner, skin - inner, 2); g.addGroup(skin, idx.length - skin, 1);
  return g;
}

// Rolled stainless: fine brushing along the sheet, the odd scratch
let brushTex = null;
export function stainless(K, o = {}) {
  const { THREE } = K;
  if (!brushTex) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512;
    const x = c.getContext("2d"); x.fillStyle = "#808080"; x.fillRect(0, 0, 512, 512);
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 5200; i++) { const g = 90 + rnd() * 80 | 0; x.fillStyle = `rgba(${g},${g},${g},.3)`; x.fillRect(rnd() * 512, rnd() * 512 - 60, 1, 40 + rnd() * 160); }
    for (let i = 0; i < 12; i++) { x.strokeStyle = `rgba(230,230,230,${.1 + rnd() * .2})`; x.lineWidth = .7; x.beginPath(); const a = rnd() * 512, b = rnd() * 512; x.moveTo(a, b); x.lineTo(a + rnd() * 80 - 40, b + rnd() * 120); x.stroke(); }
    brushTex = new THREE.CanvasTexture(c); brushTex.wrapS = brushTex.wrapT = THREE.RepeatWrapping; brushTex.repeat.set(9, 9); brushTex.anisotropy = 8;
  }
  return new THREE.MeshStandardMaterial({ color: 0xa9afb1, metalness: 1, roughness: 0.66, roughnessMap: brushTex, bumpMap: brushTex, bumpScale: 0.25, envMapIntensity: 1.05, side: o.side ?? THREE.FrontSide });
}

// Spun concrete that has carried sewage for years: pale and dry above, a slime
// line at the usual level, darker and slick below, with the light falling away
// under the crown
let texes = null;
function concreteTex(THREE) {
  if (texes) return texes;
  const N = 1024, make = (draw) => {
    const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d");
    let s = 31; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    // drawn over the edges too, so the sheet repeats without a seam
    const wrap = (cx, cy, r, f) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if (cx + ox > -r && cx + ox < N + r && cy + oy > -r && cy + oy < N + r) { x.save(); x.translate(cx + ox, cy + oy); f(); x.restore(); } };
    draw(x, rnd, wrap);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const clouds = (x, rnd, wrap, n, a) => { for (let i = 0; i < n; i++) { const r = 60 + rnd() * 190, k = 0.5 + rnd(), d = rnd() < 0.5 ? "128,122,108" : "214,211,203", al = a * (0.4 + rnd()), ro = rnd() * 3; wrap(rnd() * N, rnd() * N, r * 1.5, () => { x.rotate(ro); x.scale(r, r * k); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${d},${al})`); g.addColorStop(1, `rgba(${d},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); }); } };
  const sand = (x, rnd, n) => { for (let i = 0; i < n; i++) { const g = 120 + rnd() * 110 | 0; x.fillStyle = `rgba(${g},${g - 4},${g - 12},${0.1 + rnd() * 0.2})`; const r = 0.7 + rnd() * 1.6; x.fillRect(rnd() * N, rnd() * N, r, r); } };
  // the face that was cast
  const cast = make((x, rnd, wrap) => {
    x.fillStyle = "#b6b3ab"; x.fillRect(0, 0, N, N); clouds(x, rnd, wrap, 60, 0.16); sand(x, rnd, 42000);
    for (let i = 0; i < 330; i++) { const r = 0.6 + rnd() * rnd() * 3.4, a = 0.3 + rnd() * 0.4; wrap(rnd() * N, rnd() * N, 6, () => { x.fillStyle = `rgba(62,58,51,${a})`; x.beginPath(); x.ellipse(0, 0, r, r * 0.8, rnd(), 0, 7); x.fill(); x.fillStyle = "rgba(232,230,224,.35)"; x.beginPath(); x.ellipse(0.5, r * 0.75, r * 0.8, r * 0.28, 0, 0, 7); x.fill(); }); }
  });
  // the face that was sawn: stones of every size cut through, in grey mortar
  const sawn = make((x, rnd, wrap) => {
    x.fillStyle = "#aeaba3"; x.fillRect(0, 0, N, N); clouds(x, rnd, wrap, 30, 0.12); sand(x, rnd, 52000);
    const pal = [[132, 130, 127], [158, 152, 142], [104, 104, 106], [176, 168, 152], [146, 128, 108], [190, 187, 180], [120, 112, 100]], put = [];
    for (let i = 0; i < 9000 && put.length < 620; i++) {
      const r = 6 + Math.pow(rnd(), 2.2) * 40, cx = rnd() * N, cy = rnd() * N;
      if (put.some((p) => { const dx = Math.abs(p[0] - cx), dy = Math.abs(p[1] - cy); return Math.hypot(Math.min(dx, N - dx), Math.min(dy, N - dy)) < (p[2] + r) * 0.98; })) continue;
      put.push([cx, cy, r]);
      const n = 7 + (rnd() * 4 | 0), P = Array.from({ length: n }, (_, k) => { const a = k / n * 6.283 + rnd() * 0.35, q = r * (0.72 + rnd() * 0.3); return [q * Math.cos(a), q * Math.sin(a) * 0.86]; }), c = pal[rnd() * pal.length | 0], l = (rnd() - 0.5) * 18, vein = rnd();
      wrap(cx, cy, r * 1.2, () => {
        x.beginPath(); for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; k ? x.quadraticCurveTo(a[0], a[1], m[0], m[1]) : x.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2), k || x.quadraticCurveTo(a[0], a[1], m[0], m[1]); } x.closePath();
        x.fillStyle = `rgb(${c[0] + l | 0},${c[1] + l | 0},${c[2] + l | 0})`; x.fill(); x.strokeStyle = "rgba(84,80,72,.28)"; x.lineWidth = 1.2; x.stroke();
        if (vein > 0.7) { x.clip(); x.strokeStyle = "rgba(235,232,224,.35)"; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-r, -r * (vein - 0.5)); x.lineTo(r, r * (vein - 0.4)); x.stroke(); }
      });
    }
  });
  return (texes = { cast, sawn });
}
// A material laid by position along the three axes, so every face takes the
// concrete at one true scale. `extra` is GLSL that may stain or wet it.
function triplanar(mat, scale, extra = "", extraUniforms = {}) {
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
}
// The surface's relief: long smooth waves that tile, gentler than a storm's
let waves = null;
export function ripple(K) {
  if (waves) return waves;
  const { THREE } = K, n = 256, H = new Float32Array(n * n), data = new Uint8Array(n * n * 4);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const w = Array.from({ length: 14 }, () => [1 + (rnd() * 6 | 0), (rnd() * 7 | 0) - 3, rnd() * 6.28, 0.3 + rnd()]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let h = 0; for (const [a, b, p, k] of w) h += k * Math.sin(((a * i + b * j) / n) * 6.2832 + p) / (a + Math.abs(b)); H[j * n + i] = h; }
  const at = (i, j) => H[((j + n) % n) * n + ((i + n) % n)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (at(i + 1, j) - at(i - 1, j)) * 3, dy = (at(i, j + 1) - at(i, j - 1)) * 3, l = Math.hypot(dx, dy, 1), o = (j * n + i) * 4; data[o] = (-dx / l * 0.5 + 0.5) * 255; data[o + 1] = (-dy / l * 0.5 + 0.5) * 255; data[o + 2] = (1 / l * 0.5 + 0.5) * 255; data[o + 3] = 255; }
  waves = new THREE.DataTexture(data, n, n); waves.wrapS = waves.wrapT = THREE.RepeatWrapping; waves.magFilter = THREE.LinearFilter; waves.minFilter = THREE.LinearMipmapLinearFilter; waves.generateMipmaps = true; waves.anisotropy = 8; waves.needsUpdate = true;
  return waves;
}
export function sawnConcrete(K) {
  return triplanar(new K.THREE.MeshStandardMaterial({ map: concreteTex(K.THREE).sawn, roughness: 0.86, color: 0xffffff }), 5.5);
}
export function castConcrete(K, dry) {
  const { THREE } = K, u = { uDry: { value: dry }, uLevel: { value: 0 } };
  const m = triplanar(new THREE.MeshStandardMaterial({ map: concreteTex(THREE).cast, roughness: 0.92, color: 0xf4f2ee }), 3.1, `
    float yy = vP.y, mott = texture2D(map, vP.xz * 0.9 + vP.y * 0.7).r;
    float ln = uDry + (mott - 0.7) * 0.03;
    float below = smoothstep(ln + 0.012, ln - 0.016, yy);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.71, 0.60), below);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.25, 0.19), exp(-pow((yy - ln) / 0.006, 2.0)) * 0.34);
    diffuseColor.rgb *= mix(1.0, 0.62, smoothstep(0.22, 0.45, yy));
    diffuseColor.rgb *= 0.86 + 0.2 * mott;
    wetK = smoothstep(ln + 0.02, ln - 0.01, yy) * 0.8;`, u);
  m.userData.uniforms = u;
  return m;
}

/* ---- the flow round the sensor -------------------------------------------------- */

// How high the water is lifted at (x, z), in mm: the sensor's own surface,
// eased out upstream and down, never below the body itself
const FX0 = -110, FX1 = 360, FZ = 70, DX = 4, DZ = 2.5;
const FNX = Math.round((FX1 - FX0) / DX) + 1, FNZ = Math.round(FZ / DZ) + 1;
const field = (() => {
  const raw = new Float32Array(FNX * FNZ), at = (i, j) => raw[clamp(i, 0, FNX - 1) * FNZ + clamp(Math.abs(j), 0, FNZ - 1)];
  for (let i = 0; i < FNX; i++) for (let j = 0; j < FNZ; j++) {
    const x = FX0 + i * DX, z = j * DZ; let h = 0;
    if (x >= 0 && x <= 218) {
      const w = evoHalf(x), T = evoTop(x), r = Math.min(10.5, T * 0.8, w * 0.8);
      if (z <= w - r) h = T; else if (z < w) { const q = (z - (w - r)) / r; h = T - r + r * Math.pow(Math.max(0, 1 - Math.pow(q, 2.35)), 1 / 2.35); }
    } else if (x > 218 && x < 262) h = z < (x > 238 ? 20 : 11) ? 22 : 0;
    for (const c of EVO.lugs) if (Math.abs(x - c) < 15 && z < 40) h = Math.max(h, 15.2);
    if (x > 95 && x < 180 && z < 34) h = Math.max(h, 9.8);
    raw[i * FNZ + j] = h;
  }
  // spread a cell each way, so nothing that rides on it clips a steep edge
  const src = raw.slice(), rd = (i, j) => src[clamp(i, 0, FNX - 1) * FNZ + clamp(Math.abs(j), 0, FNZ - 1)];
  for (let i = 0; i < FNX; i++) for (let j = 0; j < FNZ; j++) { let h = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) h = Math.max(h, rd(i + a, j + b)); raw[i * FNZ + j] = h; }
  const out = new Float32Array(FNX * FNZ), tmp = new Float32Array(FNX * FNZ);
  const G = (n, s) => Array.from({ length: 2 * n + 1 }, (_, k) => Math.exp(-((k - n) ** 2) / (2 * s * s)));
  const gx = G(14, 6.2), gz = G(5, 2.2), sum = (a) => a.reduce((p, c) => p + c, 0), sx = sum(gx), sz = sum(gz);
  for (let i = 0; i < FNX; i++) for (let j = 0; j < FNZ; j++) { let v = 0; for (let k = -14; k <= 14; k++) v += gx[k + 14] * at(i + k, j); tmp[i * FNZ + j] = v / sx; }
  for (let i = 0; i < FNX; i++) for (let j = 0; j < FNZ; j++) { let v = 0; for (let k = -5; k <= 5; k++) v += gz[k + 5] * tmp[i * FNZ + clamp(Math.abs(j + k), 0, FNZ - 1)]; out[i * FNZ + j] = v / sz; }
  // the eased field lifted until it clears the body everywhere, then eased again
  for (let i = 0; i < FNX; i++) for (let j = 0; j < FNZ; j++) tmp[i * FNZ + j] = Math.max(out[i * FNZ + j] * 1.04, raw[i * FNZ + j] + (raw[i * FNZ + j] ? 1.2 : 0));
  for (let i = 0; i < FNX; i++) for (let j = 0; j < FNZ; j++) { let v = 0, w = 0; for (let k = -3; k <= 3; k++) { const g = Math.exp(-k * k / 4); v += g * tmp[clamp(i + k, 0, FNX - 1) * FNZ + j]; w += g; } out[i * FNZ + j] = Math.max(v / w, raw[i * FNZ + j] + (raw[i * FNZ + j] ? 0.8 : 0)); }
  return out;
})();
// and how the water higher up takes it: the same rise, spread out
const wide = (() => {
  const o = new Float32Array(FNX * FNZ);
  for (let j = 0; j < FNZ; j++) for (let i = 0; i < FNX; i++) { let v = 0, w = 0; for (let k = -26; k <= 26; k++) { const g = Math.exp(-k * k / 180); w += g; if (i + k >= 0 && i + k < FNX) for (let b = -4; b <= 4; b += 2) v += g * field[(i + k) * FNZ + clamp(Math.abs(j + b), 0, FNZ - 1)] / 5; } o[i * FNZ + j] = v / w; }
  return o;
})();
export function lift(xm, zm, high = 0) {   // metres in, metres out
  const fx = (xm / MM - FX0) / DX, fz = Math.abs(zm / MM) / DZ;
  if (fx <= 0 || fx >= FNX - 1) return 0;
  const i = Math.floor(fx), j = Math.min(FNZ - 2, Math.floor(fz)), a = fx - i, b = Math.min(1, fz - j);
  const f = (p, q) => { const k = p * FNZ + q; return field[k] * (1 - high) + wide[k] * high; };
  return (f(i, j) * (1 - a) * (1 - b) + f(i + 1, j) * a * (1 - b) + f(i, j + 1) * (1 - a) * b + f(i + 1, j + 1) * a * b) * MM;
}
// The pipe's own floor at z
export const bed = (z) => R - Math.sqrt(Math.max(0, R * R - z * z));
// Where water that started at height y0 above the bed and offset z0 goes as it
// passes x: over the body, closing up towards the surface, and turned a little
// to each side of it
const out = [0, 0, 0];
export function path(x, y0, z0, depth, o = out) {
  const near = Math.exp(-y0 / 0.03), side = Math.sign(z0 || 1) * 0.02 * near * (1 - Math.exp(-Math.abs(z0) / 0.012)) * Math.exp(-Math.abs(z0) / 0.07);
  const z = z0 + side * clamp(lift(x, z0 * 0.5) / 0.036, 0, 1);
  const h = lift(x, z, smooth(0.006, 0.05, y0)), b = Math.max(bed(z), h + BASE), D = depth;
  o[0] = x; o[1] = b + y0 * Math.max(0.12, (D - b) / D); o[2] = z;
  return o;
}

/* ---- the scene ---------------------------------------------------------------- */

// A length of sewer with EVO AV in it. o: x0, x1 (the length), zc (the cut),
// level (depth), ec, ring, cable, solids (how many), key (light on the sensor)
export function evoSewer(K, o = {}) {
  const { THREE, V } = K;
  const x0 = o.x0 ?? -0.26, x1 = o.x1 ?? 0.5, zc = o.zc ?? 0.055, level = o.level ?? 0.15;
  const group = new THREE.Group();
  const water = makeWater(K, { level, zc, x0, x1, body: true, ...(o.water || {}) });

  // the concrete, worn smooth and stained below the waterline
  const concrete = castConcrete(K, o.dry ?? level + 0.016);
  water.submerge(concrete);
  const pipe = K.mesh(shell(THREE, { r: R, t: WALL, x0, x1, zc, top: o.top ?? null }), [concrete, sawnConcrete(K), castConcrete(K, -1)], group);
  pipe.castShadow = false;   // its crown would throw a hard shadow across the back wall; the concrete shades itself

  // the stainless ring EVO AV bolts down to, up against its under lip
  let ring = null;
  const steel = water.submerge(stainless(K), { light: 0.5 }), steelEdge = water.submerge(new THREE.MeshStandardMaterial({ color: 0xd4d9da, metalness: 1, roughness: 0.4 }), { light: 0.2 });
  if (o.ring !== false) ring = K.mesh(shell(THREE, { r: R - 0.0015, t: 0.0014, x0: 0.0504, x1: 0.2435, zc: zc - 0.0008, top: o.top != null ? o.top - 0.0005 : null }).translate(0, 0.0015, 0), [steel, steelEdge, steelEdge], group);
  if (ring) ring.castShadow = false;

  // the sensor
  const evo = buildEvo(THREE, { ec: o.ec, key: o.key ?? 0.8, wet: true });
  evo.group.scale.setScalar(MM); evo.group.position.y = BASE;
  for (const m of Object.values(evo.mats)) { if (m.isMeshStandardMaterial) { m.envMap = K.env; m.envMapIntensity = o.env ?? 1.05; } water.submerge(m, { light: 0.6 }); }
  group.add(evo.group);

  // its cable: across the invert behind it, up the wall and away downstream
  // above the water, tied to the ring's edge
  let cable = null;
  if (o.cable !== false) {
    const on = (a, x, off = 0.0048) => V(x, R - (R - off) * Math.cos(a), -(R - off) * Math.sin(a));
    const top = o.cableTop ?? 1.75;
    const pts = [V(0.25, 0.0135 + BASE, -0.028), V(0.25, 0.0137 + BASE, -0.05), on(0.36, 0.25), on(0.6, 0.2485), on(0.9, 0.2485), on(1.2, 0.2485), on(top - 0.2, 0.25), on(top, 0.262), on(top + 0.08, 0.3), on(top + 0.08, Math.max(0.34, x1 * 0.8)), on(top + 0.07, x1)];
    cable = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 220, EVO.cableR * MM, 20), evo.mats.cable, group);
    const tie = water.submerge(new THREE.MeshStandardMaterial({ color: 0x1d2021, roughness: 0.5 }));
    for (const a of [0.75, 1.15, 1.5]) { const t = new THREE.TorusGeometry(0.0046, 0.0009, 8, 28); const m = K.mesh(t, tie, group); m.position.copy(on(a, 0.2488)); m.rotation.x = Math.PI / 2 + a; }
  }

  // the water itself
  const W = (y) => Math.sqrt(Math.max(0, R * R - (y - R) * (y - R)));
  const face = new THREE.Mesh(new THREE.BufferGeometry(), water.face), top = new THREE.Mesh(new THREE.BufferGeometry(), water.top);
  face.renderOrder = 6; top.renderOrder = 5; top.receiveShadow = true; top.frustumCulled = false;
  const ends = [x0, x1].map((x, i) => {
    const s = new THREE.Shape(); const n = 48; for (let k = 0; k <= n; k++) { const a = -Math.asin(zc / R) + k / n * (Math.PI + 2 * Math.asin(zc / R)); const z = -R * Math.sin(a), y = R - R * Math.cos(a); k ? s.lineTo(z, y) : s.moveTo(z, y); } s.closePath();
    const g = new THREE.ShapeGeometry(s); g.rotateY(i ? -Math.PI / 2 : Math.PI / 2);   // facing out of the water, so only its back is seen from inside
    if (i) g.scale(1, 1, 1); g.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, i ? 1 : -1));
    const m = new THREE.Mesh(g, water.end); m.position.x = x + (i ? -0.0006 : 0.0006); group.add(m); return m;
  });
  water.end.side = THREE.DoubleSide;
  group.add(face, top);
  {   // a surface with enough points in it to rise and fall, laid out once and moved with the level
    const g = new THREE.PlaneGeometry(x1 - x0, 1, Math.round((x1 - x0) / 0.004), 30); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, -0.5);
    top.geometry.dispose(); top.geometry = g; top.frustumCulled = false;
  }
  const setLevel = (h) => {
    water.level = h; concrete.userData.uniforms.uLevel.value = h;
    const yb = bed(zc), w = W(h);
    const quad = (m, p, n) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(p.flatMap((q) => [q[0], -q[2]]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); m.geometry.dispose(); m.geometry = g; };
    quad(face, [[x0, yb, zc + 0.0004], [x1, yb, zc + 0.0004], [x1, h + 0.016, zc + 0.0004], [x0, h + 0.016, zc + 0.0004]], [0, 0, 1]);
    const zn = Math.min(zc, w); top.position.set(0, h, zn); top.scale.z = w + zn;
    water.u.sbWall.value = -w;
    // looking in at an open end, its water is the same murk: seen from outside it fades in at once
    ends.forEach((m) => { m.visible = true; });
  };
  setLevel(level);

  // what it carries: grit, fibre and scraps of paper, each on its own path
  let solids = null;
  const nS = o.solids ?? 260;
  if (nS) {
    const geo = new THREE.IcosahedronGeometry(1, 0), mat = water.submerge(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), { light: 0.6 });
    solids = new THREE.InstancedMesh(geo, mat, nS); solids.frustumCulled = false; solids.castShadow = false; solids.renderOrder = 1;
    let s = 23; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pal = [0xb7a988, 0x8f7f60, 0xd8d2c0, 0x6f6550, 0xc9bd9c].map((c) => new THREE.Color(c));
    solids.userData.p = Array.from({ length: nS }, (_, i) => {
      solids.setColorAt(i, pal[(rnd() * pal.length) | 0]);
      const fibre = rnd() < 0.3, sz = (fibre ? 0.5 : 0.5 + rnd() * rnd() * 1.5) * MM;
      return { s: rnd(), y: 0.004 + rnd() * 0.96, z: (rnd() * 2 - 1), v: 0.85 + rnd() * 0.3, sc: fibre ? [sz * (5 + rnd() * 6), sz * 0.55, sz * 0.55] : [sz * (0.8 + rnd() * 0.8), sz * (0.5 + rnd() * 0.5), sz], r: rnd() * 6.28, w: rnd() - 0.5, fibre };
    });
    group.add(solids);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = V(), sv = V();
  const profile = (f) => Math.pow(Math.max(0.02, f), 0.16) - 0.12 * Math.pow(Math.max(0, f - 0.78) / 0.22, 2);
  let speed = o.speed ?? 0.16;
  const p1 = [0, 0, 0], p2 = [0, 0, 0];
  const update = (dt, t) => {
    water.u.sbT.value = t; water.u.sbF.value = speed; water.u.sbAmp.value = clamp(speed / 0.16, 0.35, 1.8);
    if (!solids) return;
    const h = water.level, len = x1 - x0;
    solids.userData.p.forEach((p, i) => {
      p.s += dt * speed * p.v * profile(p.y) / len; p.s -= Math.floor(p.s);
      const x = x0 + p.s * len, w = Math.min(0.2, W(h)) * 0.94;
      const z = p.z > 0 ? p.z * (zc - 0.004) : p.z * w, d0 = Math.max(0.004, h - bed(z) - 0.004);
      path(x, p.y * d0, z, h, p1); path(x + 0.006, p.y * d0, z, h, p2);
      const edge = Math.min(1, p.s * 14, (1 - p.s) * 14) * (p1[1] < h - 0.002 ? 1 : 0);
      e.set(p.fibre ? 0 : p.r + t * p.w * 1.2, 0, Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) + (p.fibre ? Math.sin(t * 0.8 + p.r) * 0.18 : p.r + t * p.w));
      m4.compose(pv.set(...p1), q.setFromEuler(e), sv.set(...p.sc).multiplyScalar(edge));
      solids.setMatrixAt(i, m4);
    });
    solids.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  const optics = (v) => water.optics(v, [top, face]);
  return { group, water, pipe, ring, steel, concrete, evo, cable, solids, setLevel, update, optics, top, face, x0, x1, zc, W, profile, get level() { return water.level; }, get speed() { return speed; }, set speed(v) { speed = v; } };
}

// Studio daylight on the cut pipe: a broad key from the front left, a soft
// fill, a low rim from behind so black shows its edges
export function evoLight(K, scene, o = {}) {
  const { THREE } = K;
  scene.environment = K.env; scene.environmentIntensity = o.env ?? 0.6;
  const hemi = new THREE.HemisphereLight(0xf4f8f8, 0x7a7468, o.hemi ?? 0.95);
  const sun = new THREE.DirectionalLight(0xfff6ea, o.key ?? 2.5); sun.position.set(...(o.at || [-0.7, 1.2, 1.5])); sun.target.position.set(...(o.target || [0.12, 0.05, 0]));
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const s = o.span ?? 0.5; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: 6 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.0012; sun.shadow.radius = 4;
  const fill = new THREE.DirectionalLight(0xe2eef2, 0.7); fill.position.set(1.4, 0.7, 1.6);
  scene.add(hemi, sun, sun.target, fill);
  return { hemi, sun, fill };
}

// The block's own soft shadow on the page: neutral, close under it
export function groundShadow(K, scene, w, d, x = 0, z = -0.06, y = -WALL - 0.002) {
  const { THREE } = K, W = 160, H = 96, data = new Uint8Array(W * H * 4), sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = Math.abs((i + 0.5) / W * 2 - 1), v = Math.abs((j + 0.5) / H * 2 - 1), a = sm((1 - u) / 0.62) * sm((1 - v) / 0.78), o = (j * W + i) * 4;
    data[o] = 22; data[o + 1] = 32; data[o + 2] = 31; data[o + 3] = 255 * 0.5 * a;
  }
  const map = new THREE.DataTexture(data, W, H); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, d * 2.2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.62 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = -1; scene.add(m); return m;
}
// How every scene here is finished (ef3d-post.js): shade at the scale of a
// sensor rather than a manhole, and no glow
export const LOOK = { ao: 0.9, aoRadius: 0.032, glow: 0 };
export const tagger = (v) => (html, at, cls = "", opt) => { const s = document.createElement("span"); s.className = `ef3d-tag ${cls}`; s.innerHTML = html; v.label(s, at, opt); return s; };
export const pinner = (v) => (n, at, opt) => { const s = document.createElement("span"); s.className = "ef3d-pin body"; s.textContent = n; v.label(s, at, opt); return s; };

/* ---- things that pass ------------------------------------------------------------ */

// A thread of dye let into the water upstream: it shows the path the flow
// takes, brighter where a fresh pulse of it is passing
export function dye(K, S, y0, z0, { color = 0xe9fbf6, r = 0.0007, from = S.x0, to = S.x1, n = 130 } = {}) {
  const { THREE, V } = K, pts = [], o = [0, 0, 0];
  for (let i = 0; i <= n; i++) { path(from + (to - from) * i / n, y0, z0, S.level, o); pts.push(V(...o)); }
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uOn: { value: 1 }, uC: { value: new THREE.Color(color) }, uS: { value: (y0 * 911 + z0 * 577) % 1 } },
    vertexShader: "varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uT, uOn, uS; uniform vec3 uC; varying float vU; void main(){ float k = 0.5 + 0.5 * sin((vU * 2.2 - uT * 0.42 + uS) * 6.2832); float a = (0.2 + 0.5 * smoothstep(0.2, 1.0, k)) * smoothstep(0.0, 0.1, vU) * smoothstep(1.0, 0.88, vU) * uOn; gl_FragColor = vec4(uC, a); \n#include <colorspace_fragment>\n }",
  });
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 7), mat);
  m.renderOrder = 4; S.group.add(m);
  return { mesh: m, set(t, on = 1) { mat.uniforms.uT.value = t; mat.uniforms.uOn.value = on; m.visible = on > 0.01; } };
}

// A wet wipe or a scrap of rag: cloth whose every point follows the water
let cloth = null;
export function rag(K, S, { w = 0.09, d = 0.055, y0 = 0.004, z0 = 0, at = 0, seed = 1, color = 0xd9d2bf } = {}) {
  const { THREE } = K, nu = 30, nv = 18;
  if (!cloth) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
    x.fillStyle = "#e9e4d6"; x.fillRect(0, 0, 256, 256);
    let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 256; i += 4) { x.fillStyle = `rgba(90,80,60,${.08 + rnd() * .1})`; x.fillRect(i, 0, 1.6, 256); x.fillRect(0, i, 256, 1.6); }
    for (let i = 0; i < 24; i++) { const gx = rnd() * 256, gy = rnd() * 256, r = 14 + rnd() * 50, g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(112,92,58,${.1 + rnd() * .22})`); g.addColorStop(1, "rgba(112,92,58,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
    cloth = new THREE.CanvasTexture(c); cloth.colorSpace = THREE.SRGBColorSpace; cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
  }
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const mat = S.water.submerge(new THREE.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 0.6, color, roughness: 0.95, side: THREE.DoubleSide }), { light: 0.5 });
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.group.add(m);
  const pos = g.attributes.position, uv = g.attributes.uv, o = [0, 0, 0], n = (a) => Math.sin(a * 12.9 + seed * 7.1) * 0.5 + Math.sin(a * 5.3 + seed * 3.3) * 0.5;
  // where the cloth is, 0 to 1 along the length (it lies on the body: y0 is its clearance)
  const set = (s, t) => {
    const X = S.x0 - w + s * (S.x1 - S.x0 + 2 * w), yaw = 0.3 * Math.sin(seed * 2.1 + s * 2.4), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i) - 0.5, v = uv.getY(i) - 0.5;
      // uneven, torn edges
      const eu = 1 + 0.05 * n(v * 2), ev = 1 + 0.06 * n(u * 2 + 4), a = u * w * eu, b = v * d * ev;
      const x = X + a * cy - b * sy, z = z0 + a * sy + b * cy;
      const flap = 0.0032 * Math.sin(u * 7 - t * 2.1 + seed) * (0.4 + u + 0.5) + 0.0018 * Math.sin(v * 9 + t * 1.4 + seed * 2);
      path(x, Math.max(0.0022, y0 + flap), z, S.level, o);
      pos.setXYZ(i, clamp(o[0], S.x0 + 0.001, S.x1 - 0.001), o[1], Math.min(o[2], S.zc - 0.001));
    }
    pos.needsUpdate = true; g.computeVertexNormals();
  };
  set(at, 0);
  return { mesh: m, set };
}

// EVO AV's own pair of beams, aimed up and upstream through the windows, cut
// into level bands: one to each of the 32 measuring windows. A pulse runs out
// along them; a chosen window lights up.
export const BEAM = { half: 8.5, el: 44, n: 32, from: [0.0271, 0.0205] };
const rad = (d) => d * Math.PI / 180;
export const beamX = (y, el = BEAM.el) => BEAM.from[0] - (y - BEAM.from[1]) / Math.tan(rad(el));
export function beams(K, S) {
  const { THREE } = K, u = { uT: { value: 0 }, uOn: { value: 1 }, uSel: { value: -1 }, uPulse: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: "attribute float f; attribute float nx; varying float vF; varying vec3 vN, vW; void main(){ vF = f; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uT, uOn, uSel, uPulse; varying float vF; varying vec3 vN, vW;
      void main(){
        float b = vF * 32.0, i = floor(b), w = fwidth(b), e = abs(fract(b) - 0.5) * 2.0;
        float gap = 1.0 - smoothstep(0.80 - w, 0.80 + w, e) ;           // a thin clear line between windows
        float edge = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        float alt = mod(i, 2.0);
        float p = fract(uT * 0.42) * 1.35, q = p - 0.085;                // two pulses, one just behind the other
        float pulse = uPulse * (exp(-pow((vF - p) / 0.012, 2.0)) + exp(-pow((vF - q) / 0.012, 2.0)));
        float sel = uSel < 0.0 ? 0.0 : step(abs(i - uSel), 0.5);
        float a = mix(0.12, 0.23, alt) * mix(0.35, 1.0, gap) + 0.24 * pow(edge, 2.5);
        a *= uSel < 0.0 ? 1.0 : mix(0.62, 1.0, sel);
        vec3 c = mix(vec3(0.82, 0.97, 0.93), vec3(1.0, 0.83, 0.10), clamp(pulse * 1.2 + sel, 0.0, 1.0));
        a = clamp(a + pulse * 0.42 + sel * 0.42, 0.0, 0.9) * uOn * smoothstep(0.0, 0.03, vF);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const pair = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.renderOrder = 3; m.frustumCulled = false; m.userData.s = s; S.group.add(m); return m; });
  const build = (level) => {
    const y0 = BEAM.from[1], y1 = level - 0.0015, nF = 48, nA = 40;
    for (const m of pair) {
      const pos = [], f = [], idx = [], zc = m.userData.s * EVO.windows.z * MM;
      for (let i = 0; i <= nF; i++) {
        const k = i / nF, y = y0 + (y1 - y0) * k, start = 0.0085;   // as wide as the window where it leaves
        const xa = beamX(y, BEAM.el - BEAM.half) - start * (1 - k * 0.5), xb = beamX(y, BEAM.el + BEAM.half) + start * 0.6 * (1 - k * 0.5), d = Math.hypot(beamX(y) - BEAM.from[0], y - y0), rz = 0.0078 + d * Math.tan(rad(BEAM.half * 0.72));
        for (let j = 0; j <= nA; j++) { const a = j / nA * Math.PI * 2; pos.push((xa + xb) / 2 + (xb - xa) / 2 * Math.cos(a), y, zc * (1 + k * 0.5) + rz * Math.sin(a)); f.push(k); }
      }
      for (let i = 0; i < nF; i++) for (let j = 0; j < nA; j++) { const a = i * (nA + 1) + j, b = a + nA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("f", new THREE.Float32BufferAttribute(f, 1)); g.setIndex(idx); g.computeVertexNormals();
      m.geometry.dispose(); m.geometry = g;
    }
  };
  build(S.level);
  return { pair, u, build, set(t, on = 1) { u.uT.value = t; u.uOn.value = on; pair.forEach((m) => { m.visible = on > 0.01; }); S.evo.mats.skin.userData.u.uPing.value = on; S.evo.mats.skin.userData.u.uPingT.value = t * 0.42; } };
}
