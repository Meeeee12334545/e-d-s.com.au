// What the dashboard's two file cards share (video.js, software.js): building
// elements, calling the server, and sending a file up 8 MiB at a time, so no
// single request is large.
window.EDS_FILES = (() => {
  const PIECE = 8 * 2 ** 20;
  const NS = "http://www.w3.org/2000/svg";
  const h = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const icon = (name) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(NS, "use");
    use.setAttribute("href", `#i-${name}`);
    svg.append(use);
    return svg;
  };
  const button = (cls, name, label, act) => {
    const b = h("button", `btn ${cls}`);
    b.type = "button";
    b.append(icon(name), h("span", null, label));
    if (act) b.addEventListener("click", act);
    return b;
  };
  const mb = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`);
  const time = new Intl.DateTimeFormat("en-AU", { timeZone: document.getElementById("dash")?.dataset.tz, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  const when = (ms) => time.format(ms);
  const times = (n) => `${n} ${n === 1 ? "time" : "times"}`;

  // call(path, options) for one card's part of the server.
  const caller = (base) => async (path, opts = {}) => {
    const res = await fetch(`${base}${path}`, { ...opts, headers: { "X-EDS-Admin": "1" } });
    if (res.status === 401) { location.reload(); throw new Error("You've been signed out."); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || "That didn't work. Please try again."), { status: res.status });
    return data;
  };

  // Sends one file, showing its progress in `body`, and resolves to what the
  // server answers once it has the lot. `count` is "(1 of 3)" or nothing.
  const hold = (e) => { e.preventDefault(); e.returnValue = ""; };
  async function send(call, body, file, params = {}, count = "") {
    const bar = h("progress", "video-progress");
    bar.setAttribute("aria-label", "Upload progress");
    bar.max = file.size;
    bar.value = 0;
    const label = h("p", "video-note", `Uploading ${file.name}${count}. Keep this tab open.`);
    body.replaceChildren(bar, label);
    window.addEventListener("beforeunload", hold);
    try {
      let sent = 0, data = {};
      while (sent < file.size) {
        const q = new URLSearchParams({ offset: sent, total: file.size, name: file.name, ...params });
        const piece = file.slice(sent, sent + PIECE);
        for (let tries = 1; ; tries++) {
          try { data = await call(`/upload?${q}`, { method: "PUT", body: piece }); break; } catch (err) {
            if (tries === 3 || (err.status && err.status !== 400 && err.status < 500)) throw err;
            await new Promise((r) => setTimeout(r, 1500 * tries));
          }
        }
        sent = data.received;
        bar.value = sent;
        label.textContent = `Uploading ${file.name}${count}: ${mb(sent)} of ${mb(file.size)}. Keep this tab open.`;
      }
      return data;
    } finally {
      window.removeEventListener("beforeunload", hold);
    }
  }

  return { h, icon, button, mb, when, times, caller, send };
})();
