/* The savings estimator on value.html. The sums are here once: the build runs
   this file (with no document) to draw the page at its starting figures, and
   the browser runs it to keep the answer in step with what the visitor types.
   The figures stay in the page and in its address; nothing is sent anywhere. */
(() => {
  // a year of someone's time on data handling is 50 working weeks
  const WEEKS = 50;
  const sums = (v) => {
    const n = (k) => Math.max(0, Number(v[k]) || 0);
    const lines = {
      spills: n("spills") * n("spillCost"),
      time: (n("staff") * n("hours") * WEEKS + n("consult")) * n("rate"),
      storms: n("storms") * n("stormCost"),
      portals: n("portals") * n("portalCost"),
    };
    const year = Object.values(lines).reduce((a, b) => a + b, 0);
    const once = n("pumps") * n("meterCost") + n("capital");
    const cost = n("cost");
    const paid = cost > 0 && year > 0;
    return { lines, year, once, cost, ratio: paid ? year / cost : null, months: paid ? (12 * cost) / year : null };
  };
  const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
  const cents = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt = {
    money: (x) => money.format(Math.round(x)),
    ratio: (x) => (x < 10 ? cents.format(x) : money.format(Math.round(x))),
    months: (m) => (m <= 1 ? "under a month" : m < 24 ? `${Math.ceil(m)} months` : `${(m / 12).toFixed(1)} years`),
  };
  window.EDSSavings = { sums, fmt };
  if (typeof document === "undefined") return;

  const root = document.querySelector("[data-savings]");
  if (!root) return;
  const words = JSON.parse(root.dataset.savings);
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const inputs = $$("input[data-k]");
  const live = $("[data-sv-live]");
  let liveTimer = 0, urlTimer = 0, changed = false;

  const values = () => Object.fromEntries(inputs.map((el) => [el.dataset.k, el.value.trim()]));
  const out = (k) => root.querySelector(`[data-sv="${k}"]`);

  function update() {
    const r = sums(values());
    out("year").textContent = fmt.money(r.year);
    const once = out("once");
    once.textContent = words.once.replace("{n}", fmt.money(r.once));
    once.hidden = !r.once;
    const top = Math.max(...Object.values(r.lines), 1);
    for (const [k, v] of Object.entries(r.lines)) {
      out(k).textContent = fmt.money(v);
      root.querySelector(`[data-sv-bar="${k}"]`).style.setProperty("--w", `${(100 * v) / top}%`);
    }
    const paid = r.ratio != null;
    $("[data-sv-return]").hidden = !paid;
    $("[data-sv-nocost]").hidden = paid;
    if (paid) {
      out("ratio").textContent = words.returnV.replace("{n}", fmt.ratio(r.ratio));
      out("payback").textContent = words.payback.replace("{n}", fmt.months(r.months));
    }
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      live.textContent = `${words.year}: ${fmt.money(r.year)}.${paid ? ` ${words.returnH}, ${words.returnV.replace("{n}", fmt.ratio(r.ratio))}.` : ""}`;
    }, 900);
    if (changed) {
      clearTimeout(urlTimer);
      urlTimer = setTimeout(() => history.replaceState(history.state, "", `${location.pathname}${query()}${location.hash}`), 300);
    }
  }

  // Only the figures that differ from the starting ones go in the address.
  function query() {
    const p = new URLSearchParams();
    for (const el of inputs) if (el.value.trim() !== el.defaultValue) p.set(el.dataset.k, el.value.trim());
    const s = p.toString();
    return s ? `?${s}` : "";
  }
  function restore() {
    const p = new URLSearchParams(location.search);
    for (const el of inputs) if (p.has(el.dataset.k)) el.value = p.get(el.dataset.k);
  }

  root.addEventListener("input", () => { changed = true; update(); });
  $("[data-sv-reset]").addEventListener("click", () => {
    for (const el of inputs) el.value = el.defaultValue;
    changed = false;
    history.replaceState(history.state, "", `${location.pathname}${location.hash}`);
    update();
  });
  const copyBtn = $("[data-sv-copy]"), copyLabel = copyBtn.querySelector("span");
  let copyTimer = 0;
  copyBtn.addEventListener("click", async () => {
    let done = false;
    try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}${query()}#estimator`); done = true; } catch {}
    clearTimeout(copyTimer);
    copyLabel.textContent = done ? words.copied : words.copyFailed;
    copyTimer = setTimeout(() => { copyLabel.textContent = words.copy; }, 2400);
  });

  restore();
  update();
})();
