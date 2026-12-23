// The EMS-Flow download page: asks the server which version it is handing out
// and shows its version, size and checksum. With no installer uploaded, the
// button gives way to EDS's phone number. If the server can't be reached the
// page stays as it is, since the button may still work.
(() => {
  const note = document.querySelector("[data-ems-file]");
  if (!note) return;
  fetch(note.dataset.emsFile, { cache: "no-store" }).then((res) => (res.ok ? res.json() : Promise.reject())).then((f) => {
    if (!f.version) {
      document.querySelectorAll("[data-ems-get]").forEach((a) => a.remove());
      const call = document.createElement("a");
      call.href = "tel:1300721683";
      call.textContent = "1300 721 683";
      note.append("The download isn't available right now. Call ", call, " and we'll send you a copy.");
      return;
    }
    note.textContent = `Version ${f.version} · ${Math.round(f.size / 1e6)} MB`;
    const sum = document.querySelector("[data-ems-sum]");
    sum.querySelector("span").textContent = `EMS-Flow-Setup-${f.version}.exe`;
    sum.querySelector("code").textContent = f.sha256;
    sum.hidden = false;
  }).catch(() => {});
})();
