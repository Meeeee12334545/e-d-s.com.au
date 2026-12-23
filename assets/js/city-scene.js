// The isometric city: drawing only. city.js owns selection, the tour, the
// storm, the underground view and the readouts; this file builds the SVG and
// hands back the groups and nodes those need.
//
// Everything sits on a 15 x 10 tile grid (TW x TH px per tile). A tile at
// (x, y) and height z lands at P(x, y, z). Buildings inside a district are
// sorted by d = x + w + y + d so nearer footprints paint over farther ones;
// footprints in one district must not interleave (an L-shaped building is two
// boxes with a bias). Repeated parts (trees, lamps, vehicles, people) are
// symbols in <defs> placed with <use>, styled through inherited custom
// properties, so a district's palette still tints them.
(() => {
  const NS = "http://www.w3.org/2000/svg", XL = "http://www.w3.org/1999/xlink";
  // the photographic tiles (tools/textures.py) sit beside this script's folder
  // (read while this script runs: the city is built later, when there is no current script)
  const HERE = document.currentScript?.src || new URL("assets/js/", location.href).href;
  const TEX = (name) => new URL(`../img/tex/${name}.webp`, HERE).href;
  const TW = 56, TH = 28;
  const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z];
  // two decimals: the camera zooms a district to two or three times its
  // size, where a tenth of a unit is most of a device pixel
  const f = (n) => (+n).toFixed(2);
  const pts = (a) => a.map((p) => `${f(p[0])},${f(p[1])}`).join(" ");
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    parent?.appendChild(n);
    return n;
  };
  const poly = (cls, a, extra) => el("polygon", { class: cls, points: pts(a), ...extra });
  const seg = (cls, a, b, extra) => el("line", { class: cls, x1: f(a[0]), y1: f(a[1]), x2: f(b[0]), y2: f(b[1]), ...extra });
  const pl = (cls, a, extra) => el("polyline", { class: cls, points: pts(a), ...extra });
  const item = (d, ...nodes) => ({ d, nodes: nodes.flat(Infinity).filter(Boolean) });
  // Many small shapes of one kind (windows, joints, posts, roof courses) go
  // into one path, so the fine detail costs one node per kind rather than
  // one per shape: `shapes` closes each outline, `strokes` leaves it open.
  const dOf = (list, close) => list.map((a) => "M" + a.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") + (close ? "Z" : "")).join("");
  const shapes = (cls, list, extra) => list.length ? el("path", { class: cls, d: dOf(list, true), ...extra }) : null;
  const strokes = (cls, list, extra) => list.length ? el("path", { class: cls, d: dOf(list, false), ...extra }) : null;
  // a rectangle on a wall: `L` is the face at y + d (facing left), `R` the
  // face at x + w; a and b run along the wall in tiles, z0 and z1 up it
  const onL = (x, yd, a, b, z0, z1) => [P(x + a, yd, z0), P(x + b, yd, z0), P(x + b, yd, z1), P(x + a, yd, z1)];
  const onR = (xw, y, a, b, z0, z1) => [P(xw, y + a, z0), P(xw, y + b, z0), P(xw, y + b, z1), P(xw, y + a, z1)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // a seeded random (mulberry32), so every build lays the same cracks and leaves
  const disc = (cx, cy, r, k = 0.86) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r * k)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r * k)} 0 1 0 ${f(-2 * r)} 0Z`;
  const cluster = (rnd, n, cx, cy, rx, ry, r0, r1, bias = [0, 0]) => Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2, q = Math.sqrt(rnd());
    return disc(cx + bias[0] * rx + Math.cos(a) * q * rx, cy + bias[1] * ry + Math.sin(a) * q * ry, r0 + rnd() * (r1 - r0));
  }).join("");
  const seeded = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // The light: a high sun in the north-north-east, so the east faces are lit
  // and the south faces are in shade (site.css derives both from one
  // material colour), and every block throws a shadow west-south-west across
  // the ground. While a district is being built, box() and cyl() add their
  // footprint to `cast`; build() then draws all of a district's shadows as
  // one path under it, so they cost one node per district.
  const SUN = [-0.35, 1], LEN = 0.016;
  let cast = null, soft = null, blocks = null;
  // (shade pass, 29 November 2026) what stands on the ground and can be
  // seen to stand in a shadow: trees, vehicles, people and street furniture,
  // with the height at which it is judged (a tree by its crown)
  let shady = [];
  const SHADY = /^(tree|shrub|car|hatch|suv|ute|merc|m3|atto|van|truck|police|person|crew|clinician|dog|bench|bin|cone|lamp|sign|flag|swing|slide|goal|tank-rw|parasol|bike|rider)/;
  const castOf = (foot, h) => {
    // (lifelike pass 3) a mid-morning sun: a tower's shadow reaches across the street
    const s = 0.04 + LEN * h;
    return hull(foot.concat(foot.map(([x, y]) => [x + SUN[0] * s, y + SUN[1] * s])).map(([x, y]) => P(x, y)));
  };
  // (lifelike pass, 28 November 2026) a shadow has a soft edge, the
  // penumbra, a little past the hard one; and the ground darkens right round
  // the foot of a wall, where the sky is hidden from it. Both go into
  // `soft`, drawn as one pale path under the hard shadows.
  const grow = (foot, e) => { const cx = foot.reduce((a, p) => a + p[0], 0) / foot.length, cy = foot.reduce((a, p) => a + p[1], 0) / foot.length; return foot.map(([x, y]) => [x + Math.sign(x - cx) * e, y + Math.sign(y - cy) * e]); };
  const throwShadow = (foot, h, round) => {
    cast.push(castOf(foot, h));
    if (soft) soft.push(castOf(round ? foot.map(([x, y], i, a) => { const cx = a.reduce((q, p) => q + p[0], 0) / a.length, cy = a.reduce((q, p) => q + p[1], 0) / a.length, k = 1 + 0.06 / Math.max(0.05, Math.hypot(x - cx, y - cy)); return [cx + (x - cx) * k, cy + (y - cy) * k]; }) : grow(foot, 0.045), h * 1.22 + 2));
  };
  const round = (cx, cy, r, n = 10) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
  // the cars, the bin lids and the cafe parasols take their colours in turn
  // (realism pass, 28 November 2026: the colours cars really come in, mostly
  // white, silver, grey and black, with a few dark blues and reds)
  const CARS = ["#eceeed", "#a3a9ad", "#2a2e32", "#f4f5f3", "#24324a", "#c4c8c8", "#7c2b2b", "#5a636b", "#e6e7e3", "#1d2024"], LIDS = ["#b3322c", "#d2a52a", "#2f6e35"], PARAS = ["#ebe5d6", "#3f4a4f", "#d6cfbd", "#7b3530"];
  // the kids on the e-bikes: the bike's plastics, a hoodie, trackies, skin,
  // and either hair or a helmet with its visor, a different kid each time
  const KIDS = [
    "--bike:#e8ecec;--shirt:#1f2328;--legs:#3a4652;--hair:#3b2a1e;--skin:#f1c27d",
    "--bike:#ff7a1a;--shirt:#7a8a99;--legs:#1d2730;--helmet:#1b1f22;--visor:#4fc3f7",
    "--bike:#4caf50;--shirt:#e9edf0;--legs:#22303a;--hair:#d9b26f;--skin:#ffe3b3",
    "--bike:#3d7be0;--shirt:#c0392b;--legs:#2b3a4a;--hair:#1a1a1a;--skin:#8d5524",
    "--bike:#2d3436;--shirt:#f2c14e;--legs:#2b3a4a;--helmet:#f4f6f6;--visor:#222b30",
    "--bike:#e84393;--shirt:#2f8d84;--legs:#1d2730;--hair:#5a3825;--skin:#c68642",
    "--bike:#f1f2f2;--shirt:#5b4b8a;--legs:#2b3a4a;--hair:#2b1d14;--skin:#e0ac69",
  ];
  const turns = { car: 0, bin: 0, para: 0, kid: 0 };
  // what people wear, in the colours clothes come in; hi-vis stays hi-vis
  const CLOTHES = { "#38bdf8": "#4a6a86", "#5fb4a6": "#5d7f78", "#8a78c0": "#5b5470", "#e7fff9": "#e2e4df", "#ef4444": "#9c3a35", "#f2c14e": "#c4a467", "#f4f6f2": "#d9dbd6" };
  const wear = (c) => CLOTHES[c] || c;
  // and the rest of what makes people look like a crowd: skin, hair, trousers
  const SKINS = ["#e8b98a", "#c68642", "#f1c9a5", "#8d5524", "#d9a172", "#a8703f"], HAIRS = ["#2b1d14", "#6b4a2e", "#1a1a1a", "#c9a66b", "#3b2a1e", "#8a8a86", "#4a2a1a"], LEGS = ["#2b3a4a", "#3d3a36", "#1f2328", "#6b6255", "#30455e", "#5a5f63", "#2a2f38"];
  let people = 0;
  const dress = (shirt) => { const i = people++; return `--shirt:${wear(shirt)};--skin:${SKINS[(i * 5 + 1) % SKINS.length]};--hair:${HAIRS[(i * 3) % HAIRS.length]};--legs:${LEGS[(i * 2 + 3) % LEGS.length]}`; };

  // The overlay paints over the still city, so a vehicle would show through
  // anything standing between it and the viewer. While the city is being
  // built, whatever stands tall adds its outline on screen to `solids`, with
  // its far corner in tiles, and roadClips() cuts what stands in front of each
  // road out of the clip that road's traffic is drawn through.
  let solids = null;
  const boxOf = (a) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of a) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
  const solid = (x, y, pts) => { if (solids) solids.push({ x, y, pts, box: boxOf(pts) }); };
  // the same for the symbols that stand tall: each a list of convex outlines
  // around its foot. A tree is its crown and trunk, a pole its pole and head.
  const crown = (trunk, ...blobs) => [[[-0.7, 0], [0.7, 0], [0.7, trunk], [-0.7, trunk]], blobs.flatMap(([cx, cy, rx, ry]) => Array.from({ length: 10 }, (_, i) => [cx + Math.cos(i * Math.PI / 5) * rx, cy + Math.sin(i * Math.PI / 5) * ry]))];
  // street trees a little smaller than they were drawn, so a crown is not as wide as a house (realism pass)
  const TREE_SIZES = [["s", 0.64], ["m", 0.88], ["l", 1.14]];
  const OUTLINES = {
    "tree-gum": crown(-8.4, [-4.6, -14.6, 3.4, 2.2], [4.5, -14.0, 3.2, 2.1], [0.6, -18.0, 3.7, 2.4], [-1.8, -11.4, 2, 1.3], [2.6, -11.0, 1.8, 1.2]),
    "tree-jac": crown(-6, [0, -9, 7.8, 4.2], [0, -11, 7.6, 3]),
    lamp: [[[-0.5, 0], [0.5, 0], [0.5, -15.5], [-0.5, -15.5]], [[-0.5, -15], [4.4, -15], [4.4, -17.1], [-0.5, -17.1]]],
    sign: [[[-0.5, 0], [0.5, 0], [0.5, -10], [-0.5, -10]], [[-2.5, -10], [2.5, -10], [2.5, -14], [-2.5, -14]]],
    flag: [[[-0.5, 0], [0.5, 0], [0.5, -22], [-0.5, -22]], [[0, -22], [7, -19.5], [0, -17]]],
    antenna: [[[-0.5, 0], [0.5, 0], [0.5, -11], [-0.5, -11]], [[-3, -8.5], [3, -8.5], [3, -9.5], [-3, -9.5]]],
  };
  for (const k of "abcd") OUTLINES[`ctr-${k}`] = [[P(0, 0), P(0.36, 0), P(0.36, 0.15), P(0, 0.15), P(0, 0, 5.5), P(0.36, 0, 5.5), P(0.36, 0.15, 5.5), P(0, 0.15, 5.5)]];
  for (const [k, s] of TREE_SIZES) OUTLINES[`tree-${k}`] = OUTLINES[`tree-${k}b`] = crown(-6 * s, [0, -9.2 * s, 6.8 * s, 4.6 * s], [0.2 * s, -12.4 * s, 7.4 * s, 5 * s]);

  /* ---- solids ---- */
  function box(x, y, w, d, h, o = {}) {
    const z = o.z || 0, c = o.cls ? ` ${o.cls}` : "", nodes = [];
    if (cast && !z && h >= 4) throwShadow([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], h + (o.rh || 0));
    // a canopy on posts shades the ground beneath it, offset by its height (lifelike pass 4)
    if (cast && o.shade) { const k = 0.04 + LEN * z; cast.push(castOf([[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(([a, b]) => [a + SUN[0] * k, b + SUN[1] * k]), h)); }
    solid(x, y, [z, z + h].flatMap((zz) => [P(x, y, zz), P(x + w, y, zz), P(x + w, y + d, zz), P(x, y + d, zz)]).concat(o.ridge || []));
    const L = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    const R = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
    nodes.push(poly("fl" + c, L), poly("fr" + c, R));
    // weathering on the walls: rain streaks and grime (buildings pass,
    // 28 November 2026); under the windows, so the glass stays clean
    if (cast && h >= 5) nodes.push(shapes(/glass/.test(o.cls || "") ? "wtex wtex-glass" : "wtex", [L, R]));
    if (o.win) {
      // window grids are patterns skewed to the face, over the themed face so
      // the active tint still shows through; a dark band hides the base seam
      nodes.push(poly("win", L, { style: `fill:url(#win-l-${o.win})` }), poly("win", R, { style: `fill:url(#win-r-${o.win})` }));
      // (lifelike pass 7) no two panes quite alike: a second grid of tints on
      // a different repeat (five bays by thirteen floors) over the first
      if (cast) nodes.push(poly("winvar", L, { style: "fill:url(#winvar-l)" }), poly("winvar", R, { style: "fill:url(#winvar-r)" }));
      // (resolution pass, 28 November 2026) curtain walls reflect the sky,
      // paler toward the top; flats have a balcony on every floor
      if (cast && /glass/.test(o.cls || "")) nodes.push(shapes("glaze", [L, R]));
      // (lifelike pass 3) the shaded face is in shade, glass and all
      if (cast) nodes.push(poly("wshade", L));
      if (cast && h >= 40 && /sand|brick|render/.test(o.cls || "")) nodes.push(poly("balc", L, { style: "fill:url(#balc-l)" }), poly("balc", R, { style: "fill:url(#balc-r)" }));
      // (form pass, 19 December 2026) the city in the glass: a curtain wall
      // mirrors what stands round it, so the lower floors carry the dark,
      // stepped outline of the buildings opposite and the sky starts above
      // them, and the east face, which looks toward the sun, carries one
      // pale raking streak of it
      if (cast && h >= 40 && /glass/.test(o.cls || "")) {
        const rnd = seeded(Math.round(x * 53 + y * 17 + h)), sky = (face, len, at) => { const out = []; for (let a = 0; a < len - 0.01;) { const n = Math.min(len - a, 0.14 + rnd() * 0.2), top = z + h * (0.16 + rnd() * 0.3); out.push(face(at, a, a + n, z, top)); a += n; } return out; };
        nodes.push(shapes("refl", [...sky((yd, a0, a1, z0, z1) => onL(x, yd, a0, a1, z0, z1), w, y + d), ...sky((xw, a0, a1, z0, z1) => onR(xw, y, a0, a1, z0, z1), d, x + w)]));
        nodes.push(shapes("refl-sun", [[P(x + w, y + d * 0.1, z + h * 0.5), P(x + w, y + d * 0.34, z + h * 0.5), P(x + w, y + d * 0.74, z + h * 0.97), P(x + w, y + d * 0.5, z + h * 0.97)], [P(x + w, y + d * 0.46, z + h * 0.5), P(x + w, y + d * 0.54, z + h * 0.5), P(x + w, y + d * 0.94, z + h * 0.97), P(x + w, y + d * 0.86, z + h * 0.97)]]));
      }
      // an upper tier set back on a tower's roof is glazed like the tower
      // but has no ground floor, so no shopfront, entry or parapet band
      const b = o.tier ? 0 : Math.min(7, h / 3);
      if (!o.tier) nodes.push(poly("pod", [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + b), P(x, y + d, z + b)]));
      if (!o.tier) nodes.push(poly("pod pod-r", [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + b), P(x + w, y, z + b)]));
      // (lifelike pass 6) the ground floor as shopfronts: full-height glass
      // in bays with dark mullions, a transom under the head, and the head's
      // shadow on the glass, so people can be seen to walk in
      if (cast && !o.tier) {
        const mull = [];
        for (let a = 0.16; a < w - 0.05; a += 0.16) mull.push(onL(x, y + d, a, a, z, z + b).slice(0, 4));
        for (let a = 0.16; a < d - 0.05; a += 0.16) mull.push(onR(x + w, y, a, a, z, z + b).slice(0, 4));
        nodes.push(strokes("pod-mull", mull.map((q) => [q[0], q[3]])), strokes("pod-transom", [[P(x, y + d, z + b * 0.72), P(x + w, y + d, z + b * 0.72), P(x + w, y, z + b * 0.72)]]), shapes("pod-shade", [onL(x, y + d, 0, w, z + b * 0.82, z + b), onR(x + w, y, 0, d, z + b * 0.82, z + b)]));
      }
      // the shopfront's head: a light fascia line over the ground floor glazing
      if (cast && !o.tier) nodes.push(strokes("pod-head", [[P(x, y + d, z + b), P(x + w, y + d, z + b), P(x + w, y, z + b)]]));
      // a parapet coping along the roofline, and a lit edge up the near corner
      const c = Math.min(1.8, h / 10);
      nodes.push(shapes("cope", [onL(x, y + d, 0, w, z + h - c, z + h), onR(x + w, y, 0, d, z + h - c, z + h)]), seg("edge", P(x + w, y + d, z + b), P(x + w, y + d, z + h - c)));
      // a lit entrance in the middle of the left face
      if (o.entry && !o.tier) nodes.push(poly("entry", onL(x, y + d, w / 2 - 0.07, w / 2 + 0.07, z, z + Math.min(5.5, b))));
    }
    // the light on a wall falls off toward its foot, where the ground and
    // the buildings round it block the sky (realism pass): one gradient over
    // both visible faces, while a district is being built
    if (cast && h >= 5 && !o.noAo) nodes.push(shapes("ao", [L, R]));
    // corrugated cladding: ribs skewed to each face
    if (o.clad) nodes.push(poly("clad", L, { style: "fill:url(#clad-l)" }), poly("clad", R, { style: "fill:url(#clad-r)" }));
    // (lifelike pass 4) rust run down from the eaves and fixings of old sheeting
    if (o.clad && cast && h >= 8) nodes.push(shapes("rust", [L, R]));
    if (!o.noTop) nodes.push(poly((o.top || "ft") + c, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]));
    // weathering on the bigger flat roofs (realism pass)
    if (cast && !o.noTop && h >= 8 && w * d >= 0.12) { const t = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]; nodes.push(poly("ft-tex", t), poly("ft-tex ft-fine", t)); }
    // a windowed block's roof sits inside a parapet
    if (o.win && !o.noTop && w > 0.3 && d > 0.3) {
      const i = 0.05, t = z + h;
      if (!cast) nodes.push(poly("roofin", [P(x + i, y + i, t), P(x + w - i, y + i, t), P(x + w - i, y + d - i, t), P(x + i, y + d - i, t)]));
      if (cast) {
        // the parapet on the north and east edges throws its shadow onto the
        // roof inside it, and the membrane is laid in sheets (resolution pass)
        const sh = 0.05, sx = sh * 0.35;
        nodes.push(shapes("psh", [[P(x + i, y + i, t), P(x + w - i, y + i, t), P(x + w - i - sx, y + i + sh, t), P(x + i, y + i + sh, t)], [P(x + w - i, y + i, t), P(x + w - i, y + d - i, t), P(x + w - i - sx, y + d - i, t), P(x + w - i - sx, y + i + sh, t)]]));
        const seams = [];
        for (let k = x + i + 0.11; k < x + w - i - 0.02; k += 0.11) seams.push([P(k, y + i + sh, t), P(k, y + d - i, t)]);
        nodes.push(strokes("seams", seams));
        // (lifelike pass 7) a tower roof up close: water ponds dark round the
        // drains in the low corners, and there's an access hatch with its
        // own little shadow
        if (h >= 30 && w * d >= 0.4) {
          const rnd = seeded(Math.round(x * 97 + y * 31)), pond = [];
          for (const [u, v] of [[x + w - i - 0.08, y + d - i - 0.08], [x + i + 0.1, y + d - i - 0.1]]) { const [cx, cy] = P(u, v, t); pond.push(cluster(rnd, 12, cx, cy, 5, 1.6, 0.7, 1.5)); }
          nodes.push(el("path", { class: "pond", d: pond.join("") }));
          const hx = x + w * 0.3, hy = y + d * 0.62;
          nodes.push(poly("hatch-sh", [P(hx - 0.02, hy + 0.1, t), P(hx + 0.1, hy + 0.1, t), P(hx + 0.08, hy + 0.14, t), P(hx - 0.04, hy + 0.14, t)]), poly("fl hatch", onL(hx, hy + 0.1, 0, 0.1, t, t + 1.2)), poly("fr hatch", onR(hx + 0.1, hy, 0, 0.1, t, t + 1.2)), poly("ft hatch", [P(hx, hy, t + 1.2), P(hx + 0.1, hy, t + 1.2), P(hx + 0.1, hy + 0.1, t + 1.2), P(hx, hy + 0.1, t + 1.2)]));
        }
        // (form pass, 19 December 2026) the parapet is a wall, not a line:
        // it stands above the roof deck all the way round. The inside of
        // the north run is in shade and the inside of the west run faces the
        // sun; the south and east runs carry the walls up past the deck; and
        // the coping on top is a ring the width of the wall.
        const pz = h >= 40 ? 1.7 : 1.2, u = t + pz;
        nodes.push(poly("fl par" + c, onL(x + i, y + i, 0, w - 2 * i, t, u)), poly("fr par par-in" + c, onR(x + i, y + i, 0, d - 2 * i, t, u)));
        nodes.push(poly("fl par" + c, onL(x, y + d, 0, w, t, u)), poly("fr par" + c, onR(x + w, y, 0, d, t, u)));
        nodes.push(el("path", { class: "ft par-top" + c, "fill-rule": "evenodd", d: dOf([[P(x, y, u), P(x + w, y, u), P(x + w, y + d, u), P(x, y + d, u)], [P(x + i, y + i, u), P(x + w - i, y + i, u), P(x + w - i, y + d - i, u), P(x + i, y + d - i, u)]], true) }));
        nodes.push(pl("rim-hl", [P(x + w, y + d, u), P(x + w, y, u)]), pl("par-line", [P(x + i, y + d - i, u), P(x + i, y + i, u), P(x + w - i, y + i, u)]));
      }
    }
    // the sun catches the near top edge it faces, the east one; the south
    // edge is in shade, and the faces either side of it define it (resolution
    // pass, 28 November 2026: a light line round every top read as drawn)
    if (!o.noTop && h >= 3 && !(cast && o.win && w > 0.3 && d > 0.3)) nodes.push(pl("rim-hl", [P(x + w, y + d, z + h), P(x + w, y, z + h)]));
    // definition (November 2026): a dark line along the foot of the two
    // visible faces, and down the near corner where no lit edge runs, so
    // every block stands off whatever is behind it. Only while a district is
    // being built: the symbols, the foundations and the asset views go without.
    if (cast && h >= 3) nodes.push(strokes("ink", o.win ? [[P(x, y + d, z), P(x + w, y + d, z), P(x + w, y, z)]] : [[P(x, y + d, z), P(x + w, y + d, z), P(x + w, y, z)], [P(x + w, y + d, z), P(x + w, y + d, z + h)]]));
    // (light pass, 29 November 2026) the shadows other blocks throw onto
    // this one's sunlit east wall and roof: filled in by shadeBlocks() once
    // the whole district is known, as the last thing painted on the block
    if (blocks && h >= 4) { const n = el("path", { class: "rsh" }); nodes.push(n); blocks.push({ x, y, w, d, z, h, n, top: !o.noTop, at: x + w + y + d + (o.bias || 0) }); }
    return { d: x + w + y + d + (o.bias || 0), nodes };
  }
  // Sutherland-Hodgman: a convex polygon in (u, v) cut to a rectangle
  const clipRect = (poly, u0, v0, u1, v1) => {
    let out = poly;
    for (const [axis, lim, keep] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
      const inp = out; out = [];
      for (let i = 0; i < inp.length; i++) {
        const a = inp[i], b = inp[(i + 1) % inp.length], ia = (a[axis] - lim) * keep >= 0, ib = (b[axis] - lim) * keep >= 0;
        if (ia) out.push(a);
        if (ia !== ib) { const t = (lim - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
      if (!out.length) break;
    }
    return out.length > 2 ? out : null;
  };
  // Ray-cast shadows between blocks (light pass, 29 November 2026, after
  // vork's way of judging a still: what a path tracer would show that the
  // drawing didn't). Each block's corners are pushed along the sun's rays
  // onto the east wall and the roof of every block on the ground; the hull of
  // those points, cut to the wall or roof, is the shadow on it. Only the
  // east wall and the roof face the sun; the south wall is in shade already.
  function shadeBlocks(list) {
    const [sx, sy] = SUN, k = LEN;
    for (const R of list) {
      if (R.z || !R.n) continue;
      const X = R.x + R.w, out = [];
      for (const B of list) {
        if (B === R) continue;
        // onto the east wall: the part of B east of it
        const bx0 = Math.max(B.x, X), bx1 = B.x + B.w;
        if (bx1 > X + 1e-6 && B.y < R.y + R.d && B.z < R.h) {
          const q = [];
          for (const bx of [bx0, bx1]) for (const by of [B.y, B.y + B.d]) for (const bz of [B.z, B.z + B.h]) { const t = (bx - X) / (-sx * k); q.push([by + sy * k * t, bz - t]); }
          const c = clipRect(hull(q), R.y, 0, R.y + R.d, R.h);
          if (c) out.push(c.map(([u, v]) => P(X, u, v)));
        }
        // onto the roof: the part of B above it, if B is painted after the
        // roof (one painted before it would be painted over)
        if (R.top && B.at > R.at && B.z + B.h > R.h + 1e-6 && B.x < R.x + R.w + (B.z + B.h - R.h) * -sx * k && B.y < R.y + R.d) {
          const q = [];
          for (const bx of [B.x, B.x + B.w]) for (const by of [B.y, B.y + B.d]) for (const bz of [Math.max(B.z, R.h), B.z + B.h]) { const t = bz - R.h; q.push([bx + sx * k * t, by + sy * k * t]); }
          const c = clipRect(hull(q), R.x, R.y, R.x + R.w, R.y + R.d);
          if (c) out.push(c.map(([u, v]) => P(u, v, R.h)));
        }
      }
      if (out.length) R.n.setAttribute("d", dOf(out, true));
    }
    for (const R of list) if (R.n && !R.n.getAttribute("d")) R.n.remove();
  }
  // The shadow of a block at height z: the part of it above z, pushed along
  // the sun's rays down to z, as a convex outline in tiles with its bounds
  const shadowAt = (B, z) => {
    const top = B.z + B.h;
    if (top <= z) return null;
    const q = [];
    for (const bx of [B.x, B.x + B.w]) for (const by of [B.y, B.y + B.d]) for (const bz of [Math.max(B.z, z), top]) { const t = bz - z; q.push([bx + SUN[0] * LEN * t, by + SUN[1] * LEN * t]); }
    const poly = hull(q);
    return { poly, box: boxOf(poly) };
  };
  const inside = (s, x, y) => {
    if (x < s.box[0] || x > s.box[2] || y < s.box[1] || y > s.box[3]) return false;
    const a = s.poly;
    for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length]; if ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) < 0) return false; }
    return true;
  };
  const shaded = (list, x, y, z) => list.some((B) => { const s = shadowAt(B, z); return s && inside(s, x, y); });
  // A hipped roof: four planes named for the way they face, so site.css can
  // light the north and east planes and shade the south and west ones from
  // one roof colour (`m`: tile, slate, cb-grey and so on).
  function roof(x, y, w, d, z, rh, m) {
    const A = P(x + w / 2, y + d / 2, z + rh), c = m ? ` ${m}` : "";
    return [
      poly("rf rf-w" + c, [P(x, y, z), P(x, y + d, z), A]),
      poly("rf rf-n" + c, [P(x, y, z), P(x + w, y, z), A]),
      poly("rf rf-s" + c, [P(x, y + d, z), P(x + w, y + d, z), A]),
      poly("rf rf-e" + c, [P(x + w, y, z), P(x + w, y + d, z), A]),
    ];
  }
  // Pitched roofs up close (resolution pass, 28 November 2026): sheet metal
  // has ribs running down the fall from eave to ridge or hip, tile and slate
  // lie in courses parallel to the eave. A plane is a triangle (eave, eave,
  // apex: a hip) or a quad (eave, eave, then the ridge back the other way).
  const roofLines = (planes, m) => {
    const metal = /^cb-/.test(m || ""), out = [];
    for (const a of planes) {
      const [e0, e1] = a, span = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
      if (metal) {
        const n = Math.max(3, Math.round(span / 1.45));
        for (let k = 1; k < n; k++) {
          const u = k / n, e = mix(e0, e1, u);
          if (a.length === 3) { const m0 = mix(e0, e1, 0.5), t = 2 * Math.min(u, 1 - u); out.push([e, [e[0] + (a[2][0] - m0[0]) * t, e[1] + (a[2][1] - m0[1]) * t]]); }
          else out.push([e, mix(a[3], a[2], u)]);
        }
      } else {
        const r0 = a.length === 3 ? a[2] : a[3], r1 = a[2];
        for (let k = 1; k < 9; k++) out.push([mix(e0, r0, k / 9), mix(e1, r1, k / 9)]);
      }
    }
    return strokes(metal ? "rf-ribs" : "rf-courses", out);
  };
  const ptsOf = (n) => n.getAttribute("points").split(" ").map((q) => q.split(",").map(Number));
  function house(x, y, w, d, h, rh, o = {}) {
    const b = box(x, y, w, d, h, { ...o, noTop: true, rh, ridge: [P(x + w / 2, y + d / 2, (o.z || 0) + h + rh)] });
    // (lifelike pass 7) the roof overhangs the walls as real eaves do, about
    // half a metre, with a fascia board along the two edges in view
    const e = cast && w >= 0.4 ? 0.055 : 0, t = (o.z || 0) + h;
    const planes = roof(x - e, y - e, w + 2 * e, d + 2 * e, t, rh, o.roof);
    b.nodes.push(...planes);
    if (e) b.nodes.push(poly("fascia fl", onL(x - e, y + d + e, 0, w + 2 * e, t - 0.7, t)), poly("fascia fr", onR(x + w + e, y - e, 0, d + 2 * e, t - 0.7, t)), shapes("soffit", [[P(x - e, y + d + e, t - 0.7), P(x + w + e, y + d + e, t - 0.7), P(x + w, y + d, t - 0.7), P(x, y + d, t - 0.7)], [P(x + w + e, y - e, t - 0.7), P(x + w + e, y + d + e, t - 0.7), P(x + w, y + d, t - 0.7), P(x + w, y, t - 0.7)]]));
    // weathering over the roof planes (buildings pass)
    if (cast) b.nodes.push(shapes("rtex", planes.map(ptsOf)), roofLines(planes.map(ptsOf), o.roof));
    return b;
  }
  // a gabled block: ridge along x or y, with the gable end that faces the viewer
  function prism(x, y, w, d, h, rh, o = {}) {
    const z = o.z || 0, t = z + h, ridge = o.gable === "y" ? [P(x + w / 2, y, t + rh), P(x + w / 2, y + d, t + rh)] : [P(x, y + d / 2, t + rh), P(x + w, y + d / 2, t + rh)];
    const b = box(x, y, w, d, h, { ...o, noTop: true, rh, ridge }), c = o.roof ? ` ${o.roof}` : "", wall = o.cls ? ` ${o.cls}` : "";
    if (o.gable === "y") {
      const r0 = P(x + w / 2, y, t + rh), r1 = P(x + w / 2, y + d, t + rh);
      b.nodes.push(
        poly("rf rf-w" + c, [P(x, y, t), P(x, y + d, t), r1, r0]),
        poly("rf rf-e" + c, [P(x + w, y, t), P(x + w, y + d, t), r1, r0]),
        poly("fl" + wall, [P(x, y + d, t), P(x + w, y + d, t), r1])
      );
      if (o.skylight) b.nodes.push(poly("lit sky", [P(x + w * 0.6, y + d * 0.15, t + rh * 0.4), P(x + w * 0.85, y + d * 0.15, t + rh * 0.15), P(x + w * 0.85, y + d * 0.85, t + rh * 0.15), P(x + w * 0.6, y + d * 0.85, t + rh * 0.4)]));
    } else {
      const r0 = P(x, y + d / 2, t + rh), r1 = P(x + w, y + d / 2, t + rh);
      b.nodes.push(
        poly("rf rf-n" + c, [P(x, y, t), P(x + w, y, t), r1, r0]),
        poly("rf rf-s" + c, [P(x, y + d, t), P(x + w, y + d, t), r1, r0]),
        poly("fr" + wall, [P(x + w, y, t), P(x + w, y + d, t), r1])
      );
    }
    if (cast) { const planes = b.nodes.filter((n) => /\brf\b/.test(n.getAttribute("class") || "")).map(ptsOf); b.nodes.push(shapes("rtex", planes), roofLines(planes, o.roof)); }
    return b;
  }
  // What makes a house read as one up close: windows with sills, a shadow
  // under the eaves, tile courses on the roof planes facing the viewer and a
  // light line along the ridge and hips. `roof` is "x" or "y" for a gable
  // whose ridge runs along that axis, "h" for a hip. The windows leave room
  // for a door a third of the way along the left face.
  function homeDetail(x, y, w, d, h, rh, roof, seed = 0) {
    const yd = y + d, xw = x + w, rows = h >= 16 ? [[3, 6.6], [10.6, 14.2]] : [[3.6, 7.6]];
    const dark = [], lit = [], sills = [], tiles = [], ridge = [];
    let n = 0;
    const win = (q, a, b, z0, face) => {
      ((seed * 3 + n++ * 5) % 7 < 2 ? lit : dark).push(q);
      sills.push(face === "L" ? [P(x + a - 0.015, yd, z0 - 0.4), P(x + b + 0.015, yd, z0 - 0.4)] : [P(xw, y + a - 0.015, z0 - 0.4), P(xw, y + b + 0.015, z0 - 0.4)]);
    };
    rows.forEach(([z0, z1], r) => {
      for (const [a, b] of r ? [[0.08, 0.26], [0.4, 0.58], [0.72, 0.9]] : [[0.08, 0.3], [0.62, 0.88]]) win(onL(x, yd, a * w, b * w, z0, z1), a * w, b * w, z0, "L");
      for (const [a, b] of [[0.14, 0.4], [0.6, 0.86]]) win(onR(xw, y, a * d, b * d, z0, z1), a * d, b * d, z0, "R");
    });
    const eave = [onL(x, yd, 0, w, h - 2.2, h), onR(xw, y, 0, d, h - 2.2, h)];
    // (lifelike pass 3) each window in an aluminium frame with a mid-rail, a slant of sky across its glass
    const frames = [...dark, ...lit].flatMap((q) => [[q[0], q[1], q[2], q[3], q[0]], [mix(q[0], q[3], 0.5), mix(q[1], q[2], 0.5)]]);
    const glint = [...dark, ...lit].map((q) => [mix(q[3], q[2], 0.15), mix(q[3], q[2], 0.5), mix(q[0], mix(q[1], q[2], 0.5), 0.45), mix(q[3], mix(q[0], q[1], 0.15), 0.62)]);
    const S = [];
    if (roof === "x") {
      for (const s of S) tiles.push([P(x, yd - s * d / 2, h + s * rh), P(xw, yd - s * d / 2, h + s * rh)]);
      ridge.push([P(x, y + d / 2, h + rh), P(xw, y + d / 2, h + rh)], [P(xw, yd, h), P(xw, y + d / 2, h + rh), P(xw, y, h)]);
    } else if (roof === "y") {
      for (const s of S) tiles.push([P(xw - s * w / 2, y, h + s * rh), P(xw - s * w / 2, yd, h + s * rh)]);
      ridge.push([P(x + w / 2, y, h + rh), P(x + w / 2, yd, h + rh)], [P(x, yd, h), P(x + w / 2, yd, h + rh), P(xw, yd, h)]);
    } else {
      const A = P(x + w / 2, y + d / 2, h + rh), a = P(x, yd, h), b = P(xw, yd, h), c = P(xw, y, h);
      for (const s of S) tiles.push([mix(a, A, s), mix(b, A, s), mix(c, A, s)]);
      ridge.push([a, A, c], [A, b]);
    }
    // and the gutter line along the eaves of the two visible faces
    ridge.push([P(x, yd, h), P(xw, yd, h), P(xw, y, h)]);
    // (lifelike pass) downpipes from the gutters to the ground at the corners
    const dp = [[P(x + 0.05, yd + 0.012, h - 0.3), P(x + 0.05, yd + 0.012, 0.2)], [P(xw - 0.05, yd + 0.012, h - 0.3), P(xw - 0.05, yd + 0.012, 0.2)], [P(xw + 0.012, y + 0.06, h - 0.3), P(xw + 0.012, y + 0.06, 0.2)]];
    return [shapes("eave", eave), shapes("hwin", dark), shapes("hwin hwin-lit", lit), shapes("hglint", glint), strokes("hframe", frames), strokes("sill", sills), strokes("tiles", tiles), strokes("ridge", ridge), strokes("dpipe", dp)];
  }
  // An open transit canopy on its platform (z 1): a glass wall at the back,
  // posts front and back, benches, people waiting, a white roof on top. It is
  // street furniture, so it stays at street level when the district comes apart.
  const canopy = (x, y, w, d) => {
    const xs = [x + 0.05, x + w / 2, x + w - 0.05], post = (px, py) => seg("det", P(px, py, 1), P(px, py, 9));
    return [
      item(x + y + 0.1, xs.map((px) => post(px, y + 0.04)), poly("pane", [P(x + 0.05, y + 0.04, 1), P(x + w - 0.05, y + 0.04, 1), P(x + w - 0.05, y + 0.04, 8.4), P(x + 0.05, y + 0.04, 8.4)])),
      use("bench", x + 0.3, y + 0.12, 1, { cls: "fine", d: x + y + 0.5 }), use("bench", x + w - 0.5, y + 0.12, 1, { cls: "fine", d: x + w + y - 0.2 }),
      who(x + 0.55, y + 0.3, "#e7fff9", { z: 1 }), who(x + 0.68, y + 0.34, "#f2c14e", { z: 1 }), who(x + w - 0.3, y + 0.28, "#38bdf8", { z: 1 }),
      item(x + w + y + d - 0.01, xs.map((px) => post(px, y + d - 0.04))),
      box(x, y, w, d, 2.4, { z: 9, cls: "white", shade: true }),
    ].map(lo);
  };
  // A tram shelter on the north footpath of the main road: a glass back, a
  // white roof on two posts, a bench, a sign and people waiting. Street
  // furniture, so it stays at street level when its district comes apart.
  const shelter = (x0, w = 0.4) => {
    const d = x0 + w + 4.68;
    return [
      lo(item(d, poly("pane", [P(x0 + 0.03, 4.605, 1), P(x0 + w - 0.03, 4.605, 1), P(x0 + w - 0.03, 4.605, 6.5), P(x0 + 0.03, 4.605, 6.5)]), strokes("det", [[P(x0 + 0.03, 4.67), P(x0 + 0.03, 4.67, 7)], [P(x0 + w - 0.03, 4.67), P(x0 + w - 0.03, 4.67, 7)]]))),
      use("bench", x0 + 0.08, 4.625, 0, { cls: "fine", d: d + 0.001 }),
      who(x0 + 0.14, 4.655, "#38bdf8", { d: d + 0.0015 }), who(x0 + 0.3, 4.66, "#f2c14e", { d: d + 0.0016 }),
      { ...box(x0, 4.6, w, 0.08, 1.6, { z: 7, cls: "white", shade: true }), d: d + 0.002, s: "lo" },
      use("sign", x0 + w + 0.04, 4.66, 0, { cls: "fine", d: d + 0.003 }),
    ];
  };
  // a flat roof in sheeting: ribs running across it, painted with the block
  const ribbed = (b, x, y, w, d, h) => {
    const ribs = [], sky = [];
    for (let k = x + 0.04; k < x + w - 0.01; k += 0.04) ribs.push([P(k, y, h), P(k, y + d, h)]);
    // every so often a clear sheet in place of a steel one lets the daylight in
    for (let k = x + 0.3; k < x + w - 0.2; k += 0.52) for (const [a, c] of [[0.12, 0.42], [0.58, 0.88]]) sky.push([P(k, y + d * a, h), P(k + 0.08, y + d * a, h), P(k + 0.08, y + d * c, h), P(k, y + d * c, h)]);
    b.nodes.push(shapes("skylight", sky), strokes("ribs", ribs));
    // sheet steel weathers evenly, not in the blotches a membrane roof does
    for (const n of b.nodes) if (n.classList?.contains("ft-tex") && !n.classList.contains("ft-fine")) n.classList.add("ft-metal");
    return b;
  };
  const arms = [];
  function cyl(cx, cy, r, h, o = {}) {
    const z = o.z || 0, rx = r * TW / Math.SQRT2, ry = r * TH / Math.SQRT2, c = o.cls ? ` ${o.cls}` : "";
    const [bx, by] = P(cx, cy, z), [, ty] = P(cx, cy, z + h);
    if (cast && !z && h >= 4) throwShadow(round(cx, cy, r), h, true);
    // a stack or a tank shades the blocks beside it as a square about its size (light pass)
    if (blocks && h >= 4) blocks.push({ x: cx - r * 0.8, y: cy - r * 0.8, w: r * 1.6, d: r * 1.6, z, h, at: Infinity });
    solid(cx - r, cy - r, round(cx, cy, r, 16).flatMap(([x, y]) => [P(x, y, z), P(x, y, z + h + (o.rail ? 3 : 0))]).concat(o.dome ? [-0.97, -0.85, -0.7, -0.4, 0, 0.4, 0.7, 0.85, 0.97].map((k) => [bx + rx * k, ty - rx * 0.55 * Math.sqrt(1 - k * k)]) : o.cap ? [[bx, ty - rx * 0.7]] : []));
    const nodes = [
      el("path", { class: "fr" + c, d: `M${f(bx - rx)} ${f(ty)}L${f(bx - rx)} ${f(by)}A${f(rx)} ${f(ry)} 0 0 0 ${f(bx + rx)} ${f(by)}L${f(bx + rx)} ${f(ty)}Z` }),
      el("path", { class: "fl" + c, d: `M${f(bx - rx)} ${f(ty)}L${f(bx - rx)} ${f(by)}A${f(rx)} ${f(ry)} 0 0 0 ${f(bx)} ${f(by + ry)}L${f(bx)} ${f(ty + ry)}A${f(rx)} ${f(ry)} 0 0 1 ${f(bx - rx)} ${f(ty)}Z` }),
      el("ellipse", { class: (o.top || "ft") + c, cx: f(bx), cy: f(ty), rx: f(rx), ry: f(ry) }),
    ];
    // a shell reads as round when its light rolls across it: shade on the
    // side away from the sun, a soft sheen toward it, darker again at the
    // far edge (realism pass)
    if (cast && h >= 4) nodes.splice(1, 2, el("path", { class: "roll", d: nodes[0].getAttribute("d") }), el("path", { class: "ao", d: nodes[0].getAttribute("d") }), nodes[2]);
    if (o.dome && cast) {
      // (lifelike pass) the dome covers the whole top and rounds in the light
      const dd = `M${f(bx - rx)} ${f(ty)}A${f(rx)} ${f(rx * 0.55)} 0 0 1 ${f(bx + rx)} ${f(ty)}A${f(rx)} ${f(ry)} 0 0 1 ${f(bx - rx)} ${f(ty)}Z`;
      nodes.push(el("path", { class: "ft dome" + c, d: dd }), el("path", { class: "dome-sh", d: dd }));
    } else if (o.dome) nodes.push(el("path", { class: "ft dome", d: `M${f(bx - rx)} ${f(ty)}A${f(rx)} ${f(rx * 0.55)} 0 0 1 ${f(bx + rx)} ${f(ty)}Z` }));
    // a steel tank's roof: its plates' seams run in to a vent at the middle
    if (cast && !o.dome && !o.cap && !o.water && !o.top && r >= 0.3 && h >= 8) {
      const seams = Array.from({ length: 10 }, (_, i) => { const t = i / 10 * Math.PI * 2; return `M${f(bx + Math.cos(t) * rx * 0.12)} ${f(ty + Math.sin(t) * ry * 0.12)}L${f(bx + Math.cos(t) * rx * 0.97)} ${f(ty + Math.sin(t) * ry * 0.97)}`; }).join("");
      nodes.push(el("path", { class: "tseams", d: seams }), el("ellipse", { class: "tvent", cx: f(bx), cy: f(ty - 0.6), rx: f(rx * 0.1), ry: f(ry * 0.1) }));
      // (lifelike pass 5) the top darker toward its rim, and rain has run
      // grime down the shell from the roof's edge, longest where it drips
      nodes.push(el("ellipse", { class: "tdish", cx: f(bx), cy: f(ty), rx: f(rx), ry: f(ry) }));
      const rnd = seeded(Math.round(cx * 31 + cy * 17)), runs = [];
      for (let i = 0; i < 9; i++) { const k = -0.92 + rnd() * 1.84, x0 = bx + rx * k, y0 = ty + ry * Math.sqrt(1 - k * k); runs.push(`M${f(x0)} ${f(y0 + 0.4)}v${f(h * (0.12 + rnd() * 0.3))}`); }
      nodes.push(el("path", { class: "tstreak", d: runs.join("") }));
    }
    if (o.cap) nodes.push(poly("fr", [[bx - rx, ty], [bx + rx, ty], [bx, ty - rx * 0.7]]));
    if (o.water) nodes.push(el("ellipse", { class: `wtr ${o.water === true ? "" : o.water}`, cx: f(bx), cy: f(ty), rx: f(rx * 0.82), ry: f(ry * 0.82) }));
    if (cast && o.water === true && r >= 0.5) {
      // a clarifier up close: the launder channel inside the wall, the weir's
      // lit edge, the feed well in the middle and wind on the water
      const e = (k, cls) => el("ellipse", { class: cls, cx: f(bx), cy: f(ty), rx: f(rx * k), ry: f(ry * k) });
      nodes.push(e(0.8, "ripples"), e(0.875, "launder"), e(0.83, "weir"), e(0.2, "feedwell"));
    }
    if (o.ring && !(cast && o.water === true && r >= 0.5)) nodes.push(el("ellipse", { class: "det", cx: f(bx), cy: f(ty), rx: f(rx * 0.6), ry: f(ry * 0.6) }));
    // the front half of a ring round the shell at height zz above the base
    const arc = (zz) => `M${f(bx - rx)} ${f(by - zz)}A${f(rx)} ${f(ry)} 0 0 0 ${f(bx + rx)} ${f(by - zz)}`;
    if (h >= 4) nodes.push(el("path", { class: "rim-hl", d: arc(h) }));
    if (cast && h >= 4) nodes.push(el("path", { class: "ink", d: arc(0) }));
    if (o.bands) nodes.push(el("path", { class: "seam", d: Array.from({ length: o.bands }, (_, i) => arc(h * (i + 1) / (o.bands + 1))).join("") }));
    // (lifelike pass 6) a stack is sooted at its mouth, fading down the shell
    if (o.soot && cast) nodes.push(el("ellipse", { class: "flue", cx: f(bx), cy: f(ty), rx: f(rx * 0.78), ry: f(ry * 0.78) }));
    if (o.soot && cast) nodes.push(el("path", { class: "soot", d: `M${f(bx - rx)} ${f(ty)}A${f(rx)} ${f(ry)} 0 0 1 ${f(bx + rx)} ${f(ty)}L${f(bx + rx)} ${f(ty + h * 0.16)}A${f(rx)} ${f(ry)} 0 0 1 ${f(bx - rx)} ${f(ty + h * 0.16)}Z` }));
    if (o.stripes) nodes.push(el("path", { class: "stripe", d: o.stripes.map((zz) => arc(h - zz)).join("") }));
    if (o.rail) nodes.push(el("ellipse", { class: "tank-rail", cx: f(bx), cy: f(ty - 3), rx: f(rx * 0.94), ry: f(ry * 0.94) }), el("path", { class: "tank-rail", d: [-0.7, -0.25, 0.25, 0.7].map((k) => `M${f(bx + rx * 0.94 * k)} ${f(ty + ry * 0.94 * Math.sqrt(1 - k * k))}v-3`).join("") }));
    if (o.arm) {
      // (lifelike pass 6) the scraper bridge as a bridge: a grated deck with a
      // handrail along it and its shadow on the water, all turning together
      const arm = el("line", { class: "arm" }), rail = el("line", { class: "arm arm-rail" }), shade = el("line", { class: "arm arm-shade" });
      arms.push({ arm, rail, shade, cx, cy, r: r * 0.8, z: z + h, phase: (cx * 7 + cy * 3) % 6 });
      nodes.push(shade, arm, rail);
    }
    return { d: cx + cy + r * 1.42 + (o.bias || 0), nodes };
  }
  const slab = (x, y, w, d, cls, z = 0, extra) => lo(item(x + w + y + d - 0.5, poly(cls, [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], extra)));
  // (the contact shadows this once drew are cast by box() and cyl() now)
  const ao = () => item(0);
  // `s` says which layer a part travels with when its district is taken
  // apart: "lo" stays at street level (trees, lamps, cars, fences), anything
  // else lifts with the structures. Symbols placed on a roof lift too.
  const use = (sym, x, y, z = 0, o = {}) => {
    const [px, py] = P(x, y, z);
    if (solids) OUTLINES[sym]?.forEach((a) => solid(x, y, a.map(([ax, ay]) => [px + ax, py + ay])));
    let style = o.style;
    if (!style && /^(car|hatch|suv|ute)-/.test(sym)) style = `--car:${CARS[turns.car++ % CARS.length]}`;
    if (!style && sym === "bin") style = `--lid:${LIDS[turns.bin++ % LIDS.length]}`;
    if (!style && sym === "parasol") style = `--para:${PARAS[turns.para++ % PARAS.length]}`;
    const n = el("use", { href: `#${sym}`, class: o.cls, transform: `translate(${f(px)} ${f(py)})${o.k ? ` scale(${f(o.k)})` : ""}`, style });
    if (shady && z < 0.5 && SHADY.test(sym)) shady.push({ x, y, n, z: /^tree-gum/.test(sym) ? 14 : /^tree-jac/.test(sym) ? 9 : /^tree-l/.test(sym) ? 11 : /^tree-m/.test(sym) ? 8.5 : /^tree/.test(sym) ? 6 : 2.5 });
    return { ...item(o.d ?? x + y + 0.05, n), s: z > 0.5 ? "hi" : "lo" };
  };
  const lo = (it) => ({ ...it, s: "lo" });
  // a fence or railing: the top rail at height z, a post every `posts` tiles
  function rail(points, z, o = {}) {
    const c = o.cls ? ` ${o.cls}` : "", nodes = [pl("rail" + c, points.map(([x, y]) => P(x, y, z)))], posts = [];
    if (o.posts) for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i], [x1, y1] = points[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / o.posts));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        posts.push([P(x, y, o.base || 0), P(x, y, z)]);
      }
    }
    // a mid rail halfway up, on fences and railings alike
    if (o.posts && !/pipe-rack/.test(o.cls || "")) nodes.push(pl("rail mid" + c, points.map(([x, y]) => P(x, y, ((o.base || 0) + z) / 2))));
    nodes.push(strokes("post" + c, posts));
    return { d: o.d ?? Math.max(...points.map(([x, y]) => x + y)), nodes, s: /fence/.test(o.cls || "") ? "lo" : "hi" };
  }
  const pipeline = (points, z, cls, d) => item(d ?? Math.max(...points.map(([x, y]) => x + y)), pl(cls, points.map(([x, y]) => P(x, y, z))));
  const line = (cls, a, d) => item(d, pl(cls, a));
  const flat = (cls, a, d, extra) => item(d, poly(cls, a, extra));
  // every other tree takes the second crown of its size (lifelike pass 4)
  // (lifelike pass 5) no two trees quite the same size: a scale from 0.86 to
  // 1.08 by position, mostly smaller so a crown never outgrows the clip that
  // hides the traffic behind it
  const treeK = (x, y) => 0.86 + ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.22;
  const tree = (x, y, s = "m", o = {}) => use(`tree-${s}${Math.round(x * 7 + y * 13) % 2 ? "b" : ""}`, x, y, 0, { d: x + y + 0.1, k: treeK(x, y), ...o });
  const gum = (x, y) => use("tree-gum", x, y, 0, { d: x + y + 0.1, k: treeK(x, y) });
  const jac = (x, y) => use("tree-jac", x, y, 0, { d: x + y + 0.1 });
  // a person, in their own --shirt
  const who = (x, y, shirt, o = {}) => use("person", x, y, o.z || 0, { d: o.d ?? x + y + 0.06, style: dress(shirt), cls: "fine" });
  const manhole = (x, y, o = {}) => {
    const [cx, cy] = P(x, y);
    return lo(item(x + y, el("ellipse", { class: "mh", cx: f(cx), cy: f(cy), rx: 6, ry: 3 }), el("ellipse", { class: "mh-ring", cx: f(cx), cy: f(cy), rx: 3.4, ry: 1.7 }), o.open && [
      el("ellipse", { class: "mh-open", cx: f(cx), cy: f(cy), rx: 5, ry: 2.5 }),
      ...[0, 1, 2].map((i) => seg("det fine", [cx - 4 + i * 4, cy - 1 + i * 0.4], [cx - 4 + i * 4, cy + 1.6 + i * 0.4])),
    ]));
  };

  /* ---- sensors ---- */
  // a ping at the instrument, a hit target for the pointer, a callout pill for
  // the main instruments and the alarm glyph for the level alarm
  const sensorNodes = {};
  function sensor(s, i, ui) {
    const [x, y, z] = s.at, [cx, cy] = P(x, y, z), g = el("g", { class: "sensor", "data-sensor": s.id, "data-layer": s.layer || "street", style: `--i:${i}` });
    el("circle", { class: "ping", cx: f(cx), cy: f(cy), r: 5, style: `--d:${(i * 0.45 + x * 0.1) % 2.6}` }, g);
    el("circle", { class: "ping-dot", cx: f(cx), cy: f(cy), r: 2.4 }, g);
    // every instrument gets a name pill. The main ones show whenever the
    // district is lifted; the rest only in the expanded view, where each
    // pill also carries its latest reading (city.js fills and fits them).
    const w = Math.round(s.name.length * 5.6 + 20) + (s.alarm ? 46 : 0);
    const c = el("g", { class: `callout${s.major ? "" : " minor"}` }, g);
    c.append(seg("callout-line", [cx, cy - 4], [cx, cy - 15]));
    el("rect", { x: f(cx - w / 2), y: f(cy - 33), width: w, height: 18, rx: 1.5 }, c);
    const t = el("text", { x: f(cx), y: f(cy - 20.5), "text-anchor": "middle" }, c);
    el("tspan", { class: "cs-name" }, t).textContent = s.name;
    if (s.alarm) el("tspan", { class: "cs-state" }, t).textContent = ` · ${ui.states.normal}`;
    el("tspan", { class: "cs-val" }, t);
    if (s.alarm) {
      // a siren above the unit, drawn in the Lucide stroke style
      const a = el("g", { class: "alarm", transform: `translate(${f(cx)} ${f(cy - 44)})` }, g);
      el("path", { d: "M-5 2a5 5 0 0 1 10 0v3h-10z" }, a);
      el("path", { d: "M-7 5h14M-9 -3l2 1M9 -3l-2 1M0 -7v2" }, a);
    }
    el("circle", { class: "hit", cx: f(cx), cy: f(cy), r: 11 }, g);
    sensorNodes[s.id] = g;
    return g;
  }

  /* ---- cutaways on a district's front edge ---- */
  function cutaway(zone, items) {
    const [, , , y1] = zone.rect, out = [];
    for (const it of items) {
      const [cx, cy] = P(it.x, y1, -5.5);
      if (it.type === "pipe") out.push(el("circle", { class: "cut-pipe", cx: f(cx), cy: f(cy), r: 3.6 }), el("ellipse", { class: "cut-water", cx: f(cx), cy: f(cy + 1.6), rx: 2.6, ry: 1.4 }));
      if (it.type === "well") out.push(el("rect", { class: "cut-pipe", x: f(cx - 6), y: f(cy - 5), width: 12, height: 10, rx: 1 }), el("rect", { class: "cut-well", x: f(cx - 5), y: f(cy - 1), width: 10, height: 5 }));
      if (it.type === "bed") out.push(poly("cut-bed", [P(it.x0, y1, 0), P(it.x1, y1, 0), P(it.x1, y1, -10), P(it.x0, y1, -10)]));
    }
    return out;
  }

  /* ---- defs ---- */
  function defs(svg, data) {
    const D = el("defs", {}, svg);
    const sym = (id, fn) => { const g = el("g", { id }, D); fn(g); return g; };
    const F = (color) => `fill:${color}`;
    // a palette colour that a lifted district mixes toward its highlight, like the faces do
    const FM = (v) => `fill:color-mix(in oklab, var(${v}), var(--lit-mix, #eefcf8) var(--lift, 0%))`;
    // People (vehicles and people pass, 28 November 2026): an adult's build,
    // about seven and a half heads tall, drawn from one figure: shoes, legs
    // in --legs, a top in --shirt with its shoulders and arms, hands, a neck,
    // a head in --skin and hair in --hair. The side away from the sun is in
    // shade, and the shadow falls the way the buildings' do. `kit` dresses
    // the figure for a crew member or an officer.
    const figure = (g, kit = {}) => {
      el("ellipse", { cx: -1.3, cy: 0.35, rx: 2.1, ry: 0.6, style: F("rgba(4,10,16,.3)") }, g);
      const legs = kit.legs || "var(--legs, #2b3a4a)", top = kit.top || "var(--shirt, #c4a467)", skin = "var(--skin, #e8b98a)";
      g.append(shapes("", [[[-0.78, -0.3], [-0.12, -0.3], [-0.08, -3.1], [-0.86, -3.1]], [[0.12, -0.3], [0.78, -0.3], [0.86, -3.1], [0.08, -3.1]]], { style: F(legs) }));
      g.append(shapes("", [[[-0.9, 0], [-0.08, 0], [-0.1, -0.38], [-0.82, -0.38]], [[0.1, 0], [0.92, 0], [0.84, -0.38], [0.1, -0.38]]], { style: F(kit.shoes || "#1c1e20") }));
      // arms hang just outside the torso, hands at the hips
      // (`pose`: "happy" throws both arms up, "sad" hangs the head)
      const up = kit.pose === "happy", hd = kit.pose === "sad" ? el("g", { transform: "translate(.42 .5)" }) : g;
      g.append(strokes("", up ? [[[-1.02, -5.35], [-2.0, -7.5]], [[1.02, -5.35], [2.0, -7.5]]] : [[[-1.02, -5.35], [-1.22, -3.3]], [[1.02, -5.35], [1.22, -3.3]]], { style: `fill:none;stroke:${top};stroke-width:.62;stroke-linecap:round` }));
      el("path", { d: "M-1.05 -3.0L-1.0 -5.25Q-1.0 -5.75 -.5 -5.8H.5Q1.0 -5.75 1.0 -5.25L1.05 -3.0Z", style: F(top) }, g);
      if (kit.band) el("rect", { x: -1.03, y: -4.35, width: 2.06, height: 0.42, style: F(kit.band) }, g);
      if (kit.belt) el("rect", { x: -1.05, y: -3.3, width: 2.1, height: 0.32, style: F(kit.belt) }, g);
      el("path", { d: "M-1.05 -3.0L-1.0 -5.25Q-1.0 -5.75 -.5 -5.8H-.3V-3.0Z", style: F("rgba(0,0,0,.2)") }, g);
      g.append(shapes("", up ? [[[-2.3, -8.0], [-1.85, -8.0], [-1.8, -7.5], [-2.2, -7.45]], [[1.85, -8.0], [2.3, -8.0], [2.2, -7.45], [1.8, -7.5]]] : [[[-1.4, -3.32], [-1.0, -3.32], [-1.04, -2.86], [-1.36, -2.86]], [[1.0, -3.32], [1.4, -3.32], [1.36, -2.86], [1.04, -2.86]]], { style: F(skin) }));
      el("rect", { x: -0.26, y: -6.15, width: 0.52, height: 0.45, style: F(skin) }, hd);
      el("circle", { cx: 0, cy: -6.62, r: 0.74, style: F(skin) }, hd);
      el("path", { d: "M-.3 -6.0A.74 .74 0 0 1 -.74 -6.62", style: "fill:none;stroke:rgba(0,0,0,.18);stroke-width:.3" }, hd);
      if (kit.hat) kit.hat(hd);
      else el("path", { d: "M-.78 -6.55A.78 .78 0 0 1 .78 -6.55Q.7 -6.95 0 -6.98Q-.62 -6.95 -.78 -6.4Z", style: F("var(--hair, #3b2a1e)") }, hd);
      if (hd !== g) g.append(hd);
    };
    // (resolution pass, 28 November 2026) people at four fifths of the size
    // they were drawn, so a person stands about half a car's length tall
    const small = (fn) => (g) => fn(el("g", { transform: "scale(.8)" }, g));
    // trees (realism pass, 28 November 2026): a canopy of overlapping
    // lobes in three tones, lit from the sun's side (upper right on screen)
    // and darker under and away from it, on a dark trunk, with its shadow
    // falling west-south-west like the buildings'
    const SHADE = F("rgba(4,10,16,.24)"), UNDER = F("rgba(4,12,8,.22)");
    const LITM = (v, k = 26) => `fill:color-mix(in oklab, color-mix(in oklab, var(${v}), #fff4cf ${k}%), var(--lit-mix, #eefcf8) var(--lift, 0%))`;
    const DARKM = (v) => `fill:color-mix(in oklab, color-mix(in oklab, var(${v}), #06140c 30%), var(--lit-mix, #eefcf8) var(--lift, 0%))`;
    const lobes = (g, list, style, s = 1, dx = 0) => list.forEach(([cx, cy, rx, ry]) => el("ellipse", { cx: f(cx * s + dx), cy: f(cy * s), rx: f(rx * s), ry: f(ry * s), style }, g));
    // (resolution pass, 28 November 2026) a crown is a mass of small leaf
    // clusters rather than a few smooth lobes: each tone is one path of many
    // little discs, so the edge is ragged and the crown has depth, with
    // sunlit clusters on the upper right, gaps of shade between them, and
    // flecks of light on the leaves. Seeded, so every build is the same tree.
    const foliage = (g, rnd, [cx, cy, rx, ry], dark, mid, lit, fleck) => {
      el("path", { d: cluster(rnd, 26, cx, cy, rx * 0.82, ry * 0.8, rx * 0.2, rx * 0.34), style: dark }, g);
      el("path", { d: cluster(rnd, 22, cx, cy, rx * 0.66, ry * 0.62, rx * 0.16, rx * 0.27, [0.16, -0.14]), style: mid }, g);
      el("path", { d: cluster(rnd, 16, cx, cy, rx * 0.42, ry * 0.4, rx * 0.11, rx * 0.19, [0.4, -0.36]), style: lit }, g);
      el("path", { d: cluster(rnd, 10, cx, cy, rx * 0.5, ry * 0.46, rx * 0.03, rx * 0.05, [0.36, -0.3]), style: fleck }, g);
      el("path", { d: cluster(rnd, 12, cx, cy, rx * 0.6, ry * 0.55, rx * 0.04, rx * 0.08, [-0.3, 0.25]), style: F("rgba(4,14,6,.32)") }, g);
    };
    for (const [k, s] of TREE_SIZES) for (const v of ["", "b"]) sym(`tree-${k}${v}`, (g) => {
      const rnd = seeded(500 + Math.round(s * 100) + (v ? 37 : 0));
      // its shadow, the crown's own ragged shape, thrown west-south-west
      el("path", { d: cluster(rnd, 12, -3.4 * s, 0.9 * s, 5.2 * s, 1.9 * s, 1.4 * s, 2.3 * s, [0, 0]).replace(/a([\d.]+) ([\d.]+)/g, (m, a, b) => `a${a} ${f(b * 0.45)}`), style: SHADE }, g);
      g.append(pl("", [[0, 0], [0.2 * s, -4 * s], [-0.1 * s, -7.5 * s]], { style: `fill:none;stroke:#4a3d31;stroke-width:${f(1.1 * s)};stroke-linecap:round` }));
      g.append(strokes("", [[[0.1 * s, -5 * s], [-2.2 * s, -8 * s]], [[0.1 * s, -6 * s], [2.4 * s, -9 * s]]], { style: `fill:none;stroke:#4a3d31;stroke-width:${f(0.6 * s)};stroke-linecap:round` }));
      foliage(g, rnd, [0.1 * s, -11 * s, 6.9 * s, 5.2 * s], DARKM("--tree-2"), FM("--tree"), LITM("--tree"), LITM("--tree", 38));
      lobes(g, [[-2.4, -7.6, 4.4, 1.5]], UNDER, s);
    });
    // a street light on a pole with an arm, the head over the road
    sym("lamp", (g) => {
      el("ellipse", { class: "pool", cx: 0, cy: 0, rx: 13, ry: 6.5, style: F("var(--pool, url(#pool))") }, g);
      // its shadow down the footpath, then a galvanised pole and arm and a
      // dark luminaire with its lens underneath (resolution pass)
      g.append(pl("", [[0, 0], [-5.2, 1.5]], { style: "fill:none;stroke:rgba(4,10,16,.22);stroke-width:.7;stroke-linecap:round" }));
      g.append(pl("", [[0, 0], [0, -15], [2.2, -16.2]], { style: "fill:none;stroke:#8d9598;stroke-width:.75;stroke-linecap:round;stroke-linejoin:round" }));
      g.append(pl("", [[0.28, -0.4], [0.28, -14.6]], { style: "fill:none;stroke:rgba(255,250,236,.35);stroke-width:.25" }));
      el("ellipse", { cx: 2.5, cy: -16.05, rx: 1.75, ry: 0.85, style: F("#3c4246") }, g);
      el("ellipse", { cx: 2.5, cy: -15.75, rx: 1.15, ry: 0.42, style: F("#d9dcd6") }, g);
    });
    // the near wheels of a box-bodied vehicle (vans and trucks): a dark sill
    // along the foot of the near side, then tyre, rim and hub at each `t`
    const wheelsOn = (g, alongX, x, y, w, d, ts, r) => {
      const at = alongX ? (t, z, k = 0) => P(x + w * t + k / 31.3, y + d + 0.003, z) : (t, z, k = 0) => P(x + w + 0.003, y + d * t + k / 31.3, z);
      g.append(poly("", [at(0.02, 0), at(0.98, 0), at(0.98, r * 0.9), at(0.02, r * 0.9)], { style: F("rgba(10,14,16,.6)") }));
      for (const t of ts) for (const [k, c, n] of [[1, "#111416", 16], [0.56, "#a4adb1", 10], [0.2, "#3b4347", 6]]) g.append(poly("", Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return at(t, r + Math.sin(a) * r * k, Math.cos(a) * r * k); }), { style: F(c) }));
    };
    // vehicles: one symbol per direction of travel, so the beam leads
    const vehicle = (id, len, wid, h, cols, dir, o = {}) => sym(id, (g) => {
      const x = -len / 2, y = -wid / 2, w = len, d = wid;
      // its shadow on the road, thrown the same way as the buildings'
      g.append(poly("", castOf([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], h), { style: F("rgba(3,12,18,.3)") }));
      const beam = { e: [P(x + w, y, 2), P(x + w, y + d, 2), P(x + w + 0.42, y + d + 0.1, 0), P(x + w + 0.42, y - 0.1, 0), "url(#beam)"],
        w: [P(x, y, 2), P(x, y + d, 2), P(x - 0.42, y + d + 0.1, 0), P(x - 0.42, y - 0.1, 0), "url(#beam-r)"],
        s: [P(x, y + d, 2), P(x + w, y + d, 2), P(x + w + 0.1, y + d + 0.42, 0), P(x - 0.1, y + d + 0.42, 0), "url(#beam-r)"],
        n: [P(x, y, 2), P(x + w, y, 2), P(x + w + 0.1, y - 0.42, 0), P(x - 0.1, y - 0.42, 0), "url(#beam)"] }[dir];
      if (beam) g.append(poly("beam", beam.slice(0, 4), { style: F(beam[4]) }));
      const bh = o.cabin ? h * 0.62 : h, b = box(x, y, w, d, bh);
      b.nodes[0].style.fill = cols[1]; b.nodes[1].style.fill = cols[2]; b.nodes[2].style.fill = cols[0];
      g.append(...b.nodes);
      if (o.cabin) {
        // a glasshouse set back from the bonnet: dark glass all round, the
        // roof in the body colour, a pillar between the windows
        const along = w >= d, n = along ? w : d, t0 = { e: 0.14, s: 0.14, w: 0.36, n: 0.36 }[dir] ?? 0.25, i = 0.012;
        const c = along ? box(x + n * t0, y + i, n * 0.5, d - 2 * i, h - bh, { z: bh }) : box(x + i, y + n * t0, w - 2 * i, n * 0.5, h - bh, { z: bh });
        c.nodes[0].style.fill = "#101d24"; c.nodes[1].style.fill = "#1a2c35"; c.nodes[2].style.fill = cols[0];
        g.append(...c.nodes);
        const m = along ? seg("", P(x + n * (t0 + 0.25), y + d - i, bh), P(x + n * (t0 + 0.25), y + d - i, h)) : seg("", P(x + w - i, y + n * (t0 + 0.25), bh), P(x + w - i, y + n * (t0 + 0.25), h));
        m.style.cssText = `stroke:${cols[0]};stroke-width:.5`;
        g.append(m);
      }
      if (o.eds) {
        // EDS livery: a teal panel along the long side carrying the EDS logo
        // (the sun-and-wave mark and the wordmark, drawn as vectors and skewed
        // into the face, so they stay sharp at any zoom), a teal band across
        // the end, and a roof beacon whose colour is --vb, which flashes amber
        // while a storm is on (site.css)
        const alongX = w >= d, z0 = 0.7, z1 = h - 1.15;
        const face = alongX ? (t, z) => P(x + w * t, y + d, z) : (t, z) => P(x + w, y + d * (1 - t), z);
        g.append(poly("", [face(0.05, z0), face(0.95, z0), face(0.95, z1), face(0.05, z1)], { style: F("#0d7c72") }));
        g.append(poly("", alongX ? [P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)] : [P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)], { style: F("#119284") }));
        const [ox, oy] = face(0.12, 1.2), logo = el("g", { transform: `matrix(0.894 ${alongX ? 0.447 : -0.447} 0 1 ${f(ox)} ${f(oy)})` }, g);
        const ink = "fill:none;stroke:#ffffff;stroke-width:.42;stroke-linecap:round";
        el("path", { d: "M.3 -1.5a1.05 1.05 0 0 1 2.1 0", style: ink }, logo);
        el("path", { d: "M0 -.35q.55 -.5 1.1 0t1.1 0", style: ink }, logo);
        el("text", { x: 3, y: 0, style: 'font:700 3.15px "EDS Display", "Helvetica Neue", Arial, sans-serif;letter-spacing:-.06px;fill:#ffffff' }, logo).textContent = "EDS";
        const [, by] = P(0, 0, h);
        el("rect", { x: -2, y: f(by - 2.4), width: 4, height: 2.2, rx: 0.9, style: F("var(--vb, #6fcfc1)") }, g);
        // the end the viewer sees: a windscreen when it is the front, windows in the back doors when not
        const end = alongX ? (a, b, z0, z1) => onR(x + w, y, a * d, b * d, z0, z1) : (a, b, z0, z1) => onL(x, y + d, a * w, b * w, z0, z1);
        g.append(dir === "e" || dir === "s" ? poly("", end(0.08, 0.92, h * 0.56, h * 0.88), { style: F("#0c2422") }) : shapes("", [end(0.1, 0.46, h * 0.56, h * 0.84), end(0.54, 0.9, h * 0.56, h * 0.84)], { style: F("#0c2422") }));
      }
      if (o.eds) wheelsOn(g, w >= d, x, y, w, d, [0.2, 0.8], 1.1);
      const tail = { e: [[x, y + d * 0.25], [x, y + d * 0.75]], w: [[x + w, y + d * 0.25], [x + w, y + d * 0.75]], s: [[x + w * 0.25, y], [x + w * 0.75, y]], n: [[x + w * 0.25, y + d], [x + w * 0.75, y + d]] }[dir];
      if (tail) for (const [tx, ty] of tail) { const [a, c] = P(tx, ty, h * 0.5); el("circle", { cx: f(a), cy: f(c), r: 0.9, style: F("var(--red)") }, g); }
    });
    const VAN = ["#f1fffc", "#6fcfc1", "#a9ebe1"], TRK = ["#9ca9ad", "#3b474b", "#5a6a6f"];
    // Cars (realistic cars pass, 28 November 2026), modelled the way a car is
    // drawn in a studio rather than as boxes. A body is lofted through cross
    // sections along its length: `body` rows are [t, sill, belt, width], from
    // the tail (t 0) to the nose (t 1), with heights in scene units (about 2.5
    // to the metre) and the width as a share of W. Each section is a side with
    // a crease, a rounded shoulder and a crowned top, and the narrower first
    // and last rows round off the corners. `cabin` rows are [t, roof], from
    // the foot of the rear glass to the foot of the windscreen, and the glass
    // leans in toward the roof. Every facet is shaded from its own normal, as
    // the blocks are (east faces lit, south faces in shade), plus what gloss
    // paint reflects: the sky along the shoulder and tops, the road along the
    // lower doors. Facets of one shade share a path, so a car costs no more
    // nodes than the boxes did. Proportions follow real cars, about two and a
    // half lengths to a width: a sedan 1.84 m wide and 1.45 m tall. `at(t, s,
    // z)` places a point by length, across (0 far side, 1 near side) and
    // height, so one drawing serves all four directions.
    const PAINT = "var(--car, #2f8d84)", thin = (c, w) => `fill:none;stroke:${c};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round`;
    // paint in light and shade: d toward the shadow colour, or below 0 toward the sky's reflection
    const tone = (paint, d) => { const k = Math.round(d / 6) * 6; return k > 0 ? `color-mix(in oklab, ${paint}, #0a1b24 ${Math.min(k, 80)}%)` : k < 0 ? `color-mix(in oklab, ${paint}, #eef3f5 ${-k}%)` : paint; };
    // how far a facet is in shade, from its outward normal
    const shadeOf = ([x, y, z]) => x * x * (x > 0 ? 26 : 54) + y * y * (y > 0 ? 48 : 14) + z * z * (z > 0 ? 0 : 70);
    // the outward normal of a facet (points in tiles, heights over 34), and whether it faces the viewer
    const normal = (q, inside) => {
      let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < q.length; i++) {
        const a = q[i], b = q[(i + 1) % q.length];
        nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
        cx += a[0] / q.length; cy += a[1] / q.length; cz += a[2] / q.length;
      }
      const k = ((cx - inside[0]) * nx + (cy - inside[1]) * ny + (cz - inside[2]) * nz < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1);
      return [nx * k, ny * k, nz * k];
    };
    const faces = (n) => n[0] + n[1] + 0.82 * n[2] > 1e-4;
    const BODIES = {
      // a mid-size sedan
      car: { L: 0.3, W: 0.122, axles: [0.22, 0.8], wr: 0.86, doors: [0.27, 0.45, 0.71],
        body: [[0, 0.85, 2.5, 0.86], [0.025, 0.55, 2.6, 0.97], [0.1, 0.42, 2.66, 1], [0.3, 0.4, 2.6, 1], [0.7, 0.4, 2.42, 1], [0.86, 0.45, 2.22, 1], [0.975, 0.62, 2.0, 0.96], [1, 0.78, 1.9, 0.84]],
        cabin: [[0.16], [0.3, 3.48], [0.45, 3.6], [0.56, 3.52], [0.72]], pillars: [[0.45, 0.43, 1]] },
      // a small hatch: the roof runs to a steep tailgate
      hatch: { L: 0.28, W: 0.118, axles: [0.18, 0.8], wr: 0.84, doors: [0.2, 0.45, 0.71], spoiler: true,
        body: [[0, 0.72, 2.6, 0.9], [0.025, 0.5, 2.66, 0.97], [0.1, 0.42, 2.66, 1], [0.4, 0.4, 2.55, 1], [0.7, 0.4, 2.42, 1], [0.86, 0.45, 2.2, 1], [0.975, 0.6, 1.98, 0.96], [1, 0.76, 1.88, 0.84]],
        cabin: [[0.02], [0.1, 3.42], [0.4, 3.58], [0.56, 3.5], [0.72]], pillars: [[0.45, 0.43, 1], [0.2, 0.16, 0]] },
      // a mid-size SUV: taller, higher off the road, black round the arches
      suv: { L: 0.31, W: 0.124, axles: [0.2, 0.8], wr: 0.92, doors: [0.24, 0.46, 0.71], spoiler: true, clad: 0.42, rearGlass: "#151d22",
        body: [[0, 0.82, 2.85, 0.9], [0.025, 0.62, 2.95, 0.97], [0.1, 0.56, 2.98, 1], [0.35, 0.52, 2.95, 1], [0.68, 0.52, 2.85, 1], [0.85, 0.56, 2.7, 1], [0.975, 0.76, 2.5, 0.96], [1, 0.92, 2.4, 0.86]],
        cabin: [[0.02], [0.08, 4.05], [0.4, 4.2], [0.58, 4.12], [0.72]], pillars: [[0.46, 0.44, 1], [0.24, 0.19, 0]] },
      // a dual-cab ute: a tall cab ahead of an open tray
      ute: { L: 0.32, W: 0.124, axles: [0.2, 0.8], wr: 0.98, doors: [0.44, 0.58, 0.75], clad: 0.32, tray: [0.02, 0.41],
        body: [[0, 0.98, 3.0, 0.94], [0.02, 0.82, 3.05, 0.98], [0.2, 0.72, 3.05, 1], [0.45, 0.72, 3.05, 1], [0.7, 0.72, 3.0, 1], [0.86, 0.76, 2.8, 1], [0.975, 0.92, 2.6, 0.96], [1, 1.06, 2.5, 0.86]],
        cabin: [[0.42], [0.44, 4.4], [0.6, 4.5], [0.64, 4.45], [0.76]], pillars: [[0.58, 0.56, 1]] },
      // Mercedes-Benz C300d estate (S206): 4.75 m, 1.82 m wide, 1.46 m tall,
      // the long bonnet of a cab-rearward car, a roof that falls away toward a
      // raked tailgate, and the belt rising gently to the tail
      merc: { L: 0.31, W: 0.122, axles: [0.217, 0.82], wr: 0.86, doors: [0.25, 0.47, 0.725], spoiler: true, rim: "#c3c9cd", trim: "rgba(228,234,238,.9)",
        body: [[0, 0.78, 2.62, 0.88], [0.02, 0.5, 2.68, 0.97], [0.1, 0.42, 2.68, 1], [0.3, 0.38, 2.62, 1], [0.73, 0.38, 2.44, 1], [0.87, 0.42, 2.22, 1], [0.978, 0.58, 1.96, 0.95], [1, 0.72, 1.86, 0.82]],
        cabin: [[0.015], [0.075, 3.32], [0.22, 3.5], [0.42, 3.64], [0.555, 3.56], [0.735]], pillars: [[0.47, 0.44, 1], [0.25, 0.22, 1]] },
      // BMW M3 Touring (G81): 4.80 m, 1.90 m wide, 1.44 m tall, sitting
      // lower than the Mercedes on bigger wheels, with flared arches
      m3: { L: 0.31, W: 0.128, axles: [0.22, 0.816], wr: 0.9, doors: [0.25, 0.47, 0.72], spoiler: true, rim: "#4b5156", trim: "#0b0e10", flare: 0.4, caliper: "#2f5fb8",
        body: [[0, 0.7, 2.6, 0.88], [0.02, 0.45, 2.66, 0.97], [0.1, 0.36, 2.68, 1], [0.3, 0.34, 2.6, 1], [0.73, 0.34, 2.42, 1], [0.87, 0.38, 2.2, 1], [0.98, 0.5, 1.9, 0.95], [1, 0.6, 1.78, 0.84]],
        cabin: [[0.02], [0.085, 3.3], [0.24, 3.48], [0.42, 3.6], [0.55, 3.52], [0.73]], pillars: [[0.47, 0.44, 1], [0.25, 0.22, 1]] },
      // BYD Atto 3: 4.46 m, 1.88 m wide, 1.62 m tall, a short high nose, the
      // belt kicking up toward the tail, black cladding all round the bottom
      atto: { L: 0.29, W: 0.125, axles: [0.187, 0.8], wr: 0.9, doors: [0.27, 0.48, 0.7], spoiler: true, clad: 0.5, rim: "#aeb5b9", trim: "rgba(222,229,233,.85)", rearGlass: "#151d22",
        body: [[0, 0.8, 3.0, 0.9], [0.025, 0.6, 3.05, 0.97], [0.1, 0.5, 3.06, 1], [0.25, 0.48, 3.0, 1], [0.5, 0.46, 2.82, 1], [0.7, 0.46, 2.72, 1], [0.86, 0.5, 2.55, 1], [0.975, 0.66, 2.35, 0.96], [1, 0.8, 2.25, 0.86]],
        cabin: [[0.03], [0.1, 3.82], [0.38, 4.05], [0.52, 3.98], [0.7]], pillars: [[0.48, 0.45, 1]] },
    };
    // the lights, grille and plate a car without a face of its own wears
    const plainFace = (g, { nose, quad, onEnd, endLine, wrap }) => {
      if (nose) {
        quad(0.22, 0.78, 0.02, 0.14, "#0f1214");
        onEnd([[0.3, 0.44], [0.7, 0.44], [0.74, 0.84], [0.26, 0.84]], "#13171a");
        quad(0.38, 0.62, 0.18, 0.38, "#e9ece6");
        for (const [a, b] of [[0.03, 0.26], [0.74, 0.97]]) quad(a, b, 0.62, 0.9, "#1c2328");
        wrap(0.62, 0.9, "#1c2328");
        for (const [a, b] of [[0.03, 0.26], [0.74, 0.97]]) endLine([[a + 0.02, 0.84], [b - 0.02, 0.84]], "#f1f6f7", 0.22);
      } else {
        quad(0.1, 0.9, 0.02, 0.18, "rgba(10,14,16,.45)");
        quad(0.38, 0.62, 0.3, 0.54, "#e9ece6");
        for (const [a, b] of [[0.03, 0.27], [0.73, 0.97]]) quad(a, b, 0.62, 0.88, "#86111a");
        wrap(0.62, 0.88, "#86111a");
        for (const [a, b] of [[0.03, 0.27], [0.73, 0.97]]) endLine([[a + 0.02, 0.76], [b - 0.02, 0.76]], "#e3313f", 0.2);
      }
    };
    const carSym = (id, dir, B, paint, o = {}) => sym(id, (g) => {
      const ew = dir === "e" || dir === "w", fwd = dir === "e" || dir === "s", { L, W, body, cabin, wr } = B;
      const wp = (t, s, z) => { const u = (fwd ? t : 1 - t) * L - L / 2, v = s * W - W / 2; return ew ? [u, v, z / 34] : [v, u, z / 34]; };
      const scr = (p) => P(p[0], p[1], p[2] * 34), at = (t, s, z) => scr(wp(t, s, z));
      // shapes drawn one after another in the same style share a path
      let lastNode = null, lastStyle = "";
      const draw = (d, style) => { if (lastNode && lastStyle === style && g.lastChild === lastNode) lastNode.setAttribute("d", lastNode.getAttribute("d") + d); else { lastNode = el("path", { d, style }, g); lastStyle = style; } };
      const put = (pts, fill) => draw(dOf([pts], true), `fill:${fill}`);
      const line = (pts, c, w) => draw(dOf([pts], false), thin(c, w));
      // the profile between its rows
      const along = (rows, t, i) => { let k = 0; while (k < rows.length - 2 && t > rows[k + 1][0]) k++; const a = rows[k], b = rows[k + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * u; };
      const zb = (t) => along(body, t, 1), zs = (t) => along(body, t, 2), wd = (t) => along(body, t, 3);
      const edge = (t) => 0.5 + wd(t) / 2, side = (t, z, d = 0.004) => at(t, edge(t) + d, z), kz = (t, k) => zb(t) + (zs(t) - zb(t)) * k;
      const end = fwd ? 1 : 0, nose = fwd, nearShade = ew ? 48 : 26, nearTone = tone(paint, nearShade - 8);
      // its shadow, and the darker ground right under it
      const foot = ew ? [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]] : [[-W / 2, -L / 2], [W / 2, -L / 2], [W / 2, L / 2], [-W / 2, L / 2]];
      const high = Math.max(...cabin.filter((r) => r.length > 1).map((r) => r[1]));
      g.append(poly("", castOf(foot, high), { style: F("rgba(4,12,22,.3)") }));
      put([at(-0.02, -0.06, 0), at(1.02, -0.06, 0), at(1.02, 1.1, 0), at(-0.02, 1.1, 0)], "rgba(3,8,12,.42)");
      // the running gear, in shadow under the sills and the bumper in view
      const tin = fwd ? 0.94 : 0.06;
      g.append(shapes("", [[at(tin, 0.08, 0.14), at(tin, 0.92, 0.14), at(tin, 0.92, zb(tin) + 0.1), at(tin, 0.08, zb(tin) + 0.1)], [side(0.05, 0.14, -0.04), side(0.95, 0.14, -0.04), ...body.slice(1, -1).reverse().map((r) => side(r[0], r[1] + 0.06, -0.04))]], { style: F("#0e1113") }));
      // the body: each section's far side, far shoulder, top, near shoulder, near upper and lower side
      const fills = new Map(), add = (fill, q) => { if (!fills.has(fill)) fills.set(fill, []); fills.get(fill).push(q.map(scr)); };
      const flush = () => { for (const [fill, list] of fills) g.append(shapes("", list, { style: `fill:${fill}` })); fills.clear(); };
      const facet = (q, inside, env) => { const n = normal(q, inside); if (faces(n)) add(tone(paint, shadeOf(n) + env), q); };
      const xs = ([, b, s, w]) => { const e = 0.5 + w / 2, fz = 0.5 - w / 2, i = 0.09 * w, m = b + (s - b) * 0.5; return [[fz, b], [fz, s - 0.32], [fz + i, s], [e - i, s], [e, s - 0.32], [e, m], [e, b]]; };
      const ENV = [0, -3, -5, -12, -4, 8];
      for (let i = 0; i < body.length - 1; i++) {
        const a = body[i], b = body[i + 1], A = xs(a), Z = xs(b), tm = (a[0] + b[0]) / 2, inside = wp(tm, 0.5, (zb(tm) + zs(tm)) / 2);
        for (let j = 0; j < A.length - 1; j++) facet([wp(a[0], ...A[j]), wp(b[0], ...Z[j]), wp(b[0], ...Z[j + 1]), wp(a[0], ...A[j + 1])], inside, ENV[j]);
      }
      for (const r of [body[0], body[body.length - 1]]) facet(xs(r).map(([s, z]) => wp(r[0], s, z)), wp(0.5, 0.5, (r[1] + r[2]) / 2), 4);
      flush();
      // the crease along the shoulder catching the light
      line(body.slice(1, -1).map((r) => side(r[0], r[2] - 0.32, 0.002)), "rgba(255,255,255,.2)", 0.2);
      if (B.tray) {
        // a ute's tray: the open tub behind the cab, dark inside, a rim round it
        const [t0, t1] = B.tray, z = zs(0.2);
        put([at(t0, 0.1, z), at(t1, 0.1, z), at(t1, 0.9, z), at(t0, 0.9, z)], "#22282b");
        put([at(t0, 0.1, z), at(t1, 0.1, z), at(t1, 0.18, z - 0.02), at(t0, 0.18, z - 0.02)], "#323a3e");
        line([at(t0, 0.9, z), at(t0, 0.1, z), at(t1, 0.1, z)], "rgba(0,0,0,.45)", 0.3);
      }
      // the end in view: places on it by across (0 to 1) and up it (0 at its foot to 1 at its top)
      const capT = end + (fwd ? 0.003 : -0.003), cw = wd(end), cs = (a) => 0.5 + (a - 0.5) * cw, cz = (k) => kz(end, k);
      const onEnd = (pts, fill) => put(pts.map(([a, k]) => at(capT, cs(a), cz(k))), fill);
      const quad = (a, b, k0, k1, fill) => onEnd([[a, k0], [b, k0], [b, k1], [a, k1]], fill);
      const endLine = (pts, c, w) => line(pts.map(([a, k]) => at(capT, cs(a), cz(k))), c, w);
      // and round the near corner, from the end to the row behind it
      const tc = fwd ? body[body.length - 2][0] : body[1][0];
      const wrap = (k0, k1, fill, reach = 1) => { const t1 = end + (tc - end) * reach; put([side(end, kz(end, k0), 0.003), side(t1, kz(t1, k0), 0.003), side(t1, kz(t1, k1), 0.003), side(end, kz(end, k1), 0.003)], fill); };
      // the glasshouse
      const SB = 0.1, SR = 0.2;
      const cab = cabin.map((r, i) => { const last = i === 0 || i === cabin.length - 1; return { t: r[0], base: zs(r[0]), roof: last ? zs(r[0]) : r[1], last }; });
      const Bn = (c) => wp(c.t, 1 - SB, c.base), Bf = (c) => wp(c.t, SB, c.base);
      const Rn = (c) => (c.last ? Bn(c) : wp(c.t, 1 - SR, c.roof)), Rf = (c) => (c.last ? Bf(c) : wp(c.t, SR, c.roof));
      const roofs = cab.slice(1, -1), r0 = roofs[0], r1 = roofs[roofs.length - 1];
      const roofAt = (t) => along(roofs.map((c) => [c.t, c.roof]), t, 1);
      // a point on the near side of the glasshouse, h from the belt (0) to the roof's edge (1)
      const C = (t, h) => {
        let i = 0; while (i < cab.length - 2 && t > cab[i + 1].t) i++;
        const a = cab[i], b = cab[i + 1], u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
        const mixp = (p, q, k) => p.map((v, j) => v + (q[j] - v) * k), lo = mixp(Bn(a), Bn(b), u), hi = mixp(Rn(a), Rn(b), u);
        return scr(mixp(lo, hi, h));
      };
      const k = { at, side, put, line, quad, onEnd, endLine, wrap, kz, zb, zs, wd, edge, end, nose, fwd, ew, paint, tone, nearTone, C, cab, roofAt, r0, r1, SB, SR, wr, B, wp, scr };
      // what the model wears low on its sides (cladding, skirts), behind the wheels
      if (B.clad) put([side(0.004, zb(0.004) - 0.02), ...body.slice(1, -1).map((r) => side(r[0], r[1] - 0.02)), side(0.996, zb(0.996) - 0.02), side(0.996, zb(0.996) + B.clad), ...body.slice(1, -1).reverse().map((r) => side(r[0], r[1] + B.clad)), side(0.004, zb(0.004) + B.clad)], "#191d1f");
      o.side?.(g, k);
      // the near wheels in their arches: the well, the tyre, the rim (a ring,
      // so the dark barrel shows through it), the brake caliper and the spokes
      const ring = (t0, r, n, a0 = 0, a1 = Math.PI * 2) => { const full = a1 - a0 > 6.2; return Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (full ? n : Math.max(1, n - 1)); return at(t0 + Math.cos(a) * r / 31.3 / L, edge(t0) + 0.012, wr + Math.sin(a) * r); }); };
      const ax = B.axles, rim = B.rim || "#a9b1b5";
      g.append(shapes("", ax.map((t0) => ring(t0, wr * 1.22, 12, -0.25, Math.PI + 0.25)), { style: F("#0a0d0f") }));
      g.append(strokes("", ax.map((t0) => ring(t0, wr * (B.clad ? 1.34 : 1.28), 12, -0.12, Math.PI + 0.12)), { style: thin(B.clad ? "#15191b" : tone(paint, nearShade - 16), B.flare || 0.24) }));
      g.append(shapes("", ax.map((t0) => ring(t0, wr, 18)), { style: F("#15181a") }));
      g.append(shapes("", ax.flatMap((t0) => [ring(t0, wr * 0.66, 14), ring(t0, wr * 0.52, 12)]), { style: `fill:${rim};fill-rule:evenodd` }));
      if (B.caliper) g.append(shapes("", ax.map((t0) => [...ring(t0, wr * 0.5, 5, 0.5, 1.5), ...ring(t0, wr * 0.32, 5, 0.5, 1.5).reverse()]), { style: F(B.caliper) }));
      g.append(strokes("", ax.flatMap((t0) => Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 0.4 + 0.3; return [ring(t0, wr * 0.12, 1, a, a)[0], ring(t0, wr * 0.6, 1, a, a)[0]]; })), { style: thin(rim, 0.16) }));
      // door shuts and handles
      const doors = B.doors || [];
      g.append(strokes("", [...doors.map((t) => [side(t, zb(t) + 0.22), side(t, zs(t) - 0.06)]), ...doors.slice(0, -1).map((t) => [side(t + 0.016, zs(t) - 0.5), side(t + 0.048, zs(t) - 0.5)])], { style: thin("rgba(0,0,0,.38)", 0.17) }));
      // the bumper, lights, grille and plate on the end in view
      (o.face || plainFace)(g, k);
      // the glasshouse: rear glass, roof, windscreen, the side glass
      const glass = { rear: B.rearGlass || "#2a3b45", screen: "#3f5764", side: "#17222a" };
      for (let i = 0; i < cab.length - 1; i++) {
        const a = cab[i], b = cab[i + 1], tm = (a.t + b.t) / 2, inside = wp(tm, 0.5, (zs(tm) + Math.max(a.roof, b.roof)) / 2 - 0.15);
        const top = [Rn(a), Rn(b), Rf(b), Rf(a)], n = normal(top, inside);
        if (faces(n)) add(i === 0 ? glass.rear : i === cab.length - 2 ? glass.screen : tone(paint, shadeOf(n) - 6), top);
        const nearQ = [Bn(a), Bn(b), Rn(b), Rn(a)];
        if (faces(normal(nearQ, inside))) add(glass.side, nearQ);
      }
      flush();
      // a reflection across the side glass, then the pillars and the frames
      const tmid = (cab[0].t + cab[cab.length - 1].t) / 2;
      put([C(tmid - 0.07, 0.04), C(tmid + 0.03, 0.04), C(tmid + 0.1, 0.92), C(tmid, 0.92)], "rgba(176,204,218,.14)");
      const pt = tone(paint, nearShade - 20), last = cab.length - 1;
      g.append(strokes("", [[scr(Bn(cab[last])), scr(Rn(cab[last - 1]))], [scr(Bn(cab[0])), scr(Rn(cab[1]))]], { style: thin(pt, 0.42) }));
      for (const [tb, tt, black] of B.pillars || []) line([C(tb, 0), C(tt, 1)], black ? "#0c1013" : pt, 0.45);
      line(roofs.map((c) => scr(Rn(c))), tone(paint, nearShade - 28), 0.3);
      const trim = B.trim || "rgba(8,12,14,.65)";
      line(cab.map((c) => C(c.t, 0.03)), trim, 0.15);
      line(roofs.map((c) => C(c.t, 0.88)), trim, 0.15);
      // the windscreen's sheen
      if (nose) line([at(cab[last].t - 0.02, 0.3, cab[last].base + 0.3), at(r1.t + 0.01, 0.45, r1.roof - 0.25)], "rgba(190,215,225,.4)", 0.28);
      // the lip of a spoiler over the tailgate, and the aerial
      if (B.spoiler) put([wp(r0.t, SR, r0.roof), wp(r0.t, 1 - SR, r0.roof), wp(r0.t - 0.022, 1 - SR - 0.02, r0.roof - 0.08), wp(r0.t - 0.022, SR + 0.02, r0.roof - 0.08)].map(scr), tone(paint, 4));
      put([at(r0.t + 0.03, 0.5, r0.roof), at(r0.t + 0.085, 0.5, r0.roof), at(r0.t + 0.035, 0.5, r0.roof + 0.42)], "#15191b");
      // the door mirror, standing off the door at the foot of the windscreen
      const tm0 = cab[last].t - 0.045, tm1 = tm0 + 0.03, mz0 = zs(tm1) + 0.06, mz1 = mz0 + 0.38, mo = edge(tm1) + 0.1, mc = B.mirror || paint;
      const te = fwd ? tm1 : tm0;
      put([at(te, edge(te), mz0), at(te, mo, mz0 + 0.04), at(te, mo, mz1), at(te, edge(te), mz1)], tone(mc, ew ? 26 : 48));
      put([at(tm0, mo, mz0 + 0.04), at(tm1, mo, mz0 + 0.04), at(tm1, mo, mz1), at(tm0, mo, mz1)], tone(mc, nearShade));
      o.after?.(g, k);
    });
    for (const dir of ["e", "w", "n", "s"]) for (const k of ["car", "hatch", "suv", "ute"]) carSym(`${k}-${dir}`, dir, BODIES[k], PAINT);
    // roof rails along the roof's two edges
    const rails = (g, { at, r0, r1, roofAt, SR }, c) => g.append(strokes("", [SR + 0.05, 0.95 - SR].map((s) => [r0.t + 0.03, r0.t + 0.05, (r0.t + r1.t) / 2, r1.t - 0.07, r1.t - 0.05].map((t, i, a) => at(t, s, roofAt(t) + (i === 0 || i === a.length - 1 ? 0 : 0.14)))), { style: thin(c, 0.2) }));
    // A Mercedes-Benz C300d estate in Obsidian Black: the AMG Line face (the
    // wide grille with the star at its centre and a chrome blade across it,
    // slim swept headlights, intakes low at the corners, a chrome strip under
    // the plate), chrome round all the side glass, silver roof rails, two
    // power domes along the bonnet, and at the tail the lamps reaching into
    // the tailgate, a chrome strip over the plate and the bumper's chrome
    // exhaust trims.
    for (const dir of ["e", "w", "n", "s"]) carSym(`merc-${dir}`, dir, BODIES.merc, "#25282c", {
      face: (g, { nose, quad, onEnd, endLine, wrap }) => {
        if (nose) {
          quad(0.2, 0.8, 0.03, 0.15, "#0d1012");
          for (const [a, b] of [[0.04, 0.21], [0.79, 0.96]]) quad(a, b, 0.05, 0.32, "#0d1012");
          endLine([[0.22, 0.17], [0.78, 0.17]], "rgba(214,221,224,.85)", 0.16);
          quad(0.37, 0.63, 0.19, 0.37, "#e9ece6");
          onEnd([[0.29, 0.4], [0.71, 0.4], [0.73, 0.97], [0.27, 0.97]], "#0f1215");
          endLine([[0.29, 0.68], [0.71, 0.68]], "rgba(214,221,224,.85)", 0.2);
          const heads = [[0.03, 0.27], [0.97, 0.73]];
          for (const [a, b] of heads) onEnd([[a, 0.7], [b, 0.78], [b, 0.9], [a, 0.92]], "#1b2227");
          wrap(0.7, 0.92, "#1b2227");
          for (const [a, b] of heads) endLine([[a + (b - a) * 0.08, 0.89], [b, 0.87]], "#f4f8f9", 0.2);
        } else {
          quad(0.2, 0.8, 0.02, 0.16, "#0d1012");
          for (const [a, b] of [[0.08, 0.21], [0.79, 0.92]]) quad(a, b, 0.05, 0.15, "#c9d0d3");
          quad(0.37, 0.63, 0.3, 0.5, "#e9ece6");
          endLine([[0.3, 0.56], [0.7, 0.56]], "rgba(214,221,224,.85)", 0.2);
          const tails = [[0.02, 0.33], [0.98, 0.67]];
          for (const [a, b] of tails) onEnd([[a, 0.64], [b, 0.67], [b, 0.84], [a, 0.88]], "#7e0f16");
          wrap(0.64, 0.88, "#7e0f16");
          for (const [a, b] of tails) endLine([[a, 0.77], [b, 0.77]], "#e3283a", 0.16);
        }
      },
      after: (g, k) => {
        const { at, zs, nose, end } = k;
        // the star: on the grille, or on the tailgate over the plate
        const [sx, sy] = at(end + (nose ? 0.004 : -0.004), 0.5, nose ? k.kz(end, 0.68) : k.kz(end, 0.64));
        el("circle", { cx: f(sx), cy: f(sy), r: nose ? 0.26 : 0.18, style: "fill:#dfe5e8;stroke:#7d868b;stroke-width:.05" }, g);
        // the power domes along the bonnet
        g.append(strokes("", [0.36, 0.64].map((s) => [at(0.76, s, zs(0.76) + 0.04), at(0.95, s, zs(0.95) + 0.04)]), { style: thin("rgba(255,255,255,.07)", 0.18) }));
        rails(g, k, "#aeb5b9");
      },
    });
    // A BMW M3 Touring in Yas Marina Blue: the tall kidney grille between the
    // big corner intakes, slim headlights with their L of light, the roundel on
    // the bonnet; dark wheels with blue calipers, the flared arches, black
    // Shadowline trim, roof rails and side skirts, the gill behind the front
    // wheel; at the tail the L-shaped lamps and a black diffuser with four
    // exhausts.
    for (const dir of ["e", "w", "n", "s"]) carSym(`m3-${dir}`, dir, BODIES.m3, "#2d72b9", {
      side: (g, { side, zb }) => g.append(poly("", [side(0.27, zb(0.27) - 0.02), side(0.72, zb(0.72) - 0.02), side(0.72, zb(0.72) + 0.3), side(0.27, zb(0.27) + 0.3)], { style: F("#111416") })),
      face: (g, { nose, quad, onEnd, endLine, wrap }) => {
        if (nose) {
          for (const [a, b] of [[0.02, 0.27], [0.98, 0.73]]) onEnd([[a, 0.05], [b, 0.05], [b, 0.5], [a, 0.44]], "#0a0c0e");
          quad(0.3, 0.7, 0.02, 0.1, "#0a0c0e");
          for (const [a, b] of [[0.315, 0.49], [0.51, 0.685]]) onEnd([[a, 0.1], [b, 0.1], [b, 0.98], [a + (a < 0.5 ? 0.015 : 0), 0.98]], "#0a0c0e");
          endLine([[0.32, 0.6], [0.68, 0.6]], "rgba(110,120,128,.6)", 0.1); endLine([[0.32, 0.8], [0.68, 0.8]], "rgba(110,120,128,.6)", 0.1);
          quad(0.38, 0.62, 0.2, 0.38, "#e9ece6");
          const heads = [[0.03, 0.28], [0.97, 0.72]];
          for (const [a, b] of heads) onEnd([[a, 0.66], [b, 0.72], [b, 0.9], [a, 0.9]], "#182027");
          wrap(0.66, 0.9, "#182027");
          for (const [a, b] of heads) endLine([[a + (b - a) * 0.1, 0.86], [b - (b - a) * 0.1, 0.86], [b - (b - a) * 0.1, 0.75]], "#f4f8f9", 0.18);
        } else {
          quad(0.1, 0.9, 0, 0.22, "#0a0c0e");
          quad(0.37, 0.63, 0.32, 0.54, "#e9ece6");
          const tails = [[0.02, 0.31], [0.98, 0.69]];
          for (const [a, b] of tails) onEnd([[a, 0.6], [b, 0.65], [b, 0.86], [a, 0.88]], "#740c13");
          wrap(0.6, 0.88, "#740c13");
          for (const [a, b] of tails) endLine([[b - (b - a) * 0.08, 0.81], [a + (a < 0.5 ? 0.04 : -0.04), 0.81], [a + (a < 0.5 ? 0.04 : -0.04), 0.66]], "#e3283a", 0.17);
        }
      },
      after: (g, k) => {
        const { at, side, zs, nose, end, kz } = k;
        // four exhausts in the diffuser, two each side
        if (!nose) for (const a of [0.13, 0.22, 0.78, 0.87]) { const [cx, cy] = at(end - 0.004, 0.5 + (a - 0.5) * k.wd(end), kz(end, 0.11)); el("circle", { cx: f(cx), cy: f(cy), r: 0.2, style: "fill:#07090a;stroke:#c3c9cc;stroke-width:.09" }, g); }
        // the roundel: on the bonnet's nose, or on the tailgate
        const [rx, ry] = nose ? at(0.985, 0.5, zs(0.985) + 0.03) : at(end - 0.004, 0.5, kz(end, 0.63));
        el("circle", { cx: f(rx), cy: f(ry), r: 0.17, style: "fill:#eef2f4;stroke:#16191b;stroke-width:.06" }, g);
        // the gill behind the front wheel
        g.append(poly("", [side(0.69, 1.45), side(0.665, 1.45), side(0.675, 1.85), side(0.7, 1.85)], { style: F("#0b0d0f") }));
        rails(g, k, "#111416");
      },
    });
    // A BYD Atto 3 in Boulder Grey: the closed nose with slim headlights
    // joined by a silver bar across it over a low black intake and silver
    // skid plate; black cladding round the sills and arches, the chrome belt
    // that kicks up into the silver blade on the rear pillar (ribbed, as it
    // is), a quarter window behind it, silver roof rails, the panoramic glass
    // roof; at the tail a light bar right across the tailgate.
    for (const dir of ["e", "w", "n", "s"]) carSym(`atto-${dir}`, dir, BODIES.atto, "#63686c", {
      face: (g, { nose, quad, onEnd, endLine, wrap }) => {
        if (nose) {
          onEnd([[0.18, 0.03], [0.82, 0.03], [0.74, 0.32], [0.26, 0.32]], "#121618");
          endLine([[0.26, 0.07], [0.74, 0.07]], "#c9cfd2", 0.24);
          quad(0.38, 0.62, 0.36, 0.56, "#e9ece6");
          const heads = [[0.03, 0.3], [0.97, 0.7]];
          for (const [a, b] of heads) onEnd([[a, 0.68], [b, 0.74], [b, 0.86], [a, 0.92]], "#1a2126");
          wrap(0.68, 0.92, "#1a2126");
          onEnd([[0.3, 0.75], [0.7, 0.75], [0.7, 0.83], [0.3, 0.83]], "#c9cfd2");
          for (const [a, b] of heads) endLine([[a + (b - a) * 0.08, 0.88], [b, 0.84]], "#f4f8f9", 0.18);
        } else {
          quad(0.04, 0.96, 0, 0.26, "#15191b");
          quad(0.3, 0.7, 0.04, 0.12, "#bfc5c8");
          quad(0.37, 0.63, 0.34, 0.56, "#e9ece6");
          onEnd([[0.2, 0.73], [0.8, 0.73], [0.8, 0.79], [0.2, 0.79]], "#9b1420");
          for (const [a, b] of [[0.03, 0.22], [0.97, 0.78]]) onEnd([[a, 0.63], [b, 0.69], [b, 0.84], [a, 0.9]], "#82101a");
          endLine([[0.05, 0.76], [0.95, 0.76]], "#e3283a", 0.14);
          wrap(0.63, 0.9, "#82101a");
        }
      },
      after: (g, k) => {
        const { at, C, put, line, roofAt, r0, r1 } = k;
        // the quarter window behind the blade, and the blade itself with its ribs
        put([C(0.13, 0.08), C(0.205, 0.08), C(0.19, 0.86), C(0.12, 0.86)], "#0f171c");
        put([C(0.195, 0.0), C(0.285, 0.0), C(0.25, 1), C(0.218, 1)], "#c4cacd");
        g.append(strokes("", [0.33, 0.66].map((q) => [C(0.195 + 0.09 * q, 0.06), C(0.218 + 0.032 * q, 0.94)]), { style: thin("rgba(84,92,98,.45)", 0.1) }));
        // the chrome along the foot of the side glass, up to the blade
        line([C(0.69, 0.03), C(0.285, 0.03)], "rgba(222,229,233,.85)", 0.16);
        // the panoramic roof: tinted glass with the sky across it
        const pr = [r0.t + 0.06, (r0.t + r1.t) / 2, r1.t - 0.05];
        put([...pr.map((t) => at(t, 0.33, roofAt(t) + 0.02)), ...[...pr].reverse().map((t) => at(t, 0.67, roofAt(t) + 0.02))], "#24323a");
        line([at(pr[0] + 0.03, 0.4, roofAt(pr[0]) + 0.03), at(pr[2] - 0.06, 0.6, roofAt(pr[2]) + 0.03)], "rgba(190,215,225,.25)", 0.25);
        rails(g, k, "#aeb5b9");
      },
    });
    // the EDS vans, a little larger than the cars to carry the logo
    vehicle("van-e", 0.4, 0.19, 5.6, VAN, "e", { eds: true }); vehicle("van-w", 0.4, 0.19, 5.6, VAN, "w", { eds: true }); vehicle("van-s", 0.19, 0.4, 5.6, VAN, "s", { eds: true }); vehicle("van-n", 0.19, 0.4, 5.6, VAN, "n", { eds: true });
    vehicle("van-x", 0.4, 0.19, 5.6, VAN, "", { eds: true }); vehicle("van-y", 0.19, 0.4, 5.6, VAN, "", { eds: true });
    // light rail: a two-car tram with a dark window band and a pantograph,
    // narrow enough to pass the other tram and the cars in the lanes beside it
    for (const dir of ["e", "w"]) sym(`tram-${dir}`, (g) => {
      g.append(poly("", castOf([[-0.55, -0.065], [0.55, -0.065], [0.55, 0.065], [-0.55, 0.065]], 8), { style: F("rgba(3,12,18,.3)") }));
      const b = box(-0.55, -0.065, 1.1, 0.13, 8);
      b.nodes[0].style.fill = "#c9dbd7"; b.nodes[1].style.fill = "#dfeae8"; b.nodes[2].style.fill = "#eef6f4";
      g.append(...b.nodes, poly("", [P(-0.55, 0.065, 4.2), P(0.55, 0.065, 4.2), P(0.55, 0.065, 6.6), P(-0.55, 0.065, 6.6)], { style: F("#123b37") }), seg("", P(0, 0.065, 0.6), P(0, 0.065, 7.6), { style: "stroke:#8aa7a2;stroke-width:1" }));
      g.append(pl("", [P(-0.08, 0, 8), P(0.02, 0, 12.5), P(0.12, 0, 8)], { style: "fill:none;stroke:#5c6264;stroke-width:.6" }));
      // pillars between the panes, two doors on each car, glass across the end
      g.append(strokes("", [-0.44, -0.33, -0.22, -0.11, 0.11, 0.22, 0.33, 0.44].map((k) => [P(k, 0.065, 4.2), P(k, 0.065, 6.6)]), { style: "fill:none;stroke:#c9dbd7;stroke-width:.5" }));
      g.append(strokes("", [-0.36, -0.2, 0.2, 0.36].map((k) => [P(k - 0.04, 0.065, 0.6), P(k - 0.04, 0.065, 6.6), P(k + 0.04, 0.065, 6.6), P(k + 0.04, 0.065, 0.6)]), { style: "fill:none;stroke:#8aa7a2;stroke-width:.5" }));
      g.append(poly("", onR(0.55, -0.065, 0.015, 0.115, 4.2, 7), { style: F("#123b37") }));
      const [lx, ly] = P(dir === "e" ? 0.55 : -0.55, 0, 3); el("circle", { cx: f(lx), cy: f(ly), r: 1.1, style: F("#fff7d6") }, g);
    });
    // trucks: a box body and, ahead of it, a lower cab with a windscreen
    const truck = (id, along, len, wid, h) => sym(id, (g) => {
      const x = along ? -len / 2 : -wid / 2, y = along ? -wid / 2 : -len / 2, cab = 0.13, gap = 0.015;
      const paint = (b, cols) => { b.nodes.forEach((n, i) => (n.style.fill = cols[i])); g.append(...b.nodes); return b; };
      g.append(poly("", castOf(along ? [[x, y], [x + len, y], [x + len, y + wid], [x, y + wid]] : [[x, y], [x + wid, y], [x + wid, y + len], [x, y + len]], h), { style: F("rgba(3,12,18,.3)") }));
      if (along) {
        // heading +x: the body behind, the cab nearer the viewer
        paint(box(x, y, len - cab - gap, wid, h), [TRK[1], TRK[2], TRK[0]]);
        paint(box(x + len - cab, y, cab, wid, h * 0.72), [TRK[1], TRK[2], "#c6d1d4"]);
        g.append(poly("", onR(x + len, y, 0.02, wid - 0.02, h * 0.42, h * 0.68), { style: F("#0c2422") }), poly("", onL(x + len - cab, y + wid, 0.02, cab - 0.03, h * 0.42, h * 0.68), { style: F("#0c2422") }));
      } else {
        // heading -y: the beam, then the cab, which is farther away
        g.append(poly("beam", [P(x, y, 2), P(x + wid, y, 2), P(x + wid + 0.1, y - 0.42, 0), P(x - 0.1, y - 0.42, 0)], { style: F("url(#beam)") }));
        paint(box(x, y, wid, cab, h * 0.72), [TRK[1], TRK[2], "#c6d1d4"]);
        paint(box(x, y + cab + gap, wid, len - cab - gap, h), [TRK[1], TRK[2], TRK[0]]);
        g.append(poly("", onR(x + wid, y, 0.02, cab - 0.03, h * 0.42, h * 0.68), { style: F("#0c2422") }));
      }
      wheelsOn(g, along, x, y, along ? len : wid, along ? wid : len, along ? [0.15, 0.62, 0.8] : [0.15, 0.62, 0.8].map((t) => 1 - t), 1.3);
      // ribs down the body's long side
      const n = 5, side = along ? (t) => onL(x + (len - cab) * t, y + wid, 0, 0.012, 1, h - 0.6) : (t) => onR(x + wid, y + cab + (len - cab) * t, 0, 0.012, 1, h - 0.6);
      g.append(shapes("", Array.from({ length: n - 1 }, (_, i) => side((i + 1) / n)), { style: F("rgba(0,0,0,.18)") }));
      if (!along) for (const t of [0.25, 0.75]) { const [tx, ty] = P(x + wid * t, y + len, h * 0.25); el("circle", { cx: f(tx), cy: f(ty), r: 0.9, style: F("var(--red)") }, g); }
    });
    truck("truck-n", false, 0.5, 0.2, 8); truck("truck-x", true, 0.5, 0.2, 7);
    // A low white roadster, unbadged, for the occasional stunt (city.js),
    // drawn in full rather than as a box: a wedge body lower at the nose, a
    // glasshouse with a raked windscreen, four wheels with rims and hubs, a
    // shoulder line and door seam, a full-width light bar across the nose
    // and a red one across the tail. `at(t, s, z)` places a point by length
    // (0 tail to 1 nose), across (0 far side to 1 near side) and height, so
    // one drawing serves all four directions.
    const roadster = (dir) => sym(`roadster-${dir}`, (g) => {
      const ew = dir === "e" || dir === "w", fwd = dir === "e" || dir === "s", L = 0.44, W = 0.19;
      const at = (t, s, z) => { const u = (fwd ? t : 1 - t) * L - L / 2, v = s * W - W / 2; return ew ? P(u, v, z) : P(v, u, z); };
      const h = (t) => 3.4 - 1.7 * t, end = fwd ? 1 : 0, put = (pts, fill, extra = "") => g.append(poly("", pts, { style: `fill:${fill};${extra}` }));
      const line = (a, b, stroke, w = 0.7) => g.append(seg("", a, b, { style: `stroke:${stroke};stroke-width:${w};stroke-linecap:round` }));
      // the beam on the road ahead
      put([at(1, -0.1, 0), at(1.9, -0.25, 0), at(1.9, 1.25, 0), at(1, 1.1, 0)], fwd === ew ? "url(#beam)" : "url(#beam-r)", "opacity:.8");
      // the body: the visible end, the near side, the wedge top
      put([at(end, 0, 0), at(end, 1, 0), at(end, 1, h(end)), at(end, 0, h(end))], "#dfe9e7");
      put([at(0, 1, 0), at(1, 1, 0), at(1, 1, h(1)), at(0, 1, h(0))], "#c3d0ce");
      put([at(0.03, 1, 0), at(0.97, 1, 0), at(0.97, 1, 0.8), at(0.03, 1, 0.8)], "#33403f");
      put([at(0, 0, h(0)), at(1, 0, h(1)), at(1, 1, h(1)), at(0, 1, h(0))], "#f7fbfa");
      line(at(0.05, 1, h(0.05) - 0.7), at(0.95, 1, h(0.95) - 0.45), "#eef5f4", 0.5);
      line(at(0.5, 1, 0.9), at(0.5, 1, h(0.5) - 0.5), "rgba(40,60,58,.45)", 0.4);
      // the glasshouse: roof and raked windscreen (whichever faces away goes first), then the side glass
      const roofT = 2.3, r0 = 0.3, r1 = 0.55, w1 = 0.74, glass = "#0f1f1e";
      const roof = () => put([at(r0, 0.17, h(r0) + roofT), at(r1, 0.17, h(r1) + roofT), at(r1, 0.83, h(r1) + roofT), at(r0, 0.83, h(r0) + roofT)], "#1b2e2c");
      const screen = () => { put([at(r1, 0.17, h(r1) + roofT), at(w1, 0.12, h(w1)), at(w1, 0.88, h(w1)), at(r1, 0.83, h(r1) + roofT)], glass); line(at(r1 + 0.04, 0.3, h(r1) + roofT - 0.4), at(w1 - 0.05, 0.42, h(w1) + 0.3), "rgba(160,205,198,.7)", 0.45); };
      fwd ? (roof(), screen()) : (screen(), roof());
      put([at(r0 - 0.05, 0.83, h(r0 - 0.05)), at(w1, 0.88, h(w1)), at(r1, 0.83, h(r1) + roofT), at(r0, 0.83, h(r0) + roofT)], glass);
      line(at(r0 + 0.02, 0.84, h(r0) + roofT - 0.5), at(r1 - 0.02, 0.84, h(r1) + roofT - 0.5), "rgba(160,205,198,.55)", 0.4);
      // the wheels on the near side: tyre, rim, hub
      const ring = (t0, z0, r, n = 18) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return at(t0 + Math.cos(a) * r / 31.3 / L, 1.02, z0 + Math.sin(a) * r); });
      for (const t0 of [0.2, 0.8]) { put(ring(t0, 1.9, 1.9), "#0a1211"); put(ring(t0, 1.9, 1.15), "#a9b8b6"); put(ring(t0, 1.9, 0.45), "#2a3635"); }
      // the light bars: white across the nose, red across the tail, wrapping round the near side
      // the nose's bar sits in a dark band so it reads as light against the white body
      if (fwd) put([at(1, 0.05, 0.55), at(1, 0.95, 0.55), at(1, 0.95, 1.7), at(1, 0.05, 1.7)], "#14201f");
      line(at(end, 0.08, fwd ? 1.12 : 2.7), at(end, 0.92, fwd ? 1.12 : 2.7), fwd ? "#f2fffc" : "#ff3b4a", fwd ? 0.7 : 0.9);
      line(at(0.94, 1, 1.15), at(1, 1, 1.15), "#ffffff", 0.9);
      line(at(0, 1, 2.7), at(0.06, 1, 2.7), "#ff3b4a", 0.9);
    });
    for (const dir of ["e", "w", "n", "s"]) roadster(dir);
    // Kids on electric trail bikes (November 2026), drawn after the light
    // ones kids ride, unbadged: a slim black frame with the battery in it, a
    // long flat seat, gold forks, knobby wheels, and the plastics (the front
    // guard, the number board, the side panel and the tail) in the bike's own
    // colour, --bike. The bike and its rider are separate symbols, so a rider
    // can get off and the bike can go on a trailer. `at(u, v, z)` places a
    // point by length (units of screen length, + toward the nose), across (+
    // toward the viewer) and height, so one drawing serves all four directions.
    const along = (dir) => {
      const ew = dir === "e" || dir === "w", fwd = dir === "e" || dir === "s";
      return (u, v, z) => { const a = (fwd ? u : -u) / 31.3, b = v / 31.3; return ew ? P(a, b, z) : P(b, a, z); };
    };
    const stroke = (c, w, extra = "") => `fill:none;stroke:${c};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round;${extra}`;
    for (const dir of ["e", "w", "n", "s"]) sym(`bike-${dir}`, (g) => {
      const at = along(dir), ew = dir === "e" || dir === "w", fwd = dir === "e" || dir === "s";
      const foot = ew ? [[-0.12, -0.025], [0.12, -0.025], [0.12, 0.025], [-0.12, 0.025]] : [[-0.025, -0.12], [0.025, -0.12], [0.025, 0.12], [-0.025, 0.12]];
      g.append(poly("", castOf(foot, 7), { style: F("rgba(3,12,18,.3)") }));
      g.append(poly("beam", [at(3.6, -0.5, 2.2), at(3.6, 0.5, 2.2), at(13, 3, 0), at(13, -3, 0)], { style: F(dir === "e" || dir === "n" ? "url(#beam)" : "url(#beam-r)") }));
      // one path for each colour, so a bike costs few nodes for its detail
      const ring = (u0, z0, r, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return at(u0 + Math.cos(a) * r, 0, z0 + Math.sin(a) * r); });
      g.append(shapes("", [ring(-2.45, 1.25, 1.25), ring(2.45, 1.25, 1.25)], { style: F("#14181a") }), shapes("", [ring(-2.45, 1.25, 0.55, 8), ring(2.45, 1.25, 0.55, 8)], { style: F("#59646b") }));
      g.append(strokes("", [[at(-2.45, 0, 1.25), at(-0.3, 0, 1.9)], [at(1.45, -1.5, 5.3), at(1.45, 1.5, 5.3)]], { style: stroke("#1a1f22", 0.6) }));
      g.append(shapes("", [[at(1.45, 0, 4.3), at(1.1, 0, 2.0), at(0.3, 0, 1.3), at(-0.9, 0, 1.5), at(-1.1, 0, 3.3), at(0.4, 0, 3.5)], [at(-2.55, 0, 4.3), at(0.4, 0, 4.15), at(0.35, 0, 3.4), at(-2.45, 0, 3.55)]], { style: F("#1c2226") }));
      g.append(strokes("", [[at(-0.7, 0, 3.2), at(-1.6, 0, 1.6)], [at(2.45, 0, 1.25), at(1.6, 0, 4.6)]], { style: stroke("#d4a537", 0.55) }));
      g.append(shapes("", [
        [at(-1.0, 0, 3.4), at(0.5, 0, 3.55), at(0.25, 0, 2.5), at(-0.95, 0, 2.4)],
        [at(-1.0, 0, 3.3), at(-2.5, 0, 3.5), at(-3.7, 0, 3.95), at(-3.75, 0, 3.6), at(-1.0, 0, 2.9)],
        [at(1.5, 0, 2.75), at(2.6, 0, 2.95), at(3.7, 0, 2.55), at(3.6, 0, 2.35), at(2.55, 0, 2.7), at(1.55, 0, 2.5)],
        [at(1.75, 0, 3.7), at(2.15, 0, 3.85), at(2.0, 0, 4.9), at(1.6, 0, 4.7)],
      ], { style: F("var(--bike, #e8ecec)") }));
      const [lx, ly] = fwd ? at(2.1, 0, 4.25) : at(-3.65, 0, 3.95);
      el("circle", { cx: f(lx), cy: f(ly), r: fwd ? 0.45 : 0.5, style: F(fwd ? "#fff6d0" : "var(--red)") }, g);
    });
    // the rider: a kid in a hoodie (--shirt) and trackies (--legs), with a
    // helmet (--helmet, its visor --visor) or without one (--hair)
    const headOf = (g, cx, cy, r, visor) => {
      el("circle", { cx: f(cx), cy: f(cy), r, style: F("var(--helmet, var(--skin, #ffe3b3))") }, g);
      el("path", { d: `M${f(cx - r)} ${f(cy - 0.1)}a${r} ${r} 0 0 1 ${f(2 * r)} 0z`, style: F("var(--hair, transparent)") }, g);
      if (visor) el("ellipse", { cx: f(cx + visor[0]), cy: f(cy + visor[1]), rx: 0.75, ry: 0.5, style: F("var(--visor, transparent)") }, g);
    };
    for (const dir of ["e", "w", "n", "s"]) sym(`rider-${dir}`, (g) => {
      const at = along(dir), fwd = dir === "e" || dir === "s";
      const leg = (v) => [at(-0.6, v, 3.9), at(0.9, v * 1.1, 3.5), at(0.3, v * 1.1, 1.7)], arm = (v) => [at(0.2, v, 6.2), at(1.45, v * 1.55, 5.3)];
      g.append(strokes("", [leg(-0.7), leg(0.7)], { style: stroke("var(--legs, #2b3a4a)", 1) }), strokes("", [arm(-0.9), arm(0.9)], { style: stroke("var(--shirt, #f2c14e)", 0.8) }), seg("", at(-0.7, 0, 4.3), at(0.15, 0, 6.3), { style: stroke("var(--shirt, #f2c14e)", 2.3) }));
      const [hx, hy] = at(0.45, 0, 7.9), [nx, ny] = at(1.25, 0, 7.8);
      headOf(g, hx, hy, 1.05, fwd ? [nx - hx, ny - hy] : null);
    });
    // a kid standing, and the same kid with their hands cuffed behind them
    for (const cuffed of [false, true]) sym(cuffed ? "kid-cuffed" : "kid", (g) => {
      el("ellipse", { cx: 0.7, cy: 0.2, rx: 1.9, ry: 0.7, style: SHADE }, g);
      g.append(shapes("", [[[-1.05, 0], [-0.2, 0], [-0.2, -2.5], [-1.05, -2.5]], [[0.2, 0], [1.05, 0], [1.05, -2.5], [0.2, -2.5]]], { style: F("var(--legs, #2b3a4a)") }));
      el("rect", { x: -1.25, y: -5.6, width: 2.5, height: 3.4, rx: 1, style: F("var(--shirt, #f2c14e)") }, g);
      if (cuffed) el("rect", { x: -1.45, y: -3.2, width: 2.9, height: 0.6, rx: 0.3, style: F("#dfe7ea") }, g);
      headOf(g, 0, -6.6, 1.0);
    });
    // a police officer: navy trousers, a pale blue shirt with a dark duty belt, a navy cap with its white band
    sym("officer", small((g) => figure(g, { legs: "#1c2b4a", top: "#9cc3ea", belt: "#16191c", hat: (h) => {
      el("path", { d: "M-.85 -6.75h1.7v-.45a.85 .55 0 0 0 -1.7 0zM.7 -6.8h.75v.3h-.75z", style: F("#1c2b4a") }, h);
      el("rect", { x: -0.85, y: -7.0, width: 1.7, height: 0.22, style: F("#e9eef2") }, h);
    } })));
    // The police: a white sedan with a blue and white chequered band along
    // its side and a light bar across the roof, whose two halves flash red
    // and blue while the car is .lit (site.css runs --lbr and --lbb, and the
    // glow round them, --lgr and --lgb). One symbol for each direction, so
    // it can chase the kids round corners.
    const paintOn = (g, b, cols) => { b.nodes.forEach((n, i) => { if (cols[i]) n.style.fill = cols[i]; }); g.append(...b.nodes); };
    for (const dir of ["e", "w", "n", "s"]) carSym(`police-${dir}`, dir, BODIES.car, "#f4f7f6", { side: (g, { side }) => {
      // the chequers: two rows along the near side, behind the wheels
      const n = 10, cells = [], z0 = 0.95, h = 0.6;
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) if ((i + r) % 2 === 0) { const a = 0.05 + 0.9 * i / n, b = 0.05 + 0.9 * (i + 1) / n; cells.push([side(a, z0 + r * h, 0.006), side(b, z0 + r * h, 0.006), side(b, z0 + (r + 1) * h, 0.006), side(a, z0 + (r + 1) * h, 0.006)]); }
      g.append(shapes("", cells, { style: F("#1d4fa8") }));
    }, after: (g, { at, roofAt, r0, r1, SR }) => {
      // the light bar across the roof: its glow, then the red half and the blue half
      const m = (r0.t + r1.t) / 2, z = roofAt(m), bar = (s0, s1, cols) => {
        g.append(poly("", [at(m - 0.05, s1, z), at(m + 0.05, s1, z), at(m + 0.05, s1, z + 0.6), at(m - 0.05, s1, z + 0.6)], { style: F(cols[0]) }));
        g.append(poly("", [at(m - 0.05, s0, z + 0.6), at(m + 0.05, s0, z + 0.6), at(m + 0.05, s1, z + 0.6), at(m - 0.05, s1, z + 0.6)], { style: F(cols[1]) }));
      };
      for (const [s0, glow] of [[SR, "--lgr"], [0.5, "--lgb"]]) {
        const [gx, gy] = at(m, s0 + 0.15, z + 0.4);
        for (const [r, o] of [[4.6, 0.45], [2.6, 1]]) el("circle", { cx: f(gx), cy: f(gy), r, style: `${F(`var(${glow}, transparent)`)};fill-opacity:${o}` }, g);
      }
      bar(SR, 0.5, ["color-mix(in oklab, var(--lbr, #5a1f24), #000 25%)", "var(--lbr, #5a1f24)"]);
      bar(0.5, 1 - SR, ["color-mix(in oklab, var(--lbb, #1f2c5a), #000 25%)", "var(--lbb, #1f2c5a)"]);
    } });
    // The police helicopter, seen side on with its nose to the right
    // (city-traffic.js flips it to fly left, tilts it into its turns and
    // spins the main rotor, drawn there): a white cabin with a blue band of
    // chequers, a tail boom and fin with the tail rotor, skids, and a
    // searchlight under the nose.
    sym("heli", (g) => {
      g.append(seg("", [-3, -1.2], [-15, -3.2], { style: stroke("#e9eef0", 1.7) }));
      g.append(poly("", [[-14.2, -3.4], [-17.6, -8.8], [-15.6, -9], [-12.6, -3.3]], { style: F("#e9eef0") }), poly("", [[-15.2, -5.2], [-16.6, -7.4], [-15.9, -7.5], [-14.4, -5.2]], { style: F("#1d4fa8") }));
      el("circle", { cx: -16.6, cy: -4.4, r: 2.4, style: "fill:rgba(220,235,240,.22);stroke:rgba(255,255,255,.55);stroke-width:.4" }, g);
      g.append(strokes("", [[[-5.6, 5.4], [6, 5.4]], [[-3, 2.6], [-3.6, 5.4]], [[2.6, 2.7], [3.2, 5.4]]], { style: stroke("#8a969b", 0.7) }));
      el("path", { d: "M-6 0C-6.4-4.6-2.4-6.6 1.6-6.4C5.6-6.2 8.4-3.4 8.6-.6C8.8 1.8 6.6 3 3.6 3.1L-3.4 3C-5.2 2.9-5.9 1.6-6 0Z", style: F("#f4f7f6") }, g);
      el("path", { d: "M-5.9 .5L8.6 .1C8.5 1.9 6.6 3 3.6 3.1L-3.4 3C-5 2.9-5.7 1.9-5.9 .5Z", style: F("#1d4fa8") }, g);
      g.append(shapes("", [-4.6, -2.2, 0.2, 2.6, 5].map((u) => [[u, 0.4], [u + 1.2, 0.4], [u + 1.2, 1.6], [u, 1.6]]).concat([-3.4, -1, 1.4, 3.8].map((u) => [[u, 1.6], [u + 1.2, 1.6], [u + 1.2, 2.8], [u, 2.8]])), { style: F("#f4f7f6") }));
      el("path", { d: "M2.6-5.6C5.6-5.2 7.8-3.4 8.3-1L4.2-1.2C3.9-3 3.4-4.4 2.6-5.6ZM-2.6-4.8H1.6V-1.4H-3.2Z", style: F("#13222b") }, g);
      el("circle", { cx: 5.4, cy: 3.4, r: 1, style: F("#fff6d0") }, g);
      el("circle", { cx: -1, cy: -6.7, r: 0.65, style: F("var(--red)") }, g);
      g.append(seg("", [0, -6.4], [0, -8.8], { style: stroke("#59646b", 1) }));
    });
    // the backup's trailer, for the bikes: a flat bed on one axle with a ramp
    // down from the back and a drawbar forward to the car's towbar. It is
    // drawn about the middle of the car and trailer together (city-traffic.js
    // puts the car 0.17 tiles ahead of that, and the bikes on the bed between).
    sym("trailer-e", (g) => {
      const tx = -0.32, tl = 0.3, tw = 0.13, ty = -tw / 2, paint = (b, cols) => paintOn(g, b, cols);
      g.append(poly("", castOf([[tx, ty], [tx + tl, ty], [tx + tl, ty + tw], [tx, ty + tw]], 2), { style: F("rgba(3,12,18,.3)") }));
      g.append(poly("", [P(tx, ty + 0.01, 1.6), P(tx, ty + tw - 0.01, 1.6), P(tx - 0.09, ty + tw - 0.01, 0), P(tx - 0.09, ty + 0.01, 0)], { style: F("#4a5459") }));
      g.append(strokes("", [0.25, 0.5, 0.75].map((k) => [P(tx - 0.09 * k, ty + 0.015, 1.6 * (1 - k)), P(tx - 0.09 * k, ty + tw - 0.015, 1.6 * (1 - k))]), { style: stroke("rgba(255,255,255,.18)", 0.4) }));
      paint(box(tx, ty, tl, tw, 0.6, { z: 1.0 }), ["#2e363a", "#3c464b", "#59656b"]);
      g.append(strokes("", [0.1, 0.2].map((k) => [P(tx + k, ty, 1.6), P(tx + k, ty + tw, 1.6)]), { style: stroke("rgba(0,0,0,.25)", 0.4) }));
      g.append(seg("", P(tx + tl, 0, 1.3), P(0.02, 0, 1.3), { style: stroke("#262c2f", 0.7) }));
      const [wx, wy] = P(tx + tl / 2, ty + tw + 0.004, 1.0);
      el("circle", { cx: f(wx), cy: f(wy), r: 1.05, style: F("#121517") }, g); el("circle", { cx: f(wx), cy: f(wy), r: 0.4, style: F("#8a969b") }, g);
    });
    sym("cone", (g) => {
      el("ellipse", { cx: -0.6, cy: 0.35, rx: 1.4, ry: 0.5, style: SHADE }, g);
      g.append(poly("", [[-1.3, 0], [0, 0.55], [1.3, 0], [0, -0.55]], { style: F("#2a2c2c") }));
      g.append(poly("", [[-0.85, -0.05], [0.85, -0.05], [0.1, -2.9], [-0.1, -2.9]], { style: F("#f07a22") }), poly("", [[-0.85, -0.05], [-0.1, -0.05], [-0.05, -2.9], [-0.1, -2.9]], { style: F("rgba(60,20,0,.28)") }));
      g.append(poly("", [[-0.55, -1.05], [0.55, -1.05], [0.42, -1.6], [-0.42, -1.6]], { style: F("#f2f2ee") }));
    });
    sym("person", small((g) => figure(g)));
    // the staff at the mobile health clinic (29 November 2026): on the way
    // in, head down in drab clothes; on the way out, arms in the air in
    // their own colours; and the clinician in scrubs
    sym("staff-sad", small((g) => figure(g, { pose: "sad", top: "#7b8087", legs: "#4d5258" })));
    sym("staff-happy", small((g) => figure(g, { pose: "happy" })));
    sym("clinician", small((g) => figure(g, { top: "#1d8f9c", legs: "#1a7480", shoes: "#f0f0ec" })));
    // an EDS crew member: hi-vis orange with a reflective band, navy work pants, a white hard hat
    sym("crew", small((g) => figure(g, { legs: "#1e3a5f", top: "#f97316", band: "#fff4e5", shoes: "#3a2c20", hat: (h) => {
      el("path", { d: "M-.95 -6.55A.95 .9 0 0 1 .95 -6.55Z", style: F("#f6f7f4") }, h);
      el("rect", { x: -1.1, y: -6.6, width: 2.2, height: 0.22, rx: 0.1, style: F("#dfe2dd") }, h);
    } })));
    // a gum tree: pale trunk, open clumps of grey-green leaves; and a jacaranda
    sym("tree-gum", (g) => {
      const bark = "fill:none;stroke:var(--bark,#c9c1ad);stroke-linecap:round;stroke-width:";
      el("ellipse", { cx: -3.4, cy: 1, rx: 7, ry: 2.4, style: SHADE }, g);
      // (lifelike pass 7) a gum forks low into crooked limbs, its pale bark
      // patched where it sheds, under a wide, open, grey-olive crown
      g.append(pl("", [[0, 0], [0.5, -4.5], [0.1, -8.4]], { style: `${bark}1.6` }), pl("", [[0.1, -8.4], [-1.6, -10.2], [-3.9, -12.6], [-5.2, -14]], { style: `${bark}1.05` }), pl("", [[0.2, -8.6], [1.9, -10.6], [4.1, -12.6]], { style: `${bark}1` }), pl("", [[0.1, -9], [0.9, -13], [0.5, -16.4]], { style: `${bark}.8` }));
      g.append(seg("", [0.35, -2.4], [0.45, -4.6], { style: "stroke:#a2987f;stroke-width:.9;stroke-linecap:round" }), seg("", [-1.6, -10.2], [-2.6, -11.4], { style: "stroke:#a2987f;stroke-width:.6;stroke-linecap:round" }));
      // a gum's crown is open: separate clumps of leaves hanging off the
      // branches, with sky between them (resolution pass: each clump ragged)
      const rnd = seeded(77);
      for (const c of [[-4.6, -14.6, 3.1, 1.9], [4.5, -14.0, 2.9, 1.8], [0.6, -18.0, 3.4, 2.1], [-1.8, -11.4, 1.7, 1.0], [2.6, -11.0, 1.5, 0.9]]) foliage(g, rnd, c, DARKM("--gum-2"), FM("--gum"), LITM("--gum", 22), LITM("--gum", 34));
    });
    sym("tree-jac", (g) => {
      el("ellipse", { cx: -3, cy: 1, rx: 7, ry: 2.4, style: SHADE }, g);
      // a few fallen flowers on the ground
      el("ellipse", { cx: 3.6, cy: 1.4, rx: 3, ry: 1.1, style: F("var(--jac)"), opacity: 0.3 }, g);
      g.append(pl("", [[0, 0], [0.3, -4], [-0.2, -6.5]], { style: "fill:none;stroke:#4a3d31;stroke-width:1.2;stroke-linecap:round" }));
      // a jacaranda spreads wide and flat-topped, a haze of small flower
      // heads with the dark of its leaves showing between them
      const rnd = seeded(91);
      foliage(g, rnd, [0, -10.4, 8.2, 4.4], DARKM("--jac-2"), FM("--jac"), LITM("--jac", 24), LITM("--jac", 36));
      el("path", { d: cluster(rnd, 14, 0, -10.4, 6, 3, 0.35, 0.7, [-0.1, 0.15]), style: F("rgba(40,52,30,.4)") }, g);
      lobes(g, [[-2, -7.4, 4.6, 1.6]], UNDER);
    });
    sym("tank-rw", (g) => {
      const c = cyl(0, 0, 0.11, 9);
      // in its Colorbond colour (--tank), shaded as the walls are
      ["color-mix(in oklab, var(--tank, #b4bfc1), #0c1c2c 32%)", "color-mix(in oklab, var(--tank, #b4bfc1), #0c1c2c 8%)", "color-mix(in oklab, var(--tank, #b4bfc1), #fff4dc 30%)"].forEach((col, i) => (c.nodes[i].style.fill = col));
      g.append(...c.nodes);
      const rx = 0.11 * TW / Math.SQRT2, ry = 0.11 * TH / Math.SQRT2;
      for (const z of [3, 6]) el("path", { d: `M${f(-rx)} ${-z}a${f(rx)} ${f(ry)} 0 0 0 ${f(2 * rx)} 0`, style: "fill:none;stroke:rgba(0,0,0,.22);stroke-width:.7" }, g);
    });
    sym("hoist", (g) => {
      const st = "stroke:#c9d1d3;stroke-width:.8;fill:none", top = [0, -9], tips = [P(0.17, 0), P(0, 0.17), P(-0.17, 0), P(0, -0.17)].map(([a, b]) => [a, b - 9]);
      g.append(seg("", [0, 0], top, { style: "stroke:#c9d1d3;stroke-width:1" }), ...tips.map((t) => seg("", top, t, { style: st })), pl("", [...tips, tips[0]], { style: st }));
      // (lifelike pass 3) the washing out: a sheet, towels and a shirt pegged
      // along the lines, each hanging below the line it's on, and their shadow
      el("ellipse", { cx: -2.4, cy: 0.6, rx: 4.2, ry: 1.2, style: SHADE }, g);
      const hang = (a, b, t0, t1, drop, col) => { const p0 = mix(a, b, t0), p1 = mix(a, b, t1); g.append(poly("", [p0, p1, [p1[0], p1[1] + drop], [p0[0], p0[1] + drop]], { style: F(col) })); };
      hang(tips[0], tips[1], 0.12, 0.5, 3, "#eef0ea"); hang(tips[0], tips[1], 0.6, 0.82, 1.8, "#3f6fa6");
      hang(tips[1], tips[2], 0.2, 0.42, 1.6, "#c4473a"); hang(tips[1], tips[2], 0.55, 0.8, 2.2, "#e9d7a8");
      hang(tips[3], tips[0], 0.3, 0.55, 1.5, "#5e7a54");
    });
    // (lifelike pass 4) a split-system condenser against a house wall: a pale
    // box with its fan grille, on a little slab
    sym("split", (g) => {
      const b = box(0, 0, 0.075, 0.03, 2.4); b.nodes.forEach((n, i) => (n.style.fill = ["#bfc4c2", "#e2e5e2", "#eef0ed"][i])); g.append(...b.nodes);
      const [cx, cy] = P(0.04, 0.03, 1.2); el("ellipse", { cx: f(cx), cy: f(cy), rx: 0.75, ry: 0.85, style: "fill:#7d8482;stroke:#5c6362;stroke-width:.15" }, g);
    });
    // a dog on a lead, a medium-sized one, its shadow under it
    sym("dog", (g) => {
      el("ellipse", { cx: -0.6, cy: 0.3, rx: 1.5, ry: 0.45, style: SHADE }, g);
      g.append(strokes("", [[[-0.7, 0], [-0.7, -1.1]], [[-0.4, 0], [-0.4, -1.1]], [[0.5, 0], [0.5, -1.1]], [[0.8, 0], [0.8, -1.1]]], { style: "fill:none;stroke:#6b4a2c;stroke-width:.32;stroke-linecap:round" }));
      el("path", { d: "M-1 -1.9Q-1 -1 0 -1H1Q1.3 -1.1 1.2 -1.7Q1 -2.1 0 -2.1H-.6Q-1 -2.1 -1 -1.9Z", style: F("#8a5a30") }, g);
      el("path", { d: "M1 -1.9q.2 -.9 .9 -.8q.5 .2 .3 .7l-.6 .4z", style: F("#7a4d28") }, g);
      g.append(pl("", [[-1, -1.8], [-1.6, -2.4]], { style: "fill:none;stroke:#7a4d28;stroke-width:.3;stroke-linecap:round" }));
    });
    sym("dish", (g) => { g.append(seg("", [0, 0], [0, -3], { style: "stroke:rgba(255,255,255,.6)" })); el("ellipse", { cx: 0, cy: -5, rx: 2.4, ry: 3.4, style: F("rgba(255,255,255,.7)") }, g); });
    sym("solar", (g) => {
      const q = (u, v) => mix(mix(P(0, 0, 1), P(0.3, 0, 1), u), mix(P(0, 0.22, 3), P(0.3, 0.22, 3), u), v);
      g.append(poly("", [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], { style: F("url(#solar-grad)") + ";stroke:#b9c0c4;stroke-width:.35" }));
      g.append(strokes("", [[q(0.25, 0), q(0.25, 1)], [q(0.5, 0), q(0.5, 1)], [q(0.75, 0), q(0.75, 1)], [q(0, 0.5), q(1, 0.5)]], { style: "fill:none;stroke:rgba(170,185,200,.35);stroke-width:.2" }));
    });
    sym("ac", (g) => { const b = box(0, 0, 0.14, 0.14, 3); b.nodes.forEach((n, i) => (n.style.fill = ["#d6dcdd", "#5c686b", "#8b979a"][[2, 0, 1][i]])); g.append(...b.nodes); });
    sym("chamber", (g) => { el("ellipse", { cx: 0, cy: 0, rx: 7, ry: 3.5, style: "fill:none;stroke:var(--aqua);stroke-width:1;stroke-dasharray:2 3" }, g); g.append(seg("", [-3, -1], [-3, 3], { style: "stroke:var(--aqua);stroke-width:1" }), seg("", [3, -1], [3, 3], { style: "stroke:var(--aqua);stroke-width:1" })); });
    sym("crossing-x", (g) => { for (let i = 0; i < 5; i++) g.append(poly("", [P(i * 0.11, -0.26), P(i * 0.11 + 0.055, -0.26), P(i * 0.11 + 0.055, 0.26), P(i * 0.11, 0.26)], { style: F("rgba(242,242,236,.66)") })); });
    sym("crossing-y", (g) => { for (let i = 0; i < 5; i++) g.append(poly("", [P(-0.26, i * 0.11), P(0.26, i * 0.11), P(0.26, i * 0.11 + 0.055), P(-0.26, i * 0.11 + 0.055)], { style: F("rgba(242,242,236,.66)") })); });
    sym("bench", (g) => { g.append(seg("", P(0.02, 0.04, 0), P(0.02, 0.04, 2.6), { style: "stroke:#3d4245;stroke-width:.5" }), seg("", P(0.17, 0.04, 0), P(0.17, 0.04, 2.6), { style: "stroke:#3d4245;stroke-width:.5" }), poly("", [P(0, 0.01, 2.6), P(0.19, 0.01, 2.6), P(0.19, 0.07, 2.6), P(0, 0.07, 2.6)], { style: F("#8f7a62") }), strokes("", [[P(0, 0.03, 2.6), P(0.19, 0.03, 2.6)], [P(0, 0.05, 2.6), P(0.19, 0.05, 2.6)]], { style: "fill:none;stroke:rgba(0,0,0,.25);stroke-width:.25" })); });
    sym("reed", (g) => {
      const rnd = seeded(33), dark = [], light = [];
      for (let i = 0; i < 16; i++) { const x = (rnd() - 0.5) * 3.2, hgt = 3.5 + rnd() * 4.5, lean = (rnd() - 0.4) * 1.8; (i % 3 ? dark : light).push([[x, 0], [x + lean * 0.5, -hgt * 0.6], [x + lean, -hgt]]); }
      el("ellipse", { cx: -1, cy: 0.4, rx: 2.6, ry: 0.8, style: SHADE }, g);
      g.append(strokes("", dark, { style: "fill:none;stroke:#5a7440;stroke-width:.45;stroke-linecap:round" }), strokes("", light, { style: "fill:none;stroke:#a3ac70;stroke-width:.4;stroke-linecap:round" }));
      g.append(strokes("", [[[0.4, -6.4], [0.5, -7.6]], [[-0.8, -5.4], [-0.9, -6.5]]], { style: "fill:none;stroke:#6b4a2c;stroke-width:.85;stroke-linecap:round" }));
    });
    sym("gully", (g) => { g.append(poly("", [P(0, 0), P(0.16, 0), P(0.16, 0.08), P(0, 0.08)], { style: "fill:var(--gully,#1b2427);stroke:rgba(150,150,140,.5);stroke-width:.5" }), strokes("", [0.04, 0.07, 0.1, 0.13].map((t) => [P(t, 0.01), P(t, 0.07)]), { style: "fill:none;stroke:rgba(150,150,140,.45);stroke-width:.35" })); });
    sym("pump-dome", (g) => { const c = cyl(0, 0, 0.13, 4, { dome: true }); g.append(...c.nodes); });
    // street furniture and small parts, placed by the hundred
    // council wheelie bins, dark green with a red, yellow or green lid (--lid)
    sym("bin", (g) => { const b = box(0, 0, 0.08, 0.08, 4); b.nodes.forEach((n, i) => (n.style.fill = ["#1f4d2a", "#2b6a3a", "var(--lid, #2e7d32)"][i])); g.append(...b.nodes); });
    // a street sign: a galvanised post and a small blade (resolution pass: it was the size of a car door)
    sym("sign", (g) => { g.append(seg("", [0, 0], [0, -9], { style: "stroke:#8d9598;stroke-width:.55" })); el("rect", { x: -1.7, y: -10.6, width: 3.4, height: 1.8, rx: .2, style: F("#2f7d55") }, g); el("rect", { x: -1.7, y: -9.1, width: 3.4, height: 0.3, style: F("rgba(0,0,0,.25)") }, g); });
    sym("tlight", (g) => { g.append(seg("", [0, 0], [0, -14], { style: "stroke:rgba(255,255,255,.45);stroke-width:1.2" })); el("rect", { x: -1.6, y: -21, width: 3.2, height: 7.5, rx: .8, style: F("#06201e") }, g); [["-18.8", "var(--red)"], ["-17.2", "var(--amber)"], ["-15.6", "var(--green)"]].forEach(([y, c]) => el("circle", { cx: 0, cy: y, r: .75, style: `fill:color-mix(in oklab, ${c}, #06201e 74%)` }, g)); });
    sym("swing", (g) => { const t = P(0, 0, 9), a = P(-0.12, 0.06), b = P(0.12, -0.06), c = P(-0.12, -0.06), d = P(0.12, 0.06); g.append(seg("", a, [t[0] - 4, t[1]], { style: "stroke:#c9d1d3;stroke-width:1" }), seg("", c, [t[0] - 4, t[1]], { style: "stroke:#c9d1d3;stroke-width:1" }), seg("", b, [t[0] + 4, t[1]], { style: "stroke:#c9d1d3;stroke-width:1" }), seg("", d, [t[0] + 4, t[1]], { style: "stroke:#c9d1d3;stroke-width:1" }), seg("", [t[0] - 4, t[1]], [t[0] + 4, t[1]], { style: "stroke:#c9d1d3;stroke-width:1.2" }), seg("", [t[0] - 1.5, t[1]], [t[0] - 1.5, t[1] + 6], { style: "stroke:rgba(255,255,255,.4);stroke-width:.8" }), seg("", [t[0] + 1.5, t[1]], [t[0] + 1.5, t[1] + 6], { style: "stroke:rgba(255,255,255,.4);stroke-width:.8" })); });
    // (lifelike pass) a weathered boulder: rounded, lit on top and toward the
    // sun, its shadow on the grass, a crack or two
    sym("rock", (g) => {
      el("ellipse", { cx: -1.6, cy: 0.9, rx: 3.6, ry: 1.2, style: SHADE }, g);
      el("path", { d: "M-3 .4C-3.4 -1 -2.4 -2.6 -.6 -3C1.2 -3.4 3 -2.2 3.3 -.8C3.5 .4 2.4 1.1 .4 1.2C-1.4 1.3 -2.7 1.1 -3 .4Z", style: F("#7d7a70") }, g);
      el("path", { d: "M-2.2 -1.4C-1.6 -2.5 .2 -3 1.6 -2.6C2.6 -2.2 3 -1.4 2.9 -.9C1.6 -1.5 -.6 -1.6 -2.2 -1.4Z", style: F("#a7a294") }, g);
      el("path", { d: "M-3 .4C-2.6 .9 -1.4 1.2 .4 1.2C-1 .7 -2.4 .2 -2.9 -.6Z", style: F("rgba(20,22,20,.3)") }, g);
      g.append(strokes("", [[[0.4, -2.2], [0.8, -1.2], [0.5, -0.4]]], { style: "fill:none;stroke:rgba(30,30,26,.4);stroke-width:.25" }));
    });
    sym("pallet", (g) => { g.append(poly("", [P(0, 0, 2), P(0.14, 0, 2), P(0.14, 0.14, 2), P(0, 0.14, 2)], { style: F("#b58a55") }), poly("", [P(0, 0.14, 0), P(0.14, 0.14, 0), P(0.14, 0.14, 2), P(0, 0.14, 2)], { style: F("#7a5a35") })); });
    sym("bollard", (g) => { g.append(seg("", [0, 0], [-1.6, 0.5], { style: "stroke:rgba(4,10,16,.22);stroke-width:.9;stroke-linecap:round" }), seg("", [0, 0], [0, -3.4], { style: "stroke:#6f6458;stroke-width:1.1" }), seg("", [0.25, -0.2], [0.25, -3.2], { style: "stroke:rgba(255,240,220,.25);stroke-width:.3" })); el("ellipse", { cx: 0, cy: -3.5, rx: 0.6, ry: 0.3, style: F("#b9b2a4") }, g); });
    sym("antenna", (g) => { g.append(strokes("", [[[0, 0], [0, -11]], [[-3, -9], [3, -9]], [[-2, -6.5], [2, -6.5]], [[-1.5, -4.5], [1.5, -4.5]]], { style: "fill:none;stroke:#5d6466;stroke-width:.32" })); });
    sym("flag", (g) => { g.append(seg("", [0, 0], [0, -22], { style: "stroke:rgba(255,255,255,.55);stroke-width:1" }), poly("", [[0, -22], [7, -19.5], [0, -17]], { style: F("var(--flag, #6fcfc1)") })); });
    sym("hedge", (g) => {
      const b = box(0, 0, 0.3, 0.07, 3); b.nodes.forEach((n) => (n.style.cssText = FM("--tree-2"))); b.nodes[2].style.cssText = FM("--tree"); g.append(...b.nodes);
      // clipped leaves catching the light along its top and sunny side
      const rnd = seeded(41), [ax, ay] = P(0, 0.035, 3), [bx2, by2] = P(0.3, 0.035, 3);
      el("path", { d: Array.from({ length: 16 }, (_, i) => { const t = (i + rnd() * 0.6) / 16; return disc(ax + (bx2 - ax) * t + (rnd() - 0.5) * 1.2, ay + (by2 - ay) * t + (rnd() - 0.5) * 0.8, 0.35 + rnd() * 0.35); }).join(""), style: LITM("--tree", 30) }, g);
    });
    // a garden shrub: a small crown of leaf clusters with no trunk to speak of
    sym("shrub", (g) => {
      const rnd = seeded(57);
      el("ellipse", { cx: -1.6, cy: 0.5, rx: 2.8, ry: 1, style: SHADE }, g);
      foliage(g, rnd, [0, -1.9, 2.6, 1.9], DARKM("--tree-2"), FM("--tree"), LITM("--tree"), LITM("--tree", 38));
    });
    sym("letterbox", (g) => { g.append(seg("", [0, 0], [0, -3.2], { style: "stroke:#7a5c40;stroke-width:.6" })); el("rect", { x: -1.1, y: -4.9, width: 2.2, height: 1.8, style: F("#c9cfcf") }, g); el("rect", { x: -1.1, y: -4.9, width: 2.2, height: 0.5, style: F("rgba(0,0,0,.18)") }, g); });
    // shipping containers: ribbed sides, the doors on the end
    for (const [k, top, l, r] of [["a", "#d98a52", "#7c3d16", "#a8592a"], ["b", "#d6d8d2", "#6d726e", "#9da29c"], ["c", "#9cb9d0", "#2f4b61", "#4b6b85"], ["d", "#c76a64", "#6a2522", "#8f3a35"]]) sym(`ctr-${k}`, (g) => {
      const b = box(0, 0, 0.36, 0.15, 5.5);
      [l, r, top].forEach((c, i) => (b.nodes[i].style.fill = c));
      g.append(...b.nodes, poly("", onL(0, 0.15, 0, 0.36, 0, 5.5), { style: F("url(#clad-l)") }), seg("", P(0.36, 0.075, 0.4), P(0.36, 0.075, 5.1), { style: "stroke:rgba(0,0,0,.4);stroke-width:.5" }));
    });
    // a roof ventilator, the kind that spins on a shed
    sym("vent", (g) => { const c = cyl(0, 0, 0.03, 2, { dome: true }); ["#8b9194", "#b9bec0", "#dfe2e3", "#e9ebec"].forEach((col, i) => (c.nodes[i].style.fill = col)); g.append(...c.nodes); });
    // a cafe table under a market umbrella
    sym("parasol", (g) => {
      el("ellipse", { cx: 1.5, cy: 0.4, rx: 5, ry: 2, style: SHADE }, g);
      g.append(seg("", [0, 0], [0, -8], { style: "stroke:rgba(255,255,255,.5);stroke-width:.6" }));
      el("ellipse", { cx: 0, cy: -3.2, rx: 2.4, ry: 1.2, style: F("#e8e3d6") }, g);
      g.append(poly("", [[-5.2, -7.6], [0, -10.4], [5.2, -7.6], [0, -5.6]], { style: F("var(--para, #f4f1e8)") }), poly("", [[-5.2, -7.6], [0, -5.6], [5.2, -7.6], [5.2, -7], [0, -5], [-5.2, -7]], { style: F("rgba(0,0,0,.2)") }));
    });
    // a kayak and its paddler, drawn heading down the lower reach
    sym("kayak", (g) => {
      const u = [0.82, 0.57], v = [-0.57, 0.82], at = (a, c, z = 0) => P(u[0] * a + v[0] * c, u[1] * a + v[1] * c, z);
      g.append(poly("", [at(-0.12, -0.02), at(-0.34, -0.07), at(-0.34, 0.07), at(-0.12, 0.02)], { style: F("rgba(255,255,255,.16)") }));
      g.append(poly("", [at(-0.13, 0, 0.8), at(-0.04, 0.032, 0), at(0.06, 0.032, 0), at(0.14, 0, 0.8), at(0.06, 0.032, 1.4), at(-0.04, 0.032, 1.4)], { style: F("#b7862a") }));
      g.append(poly("", [at(-0.13, 0, 0.8), at(-0.04, -0.032, 1.4), at(0.06, -0.032, 1.4), at(0.14, 0, 0.8), at(0.06, 0.032, 1.4), at(-0.04, 0.032, 1.4)], { style: F("#f2c14e") }));
      const [px, py] = at(0, 0, 1.4);
      // the paddler at a person's size (lifelike pass 3): a life vest, a cap, a carbon paddle
      g.append(seg("", at(-0.03, -0.11, 3.0), at(0.03, 0.11, 2.6), { style: "stroke:#2c3034;stroke-width:.4;stroke-linecap:round" }));
      el("rect", { x: f(px - 0.75), y: f(py - 2.6), width: 1.5, height: 2.2, rx: 0.5, style: F("#d9472f") }, g);
      el("circle", { cx: f(px), cy: f(py - 3.25), r: 0.62, style: F("#d9a172") }, g);
      el("path", { d: `M${f(px - 0.66)} ${f(py - 3.3)}a.66 .5 0 0 1 1.32 0z`, style: F("#2b3a4a") }, g);
    });

    // a catenary pole for the light rail: on the north footpath, its bracket
    // arm reaching over the tracks to hold the contact wire
    sym("catpole", (g) => { const [ax, ay] = P(0, 0.38, 15), [dx, dy] = P(0, 0.38, 13.6); g.append(pl("", [[0, 0], [0, -16], [ax, ay]], { style: "fill:none;stroke:#9ba1a1;stroke-width:.8;stroke-linejoin:round" }), seg("", [ax, ay], [dx, dy], { style: "stroke:#9ba1a1;stroke-width:.55" })); });
    // park furniture: a picnic table with a bench each side, a slide, footy
    // goals (two tall posts, two short) and a dinghy tied up at the jetty
    sym("picnic", (g) => {
      g.append(poly("", [P(0, -0.04, 1.8), P(0.2, -0.04, 1.8), P(0.2, 0, 1.8), P(0, 0, 1.8)], { style: F("#9a6a3e") }));
      g.append(strokes("", [[P(0.03, 0.05, 0), P(0.03, 0.05, 3.2)], [P(0.17, 0.05, 0), P(0.17, 0.05, 3.2)]], { style: "stroke:#7a5a35;stroke-width:.8" }));
      g.append(poly("", [P(0, 0, 3.2), P(0.2, 0, 3.2), P(0.2, 0.1, 3.2), P(0, 0.1, 3.2)], { style: F("#b07a4a") }));
      g.append(poly("", [P(0, 0.1, 1.8), P(0.2, 0.1, 1.8), P(0.2, 0.14, 1.8), P(0, 0.14, 1.8)], { style: F("#9a6a3e") }));
    });
    sym("slide", (g) => { g.append(pl("", [P(0, 0, 0), P(0, 0, 8), P(0.22, 0, 1)], { style: "fill:none;stroke:#c9d1d3;stroke-width:1.2;stroke-linejoin:round" }), strokes("", [2, 4, 6].map((z) => [P(-0.015, 0, z), P(0.015, 0, z)]), { style: "stroke:#c9d1d3;stroke-width:.8" }), poly("", [P(0, -0.03, 8), P(0, 0.03, 8), P(0.22, 0.03, 1), P(0.22, -0.03, 1)], { style: F("#d9453b") })); });
    sym("goal", (g) => { g.append(strokes("", [[-0.09, 7], [-0.03, 11], [0.03, 11], [0.09, 7]].map(([dx, h]) => [P(dx, 0, 0), P(dx, 0, h)]), { style: "stroke:#f4f6f2;stroke-width:1;stroke-linecap:round" })); });
    sym("dinghy", (g) => {
      const hull = (z) => [P(-0.1, 0.025, z), P(0.06, 0.05, z), P(0.12, 0, z), P(0.06, -0.05, z), P(-0.1, -0.025, z)];
      g.append(poly("", hull(0), { style: F("#9fb3ae") }), poly("", [P(-0.1, 0.025, 0), P(0.06, 0.05, 0), P(0.12, 0, 0), P(0.12, 0, 1.4), P(0.06, 0.05, 1.4), P(-0.1, 0.025, 1.4)], { style: F("#b9c9c5") }), poly("", hull(1.4), { style: F("#d9453b") }), seg("", P(-0.02, -0.04, 1.4), P(-0.02, 0.04, 1.4), { style: "stroke:#8a5d36;stroke-width:.8" }));
    });
    // a transformer: a grey tank with two bushings on top
    sym("transformer", (g) => { const b = box(0, 0, 0.14, 0.12, 4); b.nodes.forEach((n, i) => (n.style.fill = ["#4d5a5e", "#6b797d", "#8b979a"][i])); g.append(...b.nodes, strokes("", [[P(0.04, 0.06, 4), P(0.04, 0.06, 6.5)], [P(0.1, 0.06, 4), P(0.1, 0.06, 6.5)]], { style: "stroke:#d9e2e4;stroke-width:.8" })); });

    // Window grids, skewed to each face: four bays by four floors per tile,
    // a slab edge at every floor, a mullion in every lit window, and three
    // lighting variants so neighbouring towers don't match. 0 is dark glass,
    // 1 a lit office, 2 a brighter one.
    // (lifelike pass) eight floors before the pattern repeats, so the eye
    // doesn't find the grid, and a band of sky caught high in every pane
    for (const side of ["l", "r"]) {
      const p = el("pattern", { id: `winvar-${side}`, width: 35, height: 65, patternUnits: "userSpaceOnUse", patternTransform: `skewY(${side === "l" ? 26.565 : -26.565})` }, D), rnd = seeded(side === "l" ? 71 : 73);
      const dark = [], pale = [], warm = [];
      for (let r = 0; r < 13; r++) for (let c = 0; c < 5; c++) { const q = rnd(), cell = [[1.1 + c * 7, 0.9 + r * 5], [5.9 + c * 7, 0.9 + r * 5], [5.9 + c * 7, 4.1 + r * 5], [1.1 + c * 7, 4.1 + r * 5]]; if (q < 0.16) dark.push(cell); else if (q < 0.3) pale.push(cell); else if (q < 0.34) warm.push(cell); }
      p.append(shapes("", dark, { style: F("rgba(8,16,24,.3)") }), shapes("", pale, { style: F("rgba(226,232,234,.22)") }), shapes("", warm, { style: F("rgba(236,214,170,.2)") }));
    }
    const LIT = { a: "1020 0110 1001 0201 0012 1000 0201 1100", b: "0100 1002 0010 2100 0201 0010 1020 0001", c: "1101 0120 1011 0210 1110 0211 0101 1201" };
    const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    for (const side of ["l", "r"]) for (const v of ["a", "b", "c"]) {
      const p = el("pattern", { id: `win-${side}-${v}`, width: 28, height: 40, patternUnits: "userSpaceOnUse", patternTransform: `skewY(${side === "l" ? 26.565 : -26.565})` }, D);
      const cells = { 0: [], 1: [], 2: [] }, mull = [], heads = [], sills = [], blinds = [], catchSky = [];
      LIT[v].split(" ").forEach((row, r) => [...row].forEach((k, c) => {
        cells[k].push(rect(1.1 + c * 7, 0.9 + r * 5, 4.8, 3.2));
        // each window is set into the wall: the head throws a shadow on the
        // glass, the sill catches the light, and here and there a blind is down
        heads.push(rect(1.1 + c * 7, 0.9 + r * 5, 4.8, 0.6));
        heads.push(rect(1.1 + c * 7, 2.05 + r * 5, 4.8, 0.22));
        sills.push(rect(0.9 + c * 7, 4.1 + r * 5, 5.2, 0.4));
        if (k === "0" && (r * 3 + c + v.charCodeAt(0)) % 5 === 0) blinds.push(rect(1.1 + c * 7, 1.5 + r * 5, 4.8, 1.3));
        mull.push(rect(3.3 + c * 7, 0.9 + r * 5, 0.32, 3.2));
        catchSky.push(rect(1.1 + c * 7, 1.55 + r * 5, 4.8, 0.7));
      }));
      p.append(shapes("", [0, 1, 2, 3, 4, 5, 6, 7].map((r) => rect(0, 4.5 + r * 5, 28, 0.5)), { style: F("rgba(255,255,255,.06)") }));
      // (realism pass) by day most glass shows the sky, darker low and
      // paler high, and only a few offices are lit
      p.append(...[["0", "rgba(10,22,32,.46)"], ["1", "rgba(170,196,212,.3)"], ["2", "rgba(214,230,240,.36)"]].map(([k, c]) => shapes("", cells[k], { style: F(c) })));
      p.append(shapes("", mull, { style: F("rgba(0,0,0,.28)") }));
      p.append(shapes("", catchSky, { style: F("rgba(214,232,244,.1)") }), shapes("", blinds, { style: F("rgba(214,206,186,.28)") }), shapes("", heads, { style: F("rgba(0,0,0,.26)") }), shapes("", sills, { style: F("rgba(255,250,236,.14)") }));
    }
    // ripples on open water: short pale strokes, and a few glints of the sun
    const ripple = el("pattern", { id: "ripple", width: 46, height: 22, patternUnits: "userSpaceOnUse" }, D);
    { const rnd = seeded(5), r = [], gl = [];
      for (let n = 0; n < 26; n++) { const x = rnd() * 46, y = rnd() * 22, w = 1.5 + rnd() * 3.5; r.push([[x, y], [x + w * 0.5, y - 0.35], [x + w, y]]); }
      for (let n = 0; n < 7; n++) { const x = rnd() * 46, y = rnd() * 22; gl.push([[x - 0.9, y], [x, y - 0.3], [x + 0.9, y], [x, y + 0.3]]); }
      ripple.append(strokes("", r, { style: "fill:none;stroke:rgba(236,244,240,.22);stroke-width:.32;stroke-linecap:round" }), shapes("", gl, { style: F("rgba(255,252,236,.55)") })); }
    // rust streaks: thin runs from the top edge, longer and fainter as they go
    const rust = el("pattern", { id: "rust", width: 52, height: 60, patternUnits: "userSpaceOnUse" }, D);
    { const rnd = seeded(19), runs = [];
      for (let n = 0; n < 11; n++) { const x = rnd() * 52, len = 6 + rnd() * 22, w = 0.4 + rnd() * 0.9; runs.push([[x, 0], [x + w, 0], [x + w * 0.6, len], [x + w * 0.3, len]]); }
      rust.append(shapes("", runs, { style: F("rgba(122,64,30,.32)") })); }
    // pavers: large-format slabs laid on the iso grid, an eighth of a tile each
    const pavers = el("pattern", { id: "pavers", width: TW / 8, height: TH / 8, patternUnits: "userSpaceOnUse" }, D);
    pavers.append(strokes("", [[[0, 0], [TW / 8, TH / 8]], [[0, TH / 8], [TW / 8, 0]]], { style: "fill:none;stroke:rgba(40,38,32,.16);stroke-width:.3" }));
    // a balcony on every floor of the flats: the slab's lit edge, its shadow
    // on the glass below and a glass balustrade, two bays to a balcony
    for (const side of ["l", "r"]) {
      const p = el("pattern", { id: `balc-${side}`, width: 28, height: 5, patternUnits: "userSpaceOnUse", patternTransform: `skewY(${side === "l" ? 26.565 : -26.565})` }, D);
      p.append(shapes("", [rect(0.5, 2.6, 13, 1.6), rect(14.5, 2.6, 13, 1.6)], { style: F("rgba(196,214,222,.14)") }));
      p.append(shapes("", [rect(0.5, 4.2, 13, 0.55), rect(14.5, 4.2, 13, 0.55)], { style: F("rgba(246,242,232,.5)") }));
      p.append(shapes("", [rect(0.5, 0, 13, 0.75), rect(14.5, 0, 13, 0.75)], { style: F("rgba(6,12,18,.26)") }));
    }
    // corrugated cladding: a rib every 2.4 units, skewed to each face
    for (const side of ["l", "r"]) {
      const p = el("pattern", { id: `clad-${side}`, width: 2.4, height: 10, patternUnits: "userSpaceOnUse", patternTransform: `skewY(${side === "l" ? 26.565 : -26.565})` }, D);
      el("rect", { x: 0, y: 0, width: 0.7, height: 10, style: F("rgba(0,0,0,.13)") }, p);
      el("rect", { x: 1.3, y: 0, width: 0.4, height: 10, style: F("rgba(255,255,255,.05)") }, p);
    }
    // a roller door's slats
    const slat = el("pattern", { id: "slats", width: 6, height: 1.6, patternUnits: "userSpaceOnUse", patternTransform: "skewY(26.565)" }, D);
    el("rect", { x: 0, y: 0, width: 6, height: 0.4, style: F("rgba(255,255,255,.1)") }, slat);
    // grass: tufts and darker patches, scattered so the repeat doesn't show
    const turf = el("pattern", { id: "turf", width: 23, height: 13, patternUnits: "userSpaceOnUse" }, D);
    [[4, 6, 1.1], [14, 3.5, 0.8], [18, 8, 1.2], [10, 10.5, 0.7]].forEach(([cx, cy, r]) => el("ellipse", { cx, cy, rx: r * 1.8, ry: r, style: F("rgba(0,0,0,.09)") }, turf));
    // soil: stones and darker clods in the cut faces of the ground
    const soil = el("pattern", { id: "soil", width: 19, height: 9, patternUnits: "userSpaceOnUse" }, D);
    [[2, 2, 1, "rgba(255,255,255,.05)"], [9, 6, 0.8, "rgba(255,255,255,.04)"], [15, 3, 1.3, "rgba(0,0,0,.18)"], [5, 7.5, 0.9, "rgba(0,0,0,.14)"], [12.5, 1, 0.6, "rgba(255,255,255,.05)"], [17, 7, 0.7, "rgba(255,255,255,.04)"]].forEach(([cx, cy, r, c]) => el("ellipse", { cx, cy, rx: r * 1.5, ry: r, style: F(c) }, soil));
    // paving: a fine grid laid on the iso axes, a quarter tile apart
    const pave = el("pattern", { id: "pave", width: TW / 4, height: TH / 4, patternUnits: "userSpaceOnUse" }, D);
    pave.append(strokes("", [[[0, 0], [TW / 4, TH / 4]], [[0, TH / 4], [TW / 4, 0]]], { style: "fill:none;stroke:rgba(20,20,18,.13);stroke-width:.35" }));
    // asphalt: a scatter of pale and dark grains over the roads
    const asph = el("pattern", { id: "asphalt", width: 17, height: 11, patternUnits: "userSpaceOnUse" }, D);
    [[2, 2, 0.6, "rgba(255,255,255,.06)"], [7, 6, 0.5, "rgba(255,255,255,.05)"], [12, 3, 0.7, "rgba(0,0,0,.16)"], [15, 9, 0.5, "rgba(255,255,255,.05)"], [4, 9, 0.6, "rgba(0,0,0,.14)"], [10, 1, 0.5, "rgba(0,0,0,.12)"], [14, 6, 0.4, "rgba(255,255,255,.07)"]].forEach(([cx, cy, r, c]) => el("ellipse", { cx, cy, rx: r * 1.6, ry: r, style: F(c) }, asph));
    const bays = el("pattern", { id: "bays", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(26.565)" }, D);
    // painted bay lines, and the dark stain each parked engine leaves in the middle of its bay (lifelike pass 3)
    bays.append(seg("", [0, 0], [0, 8], { style: "stroke:rgba(240,240,232,.42);stroke-width:.45" }), el("ellipse", { cx: 4, cy: 4.4, rx: 1.5, ry: 0.9, style: "fill:rgba(14,14,12,.13)" }), el("ellipse", { cx: 4.3, cy: 4.2, rx: 0.6, ry: 0.4, style: "fill:rgba(14,14,12,.12)" }));
    const grid = el("pattern", { id: "grid", width: TW, height: TH, patternUnits: "userSpaceOnUse" }, D);
    grid.append(seg("", [0, TH / 2], [TW / 2, 0], { style: "stroke:rgba(255,255,255,.06);stroke-width:1" }), seg("", [TW / 2, 0], [TW, TH / 2], { style: "stroke:rgba(255,255,255,.06);stroke-width:1" }));

    // photographic tiles laid on the iso grid (realism pass): mown grass
    // with dry and lush patches, and weathering for paving, yards and roads.
    // Each repeats every `k` tiles; the slab's cut faces take the soil.
    const isoTex = (id, file, k) => {
      const p = el("pattern", { id, width: k, height: k, patternUnits: "userSpaceOnUse", patternTransform: `matrix(${TW / 2} ${TH / 2} ${-TW / 2} ${TH / 2} 0 0)` }, D);
      el("image", { href: TEX(file), width: k, height: k, preserveAspectRatio: "none" }, p);
    };
    // (resolution pass, 28 November 2026) each in two layers: a broad one of
    // patches and stains that repeats every few tiles, so the repeat doesn't
    // show, and a fine grain laid every half tile at eight or more texels a
    // unit, so the ground, the walls and the roofs stay sharp when the camera
    // comes in two or three times closer
    isoTex("tx-grass", "city-grass", 5.2);
    isoTex("tx-grass-fine", "city-grass-fine", 0.55);
    isoTex("tx-grain", "city-grain", 4.4);
    isoTex("tx-grain-fine", "city-grain-fine", 0.45);
    for (const [id, file, k] of [["tx-facade", "city-facade", 130]]) {
      const facade = el("pattern", { id, width: k, height: k, patternUnits: "userSpaceOnUse" }, D);
      el("image", { href: TEX(file), width: k, height: k, preserveAspectRatio: "none" }, facade);
    }
    const soilTex = el("pattern", { id: "tx-soil", width: 60, height: 60, patternUnits: "userSpaceOnUse" }, D);
    el("image", { href: TEX("soil"), width: 60, height: 60, preserveAspectRatio: "none" }, soilTex);
    const grad = (id, type, stops, attrs = {}) => { const g = el(type, { id, ...attrs }, D); stops.forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, g)); };
    grad("pool", "radialGradient", [[0, "rgba(255,205,130,.26)"], [1, "rgba(255,205,130,0)"]]);
    grad("pool-bright", "radialGradient", [[0, "rgba(255,226,170,.52)"], [1, "rgba(255,205,130,0)"]]);
    grad("slab-grad", "radialGradient", [[0, "#1b3733"], [1, "#0e2421"]], { cx: 0.5, cy: 0.4, r: 0.7 });
    grad("beam", "linearGradient", [[0, "rgba(255,255,255,.34)"], [1, "rgba(255,255,255,0)"]]);
    grad("beam-r", "linearGradient", [[0, "rgba(255,255,255,0)"], [1, "rgba(255,255,255,.34)"]]);
    // the helicopter's searchlight: the shaft, and the pool it throws on the ground
    grad("heli-beam", "linearGradient", [[0, "rgba(255,248,220,.34)"], [1, "rgba(255,248,220,.08)"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad("heli-spot", "radialGradient", [[0, "rgba(255,250,228,.62)"], [0.6, "rgba(255,248,220,.3)"], [1, "rgba(255,248,220,0)"]]);
    grad("lift-shadow", "radialGradient", [[0, "rgba(0,0,0,.55)"], [1, "rgba(0,0,0,0)"]]);
    grad("hub-glow", "radialGradient", [[0, "rgba(95,180,166,.55)"], [1, "rgba(95,180,166,0)"]]);
    grad("water-sheen", "linearGradient", [[0, "rgba(255,255,255,.2)"], [1, "rgba(255,255,255,0)"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad("roll", "linearGradient", [[0, "rgba(8,18,30,.5)"], [0.18, "rgba(8,18,30,.36)"], [0.4, "rgba(8,18,30,.12)"], [0.58, "rgba(255,248,230,0)"], [0.72, "rgba(255,248,230,.22)"], [0.82, "rgba(255,248,230,.08)"], [0.94, "rgba(8,18,30,.06)"], [1, "rgba(8,18,30,.2)"]]);
    grad("puff", "radialGradient", [[0, "rgba(255,255,255,.9)"], [0.55, "rgba(255,255,255,.45)"], [1, "rgba(255,255,255,0)"]]);
    grad("cloud-sh", "radialGradient", [[0, "rgba(8,18,32,.36)"], [0.5, "rgba(8,18,32,.25)"], [0.8, "rgba(8,18,32,.1)"], [1, "rgba(8,18,32,0)"]]);
    grad("ao", "linearGradient", [[0, "rgba(255,246,226,.08)"], [0.45, "rgba(255,246,226,0)"], [0.7, "rgba(4,10,16,.08)"], [1, "rgba(4,10,16,.36)"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad("solar-grad", "linearGradient", [[0, "#1a2230"], [0.6, "#25324a"], [1, "#4a5d78"]]);
    // a dome lit from the upper right, shaded down its far side
    { const g = el("linearGradient", { id: "soot", x1: 0, y1: 0, x2: 0, y2: 1 }, D); [[0, 0.7], [0.45, 0.32], [1, 0]].forEach(([o, a]) => el("stop", { offset: o, "stop-color": "#28241e", "stop-opacity": a }, g)); }


    { const g = el("linearGradient", { id: "clinic-band", x1: 0, y1: 0, x2: 1, y2: 0 }, D); [[0, "#1f9aa6"], [1, "#1565c0"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, g)); }
    grad("tdish", "radialGradient", [[0, "rgba(255,250,236,.1)"], [0.6, "rgba(8,18,30,0)"], [1, "rgba(8,18,30,.2)"]], { cx: 0.58, cy: 0.42, r: 0.6 });
    grad("dome-sh", "radialGradient", [[0, "rgba(255,250,236,.32)"], [0.45, "rgba(255,250,236,.06)"], [0.75, "rgba(8,18,30,.08)"], [1, "rgba(8,18,30,.3)"]], { cx: 0.64, cy: 0.3, r: 0.75 });
    // curtain-wall glass: the sky in its upper floors, the street's shade in its lower
    grad("glaze", "linearGradient", [[0, "rgba(222,236,246,.34)"], [0.35, "rgba(200,222,238,.12)"], [0.7, "rgba(200,222,238,0)"], [1, "rgba(8,16,26,.16)"]], { x1: 0, y1: 0, x2: 0, y2: 1 });
    // by day no vehicle throws a beam ahead of it (vehicles and people pass)
    D.querySelectorAll(".beam").forEach((n) => n.remove());
    return D;
  }

  /* ---- the base: slab, roads, bridge, lamps; traffic goes to the overlay ---- */
  const S = [-0.6, -0.6, 15.6, 10.6], T = 14, CREEK = 3.4;
  const slabTop = [P(S[0], S[1]), P(S[2], S[1]), P(S[2], S[3]), P(S[0], S[3])];
  const ROADS = [[S[0], 4.7, S[2], 5.3], [4.7, S[1], 5.3, S[3]], [9.7, S[1], 10.3, S[3]], [7.3, 5.3, 7.9, S[3]]];
  // footpaths: both sides of every road, and round the edge of the city
  const PATHS = [
    [S[0], 4.6, S[2], 4.7], [S[0], 5.3, S[2], 5.4], [4.6, S[1], 4.7, S[3]], [5.3, S[1], 5.4, S[3]],
    [9.6, S[1], 9.7, S[3]], [10.3, S[1], 10.4, S[3]], [7.2, 5.4, 7.3, S[3]], [7.9, 5.4, 8.0, S[3]],
    [S[0], 10.06, S[2], 10.22], [15.06, S[1], 15.22, S[3]], [S[0], -0.22, S[2], -0.06], [-0.22, S[1], -0.06, S[3]],
  ];
  // The signal heads at the two lit intersections (A at x = 5, B at x = 10):
  // which intersection each belongs to and which approach it faces. Traffic
  // keeps left, so the primary head is on the near-left kerb of its approach:
  // the north-west and south-east corners face the main road, the other two
  // the side road. The heads stand in the still city; their lamps are in the
  // overlay, lit by city-traffic.js as the signals cycle.
  const HEADS = [[4.55, 4.55, "A", "main"], [5.45, 5.45, "A", "main"], [5.45, 4.55, "A", "side"], [4.55, 5.45, "A", "side"], [9.55, 4.55, "B", "main"], [10.45, 5.45, "B", "main"], [10.45, 4.55, "B", "side"], [9.55, 5.45, "B", "side"]];
  // The lanes the traffic runs: straight, from `from` to `to` in tiles; a
  // stop is where a lane's traffic halts (the front of a vehicle at the stop
  // line) and which signal it waits on. city-traffic.js drives it. On the
  // main road the cars keep to the kerb side and the trams to their track
  // centres, so a car and a tram stopped side by side at a light stay apart.
  const LANES = {
    E: { road: "main", from: [-0.9, 4.79], to: [15.9, 4.79], stops: [[4.55, "A", "main"], [9.55, "B", "main"]] },
    W: { road: "main", from: [15.9, 5.21], to: [-0.9, 5.21], stops: [[10.45, "B", "main"], [5.45, "A", "main"]] },
    S5: { road: "x5", from: [5.15, -0.9], to: [5.15, 10.9], stops: [[4.55, "A", "side"]] },
    N5: { road: "x5", from: [4.85, 10.9], to: [4.85, -0.9], stops: [[5.45, "A", "side"]] },
    S10: { road: "x10", from: [10.15, -0.9], to: [10.15, 10.9], stops: [[4.55, "B", "side"]] },
    N10: { road: "x10", from: [9.85, 10.9], to: [9.85, -0.9], stops: [[5.45, "B", "side"]] },
    S7: { road: "x7", from: [7.6, 5.45], to: [7.6, 10.9], stops: [] },
    TE: { road: "main", from: [-1.6, 4.94], to: [16.6, 4.94], stops: [[4.55, "A", "main"], [9.55, "B", "main"]] },
    TW: { road: "main", from: [16.6, 5.06], to: [-1.6, 5.06], stops: [[10.45, "B", "main"], [5.45, "A", "main"]] },
  };
  // Traffic is drawn through clips that cut away what stands in front of its
  // road. `rect` is the strip the road's traffic drives in, in tiles, and `near`
  // the line on the viewer's side of it: a block wholly beyond that line stands
  // in front of the road, and a block that is not can never cover it, since the
  // two then sit apart on screen.
  //
  // A clip with holes slows the painting of every raster tile it reaches, so
  // one clip the size of the city nearly doubled the overlay's frame time (3.3
  // to 5.8 ms at 2x). Each road is therefore cut into stretches `SPAN` tiles
  // long, and a vehicle goes through the clip of the stretch it is on, which is
  // no bigger than that stretch: 3.6 ms. The road's whole clip is left for what
  // cannot be placed on a stretch: the people walking on their own timelines,
  // and the stunt and the dispatch van, each out only now and then.
  const THROUGH = {
    main: { rect: [S[0], 4.55, S[2], 5.45], axis: 1, near: 5.3 },
    x5: { rect: [4.55, S[1], 5.45, S[3]], axis: 0, near: 5.3 },
    x7: { rect: [7.3, 5.3, 7.9, S[3]], axis: 0, near: 7.9 },
    x10: { rect: [9.55, S[1], 10.45, S[3]], axis: 0, near: 10.3 },
  };
  const SPAN = 1.5;
  for (const r of Object.values(THROUGH)) { const a = 1 - r.axis; r.from = r.rect[a]; r.to = r.rect[a + 2]; r.n = Math.ceil((r.to - r.from) / SPAN); }
  // The street's own poles: the lamps on the near side of the main road and
  // the signal heads, only as far up as they show. Above that they are behind
  // the plinth of the district across the road, so there is nothing to see.
  const STREET_POLES = [[1.6, 5.38, 11.5], [13.0, 5.38, 11.5], ...HEADS.map(([x, y]) => [x, y, 13.5])].map(([x, y, h]) => { const [px, py] = P(x, y); const pts = [[px - 0.6, py], [px + 0.6, py], [px + 0.6, py - h], [px - 0.6, py - h]]; return { x, y, pts, box: boxOf(pts) }; });
  let traffic = null;
  function base(svg, fx) {
    const g = el("g", { class: "base" }, svg);
    // (form pass, 19 December 2026) the model stands on the page: the slab
    // throws a soft shadow onto it, down and to the left as every shadow in
    // the city falls, drawn as a few pale outlines one inside the next so
    // its edge fades without a filter
    {
      const [cx, cy] = P((S[0] + S[2]) / 2, (S[1] + S[3]) / 2, -T), foot = [P(S[0], S[1], -T), P(S[2], S[1], -T), P(S[2], S[3], -T), P(S[0], S[3], -T)];
      for (const k of [1.075, 1.055, 1.035, 1.015, 0.995]) g.append(poly("floor-sh", foot.map(([x, y]) => [cx + (x - cx) * k - 9, cy + (y - cy) * k + 17])));
    }
    g.append(
      poly("slab-l", [P(S[0], S[3]), P(S[2], S[3]), P(S[2], S[3], -T), P(S[0], S[3], -T)]),
      poly("slab-r", [P(S[2], S[1]), P(S[2], S[3]), P(S[2], S[3], -T), P(S[2], S[1], -T)]),
      ...[-4, -9].map((z) => poly("strata", [P(S[0], S[3], z), P(S[2], S[3], z), P(S[2], S[3], z - 1.5), P(S[0], S[3], z - 1.5)])),
      ...[-4, -9].map((z) => poly("strata", [P(S[2], S[1], z), P(S[2], S[3], z), P(S[2], S[3], z - 1.5), P(S[2], S[1], z - 1.5)])),
      // (lifelike pass 3) clay under the topsoil, weathered rock under the clay
      ...[["clay", -3.2, -8.4], ["rock", -8.4, -14]].flatMap(([k, z0, z1]) => [poly(`layer ${k}`, [P(S[0], S[3], z0), P(S[2], S[3], z0), P(S[2], S[3], z1), P(S[0], S[3], z1)]), poly(`layer ${k} layer-r`, [P(S[2], S[1], z0), P(S[2], S[3], z0), P(S[2], S[3], z1), P(S[2], S[1], z1)])]),
      poly("soil", [P(S[0], S[3]), P(S[2], S[3]), P(S[2], S[3], -T), P(S[0], S[3], -T)]), poly("soil", [P(S[2], S[1]), P(S[2], S[3]), P(S[2], S[3], -T), P(S[2], S[1], -T)]),
      poly("soil-photo", [P(S[0], S[3]), P(S[2], S[3]), P(S[2], S[3], -T), P(S[0], S[3], -T)]), poly("soil-photo soil-photo-r", [P(S[2], S[1]), P(S[2], S[3]), P(S[2], S[3], -T), P(S[2], S[1], -T)]),
      // the turf's own layer, a band of sod under the top edge of the cut
      poly("sod", [P(S[0], S[3], 0), P(S[2], S[3], 0), P(S[2], S[3], -1.8), P(S[0], S[3], -1.8)]), poly("sod", [P(S[2], S[1], 0), P(S[2], S[3], 0), P(S[2], S[3], -1.8), P(S[2], S[1], -1.8)]),
      poly("slab-top", slabTop), poly("slab-top tex-photo", slabTop, { style: "fill:url(#tx-grass)" }),
      pl("rim", [P(S[0], S[3]), P(S[2], S[3]), P(S[2], S[1])])
    );
    // pipes leave the slab where the mains reach its edge
    for (const [x, y] of [[5.18, S[3]], [10.18, S[3]], [S[2], 5.18], [S[2], 2.4]]) { const [cx, cy] = P(x, y, -6); el("ellipse", { class: "mh", cx: f(cx), cy: f(cy), rx: 3.2, ry: 2.6 }, g); el("ellipse", { class: "mh-bore", cx: f(cx), cy: f(cy), rx: 2.2, ry: 1.75 }, g); }
    // footpaths between the districts and the kerbs, and round the edge of
    // the city, paved in slabs; the roads are laid over them at the corners
    const quad = ([x0, y0, x1, y1]) => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
    const joints = [];
    for (const r of PATHS) {
      const [x0, y0, x1, y1] = r, alongX = x1 - x0 > y1 - y0;
      for (let k = alongX ? Math.ceil(x0 / 0.2) * 0.2 : Math.ceil(y0 / 0.2) * 0.2; k < (alongX ? x1 : y1); k += 0.2) joints.push(alongX ? [P(k, y0), P(k, y1)] : [P(x0, k), P(x1, k)]);
    }
    g.append(shapes("footpath", PATHS.map(quad)), strokes("joint fine", joints));
    // roads: a surface, kerbs, lane dashes and crossings
    for (const [x0, y0, x1, y1] of ROADS) g.append(poly("road", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]));
    g.append(shapes("asphalt", ROADS.map(quad), { style: "fill:url(#asphalt)" }));
    // (lifelike pass 5) the grain lighter on the roads than on the concrete, so the asphalt stays dark
    g.append(shapes("asphalt tex-photo road-tex", ROADS.map(quad), { style: "fill:url(#tx-grain)" }), shapes("asphalt tex-photo", PATHS.map(quad), { style: "fill:url(#tx-grain)" }));
    g.append(shapes("asphalt tex-photo tex-fine", ROADS.map(quad).concat(PATHS.map(quad)), { style: "fill:url(#tx-grain-fine)" }));
    // patched and worn asphalt, so the roads aren't one flat colour up close
    g.append(shapes("patch", [[2.2, 4.74, 2.85, 4.93], [8.05, 5.08, 8.6, 5.27], [12.85, 4.72, 13.3, 4.95], [4.74, 8.35, 4.95, 8.95], [9.73, 0.75, 9.98, 1.4], [10.04, 8.8, 10.27, 9.3], [7.35, 7.2, 7.55, 7.7], [14.2, 5.05, 14.9, 5.26]].map(quad)));
    // (resolution pass, 28 November 2026) the road as an aerial photo shows
    // it: the tyres polish two tracks down every lane and the engines drip a
    // dark line between them; cracks sealed with bitumen; and a concrete
    // gutter inside every kerb, broken at the junctions, with its lip in shadow
    const along = (c, a, b, axis) => (axis ? [P(a, c), P(b, c)] : [P(c, a), P(c, b)]);
    const LANE_C = [[4.79, 1], [5.21, 1], [5.15, 0], [4.85, 0], [10.15, 0], [9.85, 0], [7.45, 0, 5.3], [7.75, 0, 5.3]];
    g.append(strokes("tyre", LANE_C.flatMap(([c, axis, from = S[1]]) => [-0.065, 0.065].map((o) => along(c + o, axis ? S[0] : from, axis ? S[2] : S[3], axis)))));
    g.append(strokes("oil", LANE_C.map(([c, axis, from = S[1]]) => along(c, axis ? S[0] : from, axis ? S[2] : S[3], axis))));
    {
      const rnd = seeded(28), cracks = [];
      for (let n = 0; n < 70; n++) {
        const r = ROADS[n % ROADS.length], ax = r[2] - r[0] > r[3] - r[1];
        let u = r[ax ? 0 : 1] + rnd() * (r[ax ? 2 : 3] - r[ax ? 0 : 1]), v = r[ax ? 1 : 0] + 0.05 + rnd() * (r[ax ? 3 : 2] - r[ax ? 1 : 0] - 0.1);
        const pts = [];
        for (let k = 0, m = 3 + Math.floor(rnd() * 4); k < m; k++) { pts.push(ax ? P(u, v) : P(v, u)); u += (rnd() - 0.3) * 0.09; v += (rnd() - 0.5) * 0.05; }
        cracks.push(pts);
      }
      g.append(strokes("crackseal fine", cracks));
    }
    const kerbRuns = (c, axis, from, to, gaps) => { const out = []; let a = from; for (const [g0, g1] of gaps) { if (g0 > a) out.push([a, g0]); a = Math.max(a, g1); } if (to > a) out.push([a, to]); return out.map(([a, b]) => ({ c, axis, a, b })); };
    const X = [[4.7, 5.3], [9.7, 10.3]], Y = [[4.7, 5.3]];
    const KERBS = [
      ...kerbRuns(4.7, 1, S[0], S[2], X).map((k) => ({ ...k, dir: 1 })), ...kerbRuns(5.3, 1, S[0], S[2], [...X, [7.3, 7.9]].sort((a, b) => a[0] - b[0])).map((k) => ({ ...k, dir: -1 })),
      ...[4.7, 9.7].flatMap((c) => kerbRuns(c, 0, S[1], S[3], Y).map((k) => ({ ...k, dir: 1 }))), ...[5.3, 10.3].flatMap((c) => kerbRuns(c, 0, S[1], S[3], Y).map((k) => ({ ...k, dir: -1 }))),
      { c: 7.3, axis: 0, a: 5.3, b: S[3], dir: 1 }, { c: 7.9, axis: 0, a: 5.3, b: S[3], dir: -1 },
    ];
    const band = ({ c, axis, a, b, dir }, w) => axis ? [P(a, c), P(b, c), P(b, c + dir * w), P(a, c + dir * w)] : [P(c, a), P(c, b), P(c + dir * w, b), P(c + dir * w, a)];
    g.append(shapes("gutter-band", KERBS.map((k) => band(k, 0.034))));
    g.append(strokes("gutter", KERBS.map(({ c, axis, a, b, dir }) => along(c + dir * 0.034, a, b, axis))));
    for (const a of [[P(S[0], 4.7), P(S[2], 4.7)], [P(S[0], 5.3), P(S[2], 5.3)], [P(4.7, S[1]), P(4.7, S[3])], [P(5.3, S[1]), P(5.3, S[3])], [P(9.7, S[1]), P(9.7, S[3])], [P(10.3, S[1]), P(10.3, S[3])], [P(7.3, 5.3), P(7.3, S[3])], [P(7.9, 5.3), P(7.9, S[3])]]) g.append(pl("kerb", a));
    for (const a of [[P(-0.4, 5), P(15.4, 5)], [P(5, -0.4), P(5, 10.4)], [P(10, -0.4), P(10, 10.4)], [P(7.6, 5.4), P(7.6, 10.4)]]) g.append(pl("road-line", a));
    // the light rail's two tracks, set into the main road
    g.append(strokes("tramrail", [4.91, 4.97, 5.03, 5.09].map((y) => [P(S[0], y), P(S[2], y)])));
    // the light rail's overhead: poles on the north footpath with a bracket
    // arm over the tracks, and the contact wire sagging a little between them
    const CAT = [0.0, 1.9, 3.9, 6.9, 8.4, 10.85, 12.5, 14.6];
    for (const x of CAT) g.append(...use("catpole", x, 4.62).nodes);
    g.append(pl("catenary", CAT.flatMap((x, i) => (i ? [[(CAT[i - 1] + x) / 2, 12.8], [x, 13.5]] : [[x, 13.5]])).map(([x, z]) => P(x, 5.0, z))));
    for (const [sym, x, y] of [["crossing-y", 5, 4.1], ["crossing-y", 10, 5.6], ["crossing-x", 3.2, 5], ["crossing-x", 11.6, 5]]) g.append(...use(sym, x, y).nodes);
    // the river passes under the x = 5 road: a water strip, the bridge deck, railings and piers
    g.append(poly("wtr river", [P(4.6, 3.18, -CREEK), P(5.4, 3.45, -CREEK), P(5.4, 4.29), P(4.6, 4.02)]), poly("bank-face", [P(4.6, 3.18), P(5.4, 3.45), P(5.4, 3.45, -CREEK), P(4.6, 3.18, -CREEK)]));
    g.append(poly("culvert-mouth", [P(5.4, 3.5), P(5.4, 4.25), P(5.4, 4.25, -6), P(5.4, 3.5, -6)]));
    g.append(...[0, 1].map((i) => poly("pier", [P(4.65 + i * 0.6, 3.3, 0), P(4.75 + i * 0.6, 3.3, 0), P(4.75 + i * 0.6, 4.15, 0), P(4.65 + i * 0.6, 4.15, 0)])));
    g.append(poly("road deck", [P(4.6, 3.15, 3), P(5.4, 3.15, 3), P(5.4, 4.3, 3), P(4.6, 4.3, 3)]));
    g.append(...rail([[4.68, 3.15], [4.68, 4.3]], 7, { posts: 0.25, cls: "bridge" }).nodes, ...rail([[5.32, 3.15], [5.32, 4.3]], 7, { posts: 0.25, cls: "bridge" }).nodes);
    // street lamps along every road, gully pits at the kerbs, puddles for the storm
    for (const [x, y] of [[1.0, 4.62], [2.6, 4.62], [6.0, 4.62], [8.0, 4.62], [11.2, 4.62], [13.6, 4.62], [4.62, 1.0], [4.62, 2.6], [4.62, 6.2], [4.62, 8.0], [4.62, 9.4], [9.62, 2.2], [9.62, 7.4], [9.62, 9.0], [13.0, 5.38], [1.6, 5.38]]) g.append(...use("lamp", x, y).nodes);
    // (lifelike pass 5, 29 November 2026) the verge outside the city's
    // footpath: an Australian verge is never one even green, so it has dry,
    // straw-coloured patches; street trees along the far edges, varied in
    // size, and low native shrubs and grasses along the near ones, which stay
    // below the districts' edges so they never cover a block
    {
      const rnd = seeded(91), dry = [], wet = [];
      const onRoad = (x, y) => ROADS.some(([x0, y0, x1, y1]) => x > x0 - 0.12 && x < x1 + 0.12 && y > y0 - 0.12 && y < y1 + 0.12);
      const VERGES = [[S[0] + 0.05, -0.58, S[2] - 0.05, -0.26], [-0.58, S[1] + 0.05, -0.26, S[3] - 0.05], [S[0] + 0.05, 10.26, S[2] - 0.05, 10.58], [15.26, S[1] + 0.05, 15.58, S[3] - 0.05]];
      for (const [x0, y0, x1, y1] of VERGES) {
        const len = Math.max(x1 - x0, y1 - y0), alongX = x1 - x0 > y1 - y0;
        for (let k = 0; k < len * 1.6; k++) {
          const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
          if (onRoad(x, y)) continue;
          const [cx, cy] = P(x, y);
          (rnd() < 0.7 ? dry : wet).push(cluster(rnd, 5, cx, cy, alongX ? 9 : 7, 3, 1.4, 3.2));
        }
      }
      g.append(el("path", { class: "dry", d: dry.join("") }), el("path", { class: "lush", d: wet.join("") }));
      const plants = [];
      for (let x = 0.3; x < 15.2; x += 0.55 + rnd() * 0.5) if (!onRoad(x, -0.42)) plants.push(rnd() < 0.25 ? gum(x, -0.42 - rnd() * 0.08) : tree(x, -0.42 - rnd() * 0.08, rnd() < 0.5 ? "s" : "m"));
      for (let y = 0.3; y < 10.2; y += 0.55 + rnd() * 0.5) if (!onRoad(-0.42, y)) plants.push(rnd() < 0.25 ? gum(-0.42 - rnd() * 0.08, y) : tree(-0.42 - rnd() * 0.08, y, rnd() < 0.5 ? "s" : "m"));
      // shrubs in clumps of one to three, with lawn between
      const clump = (x, y, alongX) => { for (let n = 1 + Math.floor(rnd() * 3), i = 0; i < n; i++) { const a = (rnd() - 0.5) * 0.2, b = (rnd() - 0.5) * 0.12; plants.push(use("shrub", alongX ? x + a : x + b, alongX ? y + b : y + a, 0, { cls: "fine", k: 0.75 + rnd() * 0.45 })); } };
      for (let x = -0.2; x < 15.4; x += 0.45 + rnd() * 0.9) if (!onRoad(x, 10.42)) clump(x, 10.42, true);
      for (let y = -0.2; y < 10.4; y += 0.45 + rnd() * 0.9) if (!onRoad(15.42, y)) clump(15.42, y, false);
      const vg = el("g", { class: "verge" }, g);
      plants.sort((a, b) => a.d - b.d).forEach((p) => vg.append(...p.nodes));
    }
    for (const [x, y] of [[4.72, 1.2], [4.72, 3.0], [5.2, 6.4], [6.2, 4.72], [9.72, 7.4], [10.2, 2.0], [12.0, 4.72], [3.2, 5.2], [7.8, 7.0]]) g.append(...use("gully", x, y, 0, { cls: "gully" }).nodes);
    for (const [x, y, rx] of [[2.0, 5.05, 9], [6.6, 4.95, 7], [12.6, 5.1, 10], [4.95, 7.6, 6], [9.95, 1.4, 7], [7.6, 8.6, 5]]) { const [cx, cy] = P(x, y); el("ellipse", { class: "puddle", cx: f(cx), cy: f(cy), rx, ry: rx * 0.42 }, g); }
    // Traffic: every vehicle is a <use> in the overlay that city-traffic.js
    // moves along its lane each frame (November 2026; until then each ran on
    // its own animateMotion at a fixed pace, through red lights), queueing
    // behind the one ahead and stopping at the signals. `at` places each
    // along its lane in tiles; the pace is in tiles a second.
    const t = el("g", { class: "traffic" }, fx);
    // Painted back to front. Beyond the main road a side road's traffic goes
    // under the main road's and on this side of it over, so city-traffic.js
    // moves a vehicle across as it passes the middle of the junction. On the
    // main road the lanes go in order from the far kerb to the near one, and
    // walkers on the far footpaths first, so the vehicles pass in front of them.
    // first, under all of it, the helicopter's shadow and the pool of its searchlight
    const heliGround = el("g", { class: "heli-ground" }, t);
    const [far5, far10, main, near5, near10, x7] = Array.from({ length: 6 }, () => el("g", {}, t));
    const behind = el("g", { class: "walkers", "clip-path": "url(#clip-main)" }, main), behind5 = el("g", { class: "walkers", "clip-path": "url(#clip-x5)" }, far5);
    for (const id of ["E", "TE", "TW", "W"]) LANES[id].far = el("g", {}, main);
    for (const id of ["S5", "N5"]) Object.assign(LANES[id], { far: far5, near: near5 });
    for (const id of ["S10", "N10"]) Object.assign(LANES[id], { far: far10, near: near10 });
    LANES.S7.far = x7;
    // Where the police pull the kids over (city-traffic.js): on the far
    // footpath of the main road, west of the first lights, where nothing
    // stands in front of it. The people there walk in a group of their own
    // under the eastbound traffic: the kids who have got off, the officers,
    // then the bikes they wheel to the trailer.
    const scene = el("g", { class: "pullover", "clip-path": "url(#clip-main)" }, LANES.E.far);
    const KERB = { lane: "E", y: { car: 4.63, bike: 4.65, kid: 4.585, cop: 4.6 }, at: { p1: 2.53, kids: [3.15, 2.87], p2: 4.12 }, kids: KIDS, groups: ["kids", "cops", "bikes"].map((c) => el("g", { class: c }, scene)) };
    const vehicles = [], LEN = { car: 0.3, hatch: 0.3, suv: 0.3, ute: 0.32, merc: 0.31, m3: 0.31, atto: 0.3, van: 0.4, truck: 0.5, tram: 1.1, bike: 0.24 }, PACE = { car: 1.0, hatch: 1.0, suv: 0.97, ute: 0.95, merc: 1.0, m3: 1.04, atto: 0.98, van: 0.95, truck: 0.55, tram: 0.6, bike: 1.2 };
    const vehicle = (sym, lane, at, cls, pace) => {
      // a clip goes on a still wrapper: on the vehicle itself it would move with the vehicle
      const kind = sym.split("-")[0], slot = el("g", { class: "veh-slot" }, LANES[lane].far), v = el("g", { class: `veh${kind === "van" ? " eds" : ""}${cls ? ` ${cls}` : ""}`, style: kind === "bike" ? KIDS[turns.kid++ % KIDS.length] : undefined }, slot);
      el("use", { href: `#${sym}`, style: /^(car|hatch|suv|ute)$/.test(kind) ? `--car:${CARS[turns.car++ % CARS.length]}` : undefined }, v);
      if (kind === "bike") el("use", { href: `#rider-${sym.split("-")[1]}` }, v);
      vehicles.push({ el: v, slot, lane, s: at, len: LEN[kind], speed: pace || PACE[kind], tram: kind === "tram", patrol: cls === "patrol" });
    };
    vehicle("van-e", "E", 0.4); vehicle("suv-e", "E", 3.6); vehicle("van-e", "E", 8.9); vehicle("car-e", "E", 13.0);
    vehicle("hatch-w", "W", 2.7); vehicle("ute-w", "W", 7.5); vehicle("car-w", "W", 13.4);
    // Australian roads: everyone keeps left
    vehicle("van-s", "S5", 3.6); vehicle("ute-s", "S5", 8.6); vehicle("car-n", "N5", 7.6); vehicle("suv-n", "N5", 2.4);
    vehicle("van-n", "N10", 6.9); vehicle("truck-n", "N10", 0.5); vehicle("hatch-s", "S10", 4.7); vehicle("car-s", "S10", 9.6); vehicle("suv-s", "S7", 1.3);
    // the three particular cars, one on each of three roads: the Mercedes
    // heading east on the main road, the M3 west, the Atto up the far side road
    vehicle("merc-e", "E", 6.2); vehicle("m3-w", "W", 10.4); vehicle("atto-n", "N10", 3.7);
    // light rail along the main road, one tram each way
    vehicle("tram-e", "TE", 4.3); vehicle("tram-w", "TW", 13.4);
    // kids on e-bikes: two riding together along the main road, and one on each side road
    vehicle("bike-w", "W", 5.0); vehicle("bike-w", "W", 5.4); vehicle("bike-s", "S10", 1.6); vehicle("bike-n", "N5", 5.0); vehicle("bike-s", "S7", 3.6);
    // people on the footpaths, along the front of the city, the main road
    // and the river road, at a walking pace
    const walk = (route, dur, begin, shirt, parent = t) => {
      const w = el("g", { class: "walker fine", style: dress(shirt) }, parent);
      el("use", { href: "#person" }, w);
      el("animateMotion", { dur: `${dur}s`, begin: `${begin}s`, repeatCount: "indefinite", path: "M" + route.map((p) => `${f(p[0])} ${f(p[1])}`).join("L") }, w);
    };
    const bridge = (a, b) => (a < b ? [P(4.65, 3.05), P(4.65, 3.2, 3), P(4.65, 4.25, 3), P(4.65, 4.4)] : [P(4.65, 4.4), P(4.65, 4.25, 3), P(4.65, 3.2, 3), P(4.65, 3.05)]);
    walk([P(-0.4, 4.65), P(15.4, 4.65)], 120, -10, "#f2c14e", behind);
    walk([P(15.4, 4.65), P(-0.4, 4.65)], 140, -70, "#e7fff9", behind);
    walk([P(-0.4, 10.14), P(15.4, 10.14)], 110, -30, "#38bdf8");
    walk([P(15.4, 10.14), P(-0.4, 10.14)], 130, -90, "#ef4444");
    walk([P(15.14, 10.4), P(15.14, -0.4)], 95, -20, "#8a78c0");
    walk([P(15.14, -0.4), P(15.14, 10.4)], 105, -60, "#5fb4a6");
    walk([P(4.65, -0.4), ...bridge(0, 1), P(4.65, 10.4)], 85, -40, "#fda4af", behind5);
    walk([P(4.65, 10.4), ...bridge(1, 0), P(4.65, -0.4)], 90, -5, "#e7fff9", behind5);
    // (life pass, 28 November 2026) more people out: the south side of the
    // main road, both footpaths of the x = 10 road and the near side road,
    // each behind whatever stands in front of that road
    const behind10 = el("g", { class: "walkers", "clip-path": "url(#clip-x10)" }, far10), behind7 = el("g", { class: "walkers", "clip-path": "url(#clip-x7)" }, x7);
    walk([P(-0.4, 5.35), P(15.4, 5.35)], 135, -25, "#f4f6f2", behind);
    walk([P(15.4, 5.35), P(-0.4, 5.35)], 125, -100, "#38bdf8", behind);
    walk([P(9.65, -0.4), P(9.65, 10.4)], 80, -15, "#ef4444", behind10);
    walk([P(10.35, 10.4), P(10.35, -0.4)], 88, -50, "#f2c14e", behind10);
    walk([P(10.35, -0.4), P(10.35, 10.4)], 92, -78, "#8a78c0", behind10);
    walk([P(5.35, 10.4), P(5.35, -0.4)], 84, -33, "#5fb4a6", behind5);
    walk([P(7.95, 5.4), P(7.95, 10.4)], 44, -12, "#e7fff9", behind7);
    walk([P(7.25, 10.4), P(7.25, 5.4)], 48, -30, "#ef4444", behind7);
    // in a storm more of the EDS fleet is on the road, and moving faster
    vehicle("van-e", "E", 3.0, "patrol", 1.8); vehicle("van-s", "S10", 7.4, "patrol", 1.8); vehicle("van-n", "N5", 1.5, "patrol", 1.8); vehicle("van-w", "W", 10.1, "patrol", 1.8);
    // the lit lamps of each signal head: city-traffic.js sets data-state as the signals cycle
    const sig = el("g", { class: "signals" }, fx);
    const heads = HEADS.map(([x, y, node, axis]) => {
      const [px, py] = P(x, y), h = el("g", { class: "sig", "data-node": node, "data-axis": axis, "data-state": "r", transform: `translate(${f(px)} ${f(py)})` }, sig);
      [["r", -18.8], ["a", -17.2], ["g", -15.6]].forEach(([k, cy]) => el("circle", { class: `lamp lamp-${k}`, cx: 0, cy, r: 0.85 }, h));
      return h;
    });
    // The chase (city-traffic.js): the lanes the kids lead the police along,
    // in order. From one to the next is a left turn at a junction or, where
    // the next runs back the other way, a U-turn beyond the edge of the city.
    // It ends heading east on the main road, where they are caught (KERB).
    const CHASE = ["N10", "W", "S5", "N5", "W", "E"];
    traffic = { lanes: LANES, vehicles, heads, roads: THROUGH, span: SPAN, kerb: KERB, chase: CHASE, heli: { ground: heliGround } };
    return g;
  }

  /* ---- the underground: every pipe, chamber and lateral ---- */
  // The still parts sit under the districts; the flowing dashes live in the
  // overlay, clipped to the roads until "Show the sewer" lifts the clip.
  function under(svg, fx) {
    const g = el("g", { class: "under", id: "under" }, svg);
    const a = el("g", { class: "under-fx" }, fx);
    g.append(poly("ugrid", slabTop));
    drawUnder(g, a);
    return g;
  }
  // The network itself, drawn into a still group and an animated one. The
  // whole-city underground uses it once; a district taken apart draws it
  // again, clipped to its own below-ground block.
  // mains and lane sewers in tile coordinates; CONDUITS adds the rising
  // main, the outfall, the trade-waste connection and the culvert, for the
  // pipe ends cut through a below-ground block's faces
  const MAINS = [
    [[15.3, 5.18], [2.3, 5.18], [2.3, 5.5]],
    [[5.18, 0.2], [5.18, 5.18]], [[5.18, 10.2], [5.18, 5.18]],
    [[10.18, 0.2], [10.18, 5.18]], [[10.18, 10.2], [10.18, 5.18]],
    [[6.78, 0.3], [6.78, 5.18]], [[8.13, 0.3], [8.13, 5.18]],
  ];
  const CONDUITS = [...MAINS, [[6.3, 8.05], [6.3, 7.6], [5.18, 7.6]], [[0.6, 5.6], [0.6, 3.1], [1.45, 2.4]], [[10.85, 7.8], [10.18, 7.8]], [[5.4, 3.9], [9.6, 4.3]]];
  function drawUnder(g, a) {
    const pipes = MAINS.map((p) => p.map(([x, y]) => P(x, y)));
    for (const cls of ["pipe-glow", "pipe"]) for (const p of pipes) g.append(pl(cls, p));
    for (const p of pipes) a.append(pl("pipe-flow", p));
    // house laterals into the lane mains, the rising main from the pump
    // station, the plant outfall, the trade-waste connection, the stormwater
    // culvert with three downpipes wrongly connected to it
    const houses = [[5.7, 0.4], [5.7, 1.4], [5.7, 2.4], [5.7, 3.4], [7.05, 1.4], [7.05, 2.4], [7.05, 3.4], [8.4, 1.4], [8.4, 2.4], [8.4, 3.4], [7.05, 0.4]];
    for (const [hx, hy] of houses) { const mx = hx < 6.5 ? 6.78 : hx < 8 ? [6.78, 8.13][Math.round(hy) % 2] : 8.13; g.append(pl("pipe lat", [P(hx + 0.38, hy + 0.38), P(mx, hy + 0.5)])); }
    a.append(pl("pipe-rising", [P(6.3, 8.05), P(6.3, 7.6), P(5.18, 7.6)]));
    a.append(pl("pipe-out", [P(0.6, 5.6), P(0.6, 3.1), P(1.45, 2.4)]));
    g.append(pl("pipe lat", [P(10.85, 7.8), P(10.18, 7.8)]));
    g.append(pl("culvert", [P(5.4, 3.9), P(9.6, 4.3)]));
    for (const [x, y] of [[6.1, 1.0], [7.4, 2.8], [8.8, 2.9]]) { const to = [x + 0.1, 3.9 + (x - 5.4) * 0.095]; g.append(pl("downpipe", [P(x, y), P(...to)])); const [cx, cy] = P(...to); el("circle", { class: "downpipe-dot", cx: f(cx), cy: f(cy), r: 2.2 }, g); }
    for (const [x, y] of [[5.18, 5.18], [10.18, 5.18], [7.6, 5.18], [12.6, 5.18], [5.18, 2.4], [10.18, 7.8], [3.4, 5.18], [6.78, 1.55], [8.13, 3.05], [6.78, 3.05], [6.78, 0.5], [8.13, 1.0]]) g.append(...use("chamber", x, y, -4).nodes);
    // a cracked joint on the north lateral that lets groundwater in
    const [sx, sy] = P(5.18, 3.6);
    for (const k of [0, 1, 2]) el("path", { class: "seep", d: `M${f(sx - 9 - k * 3)} ${f(sy - 1 + k)}q${f(4 + k)} -4 ${f(8 + k * 2)} 0`, style: `--i:${k}` }, a);
    g.append(seg("crack", [sx - 2, sy - 3], [sx + 2, sy + 2]));
    // a thermistor string hung in the lane main
    g.append(pl("therm", [P(6.78, 3.05), P(6.78, 2.25)]));
    [0, 1, 2, 3, 4].forEach((i) => { const [cx, cy] = P(6.78, 3.05 - i * 0.2); el("circle", { class: "bead", cx: f(cx), cy: f(cy), r: 1.6, style: `--i:${i}` }, a); });
    // the instruments in the pipes: area velocity meters banded to the
    // invert with a cable up to a logger at the chamber, level sensors hung
    // from the lids, a sampler intake at the trade-waste connection
    const Z = -4, ins = el("g", { class: "uins" }, g);
    const ping = (x, y, k) => { const [cx, cy] = P(x, y, Z); el("circle", { class: "ping uping", cx: f(cx), cy: f(cy), r: 4, style: `--d:${(k * 0.7) % 2.6}` }, a); el("circle", { class: "ping-dot", cx: f(cx), cy: f(cy), r: 1.8 }, a); };
    const logger = (x, y) => { const b = box(x + 0.1, y - 0.17, 0.1, 0.1, 5); b.nodes.forEach((n) => ins.appendChild(n)); ins.append(seg("uant", P(x + 0.14, y - 0.12, 4), P(x + 0.14, y - 0.12, 12))); };
    [[5.18, 2.4, "y"], [5.18, 7.8, "y"], [10.18, 2.0, "y"], [10.18, 7.8, "y"], [3.4, 5.18, "x"], [12.6, 5.18, "x"], [7.6, 5.18, "x"], [6.78, 1.55, "y"], [8.13, 1.0, "y"], [14.3, 5.18, "x"], [5.18, 6.4, "y"], [10.18, 6.2, "y"], [6.78, 2.9, "y"], [8.13, 2.0, "y"], [1.2, 5.18, "x"]].forEach(([x, y, ax], k) => {
      const band = ax === "x" ? [P(x, y - 0.14, Z), P(x, y + 0.14, Z)] : [P(x - 0.14, y, Z), P(x + 0.14, y, Z)];
      ins.append(seg("uband", band[0], band[1]));
      const [sx, sy] = P(x, y, Z - 1.5);
      ins.append(poly("usensor", [[sx - 3.2, sy + 1.4], [sx + 3.2, sy + 1.4], [sx + 2, sy - 2], [sx - 2, sy - 2]]));
      ins.append(seg("ucable", P(x, y, Z), P(x + 0.1, y - 0.12, 0)));
      logger(x, y);
      ping(x, y, k);
    });
    [[5.18, 5.18], [10.18, 5.18], [6.78, 0.5], [10.18, 4.0], [5.18, 9.0], [7.6, 5.18], [12.6, 5.18], [10.18, 2.0]].forEach(([x, y], k) => {
      const [tx, ty] = P(x, y, 0), [bx, by] = P(x, y, Z + 1);
      ins.append(seg("ucable", [tx, ty], [bx, by]));
      el("rect", { class: "ulevel", x: f(bx - 2), y: f(by), width: 4, height: 5, rx: .8 }, ins);
      ping(x, y, k + 10);
    });
    { const [sx, sy] = P(10.6, 7.8, Z); ins.append(pl("ucable", [[sx, sy], [sx + 6, sy - 3], [sx + 6, sy - 14]])); el("rect", { class: "ulevel", x: f(sx + 4), y: f(sy - 20), width: 4, height: 6, rx: .8 }, ins); }
  }

  /* ---- districts ---- */
  const ZONES = {
    river: {
      rect: [0, 0, 4.6, 4.6], h: 62,
      build(S) {
        const c = [[-0.6, 0.85], [0, 1.0], [1.2, 1.4], [2.3, 2.3], [3.4, 3.2], [4.6, 3.6]];
        const band = (w) => [...c.map(([x, y]) => P(x, y - w)), ...c.map(([x, y]) => P(x, y + w)).reverse()];
        // (form pass, 19 December 2026) the creek runs in a channel below
        // its banks, not painted on the grass: the water lies `CREEK` under
        // the ground, the north bank's cut face stands over it in shade with
        // its shadow on the water, and the south bank's edge hides the near
        // strip of water, as it would from up here
        const sunk = (w) => [...c.map(([x, y]) => P(x, y - w, -CREEK)), ...c.map(([x, y]) => P(x, y + w)).reverse()];
        const face = [...c.map(([x, y]) => P(x, y - 0.42)), ...c.map(([x, y]) => P(x, y - 0.42, -CREEK)).reverse()];
        const lee = [...c.map(([x, y]) => P(x, y - 0.42, -CREEK)), ...c.map(([x, y]) => P(x - 0.03, y - 0.33, -CREEK)).reverse()];
        const decals = [
          flat("bank", band(0.56)), flat("flood wtr", band(0.8)), flat("wtr river", sunk(0.42)), flat("sheen", sunk(0.42)), flat("ripples", sunk(0.4)),
          flat("bank-lee", lee), flat("bank-face", face), line("bank-lip", c.map(([x, y]) => P(x, y - 0.42))), line("bank-lip bank-lip-s", c.map(([x, y]) => P(x, y + 0.42))),
          // (lifelike pass 3) the footpath round the city crosses the creek on a small concrete bridge
          flat("path-bridge", [P(-0.23, 0.3, 1.2), P(-0.05, 0.3, 1.2), P(-0.05, 1.5, 1.2), P(-0.23, 1.5, 1.2)]), line("rail", [P(-0.06, 0.3, 4.4), P(-0.06, 1.5, 4.4)]),
          line("wtr-line", c.map(([x, y]) => P(x, y - 0.12))), line("wtr-line", c.map(([x, y]) => P(x, y + 0.16))),
          flat("track", [P(4.6, 2.45), P(4.6, 2.7), P(2.75, 2.05), P(2.75, 1.82)]),
          line("contour fine", [P(0.2, 4.4), P(0.9, 3.9), P(2.0, 4.1), P(3.2, 4.45)]), line("contour fine", [P(2.7, 0.2), P(3.3, 0.9), P(4.4, 1.5)]),
          flat("wtr pool", [P(3.25, 0.75), P(3.95, 0.75), P(4.1, 1.15), P(3.6, 1.45), P(3.1, 1.2)]),
        ];
        const vol = [
          ...[[0.6, 3.1, "m"], [1.3, 3.8, "l"], [2.2, 4.1, "m"], [0.5, 4.1, "s"], [3.5, 0.6, "l"], [4.1, 1.3, "m"], [2.6, 0.5, "m"], [4.15, 2.3, "s"], [3.1, 1.5, "m"], [0.3, 2.9, "s"], [0.9, 3.4, "m"], [1.6, 4.25, "s"], [0.25, 3.7, "m"], [3.9, 0.3, "s"], [4.35, 0.9, "s"], [2.0, 0.45, "s"], [3.75, 2.05, "m"], [1.0, 2.5, "s"], [0.45, 1.85, "s"]].map(([x, y, s]) => (s === "s" ? tree(x, y, s) : gum(x, y))),
          ...[[3.3, 0.9], [3.55, 0.85], [3.8, 1.0], [3.95, 1.2], [3.45, 1.3], [3.2, 1.05]].map(([x, y]) => use("reed", x, y, 0, { cls: "fine" })),
          use("bench", 0.7, 3.55, 0, { cls: "fine" }), use("bench", 1.15, 4.3, 0, { cls: "fine" }),
          // weather station: mast, instrument box, solar panel, rain gauge
          box(1.45, 0.45, 0.1, 0.1, 30, { cls: "steel" }), box(1.3, 0.3, 0.4, 0.4, 5, { z: 30, top: "lit", cls: "white" }), use("solar", 1.32, 0.3, 35, { d: 2.2 }),
          cyl(0.75, 0.75, 0.16, 9, { cls: "white" }), item(1.7, el("ellipse", { class: "funnel", cx: f(P(0.75, 0.75, 9)[0]), cy: f(P(0.75, 0.75, 9)[1]), rx: 4.5, ry: 2.2 })),
          // the gauging weir with its stilling well and staff gauge
          box(2.12, 1.88, 0.26, 0.84, 3, { cls: "concrete" }), line("foam", [P(2.46, 1.95), P(2.46, 2.75)], 5.3),
          cyl(1.95, 1.25, 0.14, 12, { cls: "concrete" }), item(3.3, seg("det", P(2.62, 2.78), P(2.62, 2.78, 14)), ...[0, 1, 2, 3, 4].map((i) => seg("det fine", P(2.62, 2.78, 2 + i * 3), [P(2.62, 2.78, 2 + i * 3)[0] + 3, P(2.62, 2.78, 2 + i * 3)[1]]))),
          // footbridge over the upper reach
          box(1.07, 0.85, 0.08, 0.1, 4, { cls: "timber" }), box(1.07, 1.9, 0.08, 0.1, 4, { cls: "timber" }),
          flat("deck", [P(1.03, 0.85, 4), P(1.25, 0.85, 4), P(1.25, 2.0, 4), P(1.03, 2.0, 4)], 3.3),
          rail([[1.05, 0.85], [1.05, 2.0]], 8, { posts: 0.3, cls: "fine", d: 3.31 }), rail([[1.23, 0.85], [1.23, 2.0]], 8, { posts: 0.3, cls: "fine", d: 3.32 }),
          // the plant outfall headwall on the south bank, and a thermistor string in the lower reach
          box(1.38, 2.15, 0.32, 0.2, 4, { cls: "concrete" }), item(3.75, el("ellipse", { class: "mh", cx: f(P(1.54, 2.35, 2)[0]), cy: f(P(1.54, 2.35, 2)[1]), rx: 2.6, ry: 2 })),
          lo(line("therm", [P(3.4, 3.85), P(3.4, 3.25)], 7.3)), lo(item(7.31, ...[0, 1, 2, 3].map((i) => { const [cx, cy] = P(3.4, 3.8 - i * 0.18); return el("circle", { class: "bead", cx: f(cx), cy: f(cy), r: 1.5, style: `--i:${i}` }); }))),
        ];
        const [tx, ty] = P(0.75, 0.75, 11);
        // a kayak paddling the lower reach below the weir, fading in and out at the ends
        const kayak = el("g", { class: "kayak fine", "data-layer": "street" }), kg = el("g", {}, kayak);
        el("use", { href: "#kayak" }, kg);
        el("animateMotion", { dur: "44s", repeatCount: "indefinite", path: "M" + [P(2.6, 2.6), P(3.4, 3.26), P(4.4, 3.6)].map(([a, b]) => `${f(a)} ${f(b)}`).join("L") }, kg);
        el("animate", { attributeName: "opacity", values: "0;1;1;0", keyTimes: "0;.08;.9;1", dur: "44s", repeatCount: "indefinite" }, kg);
        const fx = [...S, el("circle", { class: "tip", cx: f(tx), cy: f(ty), r: 1.6 }), kayak];
        return { decals, vol, fx, cut: [{ type: "bed", x0: 0.9, x1: 1.5 }] };
      },
    },
    sewer: {
      rect: [5.4, 0, 9.6, 4.6], h: 46,
      build(S) {
        const decals = [
          slab(6.6, 0.3, 0.35, 4.15, "lane"), slab(7.95, 0.3, 0.35, 4.15, "lane"),
          ...["pipe-glow", "pipe", "pipe-flow"].flatMap((cls) => [6.78, 8.13].map((x) => line(cls, [P(x, 0.3), P(x, 4.45)]))),
          slab(8.5, 0.3, 1.0, 1.0, "park"),
          // the local oval: boundary line, the cricket pitch in the middle
          flat("oval", ringZ(9.0, 0.8, 0, 0.44, 40)), flat("pitch", [P(8.97, 0.66), P(9.03, 0.66), P(9.03, 0.94), P(8.97, 0.94)]),
          ...[[5.7, 1.1], [5.7, 2.1], [7.05, 2.1], [7.05, 3.1], [8.4, 2.1], [8.4, 3.1]].map(([x, y]) => slab(x + 0.5, y + 0.05, 0.25, 0.22, "drive fine")),
          ...[[5.65, 0.3, 5.65, 4.4], [7.0, 1.3, 7.0, 4.4], [8.35, 1.3, 8.35, 4.4]].map(([a, b, c2, d2]) => line("fence fine", [P(a, b), P(c2, d2)])),
        ];
        const vol = [];
        const kinds = ["px", "py", "h", "py", "px", "h", "py", "h", "px", "py", "px"];
        // terracotta tile on most roofs, slate and Colorbond on the rest; the
        // walls rendered cream or pale grey, and brick on every third house
        const roofs = ["tile", "slate", "tile", "cb-green", "tile", "cb-grey", "tile", "slate", "cb-red", "tile", "cb-grey"];
        [[5.7, 0.4], [5.7, 1.4], [5.7, 2.4], [5.7, 3.4], [7.05, 0.4], [7.05, 1.4], [7.05, 2.4], [7.05, 3.4], [8.4, 1.4], [8.4, 2.4], [8.4, 3.4]].forEach(([x, y], i) => {
          const two = (x === 7.05 && y === 1.4) || (x === 8.4 && y === 2.4), h = two ? 18 : 11, k = kinds[i], o = { roof: roofs[i], cls: i % 3 === 2 ? "brick" : i % 3 === 1 ? "render-2" : undefined };
          const home = k === "px" ? prism(x, y, 0.75, 0.7, h, 7, { gable: "x", ...o }) : k === "py" ? prism(x, y, 0.7, 0.75, h, 6, { gable: "y", ...o }) : house(x, y, 0.75, 0.75, h + 1, 9, o);
          home.nodes.push(...(k === "px" ? homeDetail(x, y, 0.75, 0.7, h, 7, "x", i) : k === "py" ? homeDetail(x, y, 0.7, 0.75, h, 6, "y", i) : homeDetail(x, y, 0.75, 0.75, h + 1, 9, "h", i)).filter(Boolean));
          // a porch over the front door: a lean-to in the roof's material on two posts
          const yd = y + (k === "px" ? 0.7 : 0.75);
          home.nodes.push(poly(`rf rf-s ${roofs[i]}`, [P(x + 0.23, yd, 8.4), P(x + 0.47, yd, 8.4), P(x + 0.47, yd + 0.14, 7.5), P(x + 0.23, yd + 0.14, 7.5)]), strokes("post", [[P(x + 0.25, yd + 0.13), P(x + 0.25, yd + 0.13, 7.5)], [P(x + 0.45, yd + 0.13), P(x + 0.45, yd + 0.13, 7.5)]]));
          vol.push(home);
          // a picket fence along the street front, between the bin and the letterbox
          vol.push(lo(item(x + 0.86 + y + 0.72 + 0.001, strokes("picket", Array.from({ length: 8 }, (_, n) => [P(x + 0.86, y + 0.3 + n * 0.06), P(x + 0.86, y + 0.3 + n * 0.06, 2.4)])), pl("picket", [P(x + 0.86, y + 0.3, 2.1), P(x + 0.86, y + 0.72, 2.1)]))));
          vol.push(flat("door fine", [P(x + 0.28, y + 0.75, 0), P(x + 0.42, y + 0.75, 0), P(x + 0.42, y + 0.75, 6), P(x + 0.28, y + 0.75, 6)], x + 0.75 + y + 0.75 + 0.001));
          if (i % 3 === 0) vol.push(box(x + 0.5, y + 0.12, 0.1, 0.1, 5, { z: h + 3, bias: 0.002, cls: "brick" }));
          if (i % 4 === 1) vol.push(box(x + 0.5, y + 0.05, 0.3, 0.3, 7, { bias: 0.003, cls: "zinc" }));
          // (lifelike pass) a whirlybird turning on every other roof, and
          // shrubs inside the front fence
          const hd = x + 0.75 + y + (k === "px" ? 0.7 : 0.75);
          if (i % 2 === 1) vol.push(use("split", x + 0.08, y + (k === "px" ? 0.7 : 0.75) + 0.004, 0, { cls: "fine", d: hd + 0.006 }));
          if (i % 3 === 0) vol.push(use("vent", ...(k === "px" ? [x + 0.25, y + 0.42, h + 5.6] : k === "py" ? [x + 0.42, y + 0.3, h + 4.8] : [x + 0.45, y + 0.42, h + 8.2]), { d: hd + 0.004 }));
          // (they stand in front of the house's east wall and behind the pickets, so they sort between the two)
          vol.push(lo(use("shrub", x + 0.81, y + 0.4, 0, { cls: "fine", d: x + y + 1.52 })), lo(use("shrub", x + 0.81, y + 0.6, 0, { cls: "fine", d: x + y + 1.53 })));
          if (x < 6) vol.push(lo(use("shrub", 5.52, y + 0.18, 0, { cls: "fine", d: 5.52 + y + 0.18 })), lo(use("shrub", 5.53, y + 0.52, 0, { cls: "fine", d: 5.53 + y + 0.52 })));
        });
        vol.push(
          ...[[8.7, 0.5, "m"], [9.3, 0.6, "s"], [9.2, 1.15, "m"], [6.2, 0.2, "s"], [7.6, 0.2, "s"], [9.0, 4.4, "s"], [6.3, 4.4, "s"], [7.7, 4.4, "s"], [5.5, 4.4, "s"], [9.45, 2.0, "s"], [9.45, 3.2, "s"]].map(([x, y, s]) => tree(x, y, s)),
          use("bench", 8.6, 1.05, 0, { cls: "fine" }),
          ...[[6.78, 0.9], [6.78, 2.3], [6.78, 3.7], [8.13, 1.7], [8.13, 3.95]].map(([x, y]) => use("lamp", x, y, 0, { d: x + y + 0.06 })),
          box(9.2, 4.2, 0.4, 0.16, 5, { top: "lit", cls: "white" }),
          manhole(6.78, 1.55), manhole(8.13, 1.0), manhole(6.78, 0.5), manhole(8.13, 3.05),
          // the EDS crew lowering a flow meter down the open manhole
          manhole(6.78, 3.05, { open: true }),
          item(9.84, ...[[-0.14, 0.12], [0.14, 0.1], [0.02, -0.16]].map(([dx, dy]) => seg("det", P(6.78 + dx, 3.05 + dy), P(6.78, 3.05, 17)))),
          item(9.85, ...cyl(6.78, 3.05, 0.055, 3, { z: 7 }).nodes.map((n, i) => (n.classList.add("meter"), (n.style.fill = ["#6fb8ad", "#479086", "#dbf0ec"][i]), n))),
          use("cone", 6.56, 3.3, 0, { d: 9.88 }), use("cone", 7.0, 2.82, 0, { d: 9.84 }),
          use("crew", 6.6, 2.86, 0, { d: 9.47 }), use("crew", 7.0, 3.26, 0, { d: 10.27 }),
          use("van-y", 6.78, 3.95, 0, { d: 10.75 }),
          // the LIDoTT alarm unit on the next manhole
          box(8.06, 2.98, 0.14, 0.14, 5, { top: "lit", bias: 0.01, cls: "white" }), item(11.2, seg("det", P(8.13, 3.05, 5), P(8.13, 3.05, 14))),
          // footy goals at each end of the oval, and flower beds along the hedges
          use("goal", 9.0, 0.37, 0, { cls: "fine" }), use("goal", 9.0, 1.23, 0, { cls: "fine" }),
          lo(item(0.5, ...["flower flower-a", "flower flower-b"].map((cls, j) => shapes(cls, [[5.7, 1.25], [7.05, 2.25], [8.4, 3.25], [5.7, 3.25], [7.05, 1.25]].flatMap(([hx, hy]) => [[hx + 0.34, hy + 0.02], [hx + 0.4, hy + 0.03], [hx + 0.46, hy + 0.02], [hx - 0.05, hy + 0.03]]).filter((_, n) => n % 2 === j).map(([fx2, fy2]) => { const [px, py] = P(fx2, fy2); return [[px - 1.2, py], [px, py - 0.7], [px + 1.2, py], [px, py + 0.7]]; })))))
        );
        const [sx, sy] = P(8.13, 3.05);
        const fx = [
          el("ellipse", { class: "spill", cx: f(sx), cy: f(sy), rx: 16, ry: 8 }),
          ...[0, 1, 2].map((i) => el("ellipse", { class: "ripple", cx: f(sx), cy: f(sy), rx: 6, ry: 3, style: `--i:${i}` })),
          pl("runoff", [P(8.13, 3.05), P(8.13, 4.7)]),
          ...S,
        ];
        return { decals, vol, fx, cut: [{ type: "pipe", x: 6.78 }, { type: "pipe", x: 8.13 }] };
      },
    },
    cbd: {
      rect: [10.4, 0, 15, 4.6], h: 122,
      build(S) {
        // each tower in its own material: glass, dark glass, sandstone, concrete, brick, rendered white
        const towers = [[10.8, 0.5, 1.1, 1.1, 86, "a", "glass"], [12.4, 0.4, 1.0, 1.0, 118, "b", "glass-dark"], [13.9, 0.6, 0.8, 0.9, 64, "c", "sand"], [10.9, 2.4, 1.2, 0.9, 46, "b", "grey"], [12.6, 2.2, 1.0, 1.2, 72, "a", "glass"], [14.0, 2.5, 0.7, 0.8, 54, "c", "brick"], [14.2, 1.65, 0.5, 0.6, 30, "a", "white"], [11.7, 3.35, 0.7, 0.5, 26, "b", "sand"]];
        const decals = [slab(10.9, 3.75, 1.1, 0.75, "plaza"), slab(10.9, 3.75, 1.1, 0.75, "plaza-pavers")];
        const vol = [
          ...towers.map(([x, y, w, d, h, v, m]) => box(x, y, w, d, h, { win: v, entry: true, cls: m })),
          box(12.55, 0.55, 0.7, 0.7, 20, { z: 118, cls: "glass-dark", win: "b", tier: true }), box(12.75, 0.75, 0.3, 0.3, 8, { z: 138, top: "lit", cls: "white" }),
          // a tower going up on the vacant lot: the concrete frame to its fourth
          // floor behind a hoarding, with a tower crane in safety yellow
          box(11.95, 1.5, 0.55, 0.6, 24, { cls: "concrete", bias: 0.3 }),
          item(11.95 + 0.55 + 1.5 + 0.6 + 0.301, strokes("floor-line", [6, 12, 18].flatMap((zz) => [[P(11.95, 2.1, zz), P(12.5, 2.1, zz)], [P(12.5, 2.1, zz), P(12.5, 1.5, zz)]]))),
          rail([[11.9, 1.45], [12.75, 1.45], [12.75, 2.15], [11.9, 2.15], [11.9, 1.45]], 4, { posts: 0.2, cls: "hoarding fine", d: 14.92 }),
          item(14.95, seg("crane", P(12.68, 1.48), P(12.68, 1.48, 62)), pl("crane", [P(12.9, 1.48, 60), P(12.68, 1.48, 60), P(11.75, 1.48, 60)]), pl("crane-line", [P(12.9, 1.48, 60), P(12.68, 1.48, 68), P(11.75, 1.48, 60)]), seg("crane-line", P(12.05, 1.48, 60), P(12.05, 1.48, 34)), ...box(12.0, 1.44, 0.1, 0.08, 4, { z: 30, cls: "yellow" }).nodes),
          item(14.9, seg("mast", P(12.9, 0.9, 146), P(12.9, 0.9, 162)), el("circle", { class: "blink", cx: f(P(12.9, 0.9, 163)[0]), cy: f(P(12.9, 0.9, 163)[1]), r: 1.8 })),
          box(12.75, 2.35, 0.7, 0.9, 14, { z: 72, cls: "glass", win: "a", tier: true }),
          // (resolution pass) the plant on the roofs: lift motor rooms and
          // condensers, each sorting just after the tower it stands on
          box(10.95, 1.28, 0.3, 0.2, 7, { z: 86, cls: "concrete", bias: 13.5 - 12.73 + 0.01 }),
          box(14.36, 1.18, 0.22, 0.2, 6, { z: 64, cls: "concrete", bias: 16.2 - 15.96 + 0.01 }),
          box(14.42, 2.98, 0.18, 0.18, 5, { z: 54, cls: "concrete", bias: 18.0 - 17.76 + 0.01 }),
          ...[[14.08, 2.62], [14.08, 2.86], [14.08, 3.1]].map(([x, y]) => use("ac", x, y, 54, { d: 18.02 })),
          ...[[11.0, 0.7, 86], [11.5, 1.2, 86], [14.2, 0.8, 64], [12.9, 2.5, 86], [11.3, 2.6, 46]].map(([x, y, z]) => use("ac", x, y, z, { d: x + y + 0.3 })),
          cyl(11.6, 0.6, 0.11, 6, { z: 86, cls: "steel" }), item(14.9, seg("mast", P(14.3, 0.8, 64), P(14.3, 0.8, 78)), seg("mast", P(14.45, 2.65, 54), P(14.45, 2.65, 66))),
          // the plaza: fountain, trees, a kiosk with the Metalog logger, a transit canopy
          cyl(11.45, 4.1, 0.2, 2, { water: true, ring: true, cls: "concrete" }),
          ...[[10.98, 3.85], [11.9, 3.85], [10.98, 4.4], [11.9, 4.4]].map(([x, y]) => jac(x, y)),
          box(12.05, 4.2, 0.25, 0.25, 6, { top: "lit", cls: "white" }),
          slab(12.85, 3.75, 1.6, 0.65, "platform", 1, {}), ...canopy(12.9, 3.8, 1.5, 0.55),
          ...[[10.8, 1.6, 1.1], [12.4, 1.4, 1.0], [13.9, 1.5, 0.8]].map(([x, y, w]) => flat("lit shop", [P(x, y, 0.4), P(x + w, y, 0.4), P(x + w, y, 4), P(x, y, 4)], x + w + y + 0.002)),
          box(14.55, 4.15, 0.1, 0.1, 6, { cls: "red" }), manhole(14.6, 4.35),
          ...[[10.6, 4.45], [13.0, 4.45], [14.6, 1.0], [14.93, 3.42], [12.3, 4.5]].map(([x, y]) => use("lamp", x, y, 0, { d: x + y + 0.06 })),
          ...[[10.6, 0.3, "s"], [11.9, 0.25, "s"], [13.4, 0.3, "s"], [14.8, 0.6, "s"], [14.8, 2.4, "s"], [14.88, 4.36, "s"], [13.6, 4.5, "s"], [12.0, 3.4, "s"]].map(([x, y, s]) => tree(x, y, s)),
          use("car-e", 12.45, 4.45, 0, { d: 17.0 }), use("car-w", 10.65, 4.45, 0, { d: 15.2 }),
          // awnings over the shop fronts, each sorting just after its tower
          ...[[10.8, 1.6, 1.1, 13.5], [12.4, 1.4, 1.0, 14.8], [13.9, 1.5, 0.8, 16.2]].map(([x, y, w, d]) => item(d + 0.003, poly("awning", [P(x + 0.02, y, 5.4), P(x + w - 0.02, y, 5.4), P(x + w - 0.02, y + 0.1, 4.7), P(x + 0.02, y + 0.1, 4.7)]), seg("awning-edge", P(x + 0.02, y + 0.1, 4.7), P(x + w - 0.02, y + 0.1, 4.7)))),
          // (lifelike pass 4) shop signs over the awnings: a coloured panel per
          // shop with its pale lettering, two or three shops to a frontage
          ...[[10.8, 1.6, 1.1, 13.5, ["#1f5d43", "#7a2a30", "#23354f"]], [12.4, 1.4, 1.0, 14.8, ["#b8862f", "#1f5d43"]], [13.9, 1.5, 0.8, 16.2, ["#23354f", "#7a2a30"]]].map(([x, y, w, d, cols]) => {
            const n = cols.length, seg = w / n;
            return item(d + 0.004, ...cols.map((c, i) => poly("shop-sign", onL(x, y, i * seg + 0.04, (i + 1) * seg - 0.04, 5.9, 7.3), { style: `fill:${c}` })), strokes("sign-text", cols.map((_, i) => [P(x + i * seg + seg * 0.3, y, 6.6), P(x + i * seg + seg * 0.7, y, 6.6)])));
          }),
          // a glass sky bridge between the two western towers
          box(11.22, 1.6, 0.3, 0.8, 5.5, { z: 30, cls: "glass" }), item(13.921, poly("pane", onR(11.52, 1.6, 0.03, 0.77, 31, 34.5))),
          // a helipad on the grey tower, and a lit band under the crown of the tallest
          item(15.401, el("ellipse", { class: "helipad", cx: f(P(11.5, 2.95, 46)[0]), cy: f(P(11.5, 2.95, 46)[1]), rx: f(0.25 * TW / Math.SQRT2), ry: f(0.25 * TH / Math.SQRT2) }), strokes("heli-h", [[P(11.42, 2.87, 46), P(11.42, 3.03, 46)], [P(11.58, 2.87, 46), P(11.58, 3.03, 46)], [P(11.42, 2.95, 46), P(11.58, 2.95, 46)]])),
          item(14.801, shapes("crown", [onL(12.4, 1.4, 0.03, 0.97, 113.5, 115.5), onR(13.4, 0.4, 0.03, 0.97, 113.5, 115.5)])),
        ];
        // (lifelike pass 4) the fountain's jets arc up and fall back into the basin
        const [fx0, fy0] = P(11.45, 4.1, 2.4), spray = el("g", { class: "spray", "data-layer": "street" });
        [[-6.4, 2.2], [6.4, 2.2], [-3.6, 3.4], [3.6, 3.4], [0, -2.6]].forEach(([dx, dy], i) => el("path", { d: `M${f(fx0)} ${f(fy0)}Q${f(fx0 + dx * 0.45)} ${f(fy0 - 9 + dy * 0.4)} ${f(fx0 + dx)} ${f(fy0 + dy)}`, style: `animation-delay:${(-i * 0.17).toFixed(2)}s` }, spray));
        el("path", { class: "jet", d: `M${f(fx0)} ${f(fy0)}V${f(fy0 - 10)}` }, spray);
        // (29 November 2026, by request) Bentleys, the accounting firm, has
        // the brick tower on the corner: its name on a dark sign band under
        // the parapet of both faces in view.
        const sign = (cls, txt, pt, right) => { const [ox, oy] = pt, t = el("text", { class: cls, transform: `matrix(0.894 ${right ? -0.447 : 0.447} 0 1 ${f(ox)} ${f(oy)})` }); t.textContent = txt; return t; };
        {
          // the sign as their logo has it (supplied by the user, 29 November
          // 2026): a white panel, the layered orange chevron, the grey name
          const Z0 = 46.4, H = 4.3, CW = 0.085;
          const chev = (pt) => [["firm-chev-a", [[0, 1], [0.45, 1], [1, 0.5], [0.55, 0.5]]], ["firm-chev-c", [[0.55, 0.5], [1, 0.5], [0.45, 0], [0, 0]]], ["firm-chev-b", [[0, 0.74], [0.3, 0.74], [0.64, 0.5], [0.3, 0.26], [0, 0.26], [0.34, 0.5]]]].map(([cls, q]) => poly(cls, q.map(([u, v]) => pt(u * CW, Z0 + v * H))));
          vol.push(item(18.0004, poly("firm-band firm-band-l", onL(14.0, 3.3, 0.03, 0.67, 45.5, 51.5)), poly("firm-band", onR(14.7, 2.5, 0.03, 0.77, 45.5, 51.5)),
            ...chev((a, z) => P(14.06 + a, 3.3, z)), ...chev((a, z) => P(14.7, 3.2 - a, z)),
            sign("firm-sign", "Bentleys", P(14.165, 3.3, 47.3)), sign("firm-sign", "Bentleys", P(14.7, 3.095, 47.3), true), poly("entry", onR(14.7, 2.5, 0.55, 0.69, 0, 5.5))));
        }
        // Boncentric's mobile health clinic, parked beside it for the city
        // staff's health checks: a custom truck body with an entry and an
        // exit door on the kerb side under an awning, steps at each, their
        // blue-to-teal band along the side and the name over it
        {
          const clinic = [], X = 14.48, XW = 14.69, Y0 = 3.46, LEN = 0.6, dd = XW + Y0 + LEN;
          clinic.push(box(X, Y0, 0.21, LEN, 10.6, { cls: "white" }), box(X, Y0 - 0.14, 0.21, 0.14, 7, { cls: "white", bias: -0.001 }));
          clinic.push(item(dd + 0.002,
            shapes("clinic-under", [onR(XW, Y0 - 0.14, 0, LEN + 0.14, 0, 1.3), onL(X, Y0 + LEN, 0, 0.21, 0, 1.3)]),
            ...[Y0 - 0.06, Y0 + 0.3, Y0 + 0.42].map((y) => { const [cx, cy] = P(XW, y, 0.95); return el("ellipse", { class: "clinic-wheel", cx: f(cx), cy: f(cy), rx: 1.15, ry: 1.3 }); }),
            poly("clinic-band", onR(XW, Y0 - 0.14, 0, LEN + 0.14, 1.9, 3.5)), poly("clinic-band", onL(X, Y0 + LEN, 0, 0.21, 1.9, 3.5)),
            shapes("clinic-glass", [onR(XW, Y0 - 0.14, 0.02, 0.11, 4, 6.2), onR(XW, Y0, 0.2, 0.4, 4.4, 6.8)]),
            shapes("clinic-door", [onR(XW, Y0, 0.07, 0.15, 1.3, 7.2), onR(XW, Y0, 0.45, 0.53, 1.3, 7.2), onL(X, Y0 + LEN, 0.06, 0.15, 1.3, 7.2)]),
            // a plain health cross on the back, not their mark
            shapes("clinic-cross", [onL(X, Y0 + LEN, 0.094, 0.116, 8, 9.8), onL(X, Y0 + LEN, 0.065, 0.145, 8.6, 9.2)]),
            // the name as their logo has it on a dark ground (supplied by the
            // user): white on their blue-to-teal, "Bon" heavier, a yellow dot before it
            poly("clinic-band", onR(XW, Y0, 0, LEN, 7.7, 10.6)),
            (() => { const [cx, cy] = P(XW, Y0 + LEN - 0.04, 9.1); return el("ellipse", { class: "clinic-dot", cx: f(cx), cy: f(cy), rx: 0.55, ry: 0.6 }); })(),
            (() => { const t = sign("clinic-sign", "", P(XW, Y0 + LEN - 0.075, 8.3), true); el("tspan", { class: "bon" }, t).textContent = "Bon"; el("tspan", {}, t).textContent = "centric"; return t; })()
          ));
          // the awning over the two doors and a step at each
          clinic.push({ ...box(XW, Y0 + 0.04, 0.05, 0.52, 0.3, { z: 7.5, cls: "clinic-awning", shade: true }), d: dd + 0.003 }, { ...box(XW, Y0 + 0.07, 0.045, 0.08, 1.1, { cls: "grey" }), d: dd + 0.004 }, { ...box(XW, Y0 + 0.45, 0.045, 0.08, 1.1, { cls: "grey" }), d: dd + 0.0041 });
          // a pull-up banner by the exit and the clinician greeting people at the entry
          clinic.push({ ...box(14.93, 4.05, 0.015, 0.09, 5.2, { cls: "clinic-banner" }), d: 14.93 + 4.14 + 0.02 }, use("clinician", 14.77, 3.7, 0, { d: dd + 0.02 }));
          // a parked vehicle: it stays at street level when the district comes apart
          vol.push(...clinic.map(lo));
        }
        // The staff come out of Bentleys' side door, walk to the clinic's entry
        // stooped and grey, are seen inside (out of sight), and come out of
        // the exit door upright with their arms in the air, then walk back
        // to work the long way round. One loop of 32 s each, eight seconds
        // apart; the two figures of each person swap by `visibility`.
        const staff = el("g", { class: "clinic-staff", "data-layer": "street" });
        {
          const STOPS = [[14.74, 3.12, 0], [14.81, 3.14, 0.03], [14.81, 3.56, 0.24], [14.73, 3.58, 0.28], [14.73, 3.95, 0.53], [14.88, 3.98, 0.57], [14.88, 3.16, 0.76], [14.74, 3.12, 0.8], [14.74, 3.12, 1]];
          const values = STOPS.map(([x, y]) => P(x, y).map(f).join(",")).join(";"), keyTimes = STOPS.map((q) => q[2]).join(";");
          ["#f2c14e", "#38bdf8", "#ef4444", "#8fce6a"].forEach((shirt, i) => {
            const w = el("g", { class: "walker clinic-walker", style: dress(shirt) }, staff), begin = `${-i * 8}s`;
            const sad = el("use", { href: "#staff-sad" }, w), happy = el("use", { href: "#staff-happy", class: "happy" }, w);
            el("animate", { attributeName: "visibility", dur: "32s", begin, repeatCount: "indefinite", calcMode: "discrete", values: "visible;hidden", keyTimes: "0;.28" }, sad);
            el("animate", { attributeName: "visibility", dur: "32s", begin, repeatCount: "indefinite", calcMode: "discrete", values: "hidden;visible;hidden", keyTimes: "0;.53;.8" }, happy);
            el("animateTransform", { attributeName: "transform", type: "translate", dur: "32s", begin, repeatCount: "indefinite", values, keyTimes }, w);
          });
        }
        return { decals, vol, fx: [spray, staff, ...S], cut: [{ type: "pipe", x: 12.6 }] };
      },
    },
    plant: {
      rect: [0, 5.4, 4.6, 10], h: 40,
      build(S) {
        const decals = [
          slab(0.2, 5.55, 4.2, 4.3, "siteroad"), slab(0.45, 5.8, 3.7, 3.8, "ground2"),
        ];
        const [ax, ay] = [2.3, 8.2];
        const vol = [
          // inlet works: screening channel, flume, screen house
          box(0.3, 5.7, 1.2, 0.45, 6, { cls: "concrete" }), item(7.66, ...[0, 1, 2, 3, 4].map((i) => seg("det", P(0.45 + i * 0.22, 6.15, 6), P(0.45 + i * 0.22, 6.15, 1)))),
          flat("wtr flume", [P(0.4, 5.78, 6), P(1.4, 5.78, 6), P(1.4, 6.07, 6), P(0.4, 6.07, 6)], 7.66), box(1.55, 5.7, 0.4, 0.45, 9, { top: "lit", clad: true, cls: "zinc" }),
          // two clarifiers with turning scraper arms, launder rings and walkways
          cyl(1.1, 6.55, 0.78, 5, { water: true, arm: true, ring: true, cls: "concrete" }), cyl(1.1, 8.65, 0.78, 5, { water: true, arm: true, ring: true, cls: "concrete" }),
          cyl(1.1, 6.55, 0.12, 3, { z: 5, bias: 0.01, cls: "steel" }), cyl(1.1, 8.65, 0.12, 3, { z: 5, bias: 0.01, cls: "steel" }),
          // the walkways out to each centre: a grated deck under the handrail
          // (over the water, so they sort just after their clarifier)
          ...[6.55, 8.65].map((y) => flat("grate walkway", [P(0.32, y - 0.04, 5.2), P(1.06, y - 0.04, 5.2), P(1.06, y + 0.04, 5.2), P(0.32, y + 0.04, 5.2)], y + 2.22)),
          rail([[0.32, 6.59], [1.1, 6.59]], 8, { posts: 0.26, base: 5.2, cls: "fine safety", d: 8.775 }), rail([[0.32, 8.69], [1.1, 8.69]], 8, { posts: 0.26, base: 5.2, cls: "fine safety", d: 10.875 }),
          // aeration basin with diffusers
          box(ax, ay, 1.5, 1.3, 5, { cls: "concrete" }), flat("wtr aer", [P(ax + 0.12, ay + 0.12, 5), P(ax + 1.38, ay + 0.12, 5), P(ax + 1.38, ay + 1.18, 5), P(ax + 0.12, ay + 1.18, 5)], ax + 1.5 + ay + 1.3 + 0.01),
          line("wtr-line", [P(ax + 0.2, ay + 0.65, 5), P(ax + 1.3, ay + 0.65, 5)], ax + 1.5 + ay + 1.3 + 0.02),
          item(ax + 1.5 + ay + 1.3 + 0.015, ...[0.35, 0.65, 0.95].map((k) => seg("det fine", P(ax + 0.2, ay + k, 5), P(ax + 1.3, ay + k, 5)))),
          // (lifelike pass) foam over the diffuser grids, in rafts along each row
          item(ax + 1.5 + ay + 1.3 + 0.016, ...(() => { const rnd = seeded(12); return [0.35, 0.65, 0.95].flatMap((k) => [0.3, 0.62, 0.98].map((u) => { const [cx, cy] = P(ax + 0.12 + u, ay + k, 5); return el("path", { class: "foam-raft", d: cluster(rnd, 22, cx, cy, 7, 1.6, 0.35, 0.8, [0, 0]) }); })); })()),
          // digesters, the flare and the dosing plant
          cyl(3.0, 6.3, 0.55, 30, { dome: true, bands: 3, cls: "stone" }), cyl(4.0, 7.0, 0.45, 22, { dome: true, bands: 2, cls: "stone" }),
          line("stair fine", [P(2.5, 6.6, 2), P(2.6, 6.5, 10), P(2.75, 6.35, 18), P(2.9, 6.2, 26)], 9.2),
          cyl(4.45, 6.2, 0.07, 34, { cls: "steel" }), box(4.1, 8.3, 0.1, 0.1, 8, { bias: 0.01, cls: "white" }), box(4.3, 8.3, 0.1, 0.1, 8, { bias: 0.011, cls: "white" }), box(4.5, 8.3, 0.1, 0.1, 8, { bias: 0.012, cls: "white" }),
          // chlorine contact tank, admin and laboratory, the ORI sampler cabinet
          box(0.3, 9.3, 1.6, 0.4, 6, { top: "wtr", cls: "concrete" }), item(0.3 + 1.6 + 9.3 + 0.4 + 0.01, seg("det", P(0.8, 9.3, 6), P(0.8, 9.7, 6)), seg("det", P(1.3, 9.3, 6), P(1.3, 9.7, 6))),
          box(3.5, 9.0, 1.0, 0.6, 14, { win: "b", cls: "render" }), flat("lit shop", [P(3.9, 9.6, 0), P(4.1, 9.6, 0), P(4.1, 9.6, 6), P(3.9, 9.6, 6)], 3.5 + 1.0 + 9.0 + 0.6 + 0.002),
          box(3.25, 9.62, 0.25, 0.25, 7, { top: "lit", cls: "white" }),
          // pipe rack linking the process line, the fence, lamps, trees, the service van
          rail([[1.9, 5.95], [2.6, 5.95], [2.6, 8.0], [2.2, 8.0]], 8, { posts: 0.5, cls: "pipe-rack", d: 9.0 }),
          rail([[0.15, 5.5], [4.5, 5.5], [4.5, 9.95]], 5, { posts: 0.55, cls: "fence fine", d: 4.2 }),
          rail([[0.15, 5.5], [0.15, 9.95], [4.5, 9.95]], 5, { posts: 0.55, cls: "fence fine", d: 14.5 }),
          ...[[0.3, 7.6], [1.95, 7.5], [2.0, 9.75], [4.4, 7.9]].map(([x, y]) => use("lamp", x, y, 0, { d: x + y + 0.06 })),
          gum(0.2, 9.9), ...[[4.45, 5.6, "s"], [4.45, 9.85, "s"]].map(([x, y, s]) => tree(x, y, s)),
          use("van-x", 4.05, 9.65, 0, { d: 13.8 }),
        ];
        const [fx0, fy0] = P(4.45, 6.2, 36), bubbles = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [cx, cy] = P(ax + 0.25 + (i % 4) * 0.33, ay + 0.3 + Math.floor(i / 4) * 0.6, 5); return el("circle", { class: "bubble", cx: f(cx), cy: f(cy), r: 1.4, style: `--d:${(i * 0.37) % 2.4}` }); });
        const fx = [el("path", { class: "flare", d: `M${f(fx0 - 1.3)} ${f(fy0)}q1.3 -3.6 1.3 -6q0 2.4 1.3 6z` }), ...bubbles, ...S];
        return { decals, vol, fx, cut: [{ type: "pipe", x: 0.6 }, { type: "bed", x0: 1.0, x1: 1.4 }] };
      },
    },
    pump: {
      rect: [5.4, 5.4, 7.2, 10], h: 34,
      build(S) {
        const decals = [slab(5.55, 5.6, 1.5, 4.3, "ground2"), flat("track", [P(5.4, 8.95), P(5.6, 8.95), P(5.6, 9.2), P(5.4, 9.2)])];
        const vol = [
          rail([[5.55, 5.6], [7.05, 5.6], [7.05, 9.9]], 5, { posts: 0.5, cls: "fence fine", d: 11.1 }), rail([[5.55, 5.6], [5.55, 9.9], [6.5, 9.9]], 5, { posts: 0.5, cls: "fence fine", d: 16.6 }),
          house(5.7, 5.8, 1.15, 1.2, 20, 8, { cls: "brick", roof: "cb-grey" }), flat("door fine", [P(6.1, 7.0, 0), P(6.5, 7.0, 0), P(6.5, 7.0, 12), P(6.1, 7.0, 12)], 5.7 + 1.15 + 5.8 + 1.2 + 0.001),
          cyl(5.75, 5.85, 0.04, 26, { cls: "steel" }), cyl(5.6, 6.1, 0.05, 24, { cap: true, cls: "steel" }),
          line("det", [P(6.3, 7.0), P(6.3, 7.5)], 13.4),
          // the wet well with its two pumps and run lights
          cyl(6.3, 8.05, 0.6, 5, { water: "well", cls: "concrete" }),
          use("pump-dome", 6.12, 7.92, 5, { d: 14.08, style: "--mat:#4f6f85" }), use("pump-dome", 6.48, 8.18, 5, { d: 14.7, style: "--mat:#4f6f85" }),
          cyl(6.8, 6.6, 0.35, 10, { bands: 1, rail: true, cls: "steel" }), box(6.85, 8.6, 0.3, 0.3, 4, { cls: "white" }), item(16.06, el("circle", { class: "det", cx: f(P(6.95, 8.75, 4)[0]), cy: f(P(6.95, 8.75, 4)[1]), r: 1.6 }), el("circle", { class: "det", cx: f(P(7.05, 8.75, 4)[0]), cy: f(P(7.05, 8.75, 4)[1]), r: 1.6 })),
          box(6.4, 9.3, 0.5, 0.3, 7, { cls: "zinc" }),
          // the control cabinet with the Pump Station Manager, its antenna and solar panel
          box(5.75, 9.1, 0.4, 0.4, 12, { top: "lit", cls: "white" }), item(15.66, seg("mast", P(6.1, 9.15, 12), P(6.1, 9.15, 32)), el("circle", { class: "blink", cx: f(P(6.1, 9.15, 33)[0]), cy: f(P(6.1, 9.15, 33)[1]), r: 1.6 })), use("solar", 5.78, 9.2, 12, { d: 15.67 }),
          use("van-y", 5.62, 9.5, 0, { d: 15.2 }), use("crew", 5.95, 9.6, 0, { d: 15.6 }),
          tree(5.5, 6.9, "s"), tree(7.1, 9.6, "s"),
        ];
        const run = [[6.12, 7.92], [6.48, 8.18]].map(([x, y], i) => { const [cx, cy] = P(x, y, 10); return el("circle", { class: i ? "run" : "run run-a", cx: f(cx), cy: f(cy), r: 1.4, style: `--i:${i}` }); });
        return { decals, vol, fx: [...run, ...S], cut: [{ type: "well", x: 6.3 }] };
      },
    },
    ops: {
      rect: [8.0, 5.4, 9.6, 10], h: 84,
      build(S) {
        const decals = [slab(8.3, 9.2, 1.2, 0.7, "yard", 0, { style: "fill:url(#bays)" }), slab(8.2, 8.25, 1.1, 0.95, "ground2")];
        const hub = P(8.8, 6.5, 78);
        const vol = [
          box(8.25, 5.8, 1.1, 2.3, 44, { win: "c", cls: "eds" }), flat("lit", [P(9.35, 6.6, 0.4), P(9.35, 7.3, 0.4), P(9.35, 7.3, 9), P(9.35, 6.6, 9)], 8.25 + 1.1 + 5.8 + 2.3 + 0.002),
          // (lifelike pass 6) the entry canopy with its thickness, a shadow on the footpath and two posts
          { ...box(9.35, 6.5, 0.25, 0.9, 1, { z: 9, cls: "timber", shade: true }), d: 8.25 + 1.1 + 5.8 + 2.3 + 0.003 },
          item(8.25 + 1.1 + 5.8 + 2.3 + 0.0031, seg("canopy-post", P(9.57, 6.56), P(9.57, 6.56, 9)), seg("canopy-post", P(9.57, 7.34), P(9.57, 7.34, 9))),
          // the EDS wordmark lit on the south face, skewed into the wall like the vans' livery
          item(8.25 + 1.1 + 5.8 + 2.3 + 0.0035, (() => { const [ox, oy] = P(8.42, 8.1, 33), t = el("text", { class: "eds-sign", transform: `matrix(0.894 0.447 0 1 ${f(ox)} ${f(oy)})` }); t.textContent = "EDS"; return t; })()),
          item(8.25 + 1.1 + 5.8 + 2.3 + 0.004, ...[0, 1, 2].flatMap((i) => [0, 1].map((j) => poly("screen", [P(8.4 + i * 0.3, 8.1, 20 + j * 9), P(8.62 + i * 0.3, 8.1, 20 + j * 9), P(8.62 + i * 0.3, 8.1, 27 + j * 9), P(8.4 + i * 0.3, 8.1, 27 + j * 9)], { style: `--i:${i + j * 3}` })))),
          // everything on the roof sorts just after the building (x + w + y + d = 17.45)
          ...[[8.4, 6.0, 44], [8.4, 6.5, 44], [8.4, 7.0, 44], [8.4, 7.5, 44]].map(([x, y, z]) => use("solar", x, y, z, { d: 17.46 + (x + y) * 0.001 })),
          use("ac", 8.95, 7.6, 44, { d: 17.49 }), use("ac", 8.95, 7.2, 44, { d: 17.485 }),
          item(17.5, seg("mast", P(8.8, 6.5, 44), P(8.8, 6.5, 76), { style: "stroke-width:2" }), seg("mast", P(8.72, 6.42, 58), P(8.88, 6.58, 58)), seg("mast", P(8.72, 6.42, 66), P(8.88, 6.58, 66)), seg("mast", P(8.74, 6.44, 72), P(8.86, 6.56, 72))),
          use("dish", 8.8, 6.5, 62, { d: 17.51 }), use("dish", 8.86, 6.56, 70, { d: 17.52 }),
          item(17.53, el("ellipse", { class: "hub", cx: f(hub[0]), cy: f(hub[1]), rx: 16, ry: 10 }), el("circle", { class: "beacon", cx: f(hub[0]), cy: f(hub[1]), r: 4 }), el("circle", { class: "blink", cx: f(hub[0]), cy: f(hub[1] - 2), r: 1.8 })),
          box(8.3, 8.3, 0.9, 0.8, 18, { top: "lit", clad: true, cls: "zinc" }), flat("door fine", [P(8.55, 9.1, 0), P(8.95, 9.1, 0), P(8.95, 9.1, 11), P(8.55, 9.1, 11)], 8.3 + 0.9 + 8.3 + 0.8 + 0.001),
          // the EDS fleet parked nose-in, side by side, so each van's logo shows
          ...[[8.5, 9.4], [8.8, 9.4], [9.1, 9.4]].map(([x, y], i) => use("van-y", x, y, 0, { d: x + y + 0.2, cls: i === 2 ? "yard-van" : undefined })), use("car-e", 8.5, 9.68, 0, { d: 18.4 }), use("car-e", 8.9, 9.68, 0, { d: 18.8 }),
          item(19.3, ...[[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([dx, dy]) => seg("mast", P(9.4 + dx, 9.7 + dy), P(9.4, 9.7, 40))), ...[12, 24, 34].map((z) => pl("mast fine", [P(9.3, 9.6, z), P(9.5, 9.6, z), P(9.5, 9.8, z), P(9.3, 9.8, z), P(9.3, 9.6, z)])), el("circle", { class: "blink", cx: f(P(9.4, 9.7, 41)[0]), cy: f(P(9.4, 9.7, 41)[1]), r: 1.6 })),
          ...[[8.15, 5.6], [9.5, 8.6], [8.1, 9.6]].map(([x, y]) => use("lamp", x, y, 0, { d: x + y + 0.06 })),
          tree(9.5, 5.6, "s"), tree(8.1, 8.2, "s"),
        ];
        return { decals, vol, fx: [...S], cut: [] };
      },
    },
    industry: {
      rect: [10.4, 5.4, 15, 10], h: 66,
      build(S) {
        const decals = [
          slab(13.35, 5.55, 1.5, 0.7, "yard", 0, { style: "fill:url(#bays)" }), slab(10.6, 9.35, 1.1, 0.5, "yard", 0, { style: "fill:url(#bays)" }),
          flat("zone-line fine", [P(10.42, 7.4), P(11.8, 7.4), P(11.8, 8.05), P(10.42, 8.05)]),
          // (lifelike pass 7) the hardstand laid in saw-cut panels, a painted
          // walkway along the shed, bay lines at the dock and oil where the
          // trucks stand
          lo(item(0.3, strokes("sawcut fine", [...Array.from({ length: 9 }, (_, i) => [P(10.4 + i * 0.5, 5.45), P(10.4 + i * 0.5, 9.95)]), ...Array.from({ length: 9 }, (_, i) => [P(10.45, 5.5 + i * 0.5), P(14.95, 5.5 + i * 0.5)])]))),
          lo(item(0.5, strokes("walkline", [[P(10.85, 8.0), P(13.2, 8.0)], [P(10.85, 8.1), P(13.2, 8.1)]]), strokes("dockline", [0, 1, 2, 3].map((i) => [P(10.92 + i * 0.8, 7.42), P(10.92 + i * 0.8, 7.95)])), el("path", { class: "drip", d: [11.3, 12.3].map((x) => { const [cx, cy] = P(x, 7.7); return `${disc(cx - 2, cy, 2.6, 0.5)}${disc(cx + 3, cy + 1, 1.6, 0.5)}`; }).join("") }))),
        ];
        const vol = [
          // (lifelike pass 6) a concrete apron in front of the roller doors, scuffed by the trucks
          lo(item(0.4, poly("apron", [P(10.85, 7.4), P(13.35, 7.4), P(13.35, 7.95), P(10.85, 7.95)]), strokes("scuff", [0, 1, 2].flatMap((i) => [[P(11.15 + i * 0.8, 7.42), P(11.1 + i * 0.8, 7.93)], [P(11.35 + i * 0.8, 7.42), P(11.4 + i * 0.8, 7.93)]])))),
          // the big shed with roof monitors and roller doors, trucks at its dock
          ribbed(box(10.8, 5.8, 2.6, 1.6, 22, { clad: true, cls: "zinc" }), 10.8, 5.8, 2.6, 1.6, 22), ...[0, 1, 2].map((i) => box(10.95 + i * 0.85, 5.95, 0.55, 1.3, 6, { z: 22, bias: 0.02 + i * 0.001, clad: true, cls: "zinc" })),
          item(10.8 + 2.6 + 5.8 + 1.6 + 0.002, ...[0, 1, 2].map((i) => { const q = [P(11.0 + i * 0.8, 7.4, 0), P(11.5 + i * 0.8, 7.4, 0), P(11.5 + i * 0.8, 7.4, 12), P(11.0 + i * 0.8, 7.4, 12)]; return [poly("door blue-door", q), poly("slats", q)]; })),
          // (lifelike pass 7) a precast dado round the shed's foot and downpipes off its gutter
          item(10.8 + 2.6 + 5.8 + 1.6 + 0.0015, shapes("dado", [onL(10.8, 7.4, 0, 2.6, 0, 2.4), onR(13.4, 5.8, 0, 1.6, 0, 2.4)]), strokes("splash", [[P(10.8, 7.4, 0.3), P(13.4, 7.4, 0.3), P(13.4, 5.8, 0.3)]]), strokes("dpipe", [...[0.05, 0.9, 1.75, 2.55].map((a) => [P(10.8 + a, 7.4, 21.5), P(10.8 + a, 7.4, 0.4)]), ...[0.4, 1.2].map((a) => [P(13.4, 5.8 + a, 21.5), P(13.4, 5.8 + a, 0.4)])])),
          use("truck-x", 12.3, 7.65, 0, { d: 20.1 }), use("truck-x", 11.3, 7.65, 0, { d: 19.1 }),
          // the sawtooth works and its office
          ...[0, 1, 2].map((i) => prism(13.3 + i * 0.43, 7.9, 0.43, 1.3, 16, 6, { gable: "y", skylight: true, bias: i * 0.001, cls: "brick", roof: "cb-grey" })), box(13.3, 9.2, 1.3, 0.35, 16, { win: "a", cls: "render" }),
          // the stacks and the tank farm inside its bund
          cyl(13.95, 6.2, 0.17, 58, { stripes: [3, 9], bands: 4, soot: true, cls: "concrete" }), cyl(14.6, 6.55, 0.17, 46, { stripes: [3, 9], bands: 3, soot: true, cls: "concrete" }), line("ladder fine", [P(14.1, 6.2, 2), P(14.1, 6.2, 56)], 20.5), line("ladder fine", [P(14.6, 6.7, 2), P(14.6, 6.7, 44)], 21.4),
          box(10.75, 8.1, 2.4, 0.06, 3, { cls: "concrete" }), box(10.75, 8.1, 0.06, 1.75, 3, { bias: 0.001, cls: "concrete" }), box(13.1, 8.1, 0.06, 1.75, 3, { cls: "concrete" }), box(10.75, 9.8, 2.4, 0.06, 3, { cls: "concrete" }),
          cyl(11.3, 8.7, 0.5, 18, { bands: 2, rail: true, cls: "steel" }), cyl(12.5, 8.7, 0.5, 18, { bands: 2, rail: true, cls: "steel" }), cyl(11.9, 9.45, 0.28, 12, { bands: 1, cls: "blue" }), cyl(12.85, 9.5, 0.22, 10, { bands: 1, cls: "green" }), box(12.35, 9.55, 0.25, 0.2, 5, { cls: "white" }),
          rail([[11.3, 8.1], [11.3, 7.6], [12.4, 7.6]], 9, { posts: 0.5, cls: "pipe-rack", d: 19.8 }),
          // cooling tower, gate kiosk, weighbridge, gantry and fence
          box(14.3, 9.2, 0.5, 0.5, 14, { cls: "concrete" }), item(14.3 + 0.5 + 9.2 + 0.5 + 0.001, ...[3, 6, 9].map((z) => seg("det fine", P(14.3, 9.7, z), P(14.8, 9.7, z)))),
          slab(10.5, 6.6, 0.4, 0.75, "track"), box(10.5, 6.9, 0.25, 0.25, 7, { top: "lit", cls: "white" }),
          box(13.55, 5.6, 0.08, 0.08, 20, { cls: "yellow" }), box(14.55, 5.6, 0.08, 0.08, 20, { bias: 0.001, cls: "yellow" }), (solid(13.59, 5.64, [P(13.59, 5.64, 18.8), P(14.59, 5.64, 18.8), P(14.59, 5.64, 21.2), P(13.59, 5.64, 21.2)]), item(20.4, seg("crane", P(13.59, 5.64, 20), P(14.59, 5.64, 20)))),
          rail([[10.45, 5.45], [14.95, 5.45]], 5, { posts: 0.6, cls: "fence fine", d: 11 }), rail([[14.95, 5.45], [14.95, 9.95]], 5, { posts: 0.6, cls: "fence fine", d: 25 }),
          // the trade-waste discharge point: inspection chamber, sampling kiosk, meter cabinet
          manhole(10.85, 7.8), box(10.45, 7.45, 0.3, 0.3, 12, { top: "lit", cls: "white" }), box(11.5, 7.85, 0.2, 0.2, 7, { cls: "zinc" }),
          ...[[10.7, 9.45], [10.95, 9.45], [11.2, 9.45], [11.45, 9.45]].map(([x, y]) => use("car-s", x, y, 0, { d: x + y + 0.2 })),
          ...[[10.6, 5.6], [14.8, 7.9], [12.7, 9.9]].map(([x, y]) => use("lamp", x, y, 0, { d: x + y + 0.06 })),
          gum(14.85, 9.4), tree(10.5, 8.6, "s"), tree(12.0, 5.55, "s"),
        ];
        const smoke = [];
        [[13.95, 6.2, 58], [14.6, 6.55, 46], [14.55, 9.45, 14]].forEach(([x, y, z], k) => {
          const [cx, cy] = P(x, y, z + 3);
          for (let i = 0; i < (k === 2 ? 2 : 3); i++) smoke.push(el("circle", { class: k === 2 ? "smoke steam" : "smoke", cx: f(cx), cy: f(cy), r: 4, style: `animation-delay:${(i * 1.2 + k * 0.5).toFixed(1)}s;transform-box:fill-box;transform-origin:center` }));
        });
        return { decals, vol, fx: [...smoke, ...S], cut: [{ type: "pipe", x: 10.85 }] };
      },
    },
  };

  /* ---- the detail pass: small things, placed by the dozen ---- */
  const many = (sym, list, o = {}) => list.map(([x, y, z = 0]) => use(sym, x, y, z, { ...o, d: (o.d ?? x + y) + (z ? 0.3 : 0.05) }));
  const DETAIL = {
    river: () => [
      ...many("rock", [[0.35, 1.7], [0.9, 0.55], [1.7, 0.95], [2.0, 2.95], [2.9, 2.55], [3.9, 2.85], [4.3, 4.2], [1.45, 2.05], [3.05, 3.85]], { cls: "fine" }),
      ...many("reed", [[0.55, 1.55], [2.85, 3.75], [3.15, 3.95], [4.4, 4.25], [0.2, 1.45]], { cls: "fine" }),
      ...[[2.35, 0.3, "s"], [4.45, 1.85, "s"], [0.75, 4.4, "s"]].map(([x, y, k]) => tree(x, y, k)), gum(2.55, 4.4), gum(1.75, 3.55),
      house(3.95, 4.05, 0.3, 0.3, 5, 4, { roof: "cb-green" }), slab(4.1, 2.2, 0.45, 0.5, "track"), use("suv-s", 4.2, 2.3, 0, { d: 6.7 }), use("hatch-s", 4.4, 2.45, 0, { d: 7.05 }),
      rail([[0.5, 0.45], [1.75, 0.45], [1.75, 1.05], [0.5, 1.05], [0.5, 0.45]], 4, { posts: 0.3, cls: "fence fine", d: 2.9 }),
      use("antenna", 1.95, 1.25, 12, { d: 3.3 }), ...many("bollard", [[0.95, 2.25], [1.15, 2.25], [1.35, 2.25]], { cls: "fine" }), use("swing", 1.35, 2.95, 0, { cls: "fine" }),
      ...many("sign", [[4.45, 2.35], [0.4, 0.4]], { cls: "fine" }), use("bench", 2.75, 1.65, 0, { cls: "fine" }),
      lo(flat("bank", [P(2.75, 2.75), P(3.1, 2.85), P(3.2, 3.05), P(2.8, 3.0)])),
      // street trees on the main road's north footpath
      ...[[0.5, 4.57], [1.45, 4.57], [2.3, 4.57]].map(([x, y]) => tree(x, y, "s")),
    ],
    sewer: () => [
      ...many("solar", [[5.85, 0.55, 14], [7.2, 2.55, 14], [8.55, 3.55, 14], [5.85, 2.55, 14]]),
      ...many("antenna", [[6.1, 1.75, 17], [7.4, 3.75, 17], [8.75, 1.75, 23], [6.1, 3.75, 17], [7.45, 0.75, 17]], { cls: "fine" }),
      ...many("letterbox", [[6.5, 1.15], [6.5, 2.15], [7.85, 2.15], [7.85, 3.15], [9.2, 2.15], [9.2, 3.15]], { cls: "fine" }),
      ...many("bin", [[6.55, 0.55], [6.55, 2.6], [7.9, 1.6], [7.9, 3.6], [9.25, 1.6], [9.25, 3.65]], { cls: "fine" }),
      ...["ute-s", "car-s", "suv-s"].map((k, i) => { const [x, y] = [[6.6, 1.1], [7.95, 3.1], [9.3, 2.1]][i]; return use(k, x, y, 0, { d: x + y + 0.2 }); }),
      ...many("hedge", [[5.7, 1.25], [7.05, 2.25], [8.4, 3.25], [5.7, 3.25], [7.05, 1.25]], { cls: "fine" }),
      ...many("sign", [[6.6, 4.45], [8.0, 4.45]], { cls: "fine" }), use("bench", 9.38, 1.18, 0, { cls: "fine" }),
      // Australian backyards: rainwater tanks, Hills Hoists, a pool
      ...[[6.32, 1.26, "#7d8a6e"], [7.67, 2.26, "#d4cdb8"], [9.02, 3.26, "#4d5357"], [6.32, 3.26, "#a39c87"], [7.67, 0.26, "#3f5444"]].map(([x, y, c]) => use("tank-rw", x, y, 0, { d: x + y + 0.05, style: `--tank:${c}` })),
      ...many("hoist", [[6.3, 0.2], [7.45, 1.2], [8.8, 2.2]], { cls: "fine" }),
      slab(5.78, 0.05, 0.3, 0.2, "pool-coping"), slab(5.8, 0.065, 0.26, 0.17, "pool-b"), slab(5.8, 0.065, 0.26, 0.17, "pool-deep"),
      ...[[6.35, 2.95, "s"], [7.75, 1.0, "s"], [9.15, 2.95, "s"], [9.1, 0.4, "s"], [9.5, 0.95, "s"]].map(([x, y, k]) => tree(x, y, k)),
      jac(6.35, 0.95), jac(7.75, 2.95),
      ...many("lamp", [[6.78, 4.3], [8.13, 0.55]]),
      // street trees and a tram shelter on the main road's north footpath
      ...[[7.65, 4.57], [9.25, 4.57]].map(([x, y]) => tree(x, y, "s")), ...shelter(7.05),
      // a concrete path from each porch to the street, kerbs and asphalt on the lanes, a trampoline in a back yard
      lo(item(0.6, shapes("drive", [[5.7, 0.4, "px"], [5.7, 1.4, "py"], [5.7, 2.4, "h"], [5.7, 3.4, "py"], [7.05, 0.4, "px"], [7.05, 1.4, "h"], [7.05, 2.4, "py"], [7.05, 3.4, "h"], [8.4, 1.4, "px"], [8.4, 2.4, "py"], [8.4, 3.4, "px"]].map(([x, y, k]) => { const yd = y + (k === "px" ? 0.7 : 0.75) + 0.14; return [P(x + 0.31, yd), P(x + 0.39, yd), P(x + 0.39, y + 0.97), P(x + 0.31, y + 0.97)]; })))),
      // (flat on the ground, so they sort first: at 10.9 the kerbs drew across the roofs)
      lo(item(0.61, shapes("asphalt", [[6.6, 0.3, 6.95, 4.45], [7.95, 0.3, 8.3, 4.45]].map(([x0, y0, x1, y1]) => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]), { style: "fill:url(#asphalt)" }))),
      lo(item(0.62, strokes("kerb", [6.6, 6.95, 7.95, 8.3].map((x) => [P(x, 0.3), P(x, 4.45)])))),
      lo(item(0.7, el("ellipse", { class: "tramp", cx: f(P(7.6, 3.24)[0]), cy: f(P(7.6, 3.24)[1]), rx: 5.2, ry: 2.6 }), el("ellipse", { class: "tramp-mat", cx: f(P(7.6, 3.24)[0]), cy: f(P(7.6, 3.24)[1] - 0.4), rx: 4.2, ry: 2.1 }))),
      ...["hatch-s", "ute-s"].map((k, i) => { const [x, y] = [[6.6, 2.1], [7.95, 1.1]][i]; return use(k, x, y, 0, { d: x + y + 0.2 }); }),
    ],
    cbd: () => [
      box(13.35, 1.55, 0.45, 0.5, 34, { win: "b", cls: "glass" }), box(10.5, 1.85, 0.3, 0.4, 20, { win: "a", cls: "glass" }),
      ...many("antenna", [[11.3, 0.9, 86], [12.95, 0.6, 138], [14.3, 2.9, 54]], { cls: "fine" }),
      cyl(13.0, 2.95, 0.1, 5, { z: 72, cls: "steel" }), cyl(14.3, 1.0, 0.09, 5, { z: 64, cls: "steel" }),
      ...many("car-e", [[11.4, 4.45], [13.6, 4.45], [14.2, 4.45]]), ...many("car-s", [[14.8, 1.5]]),
      ...many("bollard", [[10.95, 3.72], [11.2, 3.72], [11.45, 3.72], [11.7, 3.72], [11.95, 3.72]], { cls: "fine" }),
      ...many("bin", [[11.0, 4.45], [12.4, 3.75], [13.2, 4.5]], { cls: "fine" }), ...many("sign", [[10.6, 2.3], [12.3, 1.4]], { cls: "fine" }),
      use("bench", 11.1, 4.2, 0, { cls: "fine" }), use("bench", 11.65, 4.2, 0, { cls: "fine" }),
      ...many("flag", [[12.95, 3.7], [13.25, 3.7]], { cls: "fine" }), ...many("ac", [[12.6, 2.4, 86], [13.95, 0.75, 64], [11.0, 2.55, 46]]),
      ...[[13.0, 1.3, "s"], [14.9, 1.9, "s"], [11.5, 2.2, "s"], [13.7, 3.6, "s"]].map(([x, y, k]) => tree(x, y, k)),
      ...[[12.9, 4.57], [14.1, 4.57]].map(([x, y]) => tree(x, y, "s")), ...shelter(11.95),
      // parapet rails along the roof edges, each sorting just after its tower
      rail([[10.8, 1.6], [11.9, 1.6], [11.9, 0.5]], 88, { posts: 0.22, base: 86, cls: "fine", d: 13.501 }),
      rail([[10.9, 3.3], [12.1, 3.3], [12.1, 2.4]], 48, { posts: 0.22, base: 46, cls: "fine", d: 15.4015 }),
      rail([[14.0, 3.3], [14.7, 3.3], [14.7, 2.5]], 56, { posts: 0.22, base: 54, cls: "fine", d: 18.001 }),
      // the window-washing gantry on the tallest tower: its hoist on the parapet, the cradle part way down the face
      { ...box(12.95, 1.28, 0.12, 0.08, 3, { z: 118, cls: "yellow" }), d: 14.802 },
      item(14.803, strokes("crane-line", [[P(12.97, 1.4, 118), P(12.97, 1.4, 72.2)], [P(13.05, 1.4, 118), P(13.05, 1.4, 72.2)]])),
      { ...box(12.94, 1.37, 0.14, 0.03, 2.2, { z: 70, cls: "yellow" }), d: 14.804 },
    ],
    plant: () => [
      rail([[2.42, 8.32], [3.68, 8.32], [3.68, 9.38], [2.42, 9.38], [2.42, 8.32]], 8, { posts: 0.35, cls: "fine safety", d: 13.2 }),
      rail([[0.3, 9.3], [1.9, 9.3]], 9, { posts: 0.4, cls: "fine safety", d: 11.3 }),
      rail([[3.55, 6.3], [3.55, 5.95], [4.45, 5.95]], 10, { posts: 0.45, cls: "pipe-rack", d: 10.9 }),
      box(2.1, 6.55, 0.5, 0.35, 8, { cls: "zinc" }), box(2.0, 7.2, 0.4, 0.4, 6, { top: "lit", cls: "white" }),
      ...many("bollard", [[0.4, 5.6], [0.7, 5.6], [1.0, 5.6], [1.3, 5.6], [4.2, 9.85], [3.9, 9.85]], { cls: "fine" }),
      ...many("bin", [[3.4, 9.7], [1.95, 6.2]], { cls: "fine" }), ...many("sign", [[0.3, 6.4], [4.4, 8.9]], { cls: "fine" }),
      use("car-e", 3.6, 9.72, 0, { d: 13.5 }), ...many("pallet", [[4.15, 9.1], [4.3, 9.1]], { cls: "fine" }),
      ...[[0.2, 6.9, "s"], [0.2, 8.4, "s"], [2.6, 9.9, "s"], [4.45, 7.3, "s"]].map(([x, y, k]) => tree(x, y, k)),
      item(7.5, ...[0, 1, 2].map((i) => el("circle", { class: "det fine", cx: f(P(0.5 + i * 0.35, 6.3, 7)[0]), cy: f(P(0.5 + i * 0.35, 6.3, 7)[1]), r: 1.6 }))),
      // a transformer yard inside its own fence, and the marked car park by the laboratory
      rail([[3.65, 5.58], [4.25, 5.58], [4.25, 5.88], [3.65, 5.88], [3.65, 5.58]], 4, { posts: 0.15, cls: "fence fine", d: 10.14 }),
      ...many("transformer", [[3.72, 5.66], [3.98, 5.66]]),
      slab(2.4, 9.55, 0.95, 0.38, "yard", 0, { style: "fill:url(#bays)" }), use("ute-e", 2.55, 9.74, 0, { d: 12.8 }), use("car-e", 2.88, 9.74, 0, { d: 12.8 }),
      // the second digester's stair, the gas line between the two, a grated walkway across the aeration basin
      line("stair fine", [P(3.62, 7.3, 2), P(3.72, 7.2, 8), P(3.86, 7.06, 14), P(3.98, 6.94, 20)], 11.2),
      item(10.65, pl("rail pipe-rack", [P(3.42, 6.62, 27), P(3.75, 6.85, 27), P(3.98, 7.02, 22)])),
      flat("deck grate", [P(2.3, 8.8, 6), P(3.8, 8.8, 6), P(3.8, 8.9, 6), P(2.3, 8.9, 6)], 12.99), rail([[2.3, 8.8], [3.8, 8.8]], 10, { posts: 0.3, cls: "fine safety", d: 12.995 }),
      who(0.7, 6.53, "#f97316", { z: 5.2, d: 8.772 }), who(3.55, 5.75, "#f97316"),
    ],
    pump: () => [
      ...many("solar", [[6.55, 5.7, 3], [6.85, 5.7, 3], [6.55, 5.95, 3], [6.85, 5.95, 3]]),
      cyl(7.0, 7.3, 0.14, 8, { cls: "concrete" }), box(6.95, 7.7, 0.2, 0.2, 3, { cls: "white" }), manhole(6.3, 9.0),
      ...many("bollard", [[6.3, 9.95], [6.5, 9.95], [6.7, 9.95], [6.9, 9.95]], { cls: "fine" }), use("sign", 5.5, 9.3, 0, { cls: "fine" }),
      use("bin", 5.75, 7.4, 0, { cls: "fine" }), tree(7.1, 6.1, "s"), tree(5.5, 8.4, "s"),
      item(15.8, seg("det", P(6.65, 9.35, 7), P(6.65, 9.35, 12))),
      // a davit over the wet well, a switchboard, marked bays on the hardstand, a lamp
      item(15.32, seg("mast", P(6.75, 7.55), P(6.75, 7.55, 14)), pl("mast", [P(6.75, 7.55, 14), P(6.62, 7.7, 15.2), P(6.5, 7.86, 13.4)]), seg("det", P(6.5, 7.86, 13.4), P(6.5, 7.86, 7.5))),
      box(6.55, 9.68, 0.14, 0.1, 6, { cls: "grey" }), { ...slab(5.55, 9.52, 0.8, 0.36, "yard", 0, { style: "fill:url(#bays)" }), d: 14.9 }, use("lamp", 5.58, 8.75, 0, { d: 14.4 }),
    ],
    ops: () => [
      ...many("car-e", [[8.5, 9.9], [8.9, 9.9]]), ...many("bollard", [[9.4, 6.4], [9.4, 6.7], [9.4, 7.0], [9.4, 7.3]], { cls: "fine" }),
      ...[0, 1, 2].map((i) => slab(9.35 + i * 0.07, 6.85, 0.07, 0.3, "platform", 3 - i, {})),
      use("flag", 9.5, 6.2, 0, { d: 15.75 }), ...many("bin", [[9.5, 7.6], [8.1, 9.0]], { cls: "fine" }), use("sign", 8.15, 6.0, 0, { cls: "fine" }),
      ...many("solar", [[8.7, 6.0, 44], [8.7, 6.4, 44], [8.7, 7.3, 44], [8.7, 7.7, 44]], { d: 17.2 }), use("antenna", 9.2, 7.9, 44, { cls: "fine", d: 17.54 }),
      tree(9.5, 5.95, "s"), tree(8.1, 7.6, "s"),
      // a calibration flume in the yard, solar on the workshop roof, a bike rack by the entry path
      box(9.27, 8.25, 0.12, 0.7, 4, { cls: "concrete" }), flat("wtr", [P(9.29, 8.28, 4), P(9.37, 8.28, 4), P(9.37, 8.92, 4), P(9.29, 8.92, 4)], 18.35), box(9.3, 8.55, 0.06, 0.06, 3, { z: 4, cls: "white", top: "lit", bias: 0.4 }),
      ...many("solar", [[8.42, 8.4, 18], [8.72, 8.4, 18], [8.42, 8.66, 18], [8.72, 8.66, 18]], { d: 18.01 }),
      lo(item(14.75, strokes("det fine", [6.55, 6.65, 6.75].map((y) => [P(8.06, y, 0), P(8.06, y, 3), P(8.1, y, 3), P(8.1, y, 0)])))),
    ],
    industry: () => [
      ...many("pallet", [[12.05, 7.5], [12.2, 7.5], [12.35, 7.5], [12.5, 7.5], [12.05, 7.65], [12.2, 7.65]], { cls: "fine" }),
      box(13.0, 7.45, 0.16, 0.22, 5, { top: "lit", cls: "fork" }), ...many("car-s", [[11.7, 9.45], [11.95, 9.45]]),
      rail([[13.3, 9.0], [13.3, 8.2], [14.3, 8.2]], 10, { posts: 0.5, cls: "pipe-rack", d: 22.6 }),
      rail([[11.3, 9.2], [12.5, 9.2]], 6, { posts: 0.4, cls: "pipe-rack", d: 21.9 }),
      rail([[10.45, 9.95], [14.95, 9.95]], 5, { posts: 0.6, cls: "fence fine", d: 25.5 }),
      ...many("bollard", [[10.45, 6.55], [10.45, 6.8], [10.45, 7.05]], { cls: "fine" }), ...many("bin", [[10.75, 7.3], [13.7, 9.75]], { cls: "fine" }),
      ...many("sign", [[10.5, 6.45], [14.85, 9.1]], { cls: "fine" }), item(17.5, seg("det", P(10.55, 6.95), P(10.95, 6.95, 0))),
      ...[[14.85, 6.0, "s"], [10.5, 9.85, "s"], [13.0, 5.6, "s"]].map(([x, y, k]) => tree(x, y, k)),
      // a water tower on four braced legs, and a switchyard by the east fence
      item(21.19, strokes("mast", [[13.56, 7.26], [13.74, 7.26], [13.74, 7.44], [13.56, 7.44]].map(([x, y]) => [P(x, y), P(x, y, 22)])), strokes("det", [[P(13.56, 7.44, 6), P(13.74, 7.44, 16)], [P(13.74, 7.44, 6), P(13.56, 7.44, 16)], [P(13.74, 7.26, 6), P(13.74, 7.44, 16)], [P(13.74, 7.44, 6), P(13.74, 7.26, 16)]])),
      cyl(13.65, 7.35, 0.16, 8, { z: 22, bands: 1, cls: "steel" }),
      rail([[14.48, 7.02], [14.92, 7.02], [14.92, 7.34], [14.48, 7.34], [14.48, 7.02]], 4, { posts: 0.11, cls: "fence fine", d: 22.27 }), ...many("transformer", [[14.54, 7.1], [14.74, 7.1]]),
      // a container on the gantry's hook, two more stacked in the yard, and the boom gate at the gatehouse
      use("ctr-b", 13.85, 5.6, 12, { d: 19.97 }), item(19.98, strokes("crane-line", [[P(13.95, 5.64, 20), P(13.95, 5.64, 18.1)], [P(14.1, 5.64, 20), P(14.1, 5.64, 18.1)]]), seg("spreader", P(13.86, 5.675, 17.9), P(14.2, 5.675, 17.9))),
      lo(use("ctr-c", 13.3, 5.92, 0, { d: 19.73 })), lo(use("ctr-a", 13.3, 5.92, 5.5, { d: 19.7355 })),
      item(18.14, seg("boom-r", P(10.53, 7.22, 3), P(10.88, 7.22, 3)), seg("boom", P(10.53, 7.22, 3), P(10.88, 7.22, 3)), seg("det", P(10.53, 7.22), P(10.53, 7.22, 3.4))),
    ],
  };
  const BASE_DETAIL = (g) => {
    for (const [x, y] of HEADS) g.append(...use("tlight", x, y).nodes);
    for (const a of [[P(4.7, 4.55), P(5.3, 4.55)], [P(4.7, 5.45), P(5.3, 5.45)], [P(9.7, 4.55), P(10.3, 4.55)], [P(9.7, 5.45), P(10.3, 5.45)], [P(4.55, 4.7), P(4.55, 5.3)], [P(5.45, 4.7), P(5.45, 5.3)], [P(9.55, 4.7), P(9.55, 5.3)], [P(10.45, 4.7), P(10.45, 5.3)]]) g.append(pl("stopline", a));
    for (const [x, y] of [[7.3, 6.5], [7.9, 8.2], [7.3, 9.6], [12.1, 5.38], [14.6, 5.38], [8.9, 4.62]]) g.append(...use("lamp", x, y).nodes);
    for (const [x, y] of [[7.84, 6.2], [7.36, 8.8], [14.2, 4.72], [1.4, 5.28], [4.72, 9.6]]) g.append(...use("gully", x, y, 0, { cls: "gully" }).nodes);
    // lane arrows painted on the approach to each intersection (traffic keeps left)
    const arrow = (x, y, dx, dy) => [[-0.17, -0.016], [0.03, -0.016], [0.03, -0.055], [0.12, 0], [0.03, 0.055], [0.03, 0.016], [-0.17, 0.016]].map(([a, c]) => P(x + dx * a - dy * c, y + dy * a + dx * c));
    g.append(shapes("arrow", [[4.1, 4.84, 1, 0], [8.75, 4.84, 1, 0], [13.2, 4.84, 1, 0], [6.25, 5.16, -1, 0], [11.25, 5.16, -1, 0], [1.6, 5.16, -1, 0], [5.16, 2.75, 0, 1], [10.16, 3.75, 0, 1], [4.84, 6.25, 0, -1], [9.84, 6.25, 0, -1], [7.6, 9.6, 0, 1]].map((a) => arrow(...a))));
    // the lids of the instrumented chambers under the road, over the mains
    const lids = [[5.18, 5.18], [10.18, 5.18], [7.6, 5.18], [12.6, 5.18], [3.4, 5.18], [14.3, 5.18], [1.2, 5.18], [5.18, 2.4], [5.18, 6.4], [5.18, 7.8], [5.18, 9.0], [10.18, 2.0], [10.18, 4.0], [10.18, 6.2], [10.18, 7.8]].map(([x, y]) => P(x, y));
    const ell = (rx, ry) => lids.map(([cx, cy]) => `M${f(cx - rx)} ${f(cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`).join("");
    el("path", { class: "lid", d: ell(3.4, 1.7) }, g);
    el("path", { class: "lid-ring", d: ell(2, 1) }, g);
  };

  /* ---- the fine pass: what shows when the camera comes in close ---- */
  // vol items sort by depth like everything else; decals lie flat under them
  const POLES = [0.45, 1.35, 2.25, 3.9];
  const FINE = {
    river: () => ({
      decals: [
        // a gravel walking track from the footbridge through the park to the shelter
        lo(line("trail", [P(1.14, 2.02), P(1.3, 2.6), P(1.9, 3.15), P(2.6, 3.55), P(3.3, 4.0), P(3.45, 4.25), P(4.0, 4.5), P(4.6, 4.55)], 0)),
        lo(line("trail", [P(1.14, 0.83), P(1.25, 0.6), P(1.45, 0.55)], 0)),
      ],
      vol: [
        // a picnic shelter: four posts, a hipped roof, a table under it
        item(3.3 + 4.1 + 0.6, ...[[3.33, 4.13], [3.57, 4.13], [3.57, 4.37], [3.33, 4.37]].map(([x, y]) => seg("det", P(x, y), P(x, y, 8))), box(3.38, 4.2, 0.14, 0.1, 3, { cls: "timber" }).nodes, roof(3.3, 4.1, 0.3, 0.3, 8, 5, "cb-green")),
        // someone fishing from the north bank, and a walker on the footbridge
        who(3.75, 2.66, "#5fb4a6"), lo(item(6.42, seg("rod", P(3.76, 2.66, 6), P(3.95, 2.95, 2)))),
        who(1.14, 1.5, "#e7fff9", { z: 4, d: 3.315 }), who(2.2, 3.4, "#f2c14e"), who(2.35, 3.48, "#8a78c0"),
        // (lifelike pass) a family by the swings, two people out on the grass
        who(1.5, 3.1, "#ef4444"), who(1.6, 3.18, "#38bdf8"), who(1.2, 2.75, "#f4f6f2"), who(0.7, 3.6, "#5fb4a6"), who(0.82, 3.62, "#c4a467"),
        // (lifelike pass 3) someone walking the dog along the trail, another on the far bank
        who(1.95, 3.18, "#2a3140"), use("dog", 2.04, 3.24, 0, { cls: "fine", d: 5.29 }), who(3.55, 1.6, "#9c3a35"), use("dog", 3.64, 1.66, 0, { cls: "fine", d: 5.31 }),
        ...many("rock", [[2.5, 2.95], [3.25, 3.75], [4.1, 3.0], [0.15, 1.55], [1.75, 1.95]], { cls: "fine" }),
        ...many("reed", [[4.3, 3.85], [4.05, 3.75], [1.9, 2.6], [0.85, 1.75]], { cls: "fine" }),
        // a timber jetty off the south bank of the lower reach, a dinghy tied up to it
        lo(flat("deck", [P(2.9, 3.08, 2), P(3.05, 3.08, 2), P(3.05, 3.5, 2), P(2.9, 3.5, 2)], 6.55)),
        lo(item(6.56, strokes("post", [[2.92, 3.12], [3.03, 3.12], [2.92, 3.46], [3.03, 3.46]].map(([x, y]) => [P(x, y, -1), P(x, y, 2)])))),
        lo(use("dinghy", 2.78, 3.2, 0, { cls: "fine", d: 6.0 })),
        // a boardwalk across the wetland pool, railed both sides
        lo(flat("deck", [P(3.2, 1.06, 2.5), P(4.05, 1.06, 2.5), P(4.05, 1.14, 2.5), P(3.2, 1.14, 2.5)], 5.2)),
        lo(item(5.21, strokes("post", [3.25, 3.65, 4.0].map((x) => [P(x, 1.1, 0), P(x, 1.1, 2.5)])))),
        lo(rail([[3.2, 1.06], [4.05, 1.06]], 5.5, { posts: 0.28, cls: "fine", d: 5.22 })), lo(rail([[3.2, 1.14], [4.05, 1.14]], 5.5, { posts: 0.28, cls: "fine", d: 5.23 })),
        // picnic tables and a barbecue by the shelter, a slide beside the swing
        ...many("picnic", [[2.95, 4.32], [3.72, 3.68]], { cls: "fine" }), box(3.1, 4.42, 0.1, 0.08, 4, { cls: "zinc" }),
        use("slide", 1.6, 2.62, 0, { cls: "fine" }),
        // marked bays on the car park by the road, and a stand of gums in the corner
        slab(4.1, 2.2, 0.45, 0.5, "yard", 0, { style: "fill:url(#bays)" }),
        gum(0.2, 0.3), gum(0.3, 1.3),
        lo(item(5.1, shapes("duck", [[3.5, 1.0], [3.62, 1.25], [3.88, 0.9]].map(([x, y]) => { const [px, py] = P(x, y); return [[px - 1.3, py + 0.2], [px - 0.3, py - 0.9], [px + 1.3, py - 0.3], [px + 0.6, py + 0.6]]; })))),
      ],
    }),
    sewer: () => ({
      vol: [
        // a game of cricket on the oval: batter, bowler, three in the field
        ...[[9.0, 0.64], [9.0, 0.98], [8.72, 0.86], [9.18, 0.86], [8.85, 1.12]].map(([x, y]) => who(x, y, "#f4f6f2")),
        who(6.75, 0.25, "#38bdf8"), who(8.1, 2.6, "#f2c14e"), who(6.72, 4.2, "#ef4444"),
        // timber power poles down the east side of the second lane, two wires
        // sagging between each pair; each span sorts at its nearer pole
        ...POLES.map((y) => lo(item(8.28 + y + 0.05, seg("pole", P(8.28, y), P(8.28, y, 19)), seg("pole", P(8.21, y, 18), P(8.35, y, 18))))),
        ...POLES.slice(1).map((y, i) => { const y0 = POLES[i], m = (y0 + y) / 2; return lo(item(8.35 + y + 0.04, strokes("wire", [-0.06, 0.06].map((k) => [P(8.28 + k, y0, 18), P(8.28 + k, m, 15.5), P(8.28 + k, y, 18)])))); }),
      ],
    }),
    cbd: () => ({
      vol: [
        // rooftops: plant, a tank, solar, and a garden with its own trees.
        // Each sorts just after the tower it stands on (x + w + y + d).
        ...[["ac", 12.05, 1.62, 38, 14.65], ["ac", 12.25, 1.72, 38, 14.66], ["ac", 14.05, 2.6, 54, 18.05], ["ac", 14.3, 2.62, 54, 18.06], ["solar", 14.25, 1.72, 30, 17.0], ["solar", 14.25, 1.95, 30, 17.01],
          ["hedge", 11.78, 3.42, 26, 16.28], ["tree-s", 11.95, 3.55, 26, 16.3], ["tree-s", 12.2, 3.65, 26, 16.32], ["vent", 10.95, 2.55, 46, 15.45], ["vent", 11.85, 2.6, 46, 15.46], ["vent", 13.95, 0.7, 64, 16.25]].map(([k, x, y, z, d]) => use(k, x, y, z, { d })),
        cyl(12.33, 1.95, 0.08, 4, { z: 38, bias: 0.3, cls: "steel" }),
        // the plaza: a cafe, people about the fountain
        ...many("parasol", [[11.25, 3.9], [11.75, 3.95]], { cls: "fine" }),
        who(11.15, 4.15, "#f2c14e"), who(11.62, 4.38, "#e7fff9"), who(11.8, 4.15, "#8a78c0"), who(11.0, 3.92, "#ef4444"),
        // (lifelike pass) the lunchtime crowd crossing the plaza
        who(11.4, 3.82, "#2a3140"), who(11.52, 3.86, "#f4f6f2"), who(12.15, 4.05, "#38bdf8"), who(10.95, 4.32, "#5b5470"),
      ],
    }),
    plant: () => ({
      decals: [
        // sludge drying beds between the digester and the aeration basin
        item(0, shapes("sludge", [[2.78, 7.05, 0.66, 0.28], [2.78, 7.4, 0.66, 0.28], [2.78, 7.75, 0.66, 0.28]].map(([x, y, w, d]) => [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)]))),
        item(0, strokes("bed-rim", [[2.75, 7.02, 0.72, 0.34], [2.75, 7.37, 0.72, 0.34], [2.75, 7.72, 0.72, 0.34]].map(([x, y, w, d]) => [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d), P(x, y)]))),
      ],
      vol: [who(3.12, 9.88, "#f97316"), who(2.05, 7.95, "#f97316"), use("cone", 2.7, 7.0, 0, { cls: "fine" })],
    }),
    pump: () => ({
      vol: [
        // the standby generator, its exhaust and fuel tank
        box(5.58, 7.5, 0.2, 0.26, 6, { cls: "yellow" }), cyl(5.7, 7.58, 0.02, 4, { z: 6, bias: 0.2, cls: "steel" }),
      ],
    }),
    industry: () => ({
      vol: [
        // containers under the gantry, two high in places; like the trucks
        // they stay at street level when the district is taken apart
        ...[["a", 13.68, 5.72, 0], ["c", 14.08, 5.72, 0], ["b", 13.68, 5.72, 5.5], ["d", 14.08, 5.9, 0], ["b", 14.08, 5.9, 5.5]].map(([k, x, y, z]) => lo(use(`ctr-${k}`, x, y, z, { d: x + 0.36 + y + 0.15 + z * 0.001 }))),
        // ventilators along the shed roof, beyond the monitors
        ...[11.0, 11.4, 11.8, 12.2, 12.6, 13.0].map((x) => use("vent", x, 7.3, 22, { d: 20.85 })),
        who(12.9, 7.62, "#f97316"), who(10.62, 7.2, "#e7fff9"),
        ...many("bin", [[13.15, 9.75], [10.55, 9.3]], { cls: "fine" }),
      ],
    }),
    ops: () => ({
      vol: [who(9.52, 6.82, "#e7fff9"), who(9.5, 7.15, "#5fb4a6"), who(8.65, 9.2, "#f97316")],
    }),
  };

  /* ---- a district taken apart ---- */
  // Three layers: the structures lift, the street stays, and a block of the
  // ground beneath (with half of each road beside it) drops out below. The
  // block is cut open: its pipes, chambers and instruments show through the
  // top as an x-ray, and the pipes it carries are cut where they leave
  // through its faces. Built the first time the district is opened.
  const DZ = 30, SINK = 60;
  const LIFT = { river: 62, sewer: 58, cbd: 88, plant: 56, pump: 54, ops: 74, industry: 66 };
  const noTop = (b) => b.nodes.slice(0, 2);
  // what a block holds besides the shared network: deep parts, seen through
  // the top, and extra pipes or instruments drawn over it
  const BELOW = {
    pump: { deep: () => [cyl(6.3, 8.05, 0.6, DZ - 4, { z: 4 - DZ, water: "well" }).nodes, cyl(6.8, 6.6, 0.35, 8, { z: -8 }).nodes] },
    cbd: {
      deep: () => [[10.8, 0.5, 1.1, 1.1], [12.4, 0.4, 1.0, 1.0], [13.9, 0.6, 0.8, 0.9], [10.9, 2.4, 1.2, 0.9], [12.6, 2.2, 1.0, 1.2], [14.0, 2.5, 0.7, 0.8]].map(([x, y, w, d]) => noTop(box(x, y, w, d, 18, { z: -18, cls: "found" }))),
      net: (g) => { g.append(pl("water-main", [P(10.4, 4.42), P(15.2, 4.42)]), pl("water-main", [P(14.6, 4.42), P(14.6, 4.2)])); const [hx, hy] = P(14.6, 4.2); el("circle", { class: "hydrant", cx: f(hx), cy: f(hy), r: 2.6 }, g); },
    },
    plant: {
      deep: () => [cyl(1.1, 6.55, 0.78, 12, { z: -12, top: "found" }).nodes, cyl(1.1, 8.65, 0.78, 12, { z: -12, top: "found" }).nodes, noTop(box(2.3, 8.2, 1.5, 1.3, 10, { z: -10, cls: "found" })), cyl(3.0, 6.3, 0.55, 14, { z: -14, top: "found" }).nodes],
      net: (g) => { for (const cls of ["pipe-glow", "pipe"]) g.append(pl(cls, [P(2.3, 5.5), P(2.3, 5.95), P(1.5, 5.95)])); },
    },
    industry: { deep: () => [noTop(box(10.8, 5.8, 2.6, 1.6, 10, { z: -10, cls: "found" })), cyl(11.3, 8.7, 0.5, 8, { z: -8, top: "found" }).nodes, cyl(12.5, 8.7, 0.5, 8, { z: -8, top: "found" }).nodes] },
    ops: { deep: () => [noTop(box(8.25, 5.8, 1.1, 2.3, 14, { z: -14, cls: "found" })), noTop(box(8.3, 8.3, 0.9, 0.8, 8, { z: -8, cls: "found" }))] },
    river: {
      net: (g, a) => {
        const c = [[-0.6, 0.85], [0, 1.0], [1.2, 1.4], [2.3, 2.3], [3.4, 3.2], [4.6, 3.6]];
        g.append(poly("bed", [...c.map(([x, y]) => P(x, y - 0.42)), ...c.map(([x, y]) => P(x, y + 0.42)).reverse()]));
        g.append(pl("therm", [P(3.4, 3.85), P(3.4, 3.25)]));
        [0, 1, 2, 3].forEach((i) => { const [cx, cy] = P(3.4, 3.8 - i * 0.18); el("circle", { class: "bead", cx: f(cx), cy: f(cy), r: 1.6, style: `--i:${i}` }, a); });
      },
    },
  };
  function belowBlock(id, D) {
    const [x0, y0, x1, y1] = ZONES[id].rect, e = 0.62;
    const X0 = Math.max(S[0], x0 - e), Y0 = Math.max(S[1], y0 - e), X1 = Math.min(S[2], x1 + e), Y1 = Math.min(S[3], y1 + e);
    const top = [P(X0, Y0), P(X1, Y0), P(X1, Y1), P(X0, Y1)];
    const g = el("g", { class: "below-block" }), a = el("g", { class: "below-fx" });
    const clip = `below-clip-${id}`;
    el("clipPath", { id: clip }, D).append(poly("", top));
    (BELOW[id]?.deep?.() || []).flat(Infinity).filter(Boolean).forEach((n) => g.appendChild(n));
    g.append(poly("bb-top", top));
    const net = el("g", { class: "bb-net", "clip-path": `url(#${clip})` }, g), netFx = el("g", { "clip-path": `url(#${clip})` }, a);
    drawUnder(net, netFx);
    BELOW[id]?.net?.(net, netFx);
    g.append(poly("bb-l", [P(X0, Y1), P(X1, Y1), P(X1, Y1, -DZ), P(X0, Y1, -DZ)]), poly("bb-r", [P(X1, Y0), P(X1, Y1), P(X1, Y1, -DZ), P(X1, Y0, -DZ)]));
    for (const zz of [-11, -21]) g.append(poly("strata", [P(X0, Y1, zz), P(X1, Y1, zz), P(X1, Y1, zz - 1.5), P(X0, Y1, zz - 1.5)]), poly("strata", [P(X1, Y0, zz), P(X1, Y1, zz), P(X1, Y1, zz - 1.5), P(X1, Y0, zz - 1.5)]));
    // the pipes it carries, cut where they leave through the two front faces
    const cuts = [];
    for (const c of CONDUITS) for (let i = 0; i < c.length - 1; i++) {
      const [ax, ay] = c[i], [bx, by] = c[i + 1];
      if (ay !== by && (ay - Y1) * (by - Y1) <= 0) { const x = ax + (bx - ax) * (Y1 - ay) / (by - ay); if (x > X0 && x < X1) cuts.push(P(x, Y1, -9)); }
      if (ax !== bx && (ax - X1) * (bx - X1) <= 0) { const y = ay + (by - ay) * (X1 - ax) / (bx - ax); if (y > Y0 && y < Y1) cuts.push(P(X1, y, -9)); }
    }
    for (const [cx, cy] of cuts) g.append(el("circle", { class: "cut-pipe", cx: f(cx), cy: f(cy), r: 4.2 }), el("ellipse", { class: "cut-water", cx: f(cx), cy: f(cy + 1.8), rx: 3, ry: 1.6 }));
    g.append(pl("bb-rim", [P(X0, Y1), P(X1, Y1), P(X1, Y0)]), pl("bb-edge", [P(X0, Y1), P(X0, Y0), P(X1, Y0)]));
    return { g, a, rect: [X0, Y0, X1, Y1] };
  }
  // Everything city.js needs to take a district apart: the block, the dashed
  // guides at the footprint's corners, a ghost floor under the lifted
  // structures, marks the layer labels point at, and the box the camera frames.
  function explodeKit(id, zone, zoneFx, D) {
    const [x0, y0, x1, y1] = ZONES[id].rect, rise = LIFT[id];
    const b = belowBlock(id, D);
    zone.insertBefore(b.g, zone.firstChild);
    const fxl = { below: zoneFx.querySelector(".fx-below"), lo: zoneFx.querySelector(".fx-lo"), hi: zoneFx.querySelector(".fx-hi") };
    fxl.below.prepend(b.a);
    const ghost = poly("ghost", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]);
    fxl.hi.prepend(ghost);
    const gg = el("g", { class: "guides" });
    zoneFx.prepend(gg);
    const guides = [[x0, y1], [x1, y1], [x1, y0]].map(([x, y]) => ({ p: P(x, y), el: el("line", { class: "guide" }, gg) }));
    const mark = (p, parent) => el("circle", { class: "mark", cx: f(p[0]), cy: f(p[1]), r: 0.6 }, parent);
    const marks = { above: mark(P(x0, y1, 6), fxl.hi), street: mark(P(x0, y1, -5), fxl.lo), below: mark(P(b.rect[0], b.rect[3], -DZ / 2), fxl.below) };
    // the box the camera frames: the lifted structures down to the block's
    // underside, through the district's lift (scaled 1.07, raised 14)
    const [cx, cy] = P((x0 + x1) / 2, (y0 + y1) / 2), h = ZONES[id].h + rise + 14;
    const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(([x, y]) => [P(x, y, h), P(x, y, -10)])
      .concat([[b.rect[0], b.rect[1]], [b.rect[2], b.rect[1]], [b.rect[2], b.rect[3]], [b.rect[0], b.rect[3]]].map(([x, y]) => { const [px, py] = P(x, y, -DZ); return [px, py + SINK + 4]; }))
      .map(([px, py]) => [cx + (px - cx) * 1.07, cy + (py - cy) * 1.07 - 14]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { block: b.g, blockFx: b.a, fxl, ghost, guides, marks, rise, sink: SINK, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  }

  /* ---- assets, taken apart ---- */
  // Each asset is drawn in its own SVG with the scene's projection, as a
  // set of parts (content.mjs names them; these draw them by id). A part's
  // `off` is where it moves when the asset is apart, in drawing units; the
  // assembled asset is every part at offset zero. Sections follow drawing
  // convention: the front half is cut away, the cut faces are hatched and the
  // removed material is shown as a dashed phantom line.
  const SQ = Math.SQRT2;
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  // a circle across a pipe running along x (radius in px), and one lying flat
  const ringX = (x, y, z, r, t0 = 0, t1 = Math.PI * 2, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * i / n; return P(x, y + Math.cos(t) * r / 31.3, z + Math.sin(t) * r); });
  const ringZ = (x, y, z, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return P(x + Math.cos(t) * r, y + Math.sin(t) * r, z); });
  const cutFace = (pts) => [poly("cut", pts), poly("cut-h", pts)];
  // a pipe along x; `end` cuts its near end open to show the bore and the flow
  function hpipe(x0, x1, y, z, r, o = {}) {
    const nodes = [poly(o.cls || "fr", hull([...ringX(x0, y, z, r), ...ringX(x1, y, z, r)]))];
    const ty = -0.407 * r / 31.3, tz = 0.913 * r;
    nodes.push(pl("pipe-hi", [P(x0, y + ty, z + tz), P(x1, y + ty, z + tz)]));
    if (o.end) {
      nodes.push(...cutFace(ringX(x1, y, z, r)), poly("bore", ringX(x1, y, z, r * 0.8)));
      if (o.water) { const s = Math.min(1, -1 + 2 * o.water), a = Math.asin(s); nodes.push(poly("water", ringX(x1, y, z, r * 0.8, Math.PI - a, Math.PI * 2 + a, 24))); }
    }
    return nodes;
  }
  // a cylinder or cone (radius r0 at z0, r1 at z1) in half section
  function shell(cx, cy, r0, r1, z0, z1, o = {}) {
    const t = o.t ?? 5, k = TW / SQ, q = TH / SQ, [bx, by] = P(cx, cy, z0), ty = by - (z1 - z0);
    const a0 = r0 * k, b0 = r0 * q, a1 = r1 * k, b1 = r1 * q, i0 = a0 - t, j0 = b0 - t / 2, i1 = a1 - t, j1 = b1 - t / 2;
    const arc = (cx2, y, a, b, sweep) => `${f(cx2 - a)} ${f(y)}A${f(a)} ${f(b)} 0 0 ${sweep} ${f(cx2 + a)} ${f(y)}`;
    const nodes = [];
    if (o.floor) nodes.push(el("ellipse", { class: "in-floor", cx: f(bx), cy: f(by), rx: f(i0), ry: f(j0) }));
    nodes.push(el("path", { class: "in", d: `M${arc(bx, ty, i1, j1, 1)}L${f(bx + i0)} ${f(by)}A${f(i0)} ${f(j0)} 0 0 0 ${f(bx - i0)} ${f(by)}Z` }));
    for (const zj of o.joints || []) { const s = (zj - z0) / (z1 - z0); nodes.push(el("path", { class: "joint", d: `M${arc(bx, by - (zj - z0), i0 + (i1 - i0) * s, j0 + (j1 - j0) * s, 1)}` })); }
    if (o.inside) nodes.push(...o.inside);
    for (const sg of [-1, 1]) nodes.push(...cutFace([[bx + sg * a1, ty], [bx + sg * i1, ty], [bx + sg * i0, by], [bx + sg * a0, by]]));
    nodes.push(el("path", { class: "ft", d: `M${arc(bx, ty, a1, b1, 1)}L${f(bx + i1)} ${f(ty)}A${f(i1)} ${f(j1)} 0 0 0 ${f(bx - i1)} ${f(ty)}Z` }));
    nodes.push(el("path", { class: "phantom", d: `M${arc(bx, ty, a1, b1, 0)}M${arc(bx, by, a0, b0, 0)}` }));
    return nodes;
  }
  // a rectangular chamber in section: the two front walls removed
  function rshell(x0, y0, w, d, z0, z1, t = 0.12) {
    const x1 = x0 + w, y1 = y0 + d;
    return [
      poly("in-floor", [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)]),
      poly("in", [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)]),
      poly("in in-2", [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)]),
      ...cutFace([P(x1, y0 - t, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y0 - t, z1)]),
      ...cutFace([P(x0 - t, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0 - t, y1, z1)]),
      poly("ft", [P(x0 - t, y0 - t, z1), P(x1, y0 - t, z1), P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z1), P(x0 - t, y1, z1)]),
      pl("phantom", [P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1)]), pl("phantom", [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0)]), seg("phantom", P(x1, y1, z0), P(x1, y1, z1)),
    ];
  }
  const plain = (nodes) => nodes.flat(Infinity).filter(Boolean).map((n) => (n.classList.add("plain"), n));
  const lit = (pts, cls = "screen-lit") => poly(cls, pts);
  // a small box's front-left face, inset, for displays and labels
  const faceL = (x, y, z, w, h, inset = 0.04) => [P(x + inset, y, z + h - 3), P(x + w - inset, y, z + h - 3), P(x + w - inset, y, z + 3), P(x + inset, y, z + 3)];

  const ASSETS = {
    // Manhole 9 and the Detectronic MSFM S2.5T (DNS 51 manual):
    // the sensor on its mounting plate, the stainless ring locked in the
    // pipe by a scissor expander, the cable tied along the ring's trailing
    // edge, the logger fixed to the step irons, the ATEX battery pack beside it.
    mh9() {
      const ringPts = ringX(2.15, 0, 14, 10.5);
      const steps = [38, 52, 66, 80].map((z) => pl("step", [P(0.1, -1.06, z - 3), P(0.1, -1.06, z), P(0.45, -1.0, z), P(0.45, -1.0, z - 3)]));
      // the logger, battery and sensor are drawn larger than life so they read
      const unit = box(-0.86, -0.6, 0.56, 0.42, 32, { z: 62 });
      return {
        paint: [
          ["pipe", hpipe(-2.9, -1.3, 0, 14, 12)],
          ["pipe", hpipe(-1.3, 1.3, 0, 14, 12), { fade: true }],
          ["base", [cyl(0, 0, 1.3, 26).nodes, el("path", { class: "channel", d: `M${P(-1.24, -0.2, 26).map(f).join(" ")}L${P(1.24, -0.2, 26).map(f).join(" ")}L${P(1.24, 0.2, 26).map(f).join(" ")}L${P(-1.24, 0.2, 26).map(f).join(" ")}Z` }), poly("water", [P(-1.2, -0.11, 26), P(1.2, -0.11, 26), P(1.2, 0.11, 26), P(-1.2, 0.11, 26)])]],
          ["pipe", hpipe(1.3, 2.9, 0, 14, 12, { end: true, water: 0.36 })],
          ["ring", [pl("ring", [...ringPts]), seg("ring-x", P(2.15, -0.22, 6), P(2.15, 0.22, 11)), seg("ring-x", P(2.15, 0.22, 6), P(2.15, -0.22, 11)), pl("ring", ringPts, { class: "ring-hi" })]],
          ["sensor", [box(1.95, -0.12, 0.44, 0.24, 8, { z: 3 }).nodes, el("circle", { class: "port", cx: f(P(2.17, 0.12, 7)[0]), cy: f(P(2.17, 0.12, 7)[1]), r: 1.3 })]],
          ["shaft", [shell(0, 0, 1.15, 1.15, 26, 96, { joints: [49, 72], inside: steps }), shell(0, 0, 1.15, 0.62, 96, 116)]],
          ["battery", [box(-0.8, -0.56, 0.4, 0.32, 20, { z: 36 }).nodes, seg("det", P(-0.7, -0.24, 50), P(-0.5, -0.24, 50))]],
          ["unit", [unit.nodes, lit(faceL(-0.86, -0.18, 62, 0.56, 32, 0.09)), seg("frame", P(-0.88, -0.17, 62), P(-0.88, -0.17, 96)), seg("frame", P(-0.28, -0.17, 62), P(-0.28, -0.17, 96))]],
          ["cover", [cyl(0, 0, 0.74, 3, { z: 116 }).nodes, cyl(0, 0, 0.62, 3, { z: 119 }).nodes, ...[-0.3, 0, 0.3].map((d) => seg("det", P(-0.45 + d, -0.45 - d, 122), P(0.45 + d, 0.45 - d, 122)))]],
        ],
        off: { cover: [0, -166], unit: [0, -162], battery: [0, -150], shaft: [0, -56], base: [0, 0], pipe: [0, 42], ring: [52, 68], sensor: [104, 96] },
        anchor: { cover: P(0.52, 0.52, 122), unit: P(-0.58, -0.18, 80), battery: P(-0.6, -0.24, 46), shaft: P(0.81, -0.81, 76), base: P(0.92, 0.92, 13), pipe: P(-2.5, 0, 26), ring: P(2.15, -0.25, 24), sensor: P(2.17, 0.12, 9) },
        cables: [
          [["sensor", 1.98, 0.06, 8], ["ring", 1.95, 0.14, 6], ["pipe", 1.4, 0.16, 6], ["base", 0.9, -0.1, 26], ["base", 0.25, -0.85, 26], ["shaft", -0.05, -1.0, 30], ["shaft", -0.45, -0.92, 58], ["unit", -0.6, -0.62, 62]],
          [["battery", -0.6, -0.4, 56], ["unit", -0.6, -0.4, 62]],
        ],
        axis: [P(0, 0, -36), P(0, 0, 330)],
        guides: [["pipe", P(2.9, 0, 14), P(6.4, 0, 14)]],
      };
    },
    // The wet well: the LIDoTT R at the top of the chamber (radar down to
    // 7 m, pressure above), two pumps on guide rails, the rising main, and the
    // Pump Station Manager in its cabinet.
    wetwell() {
      const lvl = 38, k = TW / SQ, q = TH / SQ, [bx, by] = P(0, 0, 0), wy = by - lvl, ia = 1.3 * k - 5, ib = 1.3 * q - 2.5;
      const water = [el("path", { class: "water", d: `M${f(bx - ia)} ${f(wy)}L${f(bx + ia)} ${f(wy)}L${f(bx + ia)} ${f(by)}L${f(bx - ia)} ${f(by)}Z` }), el("path", { class: "water-top", d: `M${f(bx - ia)} ${f(wy)}A${f(ia)} ${f(ib)} 0 0 1 ${f(bx + ia)} ${f(wy)}Z` })];
      const rails = [[-0.55, -0.1], [-0.1, -0.55]].flatMap(([x, y]) => [seg("rail-g", P(x - 0.1, y - 0.14, 4), P(x - 0.1, y - 0.14, 98)), seg("rail-g", P(x + 0.06, y - 0.16, 4), P(x + 0.06, y - 0.16, 98))]);
      const pump = (x, y) => [cyl(x, y, 0.2, 14).nodes, cyl(x, y, 0.15, 12, { z: 14, dome: true }).nodes];
      const cab = box(-3.3, 0.35, 0.7, 0.45, 30, { z: 104 });
      return {
        paint: [
          ["well", [hpipe(-2.9, -1.25, 0.3, 62, 8), cyl(0, 0, 1.3, 8, { z: -8 }).nodes, shell(0, 0, 1.3, 1.3, 0, 100, { joints: [34, 67], floor: true, inside: [...rails, ...water] })]],
          ["pumps", [pump(-0.55, -0.1), pump(-0.1, -0.55)]],
          ["rising", [cyl(-0.1, -0.55, 0.08, 40, { z: 30 }).nodes, hpipe(-0.1, 2.9, -0.55, 70, 6, { end: true })]],
          ["radar", [seg("bracket", P(0.45, -1.1, 98), P(0.2, -0.55, 98)), cyl(0.2, -0.55, 0.13, 12, { z: 84 }).nodes]],
          ["hatch", [box(-0.5, -0.4, 1.0, 0.8, 4, { z: 100 }).nodes, seg("det", P(-0.35, 0.4, 102), P(0.35, 0.4, 102))]],
          ["cabinet", [plain(box(-3.35, 0.3, 0.8, 0.55, 4, { z: 100 }).nodes), cab.nodes, lit(faceL(-3.3, 0.8, 112, 0.7, 14, 0.12)), seg("mast-a", P(-2.95, 0.6, 134), P(-2.95, 0.6, 176)), poly("solar", [P(-3.1, 0.65, 150), P(-2.8, 0.65, 150), P(-2.8, 0.9, 158), P(-3.1, 0.9, 158)])]],
        ],
        off: { cabinet: [0, -36], hatch: [0, -108], radar: [0, -64], well: [0, 0], pumps: [0, 76], rising: [62, 31] },
        anchor: { cabinet: P(-2.95, 0.8, 122), hatch: P(0.5, 0.0, 104), radar: P(0.33, -0.42, 90), well: P(0.92, -0.92, 50), pumps: P(-0.1, -0.35, 14), rising: P(2.6, -0.4, 76) },
        cables: [[["radar", 0.2, -0.55, 96], ["well", -0.6, -1.05, 99], ["well", -1.6, 0.0, 100], ["cabinet", -2.7, 0.55, 104]]],
        axis: [P(0, 0, -90), P(0, 0, 250)],
        guides: [["rising", P(1.2, -0.55, 70), P(-0.4, -0.55, 70)]],
      };
    },
    // The plant inlet main and a clamp-on ultrasonic meter: a pair of
    // transducers strapped to the pipe, cabled to a wall mounted transmitter
    // with a keypad and display.
    inlet() {
      const tx = box(-1.15, -2.24, 0.56, 0.12, 30, { z: 40 });
      return {
        paint: [
          ["transmitter", [plain(box(-1.6, -2.42, 1.4, 0.16, 92).nodes), tx.nodes, lit(faceL(-1.15, -2.12, 54, 0.56, 14, 0.08)), ...[0, 1, 2].map((i) => seg("keys", P(-1.04 + i * 0.12, -2.12, 47), P(-0.98 + i * 0.12, -2.12, 47)))]],
          ["pipe", [box(-2.2, -0.32, 0.34, 0.64, 12).nodes, box(1.9, -0.32, 0.34, 0.64, 12).nodes, hpipe(-3.0, 3.0, 0, 32, 21, { end: true, water: 1 })]],
          ["straps", [-0.8, 0.8].map((x) => [pl("strap", ringX(x, 0, 32, 22.5, 0, Math.PI * 2, 40))])],
          ["transducers", [-0.8, 0.8].map((x) => box(x - 0.14, -0.4, 0.28, 0.22, 7, { z: 50 }).nodes)],
          ["cable", []],
        ],
        off: { transmitter: [0, -76], transducers: [0, -62], straps: [0, -30], pipe: [0, 0], cable: [0, 0] },
        anchor: { transmitter: P(-0.86, -2.12, 64), transducers: P(0.8, -0.18, 56), straps: P(-0.8, 0.5, 18), pipe: P(-2.7, 0, 52), cable: null },
        cables: [[["transducers", -0.8, -0.3, 57], ["transducers", -0.8, -0.9, 62], ["transmitter", -0.95, -2.12, 40]], [["transducers", 0.8, -0.3, 57], ["transducers", 0.6, -1.0, 64], ["transmitter", -0.75, -2.12, 40]]],
        cableAnchor: { cable: 1 },
        axis: [P(0, 0, 10), P(0, 0, 170)],
      };
    },
    // The trade-waste point: an inspection chamber on the discharge pipe,
    // the ORI ATEX sampler's suction line in the flow, an EDS pH sensor on a
    // pole, and a Dynaflox meter strapped to the pipe downstream.
    tradewaste() {
      const sam = box(-3.2, 0.35, 0.62, 0.5, 48, { z: 70 });
      return {
        paint: [
          ["pipe", hpipe(-2.6, -0.7, 0, 9, 9)],
          ["pipe", hpipe(-0.7, 0.7, 0, 9, 9), { fade: true }],
          ["chamber", [rshell(-0.7, -0.7, 1.4, 1.4, 0, 70), poly("water", [P(-0.7, -0.12, 1), P(0.7, -0.12, 1), P(0.7, 0.12, 1), P(-0.7, 0.12, 1)])]],
          ["pipe", hpipe(0.7, 2.8, 0, 9, 9, { end: true, water: 0.4 })],
          ["meter", [[1.5, 2.2].map((x) => box(x - 0.1, -0.25, 0.2, 0.16, 5, { z: 17 }).nodes), seg("mast-a", P(1.9, -1.4, 70), P(1.9, -1.4, 100)), box(1.72, -1.5, 0.36, 0.1, 18, { z: 92 }).nodes, lit(faceL(1.72, -1.4, 92, 0.36, 18, 0.06))]],
          ["hose", [cyl(0.15, -0.3, 0.05, 6, { z: 2 }).nodes]],
          ["ph", [seg("mast-a", P(-0.35, 0.25, 12), P(-0.35, 0.25, 74)), cyl(-0.35, 0.25, 0.07, 12, { z: 2 }).nodes]],
          ["sampler", [sam.nodes, lit(faceL(-3.2, 0.85, 100, 0.62, 12, 0.14)), seg("det", P(-2.89, 0.85, 72), P(-2.89, 0.85, 96))]],
          ["cover", [box(-0.58, -0.58, 1.16, 1.16, 4, { z: 70 }).nodes, ...[-0.3, 0, 0.3].map((d) => seg("det", P(-0.5, d, 74), P(0.5, d, 74)))]],
        ],
        off: { cover: [0, -124], sampler: [0, -34], meter: [0, -40], hose: [0, -76], ph: [0, -82], chamber: [0, 0], pipe: [0, 44] },
        anchor: { cover: P(0.55, 0.55, 74), sampler: P(-2.9, 0.85, 108), meter: P(1.9, -1.4, 102), hose: P(0.15, -0.25, 5), ph: P(-0.33, 0.32, 9), chamber: P(0.7, -0.76, 40), pipe: P(-2.3, 0, 18) },
        cables: [[["hose", 0.15, -0.3, 8], ["hose", 0.15, -0.45, 60], ["chamber", -0.76, -0.2, 70], ["chamber", -1.6, 0.4, 70], ["sampler", -2.6, 0.6, 76]]],
        axis: [P(0, 0, -60), P(0, 0, 210)],
      };
    },
    // The RIMCO 7499: a bronze funnel on a stainless steel cylinder over a
    // levelling base, the tipping bucket inside.
    raingauge() {
      const tilt = 0.16, piv = 34, rot = ([x, z]) => { const px = x * 31.3, c = Math.cos(tilt), s = Math.sin(tilt); return [(px * c - z * s) / 31.3, px * s + z * c + piv]; };
      const vee = [[-0.58, 13], [0, -3], [0.58, 13], [0.5, 14.5], [0, 1.5], [-0.5, 14.5]].map(rot);
      const face = (y, cls) => poly(cls, vee.map(([x, z]) => P(x, y, z)));
      // the funnel's cone sits down inside the cylinder, under a short collar
      const fun = [...ringZ(0, 0, 100, 0.84), ...ringZ(0, 0, 60, 0.1)];
      return {
        paint: [
          ["base", [[[0.8, 0], [-0.4, 0.69], [-0.4, -0.69]].map(([x, y]) => cyl(x, y, 0.07, 6, { z: -6 }).nodes), cyl(0, 0, 1.1, 6).nodes, el("circle", { class: "bubble-lvl", cx: f(P(0.6, 0.6, 6)[0]), cy: f(P(0.6, 0.6, 6)[1]), r: 2.2 })]],
          ["body", shell(0, 0, 0.82, 0.82, 6, 92, { joints: [] })],
          ["bucket", [seg("post", P(-0.16, -0.32, 12), P(-0.16, -0.32, piv)), seg("post", P(0.16, -0.32, 12), P(0.16, -0.32, piv)), face(-0.28, "fr"), ...vee.map(([x, z]) => seg("rim-l", P(x, -0.28, z), P(x, 0.28, z))), face(0.28, "fl"), seg("post", P(0, -0.36, piv), P(0, 0.36, piv)), seg("det", P(rot([0, 1.5])[0], 0.28, rot([0, 1.5])[1]), P(rot([0, 13])[0], 0.28, rot([0, 13])[1]))]],
          ["funnel", [cyl(0, 0, 0.04, 6, { z: 54, cls: "bronze" }).nodes, poly("bronze", hull(fun)), cyl(0, 0, 0.86, 8, { z: 96, cls: "bronze" }).nodes, el("ellipse", { class: "bore", cx: f(P(0, 0, 104)[0]), cy: f(P(0, 0, 104)[1] + 1), rx: f(0.74 * TW / SQ), ry: f(0.74 * TH / SQ) })]],
        ],
        off: { funnel: [0, -126], bucket: [0, -96], body: [0, 0], base: [0, 40] },
        anchor: { funnel: P(0.6, 0.6, 100), bucket: P(0.5, 0.28, rot([0.58, 13])[1]), body: P(0.58, -0.58, 64), base: P(0.8, 0.8, 4) },
        cables: [[["bucket", 0, 0.28, piv], ["body", 0.42, 0.62, 14], ["base", 0.95, 0.75, 4], ["base", 2.3, 1.45, 0]]],
        axis: [P(0, 0, -50), P(0, 0, 240)],
      };
    },
    // A tower in floors, the Asset Score sensors at critical structure points.
    tower() {
      const W = 0.66, floor = (z, h, v) => box(-W, -W, 2 * W, 2 * W, h, { z, win: v }).nodes;
      const node = (x, y, z) => [box(x - 0.06, y - 0.06, 0.12, 0.12, 4, { z }).nodes, el("circle", { class: "ax-ping", cx: f(P(x, y, z + 4)[0]), cy: f(P(x, y, z + 4)[1]), r: 3 })];
      return {
        paint: [
          ["base", [[[-W, W], [W, W], [W, -W], [0, 0]].map(([x, y]) => seg("pile", P(x * 0.8, y * 0.8, -30), P(x * 0.8, y * 0.8, -62))), box(-W, -W, 2 * W, 2 * W, 30, { z: -30, cls: "found" }).nodes]],
          ["lower", [floor(0, 52, "a"), poly("lobby", [P(-W + 0.1, W, 2), P(W - 0.1, W, 2), P(W - 0.1, W, 12), P(-W + 0.1, W, 12)])]],
          ["eas", [plain(floor(52, 52, "b")), node(-W + 0.1, W - 0.1, 104), node(W - 0.1, W - 0.1, 104), node(W - 0.1, -W + 0.1, 104)]],
          ["upper", floor(104, 52, "c")],
          ["roof", [box(-W - 0.02, -W - 0.02, 2 * W + 0.04, 2 * W + 0.04, 4, { z: 156 }).nodes, box(-0.35, -0.4, 0.4, 0.35, 10, { z: 160 }).nodes, box(0.15, 0.05, 0.3, 0.3, 7, { z: 160 }).nodes, seg("mast-a", P(0.3, -0.35, 160), P(0.3, -0.35, 196))]],
        ],
        off: { roof: [0, -112], upper: [0, -74], eas: [0, -38], lower: [0, 0], base: [0, 46] },
        anchor: { roof: P(0.6, 0.68, 162), upper: P(W, 0.1, 130), eas: P(W - 0.1, W - 0.1, 108), lower: P(W, 0.2, 26), base: P(W, 0.1, -15) },
        axis: [P(0, 0, -110), P(0, 0, 330)],
      };
    },
    // How a reading travels: a stack of plates, instruments at the bottom
    // and the people who act on it at the top.
    datapath() {
      const ids = ["instruments", "loggers", "network", "flowsense", "scada", "people"], plate = (z) => box(-1.1, -1.1, 2.2, 2.2, 6, { z }).nodes;
      const ico = {
        instruments: (z) => [cyl(-0.5, -0.3, 0.18, 14, { z }).nodes, box(0.15, -0.65, 0.36, 0.3, 18, { z }).nodes, cyl(0.45, 0.4, 0.14, 8, { z, dome: true }).nodes],
        loggers: (z) => [[-0.55, -0.1], [0.05, -0.55], [0.45, 0.25]].map(([x, y]) => [box(x - 0.13, y - 0.1, 0.26, 0.2, 10, { z }).nodes, seg("mast-a", P(x, y, z + 10), P(x, y, z + 24))]),
        network: (z) => [[[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]].map(([x, y]) => seg("mast-a", P(x, y, z), P(0, 0, z + 46))), ...[14, 28].map((h) => pl("mast-a", [P(-0.12, -0.12, z + h), P(0.12, -0.12, z + h), P(0.12, 0.12, z + h), P(-0.12, 0.12, z + h), P(-0.12, -0.12, z + h)])), ...[9, 15].map((r) => el("path", { class: "wave", d: `M${f(P(0, 0, z + 46)[0] - r)} ${f(P(0, 0, z + 46)[1] - 2)}a${r} ${r * 0.7} 0 0 1 ${2 * r} 0` }))],
        flowsense: (z) => [box(-0.75, -0.06, 1.5, 0.1, 30, { z: z + 4 }).nodes, seg("mast-a", P(0, 0, z), P(0, 0, z + 4)), pl("chart", [P(-0.62, 0.04, z + 12), P(-0.35, 0.04, z + 18), P(-0.1, 0.04, z + 15), P(0.15, 0.04, z + 25), P(0.4, 0.04, z + 21), P(0.62, 0.04, z + 28)])],
        scada: (z) => [box(-0.3, -0.5, 0.6, 0.4, 30, { z }).nodes, ...[6, 12, 18, 24].map((h) => seg("det", P(-0.26, -0.1, z + h), P(0.26, -0.1, z + h)))],
        people: (z) => [[-0.35, 0.25].map((x) => [box(x, -0.1, 0.24, 0.05, 20, { z }).nodes, lit([P(x + 0.03, -0.05, z + 17), P(x + 0.21, -0.05, z + 17), P(x + 0.21, -0.05, z + 3), P(x + 0.03, -0.05, z + 3)])]), poly("mail", [P(-0.2, 0.35, z), P(0.4, 0.35, z), P(0.4, 0.75, z), P(-0.2, 0.75, z)]), pl("det", [P(-0.2, 0.35, z), P(0.1, 0.55, z), P(0.4, 0.35, z)])],
      };
      const paint = [], off = {}, anchor = {};
      ids.forEach((id, i) => {
        const z = i * 7;
        paint.push([id, plate(z)], [id, ico[id](z + 6), { fade: true }]);
        off[id] = [0, -i * 66];
        anchor[id] = i % 2 ? P(1.1, -1.1, z + 3) : P(-1.1, 1.1, z + 3);
      });
      return { paint, off, anchor, axis: [P(0, 0, 0), P(0, 0, 400)], packets: true };
    },
  };

  // Draw an asset into its SVG. Returns the parts in content order, each
  // with its groups, offset and the mark its label points at, and apply(kp),
  // which places every part for a progress kp(index) from 0 (assembled) to 1
  // (apart), and redraws the cables and guides to match.
  function buildAsset(svg, data) {
    const make = ASSETS[data.id];
    if (!make) return null;
    while (svg.firstChild) svg.firstChild.remove();
    const spec = make(), D = el("defs", {}, svg);
    const hatch = el("pattern", { id: "ax-hatch", width: 4, height: 4, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, D);
    hatch.append(seg("", [0, 0], [0, 4], { style: "stroke:rgba(255,255,255,.28);stroke-width:1" }));
    const root = el("g", { class: "ax-root" }, svg);
    const axis = spec.axis ? seg("ax-axis", spec.axis[0], spec.axis[1]) : null;
    if (axis) root.append(axis);
    const guideLayer = el("g", { class: "ax-guides" }, root);
    const byId = {};
    data.parts.forEach((p, i) => { byId[p.id] = { id: p.id, i, eds: !!p.eds, groups: [], fades: [], off: spec.off[p.id] || [0, 0], at: spec.anchor[p.id] }; });
    for (const [id, nodes, o = {}] of spec.paint) {
      const part = byId[id]; if (!part) continue;
      const g = el("g", { class: `part${part.eds ? " eds" : ""}`, "data-part": id }, root);
      [nodes].flat(Infinity).filter(Boolean).forEach((n) => g.appendChild(n));
      part.groups.push(g);
      if (o.fade) part.fades.push(g);
    }
    const cableLayer = el("g", { class: "ax-cables" }, root);
    const cables = (spec.cables || []).map((pts) => ({ pts, el: el("polyline", { class: "ax-cable" }, cableLayer) }));
    const guides = (spec.guides || []).map(([id, a, b]) => ({ id, a, b, el: seg("ax-guide", a, b) }));
    guides.forEach((gd) => guideLayer.append(gd.el));
    const parts = data.parts.map((p) => byId[p.id]).filter((p) => p.groups.length || spec.cableAnchor?.[p.id] !== undefined);
    for (const p of parts) {
      const host = p.groups[p.groups.length - 1] || cableLayer;
      p.mark = el("circle", { class: "ax-mark", r: 0.6, cx: p.at ? f(p.at[0]) : 0, cy: p.at ? f(p.at[1]) : 0 }, host);
      p.cable = spec.cableAnchor?.[p.id];
    }
    let pk = null;
    if (spec.packets) {
      const top = byId.people, a = P(0, 0, 8), b = P(0, 0, 7 * 5 + 10);
      const path = `M${f(a[0])} ${f(a[1])}L${f(b[0] + top.off[0])} ${f(b[1] + top.off[1])}`;
      pk = el("g", { class: "ax-packets" }, root);
      for (let i = 0; i < 4; i++) { const c = el("circle", { class: "ax-pkt", r: 2.4 }, pk); el("animateMotion", { dur: "3.2s", begin: `${-i * 0.8}s`, repeatCount: "indefinite", path }, c); }
    }
    const pos = (id, x, y, z, kp) => { const p = byId[id], [px, py] = P(x, y, z), t = kp(p.i); return [px + p.off[0] * t, py + p.off[1] * t]; };
    function apply(kp) {
      for (const p of parts) {
        const t = kp(p.i), tr = `translate(${f(p.off[0] * t)} ${f(p.off[1] * t)})`;
        p.groups.forEach((g) => g.setAttribute("transform", tr));
        p.fades.forEach((g) => (g.style.opacity = t.toFixed(3)));
      }
      cables.forEach((c) => c.el.setAttribute("points", c.pts.map(([id, x, y, z]) => pos(id, x, y, z, kp).map(f).join(",")).join(" ")));
      guides.forEach((gd) => { const p = byId[gd.id], t = kp(p.i); gd.el.style.opacity = t.toFixed(3); gd.el.setAttribute("transform", `translate(${f(p.off[0] * t)} ${f(p.off[1] * t)})`); });
      const all = Math.min(...parts.map((p) => kp(p.i)));
      if (axis) axis.style.opacity = (all * 0.9).toFixed(3);
      if (pk) pk.style.opacity = all > 0.98 ? "1" : "0";
      // a part named for a cable points at the middle of that cable
      for (const p of parts) if (p.cable !== undefined) {
        const pts = cables[p.cable].el.getAttribute("points").split(" ").map((s) => s.split(",").map(Number)), m = pts[Math.floor(pts.length / 2)];
        p.mark.setAttribute("cx", f(m[0])); p.mark.setAttribute("cy", f(m[1]));
      }
    }
    return { svg, root, parts, apply };
  }

  /* ---- what stands in front of the traffic ---- */
  const overlap = (a, b) => ![a, b].some((s) => s.some((p, i) => {
    const q = s[(i + 1) % s.length], nx = p[1] - q[1], ny = q[0] - p[0], dot = (t) => t[0] * nx + t[1] * ny;
    const A = a.map(dot), B = b.map(dot);
    return Math.max(...A) < Math.min(...B) || Math.max(...B) < Math.min(...A);
  }));
  // A box with a set of convex outlines cut out of it, as one even-odd path (a
  // clip of one path is by far the cheapest to paint, in Safari above all). The
  // outlines overlap, which even-odd would read as holes in the holes, so they
  // are cut into vertical slices in which no two edges cross. In a slice each
  // outline is a span between two edges, spans that overlap merge, and a span
  // carries on into the next slice for as long as its two edges do.
  function cutOut(polys, [bx0, by0, bx1, by1] = [-500, -300, 1000, 800]) {
    const edges = [];
    polys.forEach((a, i) => a.forEach((p, k) => { const q = a[(k + 1) % a.length]; if (p[0] !== q[0]) edges.push(p[0] < q[0] ? [p, q, i] : [q, p, i]); }));
    edges.sort((a, b) => a[0][0] - b[0][0]);
    edges.forEach((e, i) => { e[3] = i; });
    const xs = polys.flat().map((p) => p[0]);
    edges.forEach((a, i) => { for (let j = i + 1; j < edges.length && edges[j][0][0] < a[1][0]; j++) {
      const b = edges[j];
      if (a[2] === b[2]) continue;
      const adx = a[1][0] - a[0][0], ady = a[1][1] - a[0][1], bdx = b[1][0] - b[0][0], bdy = b[1][1] - b[0][1], den = adx * bdy - ady * bdx;
      if (!den) continue;
      const t = ((b[0][0] - a[0][0]) * bdy - (b[0][1] - a[0][1]) * bdx) / den, u = ((b[0][0] - a[0][0]) * ady - (b[0][1] - a[0][1]) * adx) / den;
      if (t > 0 && t < 1 && u > 0 && u < 1) xs.push(a[0][0] + t * adx);
    } });
    const cuts = xs.filter((x) => x > bx0 && x < bx1).concat(bx0, bx1).sort((a, b) => a - b);
    const at = (e, x) => Math.max(by0, Math.min(by1, e[0][1] + (e[1][1] - e[0][1]) * (x - e[0][0]) / (e[1][0] - e[0][0])));
    const quads = [];
    let open = new Map(), live = [], entered = 0;
    for (let k = 0; k < cuts.length - 1; k++) {
      const x0 = cuts[k], x1 = cuts[k + 1], mid = (x0 + x1) / 2;
      if (x1 - x0 < 1e-3) continue;
      const each = new Map();
      while (entered < edges.length && edges[entered][0][0] <= mid) live.push(edges[entered++]);
      live = live.filter((e) => e[1][0] > mid);
      for (const e of live) {
        const y = at(e, mid), s = each.get(e[2]);
        if (!s) each.set(e[2], { lo: e, ly: y });
        else if (y < s.ly) Object.assign(s, { hi: s.lo, hy: s.ly, lo: e, ly: y });
        else Object.assign(s, { hi: e, hy: y });
      }
      const spans = [...each.values()].filter((s) => s.hi).sort((a, b) => a.ly - b.ly), next = new Map();
      for (let i = 0; i < spans.length; i++) {
        const s = { ...spans[i] };
        while (i + 1 < spans.length && spans[i + 1].ly <= s.hy) { i++; if (spans[i].hy > s.hy) { s.hi = spans[i].hi; s.hy = spans[i].hy; } }
        const key = s.lo[3] + ":" + s.hi[3];
        let q = open.get(key);
        if (q) q.x1 = x1; else quads.push(q = { x0, x1, lo: s.lo, hi: s.hi });
        next.set(key, q);
      }
      open = next;
    }
    return `M${f(bx0)} ${f(by0)}H${f(bx1)}V${f(by1)}H${f(bx0)}Z` + quads.map((q) => `M${f(q.x0)} ${f(at(q.lo, q.x0))}L${f(q.x1)} ${f(at(q.lo, q.x1))}L${f(q.x1)} ${f(at(q.hi, q.x1))}L${f(q.x0)} ${f(at(q.hi, q.x0))}Z`).join("");
  }
  // The clips: a road's, and one for each stretch of it, which reaches past its
  // ends far enough for the longest vehicle on either side of the line (a tram,
  // 0.55 tiles, and a headlight's beam). `top` is how high they need to reach.
  // A picked district rises and grows (site.css: raised 14, scaled 1.07 about
  // its centre) and covers the road behind it with its ground and walls as well,
  // so a clip has a version for each district that stands in front of its road,
  // made the first time it is needed.
  function roadClips(D, base, byZone) {
    const clips = [], made = {}, extent = {}, clip = (id, road, a, b, top, tight) => clips.push({ id, road, a, b, top, tight, path: el("path", { "clip-rule": "evenodd", "fill-rule": "evenodd" }, el("clipPath", { id: `clip-${id}` }, D)) });
    for (const [id, r] of Object.entries(THROUGH)) {
      clip(id, r, r.from, r.to, 36, false);
      for (let k = 0; k < r.n; k++) clip(`${id}-${k}`, r, r.from + k * SPAN - 0.7, r.from + (k + 1) * SPAN + 0.7, 18, true);
    }
    const raised = (id) => {
      const [x0, y0, x1, y1] = ZONES[id].rect, [ox, oy] = P((x0 + x1) / 2, (y0 + y1) / 2);
      return ([x, y]) => [ox + (x - ox) * 1.07, oy + (y - oy) * 1.07 - 14];
    };
    // Does this stretch come anywhere near a district when it is raised? Only
    // those need a version for it. (A whole road's clip keeps its plain version:
    // what goes through it is out only now and then, and a road is long to remake.)
    const reaches = ({ road, a, b, top, tight }, id) => {
      if (!tight) return false;
      const [x0, y0, x1, y1] = road.axis ? [a, road.rect[1], b, road.rect[3]] : [road.rect[0], a, road.rect[2], b];
      const [sx0, sy0, sx1, sy1] = boxOf([0, top].flatMap((z) => [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)])), lift = raised(id);
      const [zx0, zy0, zx1, zy1] = extent[id] ||= (() => { const boxes = byZone[id].map((s) => s.box), [a0, b0, c0, d0] = ZONES[id].rect; const all = boxes.flatMap(([p, q, r, s]) => [[p, q], [r, s]]).concat([P(a0, b0), P(c0, b0), P(c0, d0, -10), P(a0, d0, -10)]); return boxOf(all.map(lift)); })();
      return zx1 + 2 >= sx0 && zx0 - 2 <= sx1 && zy1 + 2 >= sy0 && zy0 - 2 <= sy1;
    };
    const make = ({ road, a, b, top, tight }, up) => {
      const [x0, y0, x1, y1] = road.axis ? [a, road.rect[1], b, road.rect[3]] : [road.rect[0], a, road.rect[2], b];
      const strip = hull([0, top].flatMap((z) => [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)])), [sx0, sy0, sx1, sy1] = boxOf(strip);
      const near = [], add = (poly) => { if (overlap(poly, strip)) near.push(poly); };
      const front = (s) => (road.axis ? s.y : s.x) >= road.near;
      const hits = ([a, b, c, d]) => c >= sx0 && a <= sx1 && d >= sy0 && b <= sy1;
      const outline = (s) => (s.poly ||= hull(s.pts));
      for (const s of base) if (front(s) && hits(s.box)) add(outline(s));
      for (const [id, list] of Object.entries(byZone)) {
        const lift = id === up ? raised(id) : null;
        for (const s of list) {
          if (!front(s) || !hits(lift ? [...lift([s.box[0], s.box[1]]), ...lift([s.box[2], s.box[3]])] : s.box)) continue;
          add(lift ? outline(s).map(lift) : outline(s));
        }
      }
      if (up) {
        const [a, b, c, d] = ZONES[up].rect;
        add(hull([P(a, b), P(c, b), P(c, d), P(a, d), P(a, d, -10), P(c, d, -10), P(c, b, -10)].flatMap(([x, y]) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]])).map(raised(up)));
      }
      return cutOut(near, tight ? [sx0 - 8, sy0 - 8, sx1 + 8, sy1 + 8] : undefined);
    };
    let shown;
    return (active) => {
      if (active === shown) return;
      shown = active;
      for (const c of clips) {
        const up = active && ZONES[active].rect[c.road.axis] >= c.road.near && reaches(c, active) ? active : "", key = `${c.id}:${up}`;
        const d = (made[key] ||= make(c, up));
        if (c.path.getAttribute("d") !== d) c.path.setAttribute("d", d);
      }
    };
  }

  // The flowing dashes in the pipes are in the overlay too, so they showed
  // across every roof between the viewer and the road (resolution pass, 28
  // November 2026). Each gets a copy that leaves out whatever stretch is
  // behind a block, a tree or a pole: its points are sampled along the line
  // on screen and kept where they fall outside every outline in front. A
  // ground point inside a block's outline on screen is always behind it or
  // under it, so no depth test is needed. The whole line stays for the sewer
  // view and a district taken apart, where the blocks fade back. A district
  // that is picked rises, so the city's mains are cut again for each pick,
  // the first time it is made; a district's own lane mains rise with it.
  const inHull = (q, a) => a.every((p, i) => { const r = a[(i + 1) % a.length]; return (r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0]) <= 0; }) || a.every((p, i) => { const r = a[(i + 1) % a.length]; return (r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0]) >= 0; });
  const raisedOf = (id) => { const [x0, y0, x1, y1] = ZONES[id].rect, [ox, oy] = P((x0 + x1) / 2, (y0 + y1) / 2); return ([x, y]) => [ox + (x - ox) * 1.07, oy + (y - oy) * 1.07 - 14]; };
  function visibleRuns(line, outlines) {
    const runs = [];
    let run = null;
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const q = mix(a, b, k / n), hid = outlines.some((o) => q[0] >= o.box[0] && q[0] <= o.box[2] && q[1] >= o.box[1] && q[1] <= o.box[3] && inHull(q, o.poly));
        if (hid) run = null;
        else { if (!run) runs.push(run = []); run.push(q); }
      }
    }
    return runs.filter((r) => r.length > 1);
  }
  function pipeFlows(fx, zoneFx, zoneSolids) {
    const outline = (s) => ({ box: s.box, poly: (s.poly ||= hull(s.pts)) });
    const pointsOf = (n) => n.getAttribute("points").trim().split(/\s+/).map((q) => q.split(",").map(Number));
    const twin = (n) => { const v = el("path", { class: `${n.getAttribute("class")} flow-vis` }); n.classList.add("flow-all"); n.after(v); return v; };
    const dOfRuns = (runs) => runs.map((r) => "M" + r.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")).join("");
    // a district's own lane mains, behind its own blocks
    for (const [id, g] of Object.entries(zoneFx)) {
      const own = zoneSolids[id].map(outline);
      for (const n of g.querySelectorAll(".pipe-flow")) twin(n).setAttribute("d", dOfRuns(visibleRuns(pointsOf(n), own)));
    }
    // the city's mains under the roads, behind everything standing in front of them
    const mains = [...fx.querySelectorAll(".under-fx .pipe-flow")].map((n) => ({ line: pointsOf(n), v: twin(n) }));
    const plain = Object.values(zoneSolids).flat().concat(STREET_POLES).map(outline), made = {};
    let shown;
    return (active) => {
      if ((active || "") === shown) return;
      shown = active || "";
      const ds = made[shown] ||= (() => {
        let list = plain;
        if (active) {
          const lift = raisedOf(active), [a, b, c, d] = ZONES[active].rect;
          const up = zoneSolids[active].map((s) => { const poly = outline(s).poly.map(lift); return { poly, box: boxOf(poly) }; });
          const slabUp = hull([P(a, b), P(c, b), P(c, d), P(a, d), P(a, d, -10), P(c, d, -10), P(c, b, -10)].map(lift));
          list = Object.entries(zoneSolids).flatMap(([id, l]) => id === active ? [] : l.map(outline)).concat(STREET_POLES.map(outline), up, [{ poly: slabUp, box: boxOf(slabUp) }]);
        }
        return mains.map(({ line }) => dOfRuns(visibleRuns(line, list)));
      })();
      mains.forEach(({ v }, i) => v.setAttribute("d", ds[i]));
    };
  }

  /* ---- assemble ---- */
  // Two SVGs share one viewBox: the still city (districts, slab, pipes) and,
  // over it, everything that moves (traffic, pings, flows, packets, labels).
  // The browser then repaints only the overlay each frame. A district's
  // moving parts sit in a matching group in the overlay that lifts with it.
  // The storm's weather is a canvas between the two (city-weather.js).
  const VB = "-330 -52 800 448";
  const TEXTURE = { river: "turf", sewer: "turf", pump: "turf" };
  const MOVING = ".arm,.meter,.blink,.hub,.beacon,.screen,.bead,.wtr-line,.foam,.pipe-flow,.yard-van";
  function build(svg, data) {
    svg.setAttribute("viewBox", VB);
    svg.classList.add("city-svg");
    const fx = el("svg", { id: "city-fx", class: "city-svg city-fx", viewBox: VB, "aria-hidden": "true", focusable: "false" });
    svg.after(fx);
    const ui = data.ui, byZone = Object.fromEntries(data.zones.map((z) => [z.id, z]));
    const D = defs(svg, data);
    // the traffic is clipped to the slab, so it drives in and out at the edge
    el("clipPath", { id: "clip-slab" }, D).append(poly("", slabTop));
    el("clipPath", { id: "clip-roads" }, D).append(...ROADS.map(([x0, y0, x1, y1]) => poly("", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)])));
    const baseLayer = base(svg, fx); BASE_DETAIL(baseLayer); const underLayer = under(svg, fx);
    const shadowLayer = el("g", { class: "shadows" }, svg), zoneLayer = el("g", { class: "zones" }, svg);
    const zoneFxLayer = el("g", { class: "zones-fx" }, fx), linkLayer = el("g", { class: "links" }, fx), packetLayer = el("g", { class: "packets" }, fx), heliLayer = el("g", { class: "heli" }, fx), labelLayer = el("g", { class: "labels" }, fx);
    // the police helicopter flies over everything but the labels
    traffic.heli.air = heliLayer;
    const zones = {}, zoneFx = {}, labels = {}, links = {}, shadows = {}, anchors = {}, slots = {}, zoneSolids = {}, allBlocks = [];
    Object.entries(ZONES)
      .sort((a, b) => a[1].rect[2] + a[1].rect[3] - (b[1].rect[2] + b[1].rect[3]))
      .forEach(([id, z], order) => {
        const [x0, y0, x1, y1] = z.rect, zd = byZone[id] || { name: id, sensors: [] };
        const [cx, cy] = P((x0 + x1) / 2, (y0 + y1) / 2);
        const origin = `transform-origin:${f(cx)}px ${f(cy)}px`;
        const g = el("g", { class: "zone", "data-zone": id, role: "button", tabindex: "-1", "aria-label": (ui.zoneLabel || "{name}").replace("{name}", zd.name), style: origin }, zoneLayer);
        const gf = el("g", { class: "zone-fx", "data-zone": id, style: origin }, zoneFxLayer);
        g.append(
          // the district's edge: a kerb's height at rest, the whole slab once it is picked and rises
          poly("ge-l ge-deep", [P(x0, y1), P(x1, y1), P(x1, y1, -10), P(x0, y1, -10)]),
          poly("ge-r ge-deep", [P(x1, y0), P(x1, y1), P(x1, y1, -10), P(x1, y0, -10)]),
          poly("ge-l ge-kerb", [P(x0, y1), P(x1, y1), P(x1, y1, -2.2), P(x0, y1, -2.2)]),
          poly("ge-r ge-kerb", [P(x1, y0), P(x1, y1), P(x1, y1, -2.2), P(x1, y0, -2.2)]),
          poly("g", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)])
        );
        const sensors = (zd.sensors || []).map((s, i) => sensor(s, i, ui));
        cast = []; soft = []; solids = []; blocks = [];
        const parts = z.build(sensors);
        parts.vol.push(...(DETAIL[id] ? DETAIL[id]() : []));
        const fine = FINE[id]?.() || {};
        parts.vol.push(...(fine.vol || []));
        parts.decals.push(...(fine.decals || []));
        // every block's shadow on the ground, as one path under the district
        if (cast.length) parts.decals.push(lo(item(0, shapes("cast-soft", soft), shapes("cast", cast))));
        const blk = blocks;
        cast = null; soft = null; blocks = null; zoneSolids[id] = solids; solids = null;
        const dec = el("g", { class: "decals" }, g), vol = el("g", { class: "vol" }, g), cut = el("g", { class: "cut" }, g);
        // the ground's grain: grass in the green districts, paving in the built ones
        dec.append(poly("tex", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], { style: `fill:url(#${TEXTURE[id] || "pave"})` }));
        dec.append(poly("tex tex-photo", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], { style: `fill:url(#${TEXTURE[id] ? "tx-grass" : "tx-grain"})` }));
        dec.append(poly("tex tex-photo tex-fine", [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], { style: `fill:url(#${TEXTURE[id] ? "tx-grass-fine" : "tx-grain-fine"})` }));
        if (TEXTURE[id]) {
          const mow = [], ax = id === "sewer";
          for (let k = (ax ? x0 : y0) + 0.08; k < (ax ? x1 : y1) - 0.1; k += 0.32) mow.push(ax ? [P(k, y0), P(k + 0.16, y0), P(k + 0.16, y1), P(k, y1)] : [P(x0, k), P(x1, k), P(x1, k + 0.16), P(x0, k + 0.16)]);
          dec.append(shapes("mow", mow));
        }
        parts.decals.forEach((p) => p.nodes.forEach((n) => dec.appendChild(n)));
        parts.vol.sort((a, b) => a.d - b.d).forEach((p) => p.nodes.forEach((n) => { n.setAttribute("data-s", p.s || "hi"); vol.appendChild(n); }));
        shadeBlocks(blk);
        allBlocks.push(...blk);
        cutaway(z, parts.cut).forEach((n) => cut.appendChild(n));
        // the overlay keeps one group per layer, so a district taken apart
        // can move its moving parts with the layer they belong to
        const fxl = { below: el("g", { class: "fx-below" }, gf), lo: el("g", { class: "fx-lo" }, gf), hi: el("g", { class: "fx-hi" }, gf) };
        [...g.querySelectorAll(MOVING)].forEach((n) => fxl[n.getAttribute("data-s") || "lo"].appendChild(n));
        parts.fx.forEach((n) => {
          const layer = n.getAttribute("data-layer");
          fxl[layer ? { above: "hi", street: "lo", below: "below" }[layer] : /spill|ripple|runoff/.test(n.getAttribute("class")) ? "lo" : "hi"].appendChild(n);
        });
        zones[id] = g; zoneFx[id] = gf; slots[id] = order;
        // the shadow the lifted district casts, and its label floating above
        shadows[id] = el("ellipse", { class: "shadow", cx: f(cx), cy: f(cy + 10), rx: f((x1 - x0 + y1 - y0) * TW / 4 * 0.98), ry: f((x1 - x0 + y1 - y0) * TH / 4 * 0.98) }, shadowLayer);
        // the label floats above the district's skyline. The CBD's floats
        // higher: its tallest tower carries a mast light at z 163 and the
        // asset-score pill sits over the tower beside it, and the district's
        // lift (scaled 1.07, raised 14) carries both up further.
        const top = z.h + (id === "cbd" ? 78 : 18), a = P((x0 + x1) / 2, (y0 + y1) / 2, top);
        anchors[id] = a;
        const text = zd.name, wpx = text.length * 6.1 + 22;
        // in the expanded view the labels of the other districts drop onto their own tiles
        const lg = el("g", { class: "zlabel", "data-zone": id, style: `--drop:${f(top - 14)}px` }, labelLayer);
        el("line", { x1: f(a[0]), y1: f(a[1] + 9), x2: f(a[0]), y2: f(a[1] + 20) }, lg);
        el("rect", { x: f(a[0] - wpx / 2), y: f(a[1] - 11), width: f(wpx), height: 21, rx: 1.5 }, lg);
        el("text", { x: f(a[0]), y: f(a[1] + 3.5), "text-anchor": "middle" }, lg).textContent = text;
        labels[id] = lg;
      });
    // (shade pass, 29 November 2026) trees, parked cars and people standing
    // in a block's shadow go darker, and so does the traffic as it drives
    // through one (city-traffic.js asks `shadeAt` as it moves each vehicle)
    for (const u of shady) if (shaded(allBlocks, u.x, u.y, u.z)) u.n.classList.add("in-sh");
    shady = null;
    if (traffic) {
      // only the shadows that reach a lane; with the sun where it is none
      // does, so the traffic asks nothing until a block casts across a road
      const lanes = Object.values(traffic.lanes).map((l) => boxOf([l.from, l.to]));
      const at = allBlocks.map((B) => shadowAt(B, 3)).filter((s) => s && lanes.some((b) => s.box[0] < b[2] + 0.3 && s.box[2] > b[0] - 0.3 && s.box[1] < b[3] + 0.3 && s.box[3] > b[1] - 0.3));
      if (at.length) traffic.shadeAt = (x, y) => at.some((s) => inside(s, x, y));
    }

    // Life (28 November 2026): the shadows of fair-weather clouds drift
    // across the city on a westerly, and now and then a flock of birds
    // crosses. Both are in the overlay, moved by transform alone; the cloud
    // shadows keep to the slab (a clip without holes costs nothing).
    const sky = el("g", { class: "sky-life", "aria-hidden": "true" });
    fx.insertBefore(sky, heliLayer);
    const clouds = el("g", { class: "cloud-shadows", "clip-path": "url(#clip-slab)" }, sky);
    [[P(4, 2), 160, -20, 1.35], [P(11, 3), 200, -120, 1.1], [P(6, 8), 180, -75, 1.5]].forEach(([[cx, cy], dur, delay, k], i) => {
      const c = el("g", { class: "cloud-sh", style: `animation-duration:${dur}s;animation-delay:${delay}s` }, clouds);
      [[0, 0, 70, 30], [-48, 10, 48, 21], [52, 6, 54, 23], [8, -16, 44, 18]].forEach(([dx, dy, rx, ry]) => el("ellipse", { cx: f(cx + dx * k), cy: f(cy + dy * k), rx: f(rx * k), ry: f(ry * k) }, c));
    });
    const flock = el("g", { class: "flock" }, sky);
    [[0, 0], [-7, 3], [-6, -4], [-14, 5], [-13, -2], [-20, 1]].forEach(([dx, dy], i) => {
      const b = el("g", { transform: `translate(${dx} ${dy})` }, flock);
      el("path", { class: "bird", d: "M-2.2 0Q-1.1 -1.3 0 0Q1.1 -1.3 2.2 0", style: `animation-delay:${(-i * 0.13).toFixed(2)}s` }, b);
    });
    // EDS crews that turn out in a storm. Each stands in the street layer of
    // its district, so it lifts and comes apart with it; city.js shows each
    // crew as the storm reaches that district.
    const CREWS = {
      sewer: ["crew-mh14", [["van-y", 8.32, 3.45], ["crew", 8.34, 2.98], ["crew", 7.94, 2.9], ["cone", 8.42, 2.8], ["cone", 7.88, 3.28]]],
      pump: ["crew-pump", [["crew", 6.78, 8.5], ["crew", 6.2, 9.15]]],
      plant: ["crew-plant", [["crew", 2.05, 6.15], ["crew", 2.22, 5.92]]],
      river: ["crew-river", [["crew", 1.72, 2.62], ["crew", 1.95, 2.52]]],
    };
    for (const [id, [cls, items]] of Object.entries(CREWS)) {
      const g = el("g", { class: `crew ${cls}` }, zoneFx[id].querySelector(".fx-lo"));
      items.sort((a, b) => a[1] + a[2] - b[1] - b[2]).forEach(([sym, x, y]) => g.append(...use(sym, x, y).nodes));
    }
    // the van FlowSense sends from the operations yard to MH 14 when the
    // alarm goes out, driven along the roads (on the left) by city.js
    const dispatch = { g: el("g", { class: "dispatch" }, fx.querySelector(".traffic")), route: [[9.1, 9.4], [9.1, 9.12], [7.45, 9.12], [7.45, 4.79], [8.13, 4.79], [8.13, 3.4]] };
    dispatch.use = el("use", { href: "#van-w" }, dispatch.g);

    // data links: every district reports to the operations centre mast, and
    // a dim packet rides each one so the hub reads as the hub even at rest
    const hub = P(8.8, 6.5, 78);
    Object.keys(ZONES).forEach((id, i) => {
      if (id === "ops") return;
      const a = anchors[id], mx = (a[0] + hub[0]) / 2, my = Math.min(a[1], hub[1]) - 46;
      const d = `M${f(a[0])} ${f(a[1] + 12)}Q${f(mx)} ${f(my)} ${f(hub[0])} ${f(hub[1])}`;
      links[id] = el("path", { class: "link", id: `link-${id}`, d }, linkLayer);
      for (const k of [0, 1]) {
        const c = el("circle", { class: "pkt", r: 1.8 }, packetLayer);
        el("animateMotion", { dur: "5.5s", begin: `${-(i * 0.9 + k * 2.75)}s`, repeatCount: "indefinite", path: d }, c);
      }
    });
    const hand = el("circle", { class: "pkt-hand", r: 2.6 }, packetLayer);
    const handMotion = el("animateMotion", { dur: ".8s", begin: "indefinite", fill: "freeze", calcMode: "spline", keySplines: ".2 .8 .3 1", keyTimes: "0;1", path: links.river.getAttribute("d") }, hand);
    const sms = el("rect", { class: "pkt-sms", width: 9, height: 6, rx: 2, x: -4.5, y: -3 }, packetLayer);
    const smsMotion = el("animateMotion", { dur: "1.1s", begin: "indefinite", fill: "freeze", path: links.sewer.getAttribute("d") }, sms);

    const clipRoads = roadClips(D, STREET_POLES, zoneSolids), flows = pipeFlows(fx, zoneFx, zoneSolids);
    traffic.occlude = (active) => { clipRoads(active); flows(active); };
    traffic.occlude(null);

    // a district's kit for taking it apart is made the first time it is asked for
    const kits = {};
    const explode = (id) => (kits[id] ||= explodeKit(id, zones[id], zoneFx[id], D));
    return { svg, fx, base: baseLayer, under: underLayer, zoneLayer, zoneFxLayer, linkLayer, packetLayer, labelLayer, zones, zoneFx, labels, links, shadows, anchors, slots, sensors: sensorNodes, arms, hand, handMotion, sms, smsMotion, ZONES, explode, buildAsset, VB, dispatch, traffic };
  }

  window.CityScene = { TW, TH, P, S, build };
})();
