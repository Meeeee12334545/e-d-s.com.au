// Christmas on the home page (December 2026): NSW Christmas bush
// (Ceratopetalum gummiferum), the Australian native that turns red at
// Christmas. Small five-lobed red calyces in loose clusters at the ends of
// fine stems, trifoliate leaves lower down. Stems and leaves are drawn in
// line in a deep leaf ink; only the calyces are filled, flat, in three reds.
// build.mjs writes the sprig to assets/img/christmas-bush.svg and inlines the
// small mark and the single flower.

const RED = ["#c1272d", "#cc3833", "#b02029"], CORE = "#6e161b", INK = "#35503f", LEAF = "#eef4ec";
const f = (n) => +n.toFixed(1);

// One path per calyx with its five lobes in absolute coordinates: Chromium
// draws a light seam down a small lobe drawn on its own under a rotation.
const calyx = (x, y, r, rot, fill) => {
  let d = "";
  for (let k = 0; k < 5; k++) {
    const a = (rot + k * 72) * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a), vx = -uy, vy = ux;
    const p = (s, t) => `${f(x + ux * s + vx * t)} ${f(y + uy * s + vy * t)}`;
    d += `M${f(x)} ${f(y)}C${p(r * .3, r * .32)} ${p(r * .7, r * .3)} ${p(r, 0)}C${p(r * .7, -r * .3)} ${p(r * .3, -r * .32)} ${f(x)} ${f(y)}Z`;
  }
  return `<path d="${d}" fill="${fill}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .17)}" fill="${CORE}"/>`;
};

// The sprig beside the home page headline: a main stem from a cut end at
// the lower right up to the upper left, six side stems that each branch
// into a cluster, and three trifoliate leaves. Seeded, so every build draws
// the same sprig.
export function christmasBush() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const leaflet = (x, y, L, ang) => {
    const w = L * .3;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path d="M0 0Q${f(w)} ${f(-L * .42)} 0 ${f(-L)}Q${f(-w)} ${f(-L * .42)} 0 0ZM0 ${f(-L * .12)}L0 ${f(-L * .82)}"/></g>`;
  };
  const leaf = (x, y, ang, L) => leaflet(x, y, L * .82, ang - 34) + leaflet(x, y, L * .82, ang + 34) + leaflet(x, y, L, ang);
  const q = (a, c, e) => `M${a.map(f).join(" ")}Q${c.map(f).join(" ")} ${e.map(f).join(" ")}`;
  const on = (a, c, e, t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * c[i] + t * t * e[i]);
  const A = [240, 170], C = [176, 118], E = [64, 50];
  let stems = `<path d="${q(A, C, E)}" stroke-width="2"/>`, flowers = "";
  // [where on the main stem, the side stem's bend and end, flowers]
  const sides = [[.14, [-6, -40], [10, -66], 6], [.36, [-24, -30], [-12, -66], 7], [.56, [-24, -26], [-34, -58], 6], [.76, [-14, -22], [-40, -40], 6], [1, [-20, -4], [-44, -12], 6], [.45, [-30, 4], [-60, 8], 5]];
  for (const [t, c, e, n] of sides) {
    const a = on(A, C, E, t), cc = [a[0] + c[0], a[1] + c[1]], ee = [a[0] + e[0], a[1] + e[1]];
    stems += `<path d="${q(a, cc, ee)}" stroke-width="1.3"/>`;
    const subs = n > 5 ? 3 : 2;
    for (let j = 0; j < subs; j++) {
      const base = -Math.PI / 2 + (j / (subs - 1) - .5) * 2.2 + (rnd() - .5) * .3, len = 10 + rnd() * 6;
      const sx = ee[0] + Math.cos(base) * len, sy = ee[1] + Math.sin(base) * len;
      stems += `<path d="M${f(ee[0])} ${f(ee[1])}L${f(sx)} ${f(sy)}" stroke-width=".95"/>`;
      const k = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < k; i++) {
        const ang = base + (i / Math.max(1, k - 1) - .5) * 1.5 + (rnd() - .5) * .35, d = 5 + rnd() * 7;
        const x = sx + Math.cos(ang) * d, y = sy + Math.sin(ang) * d;
        stems += `<path d="M${f(sx)} ${f(sy)}L${f(x)} ${f(y)}" stroke-width=".8"/>`;
        flowers += calyx(x, y, 4.8 + rnd() * 2.4, rnd() * 72, RED[Math.floor(rnd() * RED.length)]);
      }
    }
  }
  const leaves = leaf(...on(A, C, E, .05), 40, 32) + leaf(...on(A, C, E, .24), 206, 30) + leaf(...on(A, C, E, .66), 214, 26);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -2 266 186" width="266" height="186"><g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${stems}<g stroke-width="1.1" fill="${LEAF}">${leaves}</g></g>${flowers}</svg>\n`;
}

// Three flowers on a forked stem, at the start of the greeting line.
export const christmasMark = () => `<svg class="xm-mark" viewBox="0 0 28 24" aria-hidden="true" focusable="false"><path d="M4 23Q9 17 13 13M13 13L8 8M13 13L19 6M13 13L22 15" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>${calyx(8, 7.5, 5.2, 10, RED[0])}${calyx(19.5, 6, 5.6, 40, RED[2])}${calyx(22, 15.5, 4.6, 20, RED[1])}</svg>`;

// One flower, kept as a symbol in the greeting's mark and placed at the
// start of each band label with <use>.
export const christmasBud = () => `<symbol id="xm-bud" viewBox="-7 -7 14 14">${calyx(0, 0, 6.6, 0, RED[0])}</symbol>`;
