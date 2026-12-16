// The "EMS-Flow download" card: the page's address to copy, the installer it
// hands out, how often it has been downloaded, and a button to upload the next
// version. The server side is server/software.mjs.
(() => {
  const body = document.getElementById("software-body");
  if (!body) return;
  const { h, icon, button, mb, when, times, caller, send } = window.EDS_FILES;
  const call = caller("/admin/api/software");
  let s = { release: null };

  function render(note, failed) {
    body.replaceChildren();
    if (note) {
      const p = h("p", failed ? "error video-note" : "video-note", note);
      if (failed) p.setAttribute("role", "alert");
      body.append(p);
    }
    const row = h("div", "video-row");
    const url = h("input", "video-url");
    url.readOnly = true;
    url.value = s.page;
    url.setAttribute("aria-label", "Address of the download page");
    url.addEventListener("focus", () => url.select());
    const copy = button("btn-primary", "copy", "Copy link", async () => {
      try { await navigator.clipboard.writeText(s.page); } catch { url.focus(); document.execCommand("copy"); }
      copy.lastChild.textContent = "Copied";
      setTimeout(() => { copy.lastChild.textContent = "Copy link"; }, 2000);
    });
    const open = h("a", "btn btn-quiet");
    open.href = s.page;
    open.target = "_blank";
    open.rel = "noopener";
    open.append(icon("external-link"), h("span", null, "Open"));
    row.append(url, copy, open);
    body.append(row);

    const r = s.release;
    if (r) {
      const facts = h("ul", "video-facts");
      facts.append(
        h("li", null, `Version ${r.version} · ${mb(r.size)} · uploaded ${when(r.uploaded)}`),
        h("li", null, r.downloads ? `Downloaded ${times(r.downloads)}, last on ${when(r.lastDownload)}` : "Not downloaded yet"),
      );
      if (s.total > r.downloads) facts.append(h("li", null, `${times(s.total)} in all, counting earlier versions`));
      body.append(facts);
    } else {
      body.append(h("p", "video-note", "No installer yet. Until you upload one, the page asks people to call EDS for a copy."));
    }

    const pick = h("input");
    pick.type = "file";
    pick.accept = ".exe";
    pick.hidden = true;
    pick.addEventListener("change", () => pick.files[0] && upload(pick.files[0]));
    const acts = h("div", "video-actions");
    acts.append(button(r ? "btn-quiet" : "btn-primary", "upload", r ? "Upload a new version" : "Upload the installer", () => pick.click()), pick);
    if (r) acts.append(button("btn-quiet", "trash-2", "Take it down", async () => {
      if (!confirm(`Delete EMS-Flow ${r.version} from the server? The page will ask people to call EDS for a copy until you upload another.`)) return;
      try { s = await call("/remove", { method: "POST" }); render("Installer deleted."); } catch (err) { render(err.message, true); }
    }));
    if (s.room != null) acts.append(h("span", "video-meta", `${mb(s.room)} of room left on the server.`));
    body.append(acts);
  }

  async function upload(file) {
    try {
      s = await send(call, body, file);
      render(`EMS-Flow ${s.release.version} is ready to download.`);
    } catch (err) { render(err.message, true); }
  }

  call("").then((data) => { s = data; render(); }).catch((err) => { body.replaceChildren(h("p", "error", err.message)); });
})();
