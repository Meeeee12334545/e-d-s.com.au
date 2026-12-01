// The home dive (December 2026): the page scroll becomes a camera falling
// from a manhole lid, down the shaft to the crew member, into the sewer, up
// to FlowSense and out to the four industries. Every photo is placed so its
// "aim" sits on the lid's centre, and each one is sized so its outer ring
// fits the hole of the one before; one zoom value then drives them all.
// The camera follows a monotone cubic through keyframes (no stops, no
// overshoot) and eases after the scroll with a time constant, so it feels
// the same at any frame rate. Readings are illustrative.
(() => {
  const section = document.querySelector(".dive");
  if (!section) return;
  const $ = (s) => section.querySelector(s);
  const $$ = (s) => [...section.querySelectorAll(s)];
  const stage = $(".dive-stage"), ground = $(".dive-ground"), gimg = $(".dive-ground img");
  const lid = $(".dive-lid"), lidShadow = $(".dive-lidshadow");
  const header = document.querySelector(".header");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const easeOut = (t) => 1 - (1 - t) ** 3;

  // The ground photo, in the pixels it was measured in: the lid's centre and
  // radius, the opening under it, and the lid image's box.
  const G = { w: 2760, h: 2400, cx: 1380, cy: 1162.2, R: 463.2, hole: 416.9, box: 936 };
  // The photos: where the camera aims (fraction of width and height), the
  // hole it falls into next and the ring that fits the hole before it
  // (fractions of width), from data attributes in build.mjs.
  const PH = $$(".dive-ph").map((el) => ({ el, img: el.querySelector("img"), fx: +el.dataset.fx, fy: +el.dataset.fy, h: +(el.dataset.h || 0), o: +el.dataset.o, w: +el.dataset.w, hh: +el.dataset.hh }));
  // [progress, layer (0 the ground, then the photos), that layer's scale]
  const KF = [[0, 0, 1], [0.15, 0, 1], [0.23, 0, 1.12], [0.37, 1, 1.0], [0.49, 1, 1.6], [0.62, 2, 1.0], [0.8, 2, 1.45]];
  const STOPS = [[0, "The lid"], [0.44, "Down to the crew"], [0.7, "Up the pipe"], [0.88, "FlowSense"], [0.985, "Not just sewers"]];

  let W, H, P, R0, top0 = 0, span = 1, chain = [], curve = null, ready = false;
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    const r = section.getBoundingClientRect();
    top0 = r.top + window.scrollY; span = Math.max(1, section.offsetHeight - H);
    P = { x: W / 2, y: H * 0.58 };
    const gs = Math.max(Math.min(W, H) * 0.27 / G.R, W / (2 * Math.min(G.cx, G.w - G.cx)), P.y / G.cy, (H - P.y) / (G.h - G.cy));
    R0 = G.hole * gs;
    Object.assign(gimg.style, { left: P.x - G.cx * gs + "px", top: P.y - G.cy * gs + "px", width: G.w * gs + "px", height: G.h * gs + "px" });
    ground.style.transformOrigin = `${P.x}px ${P.y}px`;
    const lw = G.box * gs, ls = G.R * 2 * gs;
    Object.assign(lid.style, { width: lw + "px", height: lw + "px", left: P.x - lw / 2 + "px", top: P.y - lw / 2 + "px" });
    Object.assign(lidShadow.style, { width: ls + "px", height: ls + "px", left: P.x - ls / 2 + "px", top: P.y - ls / 2 + "px" });
    PH.forEach((l, i) => {
      l.c = Math.max(W / l.w, H / l.hh, P.x / (l.fx * l.w), (W - P.x) / ((1 - l.fx) * l.w), P.y / (l.fy * l.hh), (H - P.y) / ((1 - l.fy) * l.hh));
      l.hpx = l.h * l.w * l.c; l.opx = l.o * l.w * l.c;
      // the largest circle round the aim that stays inside the photo
      l.insc = Math.min(l.fx * l.w, (1 - l.fx) * l.w, l.fy * l.hh, (1 - l.fy) * l.hh) * l.c * 0.98;
      // a soft-edged photo needs a box that holds its whole soft circle
      const pd = i > 0 ? Math.ceil(Math.max(0, l.opx - Math.min(P.x, W - P.x, P.y, H - P.y))) + 2 : 0;
      Object.assign(l.el.style, { inset: "auto", left: -pd + "px", top: -pd + "px", width: W + 2 * pd + "px", height: H + 2 * pd + "px" });
      const px = P.x + pd, py = P.y + pd;
      Object.assign(l.img.style, { left: px - l.fx * l.w * l.c + "px", top: py - l.fy * l.hh * l.c + "px", width: l.w * l.c + "px", height: l.hh * l.c + "px" });
      l.el.style.transformOrigin = `${px}px ${py}px`;
      l.px = px; l.py = py;
      l.soft = `radial-gradient(circle ${l.opx}px at ${px}px ${py}px, #000 62%, transparent 100%)`; l.maskOn = null; l.clip = null;
    });
    chain = [{ el: ground, hpx: R0, logR: 0 }, ...PH];
    for (let k = 1; k < chain.length; k++) chain[k].logR = chain[k - 1].logR + Math.log(chain[k - 1].hpx / chain[k].opx);
    const xs = KF.map((k) => k[0]), ys = KF.map(([, k, s]) => Math.log(s) - chain[k].logR);
    const n = xs.length, d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (xs[i + 1] - xs[i - 1])) / ((2 * xs[i + 1] - xs[i] - xs[i - 1]) / d[i - 1] + (xs[i + 1] - 2 * xs[i] + xs[i - 1]) / d[i]);
    curve = { xs, ys, m };
    motes.width = W; motes.height = H;
    stage.style.setProperty("--vy", (P.y / H) * 100 + "%");
    ready = true;
  }
  const logS0 = (p) => {
    const { xs, ys, m } = curve;
    if (p <= xs[0]) return ys[0];
    if (p >= xs.at(-1)) return ys.at(-1);
    let i = 0; while (p > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (p - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };

  // the rail: one button per stop, each scrolls the page there
  const rail = $(".dive-rail"), railFill = rail.querySelector("i");
  const railBtns = STOPS.map(([p, label]) => {
    const b = document.createElement("button"); b.type = "button"; b.style.top = `calc(6px + ${p} * (100% - 12px))`;
    b.innerHTML = `<span>${label}</span>`; b.setAttribute("aria-label", "Go to " + label);
    b.addEventListener("click", () => window.scrollTo({ top: top0 + p * span, behavior: calm ? "auto" : "smooth" }));
    rail.appendChild(b); return b;
  });

  const motes = $(".dive-motes"), mctx = motes.getContext("2d");
  const sprite = document.createElement("canvas"); sprite.width = sprite.height = 32;
  { const c = sprite.getContext("2d"), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "rgba(255,246,222,1)"); g.addColorStop(1, "rgba(255,246,222,0)"); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
  const specks = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), w: Math.random() * 6 }));
  const lock = $(".dive-lock"), lockTag = lock.querySelector("b"), read = $(".dive-read"), fade = $(".dive-fade");
  const map = $(".dive-map"), mapCard = $(".dive-mapcard"), pin = $(".dive-pin"), ind = $(".dive-ind");
  const tiles = $$(".dive-tile");
  const grade = $(".dive-grade");
  const hero = $(".dive-hero"), scrim = $(".dive-scrim"), hint = $(".dive-hint"), depth = $(".dive-depth"), vig = $(".dive-vig");
  const caps = $$(".dive-cap");
  // labels pinned to points in the photos, and the AV sensor the frame locks onto
  const notes = $$(".dive-note[data-layer]").map((el) => ({ el, k: +el.dataset.layer, x: +el.dataset.x, y: +el.dataset.y, from: +el.dataset.from, to: +el.dataset.to }));
  const sensorNote = $(".dive-note.sensor"), SX = +lock.dataset.x, SY = +lock.dataset.y;
  const at = (k, x, y, g) => { const l = chain[k], S = Math.exp(g + l.logR); return [P.x + (x - l.fx) * l.w * l.c * S, P.y + (y - l.fy) * l.hh * l.c * S, l.w * l.c * S]; };
  const CAPS = [[0.37, 0.42, 0.47, 0.52], [0.68, 0.72, 0.76, 0.79], [0.85, 0.885, 0.905, 0.93]];
  const show = (el, o) => { el.style.opacity = o; el.style.visibility = o > 0.001 ? "visible" : "hidden"; };

  const progress = () => clamp((window.scrollY - top0) / span);
  let target = progress(), cur = target, lastLog = null, lastT = performance.now(), running = false;
  const t0 = performance.now();

  function frame(now) {
    if (!running) return;
    if (!ready) layout();
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    target = progress();
    cur += (target - cur) * (1 - Math.exp(-dt / (calm ? 0.2 : 0.32))); if (Math.abs(target - cur) < 1e-5) cur = target;
    const p = cur, t = (now - t0) / 1000;
    const g = logS0(p);
    const speed = lastLog === null ? 0 : Math.abs(g - lastLog); lastLog = g;
    const diag = Math.hypot(W, H) * 1.15;

    // the lid: the keyed edge comes up towards the camera, then it is carried off
    const lift = ease(seg(p, 0.01, 0.085)), slide = ease(seg(p, 0.07, 0.16));
    const lw = lid.offsetWidth, dx = slide * (W * 0.55 + lw), dy = -slide * lw * 0.12;
    lid.style.transformOrigin = "78% 50%";
    lid.style.transform = `translate(${dx}px, ${dy - lift * lw * 0.02}px) perspective(${lw * 2.4}px) rotateY(${-lift * 22}deg) scale(${1 + lift * 0.07}) rotate(${slide * 24}deg)`;
    lid.style.opacity = 1 - seg(p, 0.15, 0.17);
    lidShadow.style.opacity = lift * 0.8 * (1 - seg(p, 0.15, 0.17));
    lidShadow.style.transform = `translate(${dx + lift * lw * 0.06}px, ${dy + lift * lw * 0.08}px) scale(${1 + lift * 0.12})`;
    scrim.style.opacity = 1 - seg(p, 0.01, 0.09);
    hero.style.opacity = 1 - seg(p, 0.005, 0.06);
    hero.style.transform = `translateY(${-seg(p, 0, 0.08) * 40}px)`;
    hint.style.opacity = p > 0.01 ? 0 : t > 1.8 ? 1 : 0;

    // the fall
    for (let k = 0; k < chain.length; k++) {
      const l = chain[k], S = Math.exp(g + l.logR);
      let on = true;
      if (k > 0) {
        const prev = chain[k - 1], R = prev.hpx * Math.exp(g + prev.logR);
        on = R > 2;
        if (k === 1) { const c = R > diag ? "none" : `circle(${(R / S).toFixed(2)}px at ${l.px}px ${l.py}px)`; if (c !== l.clip) { l.clip = c; l.el.style.clipPath = c; } }
        else {
          // fully in by the time the photo fills the screen, so nothing shows through
          l.el.style.opacity = ease(seg(R / l.opx, 0.3, 0.95));
          // a soft round edge that never reaches past the photo's own edges;
          // once the photo covers the screen (scale 1) it opens out to the frame
          let m = "none";
          if (S < 1.3) {
            const base = Math.min(Math.max(l.opx, l.insc * ease(seg(S, 0.5, 1))), l.insc);
            const rad = Math.round(S < 1 ? base : base + (diag / S - base) * ease(seg(S, 1, 1.3)));
            m = `radial-gradient(circle ${rad}px at ${l.px}px ${l.py}px, #000 62%, transparent 100%)`;
          }
          if (m !== l.maskOn) { l.maskOn = m; l.el.style.webkitMaskImage = l.el.style.maskImage = m; }
        }
      }
      if (k < chain.length - 1 && l.hpx * S > diag) on = false;
      if (k > 0) l.el.style.visibility = on ? "visible" : "hidden";
      else l.el.style.visibility = on ? "visible" : "hidden";
      if (on) l.el.style.transform = `scale(${S.toFixed(5)})`;
    }
    vig.style.opacity = Math.min(seg(p, 0.16, 0.26), 1 - seg(p, 0.77, 0.83));
    grade.style.opacity = 0.42 - seg(p, 0.16, 0.3) * 0.27;

    // what is in the photos, labelled where it is
    for (const n of notes) {
      const [x, y] = at(n.k, n.x, n.y, g);
      let o = ease(Math.min(seg(p, n.from, n.from + 0.03), 1 - seg(p, n.to - 0.03, n.to)));
      if (x < 16 || x > W - 16 || y < 90 || y > H - 16) o = 0;
      show(n.el, o);
      if (o > 0) n.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }

    // the sewer: the frame closes on the area velocity sensor, measures, readings
    const Lk = seg(p, 0.62, 0.68);
    const [sx, sy, pw] = at(2, SX, SY, g), sw = Math.max(70, pw * 0.11);
    const lwid = sw * (2.4 - easeOut(Lk) * 1.4), lhgt = lwid * 1.05;
    lock.style.opacity = Math.min(Lk * 1.6, 1 - seg(p, 0.76, 0.79));
    lock.style.left = sx + "px"; lock.style.top = sy + "px";
    lock.style.width = lwid + "px"; lock.style.height = lhgt + "px";
    const so = Math.min(seg(p, 0.69, 0.72), 1 - seg(p, 0.76, 0.79));
    show(sensorNote, sy < H - 20 ? so : 0);
    sensorNote.style.transform = `translate(${(sx + lwid / 2).toFixed(1)}px, ${(sy - lhgt / 2 + 14).toFixed(1)}px)`;
    lockTag.style.opacity = seg(p, 0.67, 0.69);
    read.style.opacity = Math.min(seg(p, 0.68, 0.72), 1 - seg(p, 0.76, 0.79));
    read.style.transform = `translateX(${(1 - seg(p, 0.68, 0.72)) * 24}px)`;

    // up to the map, then the industries
    fade.style.opacity = Math.min(ease(seg(p, 0.775, 0.83)), 1 - ease(seg(p, 0.83, 0.88)));
    show(map, Math.min(seg(p, 0.825, 0.83), 1 - ease(seg(p, 0.915, 0.945))));
    mapCard.style.transform = `scale(${1.2 - easeOut(seg(p, 0.825, 0.9)) * 0.2})`;
    pin.classList.toggle("on", p > 0.875);
    show(ind, ease(seg(p, 0.925, 0.96)));
    tiles.forEach((tl, i) => { const o = ease(seg(p, 0.93 + i * 0.014, 0.975 + i * 0.006)); tl.style.opacity = o; tl.style.transform = `translateY(${(1 - o) * 40}px)`; });
    caps.forEach((c, i) => { const [a, b, d, e] = CAPS[i]; const o = ease(Math.min(seg(p, a, b), 1 - seg(p, d, e))); show(c, o); c.style.transform = `translateY(${(1 - o) * 18}px)`; });

    railFill.style.height = `calc(${p} * (100% - 12px))`;
    let here = 0; STOPS.forEach(([q], i) => { if (p >= q - 0.03) here = i; });
    railBtns.forEach((b, i) => { b.classList.toggle("on", i <= here); b.classList.toggle("here", i === here); });
    section.classList.toggle("at-end", p > 0.92);
    const dm = ease(seg(p, 0.16, 0.62)) * 4.8;
    depth.textContent = p < 0.16 ? "Street level" : p > 0.91 ? "" : p > 0.8 ? "Back on the surface" : `${dm.toFixed(1)} m below the street`;

    // dust drifting down the shaft, streaming past when the camera falls
    mctx.clearRect(0, 0, W, H);
    const under = Math.min(seg(p, 0.2, 0.3), 1 - seg(p, 0.76, 0.81));
    if (under > 0) {
      const fall = Math.min(0.04, speed * 1.2);
      for (const k of specks) {
        k.z += (0.0015 + fall * (0.3 + k.z)) * dt * 60; k.w += 0.01 * dt * 60;
        if (k.z > 1) { k.z = 0.03; k.x = Math.random(); k.y = Math.random(); }
        const sx = P.x + (k.x - 0.5) * W * (0.3 + k.z * 1.8) + Math.sin(k.w) * 6;
        const sy = P.y + (k.y - 0.5) * H * (0.3 + k.z * 1.8) + Math.cos(k.w * 0.7) * 5;
        const r = 0.5 + k.z * 2.2;
        mctx.globalAlpha = under * Math.min(1, k.z * 2) * (1 - k.z * 0.4) * 0.5;
        mctx.drawImage(sprite, sx - r * 2.2, sy - r * 2.2, r * 4.4, r * 4.4);
      }
      mctx.globalAlpha = 1;
    }

    // the header turns to dark glass while it sits over the dive
    if (header) header.classList.toggle("over-dive", section.getBoundingClientRect().bottom > header.offsetHeight);
    requestAnimationFrame(frame);
  }

  // live readings, ticking while the readout is on screen
  const rD = $('[data-r="d"]'), rV = $('[data-r="v"]'), rF = $('[data-r="f"]'), rT = $('[data-r="t"]'), rP = $('[data-r="p"]');
  let ht = 0;
  setInterval(() => {
    if (!running) return;
    ht += 0.09;
    const dd = 214 + Math.sin(ht) * 9 + Math.sin(ht * 2.7) * 4;
    rD.innerHTML = Math.round(dd) + "<small>mm</small>";
    rV.innerHTML = (0.74 + Math.sin(ht * 1.3) * 0.03).toFixed(2) + "<small>m/s</small>";
    rF.innerHTML = (40.2 + (dd - 214) * 0.35).toFixed(1) + "<small>L/s</small>";
    rP.textContent = Math.round(dd) + " mm";
    let d = "M0 34";
    for (let x = 0; x <= 180; x += 6) d += ` L${x} ${30 - (14 + 8 * Math.sin(x / 18 + ht) + 4 * Math.sin(x / 7 + ht * 2))}`;
    rT.setAttribute("d", d + " L180 34Z");
  }, 200);

  // run only while the dive is on screen
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting && running) { running = false; header?.classList.remove("over-dive"); }
  }).observe(section);
  addEventListener("resize", () => { ready = false; });
  addEventListener("load", () => { ready = false; });

  // a keyboard visitor tabbing into the industries is taken to them
  ind.addEventListener("focusin", () => { if (progress() < 0.97) window.scrollTo({ top: top0 + span, behavior: "auto" }); });
  caps.forEach((c, i) => c.addEventListener("focusin", () => { const [a, b] = CAPS[i]; if (progress() < a) window.scrollTo({ top: top0 + ((b + CAPS[i][2]) / 2) * span, behavior: "auto" }); }));
})();
