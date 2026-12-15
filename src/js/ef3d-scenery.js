// What the E-Flow 3 page's 3D scenes are made of, and the places they show.
// Materials laid at true scale by position (cast and sawn concrete, clay,
// crushed rock, asphalt, brick: tools/ef3d_textures.py bakes them), water that
// moves, beams, loose stone, grass, brickwork, rain; and two ways to show a
// sewer: `sewer`, cut open so you look in from the side, and `bore`, whole, so
// you stand inside it. Every figure on the page builds its own place from
// these, so no two look alike. Metres; x downstream, y up, z towards you; the
// origin on the pipe's axis.

/* ---- Materials, water, beams ------------------------------------------------- */

const NOISE = `
  float wh(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * wn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; } return s; }`;

// The shape of the moving surface, shared by the surface itself and by the
// top edge of the water where it is cut: long low waves running downstream,
// shorter ones across them
const WAVE = `
  uniform float uT, uFlow, uAmp;
  float wv(vec2 p){ float x = p.x - uT * uFlow * 0.8; return uAmp * (0.5 * sin(x * 21.0 + p.y * 6.0) + 0.28 * sin(x * 37.0 - p.y * 17.0 + 1.7) + 0.14 * sin(x * 63.0 + p.y * 31.0 + uT * 1.3) + 0.2 * sin(p.y * 24.0 + uT * 2.1 + x * 9.0)); }
  vec2 wg(vec2 p){ float x = p.x - uT * uFlow * 0.8; float a = 10.5 * cos(x * 21.0 + p.y * 6.0), b = 10.36 * cos(x * 37.0 - p.y * 17.0 + 1.7), c = 8.82 * cos(x * 63.0 + p.y * 31.0 + uT * 1.3), d = 4.8 * cos(p.y * 24.0 + uT * 2.1 + x * 9.0);
    return uAmp * vec2(a + b + c + d * 0.375, a * 0.286 - b * 0.459 + c * 0.492 + d); }`;

// The textures, each fetched once, and the moving water's relief: all that
// EVO AV's scenes take from here
export function textures(K) {
  const { THREE } = K;
  const cache = new Map(), waiting = [];
  K.tex = (name, srgb = true) => {
    if (cache.has(name)) return cache.get(name);
    let done; waiting.push(new Promise((r) => { done = r; }));
    const t = new THREE.TextureLoader().load(new URL(`../img/tex/${name}.webp`, import.meta.url).href, done, undefined, done);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache.set(name, t);
    return t;
  };
  K.texturesReady = () => Promise.all(waiting);
  K.waterNormal = K.tex("ef-ripple-n", false);
}

export function scenery(K) {
  const { THREE, V, COLOURS } = K;
  textures(K);
  const rnd = K.rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  // A material laid by position, not by its geometry's own coordinates: the
  // texture and its relief projected along the three axes and blended, so a
  // cut face, a curved wall and a stone all take it at one true scale (`scale`
  // is repeats a metre). `extra` is GLSL that may change diffuseColor and set
  // wetK (0 dry to 1 wet); the world position is in vW. `local` lays it by the
  // object's own axes and an offset of its own, for bricks and stones.
  let serial = 0;
  K.tri = (tex, scale, { relief = 1, extra = "", head = "", uniforms = {}, local = false, macro = 0.5, clip = "", physical = false, ...params } = {}) => {
    const mat = new (physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ map: K.tex(tex), roughness: 0.9, ...params });
    const u = { tpScale: { value: scale }, tpN: { value: K.tex(`${tex}-n`, false) }, tpK: { value: relief }, ...uniforms };
    mat.userData.uniforms = u;
    const type = (x) => (typeof x === "number" ? "float" : x?.isTexture ? "sampler2D" : x?.isVector2 ? "vec2" : "vec3");
    const id = serial++;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW, vP, vN; varying mat3 vR;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vec4 wp4 = vec4(transformed, 1.0); mat3 rot = mat3(modelMatrix); vec3 off = vec3(0.0);
          #ifdef USE_INSTANCING
            wp4 = instanceMatrix * wp4; rot = rot * mat3(instanceMatrix); off = fract(instanceMatrix[3].xyz * vec3(7.31, 5.17, 9.73)) * 5.0;
          #endif
          vW = (modelMatrix * wp4).xyz;
          vec3 on = objectNormal;
          #ifdef FLIP_SIDED
            on = -on;
          #endif
          ${local ? `vec3 sc = vec3(length(rot[0]), length(rot[1]), length(rot[2])); vP = transformed * sc + off; vN = on; vR = mat3(normalize(rot[0]), normalize(rot[1]), normalize(rot[2]));` : `vP = vW; vN = normalize(rot * on); vR = mat3(1.0);`}`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform float tpScale, tpK; uniform sampler2D tpN; varying vec3 vW, vP, vN; varying mat3 vR;
          ${Object.keys(uniforms).map((k) => `uniform ${type(uniforms[k].value)} ${k};`).join("\n")}
          vec3 tpB; vec4 tp(sampler2D t, float s){ return texture2D(t, vP.zy * s) * tpB.x + texture2D(t, vP.xz * s) * tpB.y + texture2D(t, vP.xy * s) * tpB.z; }
          vec3 tpNormal(sampler2D t, float s, float k, vec3 n){
            vec3 a = texture2D(t, vP.zy * s).xyz * 2.0 - 1.0, b = texture2D(t, vP.xz * s).xyz * 2.0 - 1.0, c = texture2D(t, vP.xy * s).xyz * 2.0 - 1.0;
            a = vec3(a.xy * k + n.zy, abs(a.z) * n.x); b = vec3(b.xy * k + n.xz, abs(b.z) * n.y); c = vec3(c.xy * k + n.xy, abs(c.z) * n.z);
            return normalize(a.zyx * tpB.x + b.xzy * tpB.y + c.xyz * tpB.z); }
          ${NOISE}\n${head}`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${clip}`)
        .replace("#include <map_fragment>", `
          vec3 tn0 = normalize(vN);
          #ifdef DOUBLE_SIDED
            tn0 *= gl_FrontFacing ? 1.0 : -1.0;
          #endif
          tpB = pow(abs(tn0), vec3(5.0)); tpB /= (tpB.x + tpB.y + tpB.z);
          diffuseColor *= tp(map, tpScale);
          // patches larger than the tile, so it never reads as a tile
          float big = fbm((vW.xy + vW.zz * vec2(0.7, 0.4)) * 2.3 + 11.0); diffuseColor.rgb *= 1.0 + ${macro.toFixed(2)} * (big - 0.47) * 1.6;
          float wetK = 0.0, reliefK = tpK; vec3 nAlt = vec3(0.0); float altK = 0.0;
          ${extra}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.16, wetK * 0.85);")
        .replace("#include <normal_fragment_maps>", `
          vec3 tnW = tpNormal(tpN, tpScale, reliefK * (1.0 - 0.7 * wetK), tn0);
          if (altK > 0.001) tnW = normalize(mix(tnW, nAlt, altK));
          normal = normalize((viewMatrix * vec4(vR * tnW, 0.0)).xyz);`);
    };
    mat.customProgramCacheKey = () => `tri${id}`;
    return mat;
  };

  const M = K.M = {};
  M.cut = K.tri("ef-sawn", 2.6, { relief: 0.8, color: 0xf4f2ec, macro: 0.25 });
  M.cast = K.tri("ef-cast", 1.5, { relief: 1.2, color: 0xf6f4ee, macro: 0.4 });
  M.asphalt = K.tri("ef-asphalt", 2.2, { relief: 1.3, roughness: 0.82, color: 0xf2f0ee, macro: 0.5 });
  M.gravel = K.tri("ef-gravel", 2.2, { relief: 1.2, color: 0xe9e6e0, macro: 0.25 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0xc5cacd, metalness: 1, roughness: 0.32 });
  M.galv = new THREE.MeshStandardMaterial({ color: 0x9da3a6, metalness: 0.85, roughness: 0.5 });
  M.iron = K.tri("ef-brick", 5, { relief: 1.6, color: 0x5c5752, metalness: 0.55, roughness: 0.62 });
  M.blackPoly = new THREE.MeshPhysicalMaterial({ color: 0x1b1d1f, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  M.greyPoly = new THREE.MeshStandardMaterial({ color: 0x3d4245, roughness: 0.6 });
  M.cable = new THREE.MeshPhysicalMaterial({ color: 0x17181a, roughness: 0.45, sheen: 0.4, sheenColor: 0x555a5e });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xc8a25a, metalness: 1, roughness: 0.3 });
  // bright metal has nothing to show in a dim pipe but the lamp: it keeps the studio's reflections
  for (const m of [M.steel, M.galv, M.brass]) { m.envMap = K.env; m.envMapIntensity = 0.55; }
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x202224, roughness: 0.78 });
  M.paint = K.tri("ef-asphalt", 2.2, { relief: 1.1, roughness: 0.7, color: 0xffffff, macro: 0.2, transparent: true, extra: `
    // worn through where the tyres run, down to the stone under it
    float worn = smoothstep(0.42, 0.66, fbm(vW.xz * 9.0)); diffuseColor.rgb = mix(vec3(0.82, 0.81, 0.77), diffuseColor.rgb * 1.6, worn * 0.55); diffuseColor.a = 1.0 - worn * 0.35;` });
  M.rust = K.tri("ef-brick", 6, { relief: 1.8, color: 0x7d6150, metalness: 0.3, roughness: 0.9 });

  // The inside of a working sewer: bare above, stained by the dry weather flow
  // below it, a ragged line of grease and slime where the level sits, runs
  // down the wall, and wet wherever the water has just been. uIn is the
  // radius inside which a wall counts as inside (the outside stays clean).
  const STAIN_HEAD = ``;
  const stain = `
    float rag = (fbm(vec2(vW.x * 5.0 + vW.z * 4.0, vW.y * 3.0)) - 0.47) * 0.09 + (wn(vec2(vW.x * 34.0 + vW.z * 21.0, 1.0)) - 0.5) * 0.018;
    float yy = vW.y + rag, inK = 1.0;
    if (uIn > 0.0) { float a = step(length(vW.yz), uIn), b = uRs > 0.0 ? step(length(vW.xz - vec2(uSx, 0.0)), uRs) : 0.0; inK = max(a, b); }
    float below = smoothstep(uDry + 0.02, uDry - 0.05, yy) * inK;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.56, 0.52, 0.42), below * 0.88);
    // the slime line, and tide marks left above it by bigger flows
    float line = exp(-pow((yy - uDry) / 0.014, 2.0)) * inK;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.075, 0.05), line * 0.72);
    diffuseColor.rgb *= 1.0 - inK * (0.16 * exp(-pow((yy - uDry - 0.12) / 0.012, 2.0)) + 0.1 * exp(-pow((yy - uDry - 0.2) / 0.018, 2.0)));
    // runs down the wall, and the crown gone yellow-grey with the gas
    float runs = smoothstep(0.60, 0.86, wn(vec2((vW.x + vW.z * 0.7) * 26.0, vW.y * 1.6)));
    diffuseColor.rgb *= 1.0 - inK * 0.26 * runs * smoothstep(uDry, uDry + 0.1, vW.y);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.94, 0.915, 0.85), inK * smoothstep(uDry + 0.15, uDry + 0.5, vW.y));
    wetK = 0.72 * smoothstep(uLevel + 0.07, uLevel - 0.005, yy) * inK;
    wetK = max(wetK, inK * uDamp * smoothstep(0.35, 0.75, fbm(vW.xy * 4.0 + vW.zz * 3.0) + 0.25 * runs));
    diffuseColor.rgb *= 1.0 - 0.42 * wetK;`;
  K.wallMat = (tex = "ef-cast", scale = 1.5, o = {}) => {
    const uniforms = { uDry: { value: o.dry ?? -0.19 }, uLevel: { value: -1 }, uIn: { value: o.inside ?? 0 }, uRs: { value: o.rs ?? 0 }, uSx: { value: o.sx ?? 0 }, uDamp: { value: o.damp ?? 0 } };
    const { dry, inside, rs, sx, damp, extra = "", uniforms: more = {}, ...rest } = o; void dry; void inside; void rs; void sx; void damp;
    return K.tri(tex, scale, { relief: 1.4, color: 0xf2efe6, head: STAIN_HEAD, macro: 0.5, ...rest, extra: stain + extra, uniforms: { ...uniforms, ...more } });
  };

  // The ground a section cuts through: topsoil or road base under the surface,
  // clay, a paler band beneath, crushed rock bedding round the pipe. The
  // bands wander, as ground does.
  K.groundMat = ({ G, base, top = 0.2, course = 0, bed = 1, deep = -0.72, hole = 0, color = 0xe9e8e8 }) => K.tri("ef-clay", 1.15, {
    relief: 1.5, color, macro: 0.55, roughness: 0.97,
    uniforms: { uG: { value: G }, uBase: { value: base }, uTop: { value: top }, uCourse: { value: course }, uBed: { value: bed }, uDeep: { value: deep }, uHole: { value: hole }, tG: { value: K.tex("ef-gravel") }, tGn: { value: K.tex("ef-gravel-n", false) } },
    clip: "if (uHole > 0.0 && vW.z < -0.0004 && length(vW.yz) < uHole) discard;",
    extra: `
      float wob = (fbm(vec2(vW.x * 1.7 + vW.z * 1.3, 4.0)) - 0.47) * 0.16 + (fbm(vec2(vW.x * 9.0 + vW.z * 7.0, vW.y * 3.0)) - 0.47) * 0.05;
      float gy = vW.y + wob, lum = dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(1.16, 1.06, 0.88), smoothstep(uDeep + 0.05, uDeep - 0.05, gy) * 0.8);
      float ts = smoothstep(uG - uTop - 0.05, uG - uTop + 0.04, gy) * step(0.001, uTop);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(0.46, 0.36, 0.26), ts * 0.94);
      altK = max(uBed * smoothstep(uBase - 0.004, uBase + 0.004, vW.y + wob * 0.12) * (1.0 - smoothstep(-0.01, 0.012, vW.y + wob * 0.2)), uCourse * smoothstep(uG - 0.345, uG - 0.335, vW.y + wob * 0.12));
      if (altK > 0.001) { vec3 gv = tp(tG, 2.0).rgb * mix(vec3(0.92, 0.9, 0.86), vec3(1.0, 0.93, 0.82), step(0.0, vW.y)); diffuseColor.rgb = mix(diffuseColor.rgb, gv, altK); nAlt = tpNormal(tGn, 2.0, 1.2, tn0); }`,
  });

  /* loose things */
  const stoneGeo = (() => {
    const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, p = V();
    // a ball cut by a few random planes: the faces of crushed rock
    const planes = Array.from({ length: 13 }, () => [V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), 0.58 + rnd() * 0.24]);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); for (const [n, d] of planes) { const k = p.dot(n) - d; if (k > 0) p.addScaledVector(n, -k); } P.setXYZ(i, p.x, p.y, p.z); }
    g.computeVertexNormals(); return g;
  })();
  const stoneMat = K.tri("ef-brick", 6, { local: true, relief: 1.1, roughness: 0.92, macro: 0.3 });
  const STONE = [0x9a9791, 0x84827f, 0xaaa499, 0x74757a, 0x938a7c, 0x8f8a82, 0x67686b];
  // Stones, instanced: `place(i)` gives [x, y, z, size] for each, or null
  K.stones = (parent, n, place, { tints = STONE, flat = 0.75 } = {}) => {
    const m = new THREE.InstancedMesh(stoneGeo, stoneMat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), p = V(), s = V();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = place(i); if (!a) continue;
      q.setFromEuler(e.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28)); s.set(a[3] * (0.8 + rnd() * 0.5), a[3] * (flat + rnd() * 0.3), a[3] * (0.75 + rnd() * 0.4));
      m.setMatrixAt(k, m4.compose(p.set(a[0], a[1], a[2]), q, s));
      m.setColorAt(k++, c.setHex(tints[(rnd() * tints.length) | 0]).multiplyScalar(0.85 + rnd() * 0.35));
    }
    m.count = k; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
  };
  // Grass: blades, each bent its own way and stirred by the wind (wind.value)
  K.grass = (parent, n, place, { h = [0.03, 0.065], tints = [0x55702f, 0x6b8436, 0x48632b, 0x7f8f45, 0x8d8a4c] } = {}) => {
    const g = new THREE.BufferGeometry(), pos = [], idx = [], t = [];
    for (let i = 0; i <= 4; i++) { const y = i / 4, w = 0.5 * (1 - y * y * 0.94); pos.push(-w, y, 0, w, y, 0); t.push(y, y); if (i < 4) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(t.flatMap(() => [0, 1, 0.25]), 3)); g.setAttribute("bh", new THREE.Float32BufferAttribute(t, 1)); g.setIndex(idx);
    const u = { uT: { value: 0 }, uWind: { value: 0.35 } };
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float bh; uniform float uT, uWind; varying float vH;").replace("#include <begin_vertex>", `#include <begin_vertex>
        vH = bh; vec3 ip = instanceMatrix[3].xyz; float s = fract(sin(dot(ip.xz, vec2(91.7, 47.3))) * 4371.3);
        float gust = sin(ip.x * 4.0 + ip.z * 2.6 - uT * 2.2) * 0.5 + sin(ip.x * 9.0 - uT * 3.9 + s * 6.28) * 0.25 + 0.4;
        transformed.z += bh * bh * (0.25 + 0.75 * s); transformed.y *= 1.0 - 0.22 * bh * s;
        transformed.z += bh * bh * uWind * gust * 0.9; transformed.x += bh * bh * uWind * gust * 2.2 * (s - 0.35);`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(0.22, 1.18, smoothstep(0.0, 0.95, vH)); diffuseColor.rgb += vec3(0.06, 0.06, 0.0) * smoothstep(0.75, 1.0, vH);").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);");
    };
    mat.customProgramCacheKey = () => "ef-grass";
    const m = new THREE.InstancedMesh(g, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), p = V(), s = V();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = place(i); if (!a) continue;
      const len = (h[0] + (h[1] - h[0]) * rnd() ** 1.6) * (a[3] ?? 1);
      q.setFromEuler(e.set((rnd() - 0.5) * 0.5, rnd() * 6.28, (rnd() - 0.5) * 0.5)); s.set(0.0026 + rnd() * 0.0022, len, len * 0.5);
      m.setMatrixAt(k, m4.compose(p.set(a[0], a[1], a[2]), q, s)); m.setColorAt(k++, c.setHex(tints[(rnd() * tints.length) | 0]).multiplyScalar(0.8 + rnd() * 0.45));
    }
    m.count = k; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; parent.add(m);
    m.userData.u = u; return m;
  };
  M.turf = K.tri("ef-clay", 2.4, { relief: 1.4, color: 0x6d6a3c, macro: 0.6, roughness: 1 });

  // Brickwork, brick by brick: a barrel of `rings` courses round the pipe,
  // the half behind the cut, each brick its own colour, laid in running bond
  K.brickwork = (parent, { Ri, rings = 2, L, dry }) => {
    const RD = 0.11, JT = 0.01, LEN = 0.23, M4 = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), c = new THREE.Color();
    // a brick, its arrises softened and worn
    const r = 0.005, sh = new THREE.Shape(); sh.moveTo(-0.5 + 0.02, -0.5); sh.lineTo(0.48, -0.5); sh.lineTo(0.5, -0.46); sh.lineTo(0.5, 0.46); sh.lineTo(0.48, 0.5); sh.lineTo(-0.48, 0.5); sh.lineTo(-0.5, 0.46); sh.lineTo(-0.5, -0.46); sh.closePath(); void r;
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.92, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 2, steps: 1 }); geo.translate(0, 0, -0.46);
    geo.computeVertexNormals();
    const face = K.wallMat("ef-brick", 3.4, { local: true, dry, inside: Ri + 0.02, relief: 1.6, macro: 0.35, damp: 0.5, roughness: 0.9 });
    const tints = [0xa4705a, 0x946250, 0xb58468, 0x86584b, 0xac7861, 0x9b7263, 0x7c5a50, 0xc09a80, 0xa26b55, 0x8d7264];
    for (let k = 0; k < rings; k++) {
      const items = [], r0 = Ri + k * (RD + JT), n = Math.round((Math.PI * (r0 + 0.01)) / 0.083), da = Math.PI / n;
      for (let j = 0; j < n; j++) {
        const a = Math.PI / 2 + (j + 0.5) * da, off = ((j + k) % 2 ? 0.5 : 0) * (LEN + JT);
        for (let x = -L - LEN; x < L + LEN; x += LEN + JT) {
          const x0 = Math.max(-L, x + off), x1 = Math.min(L, x + off + LEN); if (x1 - x0 < 0.03) continue;
          items.push([a, r0 + RD / 2 + (rnd() - 0.5) * 0.006, (x0 + x1) / 2, x1 - x0, (r0 + RD / 2) * da - JT]);
        }
      }
      // radial bricks, a little wider at the back than at the face
      const wedge = geo.clone(), W = wedge.attributes.position; for (let i = 0; i < W.count; i++) W.setY(i, W.getY(i) * (1 + (W.getZ(i) * RD) / (r0 + RD / 2))); wedge.computeVertexNormals();
      const m = new THREE.InstancedMesh(wedge, face, items.length);
    items.forEach(([a, rr, x, len, w], i) => {
      // local x along the pipe, y round it, z out from it
      Z.set(0, Math.sin(a), Math.cos(a)); X.set(1, 0, 0).applyAxisAngle(Z, (rnd() - 0.5) * 0.012); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z);
      // angle a runs from the crown (pi/2) round the back to the invert
      Z.set(0, Math.sin(a), Math.cos(a)); M4.makeBasis(X.clone().multiplyScalar(len), Y.clone().multiplyScalar(w), Z.clone().multiplyScalar(RD)); M4.setPosition(x, rr * Math.sin(a), rr * Math.cos(a));
      m.setMatrixAt(i, M4); m.setColorAt(i, c.setHex(tints[(rnd() * tints.length) | 0]).multiplyScalar(0.8 + rnd() * 0.4));
    });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
    }
    // the mortar they're bedded in, a little back from their faces
    const mortar = K.wallMat("ef-cast", 3, { dry, inside: Ri + 0.02, relief: 1.8, color: 0xe6dfcf, damp: 0.5 });
    const R1 = Ri + rings * (RD + JT) - JT - 0.006;
    const half = K.halfRev([[Ri + 0.007, -L + 0.004], [R1, -L + 0.004], [R1, L - 0.004], [Ri + 0.007, L - 0.004]], mortar, mortar, parent, 80); half.rotation.z = -Math.PI / 2; half.position.z = -0.0085;
    return { mats: [face, mortar], Ro: R1 };
  };

  // Rain inside a footprint: streaks falling to y0, and rings where they land
  K.rain = (parent, n, place, { y0, h = 1.2 }) => {
    const u = { uT: { value: 0 }, uOn: { value: 0 }, uH: { value: h } };
    const g = new THREE.PlaneGeometry(0.0022, 1); g.translate(0, 0.5, 0);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, side: THREE.DoubleSide,
      vertexShader: `attribute float seed; uniform float uT, uH; varying float vA, vU; void main(){
        float f = fract(seed * 7.13 + uT * (1.5 + seed * 0.5)); vec4 b = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float top = uH * (1.0 - f); vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
        vec3 p = b.xyz + right * position.x + vec3(0.10, 1.0, 0.0) * (top + position.y * 0.085); vU = position.y; vA = smoothstep(0.0, 0.2, f);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: "uniform float uOn; varying float vA, vU; void main(){ gl_FragColor = vec4(vec3(0.50, 0.60, 0.64), uOn * vA * 0.55 * smoothstep(0.0, 0.5, vU)); }" });
    const m = new THREE.InstancedMesh(g, mat, n), M4 = new THREE.Matrix4(), seeds = new Float32Array(n), pts = [];
    for (let i = 0; i < n; i++) { const a = place(); pts.push(a); m.setMatrixAt(i, M4.makeTranslation(a[0], y0, a[1])); seeds[i] = rnd(); }
    g.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 1)); m.frustumCulled = false; m.renderOrder = 7; parent.add(m);
    const rg = new THREE.PlaneGeometry(0.05, 0.05); rg.rotateX(-Math.PI / 2);
    const rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
      vertexShader: "attribute float seed; uniform float uT; varying vec2 vUv; varying float vF; void main(){ vUv = uv * 2.0 - 1.0; vF = fract(seed * 3.7 + uT * (1.4 + seed)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uOn; varying vec2 vUv; varying float vF; void main(){ float r = length(vUv), a = exp(-pow((r - vF * 0.9) / 0.09, 2.0)) * (1.0 - vF); gl_FragColor = vec4(vec3(0.93, 0.97, 0.98), a * uOn * 0.7); }" });
    const rings = new THREE.InstancedMesh(rg, rm, Math.min(n, 160)); rg.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds.slice(0, rings.count), 1));
    for (let i = 0; i < rings.count; i++) rings.setMatrixAt(i, M4.makeTranslation(pts[i][0], y0 + 0.006, pts[i][1]));
    rings.frustumCulled = false; rings.renderOrder = 6; parent.add(rings);
    m.userData.set = (on, t) => { u.uOn.value = on; u.uT.value = t; m.visible = rings.visible = on > 0.01; };
    return m;
  };

  /* beams */
  // A beam as light in the air or the water: a soft cone, fullest down its
  // middle, with fronts running out along it, elliptical when its two angles
  // differ (24 by 12 degrees for the velocity radar). Added to what's behind it.
  const BEAM_V = `varying float vT; varying vec3 vNw; varying vec3 vVw;
    void main(){ vT = -position.y; vec4 w = modelMatrix * vec4(position, 1.0); vNw = normalize(mat3(modelMatrix) * normal); vVw = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const BEAM_F = `uniform vec3 uColor; uniform float uOn, uTime, uLen, uSpeed, uGain; varying float vT; varying vec3 vNw; varying vec3 vVw;
    void main(){
      float k = abs(dot(normalize(vNw), normalize(vVw)));
      float body = 0.30 * smoothstep(0.0, 0.75, k) + 0.10 * pow(1.0 - k, 5.0);
      float ph = fract(vT * uLen * 7.5 - uTime * uSpeed * 0.16);
      float band = smoothstep(0.0, 0.16, ph) * (1.0 - smoothstep(0.16, 0.5, ph));
      float fade = smoothstep(0.0, 0.05, vT) * (1.0 - smoothstep(0.86, 1.0, vT));
      float a = (body * 0.85 + band * 0.26 * smoothstep(0.05, 0.6, k)) * fade * uOn * uGain * mix(1.25, 0.8, vT);
      gl_FragColor = vec4(uColor * a, a * 0.6);
    }`;
  K.beam = (parent, { color = COLOURS.radar, half = [12, 6], speed = 7, gain = 0.7 } = {}) => {
    const g = new THREE.CylinderGeometry(0.0, 1, 1, 72, 1, true); g.translate(0, -0.5, 0);
    const mat = new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(color) }, uOn: { value: 0 }, uTime: { value: 0 }, uLen: { value: 1 }, uSpeed: { value: speed }, uGain: { value: gain } } });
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
    void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p); float ring = exp(-pow((r - 0.86) / 0.06, 2.0)); float fill = (1.0 - smoothstep(0.0, 1.0, r)) * 0.4; float pulse = exp(-pow((r - fract(uTime * 0.7)) / 0.08, 2.0)) * 0.6 * (1.0 - r);
      float a = (ring * 0.8 + fill + pulse) * uOn * step(r, 1.0); gl_FragColor = vec4(uColor * a, a * 0.7); }`;
  K.footprint = (parent, color = COLOURS.radar) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: FOOT_F, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(color) }, uOn: { value: 0 }, uTime: { value: 0 } } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; parent.add(m);
    m.userData.set = (x, y, z, rx, rz, on, t) => { m.visible = on > 0.004; m.position.set(x, y + 0.004, z); m.scale.set(rx * 2, rz * 2, 1); mat.uniforms.uOn.value = on; mat.uniforms.uTime.value = t; };
    return m;
  };
  // Pressure: rings spreading from the port
  K.ripples = (parent, color = COLOURS.sonic) => {
    const g = new THREE.Group(); parent.add(g);
    const rings = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = Math.PI / 2; g.add(m); return m; });
    g.userData.set = (p, r, on, t) => {
      g.visible = on > 0.004; g.position.copy(p);
      rings.forEach((m, i) => { const k = (t * 0.6 + i / 3) % 1; m.scale.setScalar(r * (0.25 + k)); m.material.opacity = on * (1 - k) * 0.9; });
    };
    return g;
  };
  // What E-Flow 3 sends out, worked from where its four sensors look (
  // K.SENSOR_AIM): the radar pair down to the surface while it's below their
  // faces, the ultrasonic pair into the water once it covers them, pressure
  // always reading. `group` is the copy of the sensor, `yw` the water's height.
  K.measuring = (parent, group, { sonicLen = 0.75, gain = 0.8, scale = K.SENSOR_SCALE } = {}) => {
    const b = {
      vel: K.beam(parent, { half: [12, 6], gain }), dep: K.beam(parent, { half: [3.5, 3.5], speed: 9, gain }),
      us1: K.beam(parent, { color: COLOURS.sonic, half: [2.5, 2.5], speed: 10, gain: gain * 0.95 }), us2: K.beam(parent, { color: COLOURS.sonic, half: [2.5, 2.5], speed: 10, gain: gain * 0.95 }),
    };
    const foot = { vel: K.footprint(parent), dep: K.footprint(parent) }, ripple = K.ripples(parent), A = K.SENSOR_AIM, w = V(), d = V();
    const aim = (k) => { w.copy(A[k].at); group.localToWorld(w); d.copy(A[k].dir).transformDirection(group.matrixWorld); return [w.clone(), d.clone()]; };
    return (yw, radarOn, sonicOn, t) => {
      group.updateMatrixWorld();
      const [vf, vd] = aim("vel"), [df, dd] = aim("dep"), lenV = vd.y < 0 ? (yw - vf.y) / vd.y : 0, lenD = (yw - df.y) / dd.y;
      const rOn = radarOn * (yw < vf.y - 0.01 ? 1 : 0), dOn = rOn * (yw < df.y - 0.01 ? 1 : 0);
      b.vel.userData.set(vf, vd, Math.max(0, lenV) * 1.03, rOn, t); b.dep.userData.set(df, dd, Math.max(0, lenD) * 1.03, dOn * 1.3, t);
      if (lenV > 0) { const hit = vf.clone().addScaledVector(vd, lenV); foot.vel.userData.set(hit.x, yw, hit.z, Math.tan(0.21) * lenV / Math.abs(vd.y) * 0.9, Math.tan(0.105) * lenV, rOn, t); } else foot.vel.visible = false;
      if (lenD > 0) foot.dep.userData.set(df.x, yw, df.z, Math.tan(0.061) * lenD, Math.tan(0.061) * lenD, dOn, t + 0.4); else foot.dep.visible = false;
      const [uf, ud] = aim("us"), wet = yw > uf.y + 0.01 ? 1 : 0, off = 0.255 * scale;   // the windows sit 0.34 either side, narrowed by the body's taper
      b.us1.userData.set(uf.clone().setZ(uf.z - off), ud, sonicLen, sonicOn * wet, t); b.us2.userData.set(uf.clone().setZ(uf.z + off), ud, sonicLen * 0.94, sonicOn * wet, t + 0.3);
      const [pf] = aim("pr"); ripple.userData.set(pf, 0.06, sonicOn * (yw > pf.y ? 1 : 0.5), t);
    };
  };

  /* water */
  // Every body of water in a scene shares one clock, one speed and one swell
  K.waterClock = (flow = 0.6, amp = 0.0032) => ({ uT: { value: 0 }, uFlow: { value: flow }, uAmp: { value: amp } });
  // The cut face of the water: what you'd see through the side of a glass
  // tank. Clear enough near the top for the wall behind to show, thick with
  // fines lower down; solids drift by at the speed of the flow at their depth,
  // and it stands still in the shaft.
  const SEC_F = `uniform float uLevel, uInv, uCrown, uShaft0, uShaft1, uClear; uniform vec3 uTint; varying vec3 vP; ${NOISE} ${WAVE}
    float speed(float y, float x){
      if (x > uShaft0 && x < uShaft1 && y > uCrown) return 0.05;
      if (uLevel < uCrown) { float z = clamp((y - uInv) / max(0.01, uLevel - uInv), 0.0, 1.0); return pow(z, 0.17) - 0.9 * pow(max(0.0, z - 0.82), 2.0); }
      float z = clamp((y - uInv) / (uCrown - uInv), 0.0, 1.0); return pow(max(0.0, 1.0 - abs(2.0 * z - 1.0)), 0.143);
    }
    void main(){
      float top = uLevel + wv(vec2(vP.x, 0.0)), d = top - vP.y;
      bool lid = uLevel > uCrown && !(vP.x > uShaft0 && vP.x < uShaft1);
      if (d < 0.0 && !lid) discard;
      d = max(d, 0.0);
      float s = speed(vP.y, vP.x), fx = vP.x - uT * uFlow * s;
      // light falls away with depth, through water that isn't the same all through
      float murk = fbm(vec2(fx * 3.2, vP.y * 7.0)), wisp = fbm(vec2(fx * 9.0 + 4.0 * murk, vP.y * 26.0));
      vec3 c = uTint * mix(1.3, 0.62, smoothstep(0.0, 0.7, d + (murk - 0.47) * 0.2));
      c *= 0.82 + 0.36 * wisp;
      // daylight wavering through the surface
      float ray = wn(vec2((vP.x - uT * 0.05) * 13.0 + d * 5.0, uT * 0.5)) * wn(vec2(vP.x * 29.0 - uT * 0.6 + d * 9.0, 3.0));
      c += uTint * 1.5 * ray * exp(-d * 11.0) * step(uLevel, uCrown + 9.0);
      // solids: flecks in cells, each carried at its own depth's speed; a pixel's softness, gone when finer than one
      for (int k = 0; k < 2; k++) {
        float q = k == 0 ? 46.0 : 95.0; vec2 g = vec2(fx * q * 0.8, vP.y * q), id = floor(g), f = fract(g) - 0.5; float h = wh(id + float(k) * 17.0), r = 0.07 + 0.16 * wh(id + 3.1);
        float an = h * 40.0; f -= (vec2(wh(id + 7.0), wh(id + 9.0)) - 0.5) * 0.5; f = mat2(cos(an), sin(an), -sin(an), cos(an)) * f; f.y *= 1.0 + 2.5 * wh(id + 5.0);
        float px = max(fwidth(g.x), fwidth(g.y)), sp = step(0.8, h) * smoothstep(r + px * 0.7, max(0.0, r - px * 0.7), length(f)) * smoothstep(0.3, 0.9, r / px);
        c = mix(c, mix(vec3(0.16, 0.12, 0.07), vec3(0.42, 0.37, 0.26), wh(id + 1.7)), sp * 0.6);
      }
      // the bright line where the surface meets the glass, and its dark underside
      float w = fwidth(vP.y);
      if (!lid) { c = mix(c, uTint * 0.4, exp(-pow((d - 0.007) / 0.004, 2.0)) * 0.35); c = mix(c, vec3(0.58, 0.59, 0.50), (1.0 - smoothstep(w * 0.4, w * 1.4 + 0.0012, d)) * 0.6); }
      float a = mix(uClear, 0.96, smoothstep(0.0, 0.34, d + (murk - 0.47) * 0.2));
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  K.TINT = new THREE.Color(0x6d6b54);   // wastewater: grey-brown with a little green in it
  K.sectionMat = (clock) => new THREE.ShaderMaterial({
    vertexShader: "varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: SEC_F, transparent: true, depthWrite: true,
    uniforms: { ...clock, uLevel: { value: 0 }, uInv: { value: -0.3 }, uCrown: { value: 0.3 }, uShaft0: { value: 9 }, uShaft1: { value: 9 }, uClear: { value: 0.66 }, uTint: { value: K.TINT.clone() } },
  });
  // The surface: waves with real height, finer ripples on them, scum drawn out
  // into streaks and gathered at the walls (uHalf is how far off they are),
  // and the pipe above mirrored in it, from a mirror (K.mirror) or the dim
  // sky of the bore
  K.surfaceMat = (clock, { mirror = null, half = 0.3 } = {}) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x74705a, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.96, envMap: K.sewerEnv, envMapIntensity: mirror ? 0.0 : 0.9, side: THREE.DoubleSide });
    const u = { ...clock, tRip: { value: K.waterNormal }, uHalf: { value: half }, uScum: { value: 1 }, ...(mirror ? { tMir: { value: mirror.texture }, uMir: { value: mirror.matrix } } : {}) };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; ${WAVE}`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz; transformed.y += wv(vWp.xz); vWp.y = transformed.y;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform sampler2D tRip; uniform float uHalf, uScum; varying vec3 vWp; ${NOISE} ${WAVE} ${mirror ? "uniform sampler2D tMir; uniform mat4 uMir;" : ""} vec3 gWn;`)
        .replace("#include <map_fragment>", `
          vec2 fp = vec2(vWp.x - uT * uFlow, vWp.z);
          float edge = smoothstep(uHalf * 0.45, uHalf, abs(vWp.z));
          float st = fbm(fp * vec2(2.2, 15.0) + 2.0 * fbm(fp * vec2(3.0, 5.0))), fine = fbm(fp * vec2(38.0, 60.0));
          float foam = smoothstep(0.50, 0.74, st + 0.16 * edge) * (0.35 + 0.65 * smoothstep(0.35, 0.65, fine)) * uScum;
          // bubbles, riding in the scum
          vec2 bg = fp * 78.0, bi = floor(bg), bf = fract(bg) - 0.5; float bh = wh(bi), br = 0.16 + 0.26 * wh(bi + 2.0), bl = length(bf - (vec2(wh(bi + 5.0), wh(bi + 6.0)) - 0.5) * 0.4), bp = fwidth(bg.x) + fwidth(bg.y);
          float bub = step(0.72 - 0.3 * foam, bh) * smoothstep(br + bp, br - bp, bl) * smoothstep(0.02, 0.4, foam + 0.25 * edge) * (1.0 - smoothstep(0.5, 1.2, bp));
          float murk = fbm(fp * vec2(3.0, 5.0) + 7.0);
          diffuseColor.rgb *= 0.55 + 0.75 * murk;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.43, 0.33), foam * 0.42); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.5), bub * 0.4 * smoothstep(br * 0.5, br, bl));`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.6, foam * 0.8);")
        .replace("#include <normal_fragment_maps>", `
          vec2 wu = vec2(vWp.x, -vWp.z);
          vec2 wr = mat2(0.86, 0.51, -0.51, 0.86) * vec2(wu.x - uT * uFlow * 0.82, wu.y);
          vec2 r1 = texture2D(tRip, vec2(wu.x - uT * uFlow * 0.93, wu.y) * vec2(1.5, 2.1)).xy * 2.0 - 1.0, r2 = (texture2D(tRip, wr * vec2(3.7, 4.3)).xy * 2.0 - 1.0) * mat2(0.86, 0.51, -0.51, 0.86);
          vec2 rp = (r1 * 0.3 + r2 * 0.16) * (1.0 - 0.6 * foam); vec2 sl = wg(vWp.xz);
          gWn = normalize(vec3(-sl.x + rp.x, 1.0, -sl.y - rp.y)); if (!gl_FrontFacing) gWn = -gWn;
          normal = normalize((viewMatrix * vec4(gWn, 0.0)).xyz);
          roughnessFactor = max(roughnessFactor, min(0.5, length(fwidth(gWn.xz)) * 2.5));`)
        .replace("#include <opaque_fragment>", `${mirror ? `{
            vec4 mp = uMir * vec4(vWp, 1.0); vec2 mu = mp.xy / mp.w + gWn.xz * vec2(0.10, 0.16);
            float blur = 0.003 + 0.006 * roughnessFactor; vec3 rf = vec3(0.0);
            for (int i = 0; i < 5; i++) rf += texture2D(tMir, clamp(mu + vec2(float(i) - 2.0, (float(i) - 2.0) * 2.0) * blur * 0.5, 0.002, 0.998)).rgb; rf /= 5.0;
            float fr = 0.03 + 0.97 * pow(1.0 - max(dot(normalize(vViewPosition), normal), 0.0), 4.2); fr *= 1.0 - 0.65 * foam;
            outgoingLight = outgoingLight * (1.0 - fr) + rf * fr;
          }` : ""}
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => `ef-surf${mirror ? "m" : ""}`;
    mat.userData.u = u;
    return mat;
  };
  // A flat grid in plan, fine enough to carry the waves
  K.waterGrid = (rects) => {
    const pos = [], nrm = [], uv = [], idx = [];
    for (const [x0, x1, z0, z1] of rects) {
      const nx = Math.max(2, Math.ceil((x1 - x0) / 0.022)), nz = Math.max(2, Math.ceil(Math.abs(z1 - z0) / 0.03)), b = pos.length / 3;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; pos.push(x, 0, z); nrm.push(0, 1, 0); uv.push(x, -z); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, c = a + nx + 1; z1 > z0 ? idx.push(a, c, a + 1, a + 1, c, c + 1) : idx.push(a, a + 1, c, a + 1, c + 1, c); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  };

  /* the fittings every sewer has */
  // The stainless saddle hugging the crown and the plate E-Flow 3 bolts to
  K.mount = (parent, ex, Ri) => {
    const g = new THREE.Group(); parent.add(g);
    const k = K.SENSOR_SCALE / K.SENSOR_TRUE;
    const sg = new THREE.CylinderGeometry(Ri - 0.002, Ri - 0.002, 0.26 * k, 48, 1, true, Math.PI / 2 - 0.26, 0.52); sg.rotateZ(Math.PI / 2);
    K.mesh(sg, new THREE.MeshStandardMaterial({ color: 0xc5cacd, metalness: 1, roughness: 0.34, side: THREE.DoubleSide, envMap: K.env, envMapIntensity: 0.6 }), g).position.x = ex;
    K.mesh(new THREE.BoxGeometry(0.2 * k, 0.01, 0.07 * k), M.steel, g).position.set(ex, Ri - 0.008, 0);
    const bolt = new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6);
    for (const dx of [-0.11 * k, 0.11 * k]) for (const a of [-0.17 * k, 0.17 * k]) { const b = K.mesh(bolt, M.steel, g); b.position.set(ex + dx, (Ri - 0.006) * Math.cos(a), -(Ri - 0.006) * Math.sin(a)); b.rotation.x = a; }
    return g;
  };
  // Hawk 4G: a black body under a flanged lid with a handle and a stub
  // antenna, hung from a stainless bracket; `back` is the direction of the wall
  K.hawk = (parent, back) => {
    const l = new THREE.Group(); parent.add(l);
    K.mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 48), M.blackPoly, l).position.y = -0.12;
    for (const y of [-0.05, -0.19]) K.mesh(new THREE.TorusGeometry(0.0685, 0.0022, 8, 48).rotateX(Math.PI / 2), M.blackPoly, l).position.y = y;
    K.mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.022, 48), M.greyPoly, l).position.y = 0.006;
    K.mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.018, 48), M.blackPoly, l).position.y = 0.026;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.3; K.mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.005, 6), M.steel, l).position.set(0.075 * Math.cos(a), 0.037, 0.075 * Math.sin(a)); }
    K.tube([[-0.05, 0.035, 0], [-0.05, 0.075, 0], [0.05, 0.075, 0], [0.05, 0.035, 0]], 0.008, M.blackPoly, l);
    const ant = K.mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.11, 16), M.blackPoly, l); ant.position.set(0.03, 0.09, 0.03);
    K.mesh(new THREE.SphereGeometry(0.0075, 16, 8), M.blackPoly, l).position.set(0.03, 0.146, 0.03);
    for (const [dx, dz] of [[-0.03, 0.03], [0, 0.04]]) K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 16), M.brass, l).position.set(dx, 0.04, dz);
    const brk = new THREE.Group(); l.add(brk);
    K.mesh(new THREE.BoxGeometry(0.12, 0.2, 0.004), M.steel, brk).position.set(0, 0.06, -0.1);
    K.mesh(new THREE.BoxGeometry(0.12, 0.004, 0.06), M.steel, brk).position.set(0, 0, -0.075);
    brk.rotation.y = Math.atan2(-back.x, -back.z);
    return l;
  };
  // A cast iron cover's top, with its raised chequer
  const chequer = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 1024); x.filter = "blur(2px)"; x.fillStyle = "#fff";
    for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { x.save(); x.translate(28 + i * 57, 28 + j * 57); x.rotate(((i + j) % 2 ? 1 : -1) * Math.PI / 4); x.beginPath(); x.roundRect(-19, -5, 38, 10, 5); x.fill(); x.restore(); }
    x.lineWidth = 14; x.strokeStyle = "#fff"; x.beginPath(); x.arc(512, 512, 470, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  })();
  K.coverTop = (r, half = true) => {
    const g = new THREE.CircleGeometry(r, 72, 0, half ? Math.PI : Math.PI * 2); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, UV = g.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, 0.5 + P.getX(i) / (2.1 * r), 0.5 + P.getZ(i) / (2.1 * r));
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a4640, metalness: 0.6, roughness: 0.55, bumpMap: chequer, bumpScale: 9, roughnessMap: null }));
  };
  K.stepIron = (parent, sx, R, y, a, w = 0.15, out = 0.11) => {
    const p0 = V(sx + R * Math.cos(a), y, -R * Math.sin(a)), t = V(-Math.sin(a), 0, -Math.cos(a)), n = V(-Math.cos(a), 0, Math.sin(a));
    const at = (s, d) => p0.clone().addScaledVector(t, s * w / 2).addScaledVector(n, d);
    return K.tube([at(-1, -0.01), at(-1, out * 0.8), at(-0.82, out), at(0.82, out), at(1, out * 0.8), at(1, -0.01)], 0.011, M.rust, parent);
  };
}

/* ---- A sewer cut open ---------------------------------------------------------- */
// A 600 mm sewer along x (flow towards +x), usually into a 1050 mm manhole,
// cut on the plane z = 0 so the near half is gone. What it's made of and what
// it's in are up to the scene:
//   ground  "street" (road, kerb and verge), "park" (grass), "none" (the
//           precast pieces on their own) or "bed" (a pipe on crushed rock)
//   plan    "box", or "round" for a plug of ground with a curved back
//   pipe    "concrete", "grp" (thin, smooth, cream) or "brick"
//   near    lengths [x0, x1] where the near half of the pipe is left on
export function sewer(K, o = {}) {
  const { THREE, V, M } = K;
  const ground = o.ground ?? "street", round = o.plan === "round", kind = o.pipe ?? "concrete";
  const Ri = 0.3, Ro = { concrete: 0.365, grp: 0.322, brick: 0.53 }[kind], Rsi = 0.525, Rso = 0.61;
  const L = o.L ?? 2.2, D = round ? L : o.D ?? 1.5, sx = o.sx ?? 0.95, G = o.G ?? 1.9, base = -0.5, bottom = o.bottom ?? -0.86;
  const earth = ground === "street" || ground === "park";
  const X = L + (earth ? 0.05 : 0);   // the pipe runs a little past the ground, as a stub
  const yS = G - 0.62, slab = 0.14, riserR = [0.31, 0.39], frameR = 0.42;
  const shaft = o.shaft !== false, dry = o.dry ?? -0.19;
  const group = new THREE.Group(), walls = [];
  const wall = (m) => { walls.push(m.userData.uniforms.uLevel); return m; };
  const inner = wall(kind === "grp"
    ? K.wallMat("ef-cast", 2.2, { dry, inside: Ri + 0.006, relief: 0.25, color: 0xfff3d6, macro: 0.2, roughness: 0.42, damp: 0.1, extra: "diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + 0.05, 1.0 - 0.6 * below);" })
    : K.wallMat("ef-cast", 1.5, { dry, inside: Ri + 0.008, rs: shaft ? Rsi + 0.008 : 0, sx, damp: o.damp ?? 0.35 }));
  const parts = { cover: [], clips: [], mount: null, stones: null, grass: null };

  /* the ground: a front face, sides, back and underside, in one material whose layers go by height */
  if (earth) {
    const gm = K.groundMat({ G, base, top: ground === "park" ? 0.16 : 0, course: ground === "street" ? 1 : 0, deep: o.deep ?? -0.62, hole: Ro });
    const face = (x0, x1, y0, y1) => { if (x1 <= x0 || y1 <= y0) return; const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, -0.0006); K.mesh(g, gm, group); };
    const end = (y) => (round ? L : L);
    void end;
    face(-L, L, bottom, -Ri - 0.02);
    if (shaft) { face(-L, sx - Rso + 0.02, Ri + 0.02, G - 0.001); face(sx + Rso - 0.02, L, Ri + 0.02, G - 0.001); face(-L, sx - riserR[1] + 0.02, yS + slab - 0.02, G - 0.001); face(sx + riserR[1] - 0.02, L, yS + slab - 0.02, G - 0.001); }
    else face(-L, L, Ri + 0.02, G - 0.001);
    if (round) {
      const g = new THREE.CylinderGeometry(L, L, G - bottom, 96, 1, true, Math.PI / 2, Math.PI); g.translate(0, (G + bottom) / 2, 0); K.mesh(g, gm, group);
      const b = new THREE.CircleGeometry(L, 64, 0, Math.PI); b.rotateX(Math.PI / 2); b.scale(1, 1, -1); b.translate(0, bottom, 0); K.mesh(b, gm, group);
    } else {
      for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(D, G - bottom); g.rotateY(s * Math.PI / 2); g.translate(s * L, (G + bottom) / 2, -D / 2); K.mesh(g, gm, group); }
      const bk = new THREE.PlaneGeometry(2 * L, G - bottom); bk.rotateY(Math.PI); bk.translate(0, (G + bottom) / 2, -D); K.mesh(bk, gm, group);
    }
    // the top, with the opening taken out of it
    const r = ground === "park" ? 0.58 : frameR - 0.01, zt = ground === "street" && o.kerb ? o.kerb : D;
    const notch = shaft ? K.arcPts(sx, 0, r, Math.PI, 2 * Math.PI, 48).map(([x, z]) => [x, -z]) : [];
    const outline = round
      ? [[-L, 0], ...notch, [L, 0], ...K.arcPts(0, 0, L, 0, Math.PI, 72).slice(1, -1)]
      : [[-L, 0], ...notch, [L, 0], [L, zt], [-L, zt]];
    if (ground === "street") {
      K.upY(outline, G - 0.055, G, M.asphalt, group);
      if (o.kerb) {
        // concrete channel and kerb, then a grassed verge standing level with its top
        const k = o.kerb, up = G + 0.12;
        K.alongX([[k, G - 0.16], [k + 0.48, G - 0.16], [k + 0.48, up], [k + 0.34, up], [k + 0.3, G - 0.018], [k, G - 0.002]], -L, L, M.cast, group);
        for (let x = -L + 0.9; x < L; x += 0.9) K.alongX([[k, G - 0.02], [k + 0.47, G - 0.02], [k + 0.47, up + 0.0012], [k + 0.339, up + 0.0012], [k + 0.2988, G - 0.0168], [k, G - 0.0008]], x - 0.003, x + 0.003, M.rubber, group);
        K.alongX([[k + 0.48, G - 0.06], [D, G - 0.06], [D, up - 0.004], [k + 0.48, up - 0.004]], -L, L, K.groundMat({ G: up, base, top: 0.5, bed: 0 }), group);
        K.alongX([[k + 0.48, up - 0.004], [D, up - 0.004], [D, up], [k + 0.48, up]], -L, L, M.turf, group);
        parts.grass = K.grass(group, 5200, () => [(K.rnd() * 2 - 1) * (L - 0.012), up - 0.002, -(k + 0.49 + K.rnd() * (D - k - 0.5))], { h: [0.02, 0.05] });
      }
    } else {
      K.upY(outline, G - 0.012, G, M.turf, group);
      parts.grass = K.grass(group, o.blades ?? 15000, () => {
        const a = K.rnd() * Math.PI, q = Math.sqrt(K.rnd()) * (L - 0.012), x = q * Math.cos(a), z = -q * Math.sin(a);
        const dd = shaft ? Math.hypot(x - sx, z) : 9; if (dd < 0.575) return null;
        return [x, G - 0.003, z, dd < 0.7 ? 1.35 : 0.75 + 0.7 * Math.abs(Math.sin(x * 5.0) * Math.cos(z * 7.0))];
      }, o.grass);
      // a concrete surround set in the grass
      if (shaft) { const c = K.halfRev([[frameR - 0.01, G - 0.14], [0.58, G - 0.14], [0.585, G + 0.012], [frameR - 0.01, G + 0.02]], M.cast, M.cut, group); c.position.x = sx; }
    }
    // crushed rock standing proud of the cut, in the bedding
    parts.stones = K.stones(group, 620, (i) => {
      const s = 0.011 + K.rnd() * 0.017;
      if (i % 5 && shaft) { const x = -L + 0.02 + K.rnd() * (2 * L - 0.04), y = base + 0.02 + K.rnd() * 0.12; if (Math.abs(x - sx) < Rso + 0.02 || y > -Ro - 0.01) return null; return [x, y, -0.006, s]; }
      const x = -L + 0.02 + K.rnd() * (2 * L - 0.04), y = base + 0.02 + K.rnd() * 0.1; if (shaft && Math.abs(x - sx) < Rso + 0.02) return null; return [x, y, -0.006, s];
    });
    // odd stones and, under grass, roots in the rest of it
    K.stones(group, 46, () => { const x = -L + 0.05 + K.rnd() * (2 * L - 0.1), y = K.rnd() < 0.3 ? bottom + 0.05 + K.rnd() * (base - bottom - 0.1) : Ro + 0.08 + K.rnd() * (G - Ro - (ground === "street" ? 0.5 : 0.25)); if (shaft && Math.abs(x - sx) < Rso + 0.05 && y > -0.6) return null; return [x, y, -0.008, 0.01 + K.rnd() ** 3 * 0.035]; }, { tints: [0x8f7f68, 0x7a6b58, 0xa08f76, 0x6f675c] });
  } else if (ground === "bed") {
    // the pipe bedded on a low bank of crushed rock, cut through with it
    const W = o.bed ?? 0.62, prof = [[0, bottom], [W, bottom], [W * 0.93, bottom + 0.1], [Ro + 0.06, -0.06], [Ro * 0.98, -0.08], ...K.arcPts(0, 0, Ro + 0.002, -0.22, -Math.PI / 2, 20)];
    K.alongX(prof, -L + 0.02, L - 0.02, M.gravel, group);
    const at = (a) => { const t = a * 1.35; return t < 1 ? [Ro + 0.06 + (W * 0.95 - Ro - 0.06) * t, -0.06 + (bottom + 0.1 + 0.06) * t] : [W * 0.97, bottom + 0.1 * K.rnd()]; };
    parts.stones = K.stones(group, 2600, (i) => {
      const s = 0.012 + K.rnd() * 0.02, x = (K.rnd() * 2 - 1) * (L - 0.02), k = i % 4;
      if (k === 0) { const y = bottom + 0.01 + K.rnd() * (-Ro - bottom - 0.02); return [x, y, -0.004, s]; }                                 // the cut along it
      if (k === 1) { const z = K.rnd() * W * 0.95, top = z < Ro + 0.06 ? -Math.sqrt(Math.max(0, Ro * Ro - Math.min(z, Ro) ** 2)) : at((z - Ro - 0.06) / (W * 0.95 - Ro - 0.06) / 1.35)[1]; const y = bottom + 0.01 + K.rnd() * Math.max(0, Math.min(-0.07, top) - bottom - 0.02); return [(K.rnd() < 0.5 ? -1 : 1) * (L - 0.022), y, -z, s]; }   // its ends
      const [z, y] = at(K.rnd()); return [x, y, -z + (K.rnd() - 0.5) * 0.02, s];                                                         // the bank behind
    });
  }

  /* the pipe */
  const cutMat = kind === "grp" ? K.tri("ef-cast", 3.3, { relief: 0.6, color: 0xf3e3bd, macro: 0.2, roughness: 0.8 }) : M.cut;
  const half = (prof, x, mat, cap, near) => { const g = K.halfRev(prof, mat, cap, null, 80), w = new THREE.Group(); if (near) g.rotation.y = Math.PI; w.add(g); w.rotation.z = -Math.PI / 2; w.position.x = x; group.add(w); return w; };
  const pipe = (x0, x1, near) => { if (x1 - x0 > 0.004) half([[Ri, -(x1 - x0) / 2], [Ro, -(x1 - x0) / 2], [Ro, (x1 - x0) / 2], [Ri, (x1 - x0) / 2]], (x0 + x1) / 2, inner, cutMat, near); };
  let Rp = Ro;
  if (kind === "brick") { const b = K.brickwork(group, { Ri, rings: 2, L: X, dry }); b.mats.forEach(wall); Rp = b.Ro; }
  else {
    pipe(-X, shaft ? sx - Rso + 0.03 : X);
    if (shaft) pipe(sx + Rso - 0.03, X);
    for (const [x0, x1] of o.near || []) pipe(x0, x1, true);
    // a socket where two lengths meet, drawn a hair proud of the ground's cut face
    const jx = o.joint;
    if (jx != null) {
      const jp = [[Ro - 0.002, -0.09], [Ro + 0.045, -0.09], [Ro + 0.05, 0.02], [Ro + 0.012, 0.085], [Ro - 0.002, 0.085]];
      half(jp, jx, kind === "grp" ? cutMat : M.cast, cutMat).position.z = 0.0006;
      if ((o.near || []).some(([a, b]) => jx > a && jx < b)) half(jp, jx, kind === "grp" ? cutMat : M.cast, cutMat, true);
      const gg = new THREE.TorusGeometry(Ri + 0.001, 0.0035, 8, 80, Math.PI); gg.rotateY(Math.PI / 2); gg.rotateX(-Math.PI / 2);
      const groove = new THREE.Mesh(gg, M.rubber); groove.position.x = jx; group.add(groove);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 16).rotateX(Math.PI / 2), M.rubber);   // the seal, cut through
      for (const y of [-1, 1]) { const r = ring.clone(); r.position.set(jx - 0.03, y * (Ro + 0.012), -0.004); group.add(r); }
    }
  }

  /* the manhole */
  if (shaft) {
    const Db = earth ? D : Rso;
    // base: concrete round a benched channel, the benching falling towards it
    const U = [[0, base], [Db, base], [Db, Ri], [Rsi + 0.02, Ri * 0.62], [Ri + 0.015, Ri * 0.3], [Ri, Ri * 0.25], [Ri, 0], ...K.arcPts(0, 0, Ri, 0, -0.5 * Math.PI, 24)];
    K.alongX(U, sx - Rso, sx + Rso, inner, group);
    const cu = K.mesh(new THREE.PlaneGeometry(2 * Rso, -Ri - base), M.cut, group); cu.position.set(sx, (base - Ri) / 2, 0.0008);
    const hr = (prof, mat, cap) => { const g = K.halfRev(prof, mat, cap, group); g.position.x = sx; return g; };
    // the shaft, in precast rings with a joint between, each with its own cut
    const y0 = Ri * 0.2, rings = o.rings ?? 1, hgt = (yS - Ri) / rings;
    for (let i = 0; i < rings; i++) {
      const a = i ? Ri + i * hgt + 0.006 : y0, b = Ri + (i + 1) * hgt;
      hr([[Rsi, a], [Rso, a], [Rso, b], [Rsi, b]], inner, M.cut);
      if (i) hr([[Rsi + 0.006, a - 0.007], [Rso - 0.004, a - 0.007], [Rso - 0.004, a + 0.001], [Rsi + 0.006, a + 0.001]], M.rubber, M.rubber);
    }
    hr([[riserR[0], yS], [Rso, yS], [Rso, yS + slab], [riserR[0], yS + slab]], M.cast, M.cut);
    hr([[riserR[0], yS + slab], [riserR[1], yS + slab], [riserR[1], G - 0.07], [riserR[0], G - 0.07]], M.cast, M.cut);
    hr([[0.3, G - 0.075], [frameR, G - 0.075], [frameR, G - 0.003], [0.337, G - 0.003], [0.335, G - 0.02], [0.3, G - 0.02]], M.iron, M.iron);
    // the cover: cast iron with a raised chequer, cut through like the rest, with ribs under it
    parts.cover.push(hr([[0, G - 0.03], [0.332, G - 0.03], [0.332, G - 0.002], [0, G - 0.002]], M.iron, M.iron));
    const top = K.coverTop(0.332); top.castShadow = top.receiveShadow = true; top.position.set(sx, G - 0.0012, 0); group.add(top); parts.cover.push(top);
    for (const dx of [-0.2, -0.067, 0.067, 0.2]) { const w = Math.sqrt(0.32 ** 2 - dx * dx), r = K.mesh(new THREE.BoxGeometry(0.014, 0.03, w), M.iron, group); r.position.set(sx + dx, G - 0.044, -w / 2); parts.cover.push(r); }
    for (let y = Ri + 0.3; y < yS - 0.08; y += 0.3) K.stepIron(group, sx, Rsi, y, Math.PI * (o.irons ?? 0.62));
  }

  /* where the bore goes on past the block: dark; or, for pieces on their own, a test plug */
  if (o.ends !== false) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g2 = c.getContext("2d"), rg = g2.createRadialGradient(64, 64, 6, 64, 64, 64);
    rg.addColorStop(0, "#080807"); rg.addColorStop(0.75, "#171612"); rg.addColorStop(1, "#37332a");
    g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      if (o.openEnd && s > 0) continue;
      const full = (o.near || []).some(([a, b]) => (s < 0 ? a <= -X + 0.01 : b >= X - 0.01));
      const d = new THREE.CircleGeometry(Ri + (kind === "brick" ? 0.008 : 0), 64, -Math.PI / 2, full ? Math.PI * 2 : Math.PI); d.rotateY(Math.PI / 2);   // the back half (z < 0), across the pipe
      const m = new THREE.Mesh(d, o.plug ? M.rubber : mat); m.position.x = s * (X - (o.plug ? 0.05 : kind === "brick" ? 0.012 : 0.004)); m.receiveShadow = true; group.add(m);
    }
  }

  /* E-Flow 3 at the crown, on its stainless saddle */
  const ex = o.sensorX ?? (shaft ? sx - Rsi - 0.42 : 0);
  const S = K.sensor();
  S.group.position.set(ex, Ri - 0.012, 0); group.add(S.group);
  parts.mount = K.mount(group, ex, Ri);
  const gland = V(ex + 4.13 * K.SENSOR_SCALE, Ri - 0.012 - 1.62 * K.SENSOR_SCALE, 0);
  const la = Math.PI * 0.36, loggerY = yS - 0.24;
  const wallPt = (a, y, off = 0.012) => V(sx - (Rsi - off) * Math.cos(a), y, -(Rsi - off) * Math.sin(a));
  let logger = null, cable = null;
  if (shaft) {
    const pts = [gland, V(gland.x + 0.05, gland.y + 0.005, -0.03), V(gland.x + 0.1, Ri - 0.018, -0.07), V(sx - Rsi - 0.02, Ri - 0.02, -0.08)];
    if (o.logger !== false) {
      // up the wall beside the logger, over its lid and into a connector on top
      const bx = Rsi - 0.105, lx = sx - bx * Math.cos(la), lz = -bx * Math.sin(la), conn = V(lx - 0.03, loggerY + 0.047, lz + 0.03);
      pts.push(V(sx - Rsi + 0.02, Ri + 0.02, -0.1), wallPt(la * 0.75, Ri + 0.12), wallPt(la + 0.24, Ri + 0.32), wallPt(la + 0.24, loggerY - 0.05), wallPt(la + 0.2, loggerY + 0.07, 0.03), conn.clone().add(V(0.015, 0.07, 0)), conn.clone().add(V(0, 0.02, 0)), conn);
      logger = K.hawk(group, V(lx - sx, 0, lz)); logger.position.set(lx, loggerY, lz);
      for (let y = Ri + 0.3; y < loggerY - 0.1; y += 0.24) { const a = la + 0.24, c = K.tube([wallPt(a - 0.045, y, 0.002), wallPt(a - 0.045, y, 0.013), wallPt(a + 0.045, y, 0.013), wallPt(a + 0.045, y, 0.002)], 0.0035, M.steel, group); c.castShadow = false; parts.clips.push(c); }
    }
    cable = K.tube(pts, 0.0055, M.cable, group);
  } else cable = K.tube([gland, V(gland.x + 0.05, gland.y + 0.006, -0.02), V(gland.x + 0.11, Ri - 0.012, -0.05), V((gland.x + X) / 2, Ri - 0.014, -0.06), V(X - 0.003, Ri - 0.013, -0.055)], 0.0055, M.cable, group);

  /* the water */
  const clock = K.waterClock(o.flow ?? 0.6, o.amp);
  const sec = K.sectionMat(clock), surf = K.surfaceMat(clock);
  Object.assign(sec.uniforms, { uInv: { value: -Ri }, uCrown: { value: Ri }, uShaft0: { value: shaft ? sx - Rsi : 9 }, uShaft1: { value: shaft ? sx + Rsi : 9 } });
  const secMesh = new THREE.Mesh(new THREE.BufferGeometry(), sec); secMesh.renderOrder = 2; group.add(secMesh);
  const topMesh = new THREE.Mesh(new THREE.BufferGeometry(), surf); topMesh.renderOrder = 1; topMesh.receiveShadow = true; topMesh.frustumCulled = false; group.add(topMesh);
  const XW = X - (o.plug ? 0.05 : kind === "brick" ? 0.012 : 0.002);
  let level = -1, shape = "";
  const setLevel = (h) => {
    h = Math.max(0.01, h);
    if (Math.abs(h - level) < 0.0004) return;
    level = h;
    const yw = -Ri + h, z = 0.0012, over = 0.012;
    const full = yw > Ri - 0.004, top = full ? Ri : Math.min(Ri, yw + over);
    const quads = [[-XW, -Ri, XW, top]];
    if (shaft && full) quads.push([sx - Rsi, Ri, sx + Rsi, yw + over]);
    const pos = [], idx = [];
    for (const [x0, y0, x1, y1] of quads) { const b = pos.length / 3; pos.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    secMesh.geometry.dispose(); secMesh.geometry = g;
    // the surface's own grid is only rebuilt as its width changes, and is raised and lowered otherwise
    const w = Math.sqrt(Math.max(0, Ri * Ri - yw * yw)), wc = yw > 0 ? Ri : w;
    const key = full ? (shaft ? "disc" : "none") : `w${(w * 120) | 0}`;
    if (key !== shape) {
      shape = key; topMesh.geometry.dispose(); topMesh.visible = key !== "none";
      const pad = 0.008;
      if (key === "disc") {
        const R = Rsi - 0.002, g2 = K.waterGrid([[-R, R, 0, -R]]), P = g2.attributes.position;
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), z2 = P.getZ(i), m = Math.max(Math.abs(x), Math.abs(z2)), l = Math.hypot(x, z2) || 1, k = m / l; P.setXYZ(i, sx + x * k, 0, z2 * k); }
        topMesh.geometry = g2; surf.userData.u.uHalf.value = Rsi;
      } else if (key !== "none") {
        topMesh.geometry = K.waterGrid(shaft ? [[-XW, sx - Rsi, 0, -w - pad], [sx - Rsi, sx + Rsi, 0, -wc - pad], [sx + Rsi, XW, 0, -w - pad]] : [[-XW, XW, 0, -w - pad]]); surf.userData.u.uHalf.value = w;
      }
    }
    topMesh.position.y = full ? Math.max(yw, Ri + 0.003) : yw;
    sec.uniforms.uLevel.value = yw; walls.forEach((u) => { u.value = yw; });
  };
  // the scene's wave height is for open water: calmer as the surface goes
  setLevel(o.level ?? 0.2);

  const measure = K.measuring(group, S.group, o.measuring);
  let radarOn = 0, sonicOn = 0;
  const update = (t) => { clock.uT.value = t; if (parts.grass) parts.grass.userData.u.uT.value = t; measure(-Ri + level, radarOn, sonicOn, t); };
  return {
    group, Ri, Ro: Rp, Rsi, Rso, L, D, sx, G, yS, base, bottom, X, sensorX: ex, sensor: S, logger, cable, parts, clock, sec, surf, walls, gland,
    get level() { return level; }, setLevel, update,
    // radar and sonic, 0 to 1: how strongly each pair is shown
    show(r, s) { radarOn = r; sonicOn = s; },
    surfaceY: () => -Ri + level,   // the top of the water, in world y
    anchor: (n) => S.anchors[n],
    toWorld: (p) => S.group.localToWorld(p.clone()),
  };
}

/* ---- Inside a sewer -------------------------------------------------------------- */
// The same sewer whole, to stand in: the bore from x0 to x1 in lengths of
// precast pipe, and the manhole it passes through, with its benching, channel,
// irons and the opening overhead. Walls show only from inside.
export function bore(K, o = {}) {
  const { THREE, V, M } = K;
  const Ri = 0.3, Rs = o.Rs ?? 0.6, sx = o.sx ?? 0.9, x0 = o.x0 ?? -3.2, x1 = o.x1 ?? 2.6, H = o.H ?? 2.3;
  const group = new THREE.Group(), walls = [];
  const common = { dry: o.dry ?? -0.16, damp: o.damp ?? 0.7, side: THREE.BackSide, relief: 1.35 };
  const inShaft = "length(vW.xz - vec2(uSx, 0.0))";
  const uSh = { uShR: { value: Rs } };
  const pm = K.wallMat("ef-cast", 1.5, { ...common, sx, uniforms: uSh, clip: `if (${inShaft} < uShR) discard;` });
  const sm = K.wallMat("ef-cast", 1.3, { ...common, sx, uniforms: uSh, clip: "if (length(vW.yz) < 0.3 || vW.y < 0.02) discard;" });
  const bm = K.wallMat("ef-cast", 1.5, { ...common, side: THREE.FrontSide, sx, uniforms: uSh, clip: `if (${inShaft} > uShR + 0.004) discard;` });
  for (const m of [pm, sm, bm]) walls.push(m.userData.uniforms.uLevel);
  const pg = new THREE.CylinderGeometry(Ri, Ri, x1 - x0, 128, 1, true); pg.rotateZ(Math.PI / 2); pg.translate((x0 + x1) / 2, 0, 0); K.mesh(pg, pm, group);
  // joints: a dark open groove, its edges chipped
  for (const x of o.joints || []) {
    const g = new THREE.TorusGeometry(Ri + 0.002, 0.0055, 8, 128); g.rotateY(Math.PI / 2); g.translate(x, 0, 0); const m = K.mesh(g, M.rubber, group); m.castShadow = false;
  }
  const sg = new THREE.CylinderGeometry(Rs, Rs, H, 128, 1, true); sg.translate(sx, H / 2, 0); K.mesh(sg, sm, group);
  for (const y of o.ringJoints || [0.78, 1.5]) { const g = new THREE.TorusGeometry(Rs + 0.002, 0.005, 8, 128); g.rotateX(Math.PI / 2); g.translate(sx, y, 0); K.mesh(g, M.rubber, group).castShadow = false; }
  // benching round the channel
  const bench = [[-0.75, -0.6], [0.75, -0.6], [0.75, 0.19], [Ri + 0.02, 0.07], [Ri, 0.055], [Ri, 0], ...K.arcPts(0, 0, Ri, 0, -Math.PI, 40), [-Ri, 0.055], [-Ri - 0.02, 0.07], [-0.75, 0.19]];
  K.alongX(bench, sx - 0.75, sx + 0.75, bm, group);
  // the mortar where each pipe is let into the wall
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 72; i++) { const a = -0.06 + ((Math.PI + 0.12) * i) / 72, r = Ri + 0.004, z = r * Math.cos(a), y = r * Math.sin(a); pts.push(V(sx + s * (Math.sqrt(Rs * Rs - z * z) - 0.001), y, z)); }
    const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.013, 8, false), P = t.attributes.position;
    for (let i = 0; i < P.count; i++) { const k = 1 + 0.004 * Math.sin(P.getY(i) * 61 + P.getZ(i) * 43) + 0.003 * Math.sin(P.getZ(i) * 131); P.setY(i, P.getY(i) * k); }
    t.computeVertexNormals(); K.mesh(t, K.tri("ef-cast", 4, { relief: 2, color: 0xb0a794 }), group);
  }
  for (let y = 0.48; y < H - 0.2; y += 0.3) K.stepIron(group, sx, Rs, y, Math.PI * (o.irons ?? 0.5));
  // either end: the dark
  for (const x of [x0 + 0.01, x1 - 0.01]) { const d = new THREE.CircleGeometry(Ri, 48); d.rotateY(x < 0 ? Math.PI / 2 : -Math.PI / 2); const m = new THREE.Mesh(d, new THREE.MeshBasicMaterial({ color: o.dark ?? 0x070706, fog: true })); m.position.x = x; group.add(m); }

  const ex = o.sensorX ?? 0, S = K.sensor(o.scale ?? K.SENSOR_SCALE);
  S.group.position.set(ex, Ri - 0.012, 0); group.add(S.group);
  const mount = K.mount(group, ex, Ri);
  const clock = K.waterClock(o.flow ?? 0.6, o.amp ?? 0.004), measure = K.measuring(group, S.group, { scale: o.scale ?? K.SENSOR_SCALE, ...o.measuring });
  let surf = null, level = o.level ?? 0.2, r = 0, s = 0;
  walls.forEach((u) => { u.value = -Ri + level; });
  return {
    group, Ri, Rs, sx, H, sensorX: ex, sensor: S, mount, clock, walls, gland: V(ex + 4.13 * K.SENSOR_SCALE, Ri - 0.012 - 1.62 * K.SENSOR_SCALE, 0),
    surfaceY: () => -Ri + level,
    // the surface, mirroring what's over it for the view `v`
    water(v, scale) {
      const yw = -Ri + level, w = Math.sqrt(Ri * Ri - yw * yw) + 0.01, hide = [];
      const mirror = K.mirror(v, { y: () => yw, hide, scale });
      surf = K.surfaceMat(clock, { mirror, half: w });
      const m = new THREE.Mesh(K.waterGrid([[x0 + 0.02, x1 - 0.02, w, -w]]), surf); m.position.y = yw; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 1; group.add(m); hide.push(m);
      return m;
    },
    show(a, b) { r = a; s = b; },
    update(t) { clock.uT.value = t; measure(o.full ? Ri + 0.5 : -Ri + level, r, s, t); },
  };
}
