/* Christmas on the home page (December 2026): festoon lights hung from the
   greeting line and across the top of the closing band, in shallow swags
   between hooks, a bulb on a short drop every so often, coloured in turn.
   About half of them twinkle, out of step. Runs only while the page carries
   the "xmas" class (build.mjs: christmasCheck). */
(() => {
  if (!document.documentElement.classList.contains("xmas")) return;
  const NS = "http://www.w3.org/2000/svg";
  const hang = (host, { period, sag, gap, colours, wire, cap }) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "xm-lights");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    host.appendChild(svg);
    let drawn = 0;
    const draw = () => {
      const W = Math.round(svg.getBoundingClientRect().width), H = svg.getBoundingClientRect().height;
      if (!W || W === drawn) return;
      drawn = W;
      // Seeded, so a resize keeps each bulb's colour and rhythm.
      let seed = 5;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const n = Math.max(2, Math.round(W / period)), p = W / n;
      let line = "", hooks = "", bulbs = "", k = 0;
      for (let i = 0; i < n; i++) {
        const x0 = i * p;
        line += `M${x0} 1Q${x0 + p / 2} ${1 + sag * 2} ${x0 + p} 1`;
        hooks += `<circle cx="${x0}" cy="1" r="1.6"/>`;
        const m = Math.max(2, Math.round(p / gap));
        for (let j = 1; j < m; j++) {
          const t = j / m, x = +(x0 + p * t).toFixed(1), y = +(1 + 4 * sag * t * (1 - t)).toFixed(1);
          const tw = rnd() < .5 ? ` class="tw" style="--t:${(-rnd() * 4).toFixed(2)}s;--d:${(2.6 + rnd() * 2).toFixed(2)}s"` : "";
          bulbs += `<g${tw}><path d="M${x} ${y}V${y + 3}" stroke="${wire}"/><rect x="${x - 1.9}" y="${y + 2.6}" width="3.8" height="2.6" rx=".5" fill="${cap}"/><ellipse cx="${x}" cy="${y + 8.6}" rx="3.3" ry="4.4" fill="${colours[k++ % colours.length]}"/></g>`;
        }
      }
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = `<path d="${line}" fill="none" stroke="${wire}"/><g fill="${wire}">${hooks}</g>${bulbs}`;
    };
    new ResizeObserver(draw).observe(svg);
    draw();
    return svg;
  };
  const strings = [];
  const note = document.querySelector(".xm-note");
  if (note) strings.push(hang(note, { period: 172, sag: 7, gap: 24, colours: ["#c1272d", "#d9a032", "#0d7c72", "#c1272d", "#d9a032", "#3d9991"], wire: "rgba(15, 43, 42, .55)", cap: "#4b5654" }));
  const cta = document.querySelector(".cta");
  if (cta) strings.push(hang(cta, { period: 230, sag: 12, gap: 26, colours: ["#ff6a5c", "#ffd36b", "#fff4dc", "#7fd1c4", "#ff6a5c", "#ffd36b"], wire: "rgba(255, 255, 255, .5)", cap: "#9fb3af" }));
  // Off screen the twinkle pauses (site.css: .offscreen), as the other
  // ambient loops do.
  const io = new IntersectionObserver((entries) => entries.forEach((en) => en.target.classList.toggle("offscreen", !en.isIntersecting)), { rootMargin: "80px 0px" });
  strings.forEach((s) => io.observe(s));
})();
