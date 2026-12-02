// The "Private video links" card. Videos: the films on the server, with
// upload (8 MiB at a time, so no single request is large), rename, replace
// and delete. Links: one private page per client, with the videos it plays,
// its address to copy and how often each video was played through it. The
// server side is server/watch.mjs.
(() => {
  const body = document.getElementById("video-body");
  if (!body) return;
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
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const times = (n) => `${n} ${n === 1 ? "time" : "times"}`;
  const hold = (e) => { e.preventDefault(); e.returnValue = ""; };

  let v = { videos: [], links: [] };
  let draft = { label: "", videos: null }; // the "new link" form, kept while the card redraws

  async function call(path, opts = {}) {
    const res = await fetch(`/admin/api/video${path}`, { ...opts, headers: { "X-EDS-Admin": "1" } });
    if (res.status === 401) { location.reload(); throw new Error("You've been signed out."); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || "That didn't work. Please try again."), { status: res.status });
    return data;
  }
  // A change: ask the server, then draw what it sends back.
  async function change(path, params, done) {
    try {
      v = await call(`/${path}?${new URLSearchParams(params)}`, { method: "POST" });
      render(done);
    } catch (err) { render(err.message, true); }
  }

  function checks(chosen, onChange) {
    const set = h("div", "video-checks");
    for (const film of v.videos) {
      const label = h("label", "check");
      const box = h("input");
      box.type = "checkbox";
      box.value = film.id;
      box.checked = chosen.includes(film.id);
      box.addEventListener("change", () => onChange([...set.querySelectorAll("input:checked")].map((b) => b.value), box));
      label.append(box, document.createTextNode(` ${film.title}`));
      set.append(label);
    }
    return set;
  }

  function videoRow(film) {
    const li = h("li", "video-item");
    const text = h("div", "video-item-text");
    text.append(h("b", null, film.title), h("span", "video-meta", `${film.name} · ${mb(film.size)}${film.seconds ? ` · ${clock(film.seconds)}` : ""} · uploaded ${when(film.uploaded)}`));
    const pick = h("input");
    pick.type = "file";
    pick.accept = "video/mp4,.mp4";
    pick.hidden = true;
    pick.addEventListener("change", () => { if (pick.files[0]) upload([pick.files[0]], film); });
    const used = v.links.filter((l) => l.videos.includes(film.id)).length;
    const acts = h("div", "video-item-acts");
    acts.append(
      button("btn-quiet", "pencil", "Rename", () => {
        const title = prompt("The title shown above the video:", film.title);
        if (title && title.trim() && title.trim() !== film.title) change("rename", { id: film.id, title }, "Renamed.");
      }),
      button("btn-quiet", "upload", "Replace", () => pick.click()),
      button("btn-quiet", "trash-2", "Delete", () => {
        if (confirm(`Delete "${film.title}"?${used ? ` It will come off ${used === 1 ? "the link" : `the ${used} links`} that ${used === 1 ? "plays" : "play"} it.` : ""}`)) change("remove", { id: film.id }, "Video deleted.");
      }),
      pick,
    );
    li.append(text, acts);
    return li;
  }

  function linkRow(link) {
    const li = h("li", "video-link");
    li.append(h("b", "video-link-name", link.label || "No name"));
    const row = h("div", "video-row");
    if (link.link) {
      const url = h("input", "video-url");
      url.type = "text";
      url.readOnly = true;
      url.value = link.link;
      url.setAttribute("aria-label", `Private link${link.label ? ` for ${link.label}` : ""}`);
      url.addEventListener("focus", () => url.select());
      const copy = button("btn-primary", "copy", "Copy link", async () => {
        try { await navigator.clipboard.writeText(link.link); } catch { url.focus(); document.execCommand("copy"); }
        copy.lastChild.textContent = "Copied";
        setTimeout(() => { copy.lastChild.textContent = "Copy link"; }, 2000);
      });
      const open = h("a", "btn btn-quiet");
      open.href = link.link;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.append(icon("external-link"), h("span", null, "Open"));
      row.append(url, copy, open);
    } else {
      row.append(h("p", "sub", "Its videos were deleted, so this link shows nothing. Tick a video to bring it back."));
    }
    li.append(row);
    if (v.videos.length) {
      li.append(h("p", "video-meta video-plays-label", "Plays:"), checks(link.videos, (ids, box) => {
        if (!ids.length) { box.checked = true; return render("A link needs at least one video. Delete the link instead.", true); }
        change("link-edit", { code: link.code, videos: ids.join(",") });
      }));
    }
    const played = link.plays.filter((p) => p.count);
    const title = (id) => v.videos.find((f) => f.id === id)?.title || "A video";
    li.append(h("p", "video-meta", played.length
      ? `${played.map((p) => `${title(p.id)}: played ${times(p.count)}`).join(". ")}. Most recently ${when(link.lastPlay)}. Link made ${when(link.made)}.`
      : `Not played yet. Link made ${when(link.made)}.`));
    const acts = h("div", "video-actions");
    acts.append(
      button("btn-quiet", "pencil", "Rename", () => {
        const label = prompt("Who the link is for. This is shown on the page:", link.label);
        if (label != null && label.trim() !== link.label) change("link-edit", { code: link.code, label }, "Renamed.");
      }),
      button("btn-quiet", "refresh-cw", "Change the address", () => {
        if (confirm("Give this link a new address? The current one will stop working for everyone you've sent it to.")) change("new-link", { code: link.code }, "New address made. The old one no longer works.");
      }),
      button("btn-quiet", "trash-2", "Delete", () => {
        if (confirm(`Delete the link${link.label ? ` for ${link.label}` : ""}? It will stop working for everyone you've sent it to. The videos stay.`)) change("link-remove", { code: link.code }, "Link deleted.");
      }),
    );
    li.append(acts);
    return li;
  }

  function newLink() {
    if (!draft.videos) draft.videos = v.videos.map((f) => f.id);
    draft.videos = draft.videos.filter((id) => v.videos.some((f) => f.id === id));
    const form = h("form", "video-new");
    form.append(h("h4", null, "Make a link"));
    const field = h("label", "video-field");
    const name = h("input", "video-url");
    name.type = "text";
    name.maxLength = 80;
    name.placeholder = "Richmond Valley Council";
    name.value = draft.label;
    name.addEventListener("input", () => { draft.label = name.value; });
    field.append(h("span", null, "Who it's for (shown on the page)"), name);
    const make = button("btn-primary", "plus", "Make the link");
    make.type = "submit";
    make.disabled = !draft.videos.length;
    form.append(field, checks(draft.videos, (ids) => { draft.videos = ids; make.disabled = !ids.length; }), make);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const params = { label: draft.label, videos: draft.videos.join(",") };
      draft = { label: "", videos: null };
      change("link", params, "Link made. Copy it and send it on.");
    });
    return form;
  }

  function render(note, failed) {
    body.replaceChildren();
    if (note) {
      const p = h("p", failed ? "error video-note" : "video-note", note);
      p.setAttribute("role", failed ? "alert" : "status");
      body.append(p);
    }

    body.append(h("h3", "video-h", "Videos"));
    if (v.videos.length) {
      const list = h("ul", "video-list");
      list.append(...v.videos.map(videoRow));
      body.append(list);
    } else {
      body.append(h("p", "sub", "No videos yet. Upload an MP4, then make a link for it."));
    }
    const pick = h("input");
    pick.type = "file";
    pick.accept = "video/mp4,.mp4";
    pick.multiple = true;
    pick.hidden = true;
    pick.addEventListener("change", () => { if (pick.files.length) upload([...pick.files]); });
    const actions = h("div", "video-actions");
    actions.append(button(v.videos.length ? "btn-quiet" : "btn-primary", "upload", "Upload videos", () => pick.click()), pick);
    if (v.room != null) actions.append(h("span", "video-meta", `${mb(v.room)} of room left on the server.`));
    body.append(actions);

    if (!v.videos.length && !v.links.length) return;
    body.append(h("h3", "video-h", "Links"));
    if (v.links.length) {
      const list = h("ul", "video-list");
      list.append(...v.links.map(linkRow));
      body.append(list);
    } else {
      body.append(h("p", "sub", "No links yet. Make one for each client, so you can see who has watched and stop one link without touching the others."));
    }
    if (v.videos.length) body.append(newLink());
  }

  // Files go up one after another. `old` is the video a single file replaces.
  async function upload(files, old) {
    window.addEventListener("beforeunload", hold);
    const bar = h("progress", "video-progress");
    bar.setAttribute("aria-label", "Upload progress");
    const label = h("p", "video-note");
    body.replaceChildren(bar, label);
    let done = 0;
    try {
      for (const file of files) {
        const count = files.length > 1 ? ` (${done + 1} of ${files.length})` : "";
        bar.max = file.size;
        bar.value = 0;
        label.textContent = `Uploading ${file.name}${count}. Keep this tab open.`;
        let sent = 0, data;
        while (sent < file.size) {
          const q = new URLSearchParams({ offset: sent, total: file.size, name: file.name, ...(old ? { replace: old.id } : {}) });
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
        v = data;
        if (!old && draft.videos) draft.videos.push(data.id);
        done += 1;
      }
      render(old ? "Video replaced. Its links now play the new one." : `Uploaded. ${v.links.length ? "Tick it on a link, or make a new link for it." : "Now make a link for it below."}`);
    } catch (err) {
      if (done) v = await call("").catch(() => v);
      render(err.message, true);
    } finally {
      window.removeEventListener("beforeunload", hold);
    }
  }

  call("").then((data) => { v = data; render(); }).catch((err) => { body.replaceChildren(h("p", "error", err.message)); });
})();
