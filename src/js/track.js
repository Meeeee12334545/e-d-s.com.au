// Visit counting for the admin dashboard (server/). No cookies. Reports page
// views, time on screen, scroll depth, and each thing a visitor does: every
// link and button they click (named by its words and where on the page it
// is), downloads, email and phone clicks, links to other sites, what they type
// into site search, options they pick in forms (never what they type) and
// form submissions.
// The same steps are also kept in this tab's sessionStorage as the visit's
// trail, which goes with an enquiry (site.js) so the email says what the
// person looked at. It leaves the device only that way, and is gone when the
// tab closes.
(() => {
  const me = document.currentScript;
  if (!me || location.protocol === "file:") return;
  // Staff browsers and automated tests aren't counted, but still keep a trail.
  let quiet = !!navigator.webdriver;
  try { if (localStorage.getItem("eds-analytics-ignore")) quiet = true; } catch {}
  const endpoint = me.dataset.endpoint || new URL("../../api/collect", me.src).href;

  /* ---- the visit's trail, for the enquiry email ---- */
  const TRAIL = "eds-visit", MAX = 80;
  const load = () => { try { return JSON.parse(sessionStorage.getItem(TRAIL)) || null; } catch { return null; } };
  const save = (v) => { try { sessionStorage.setItem(TRAIL, JSON.stringify(v)); } catch {} };
  const remember = (data) => {
    const v = load() || { start: Date.now(), steps: [] };
    const { type, pid, title, status, label, target, area, item } = data;
    const step = { t: Date.now(), type, pid, title, status, label, target, area, item };
    if (type === "pageview") {
      step.path = location.pathname.replace(/index\.html$/, "") + location.search;
      let ref;
      try { ref = new URL(data.referrer); } catch {}
      if (ref && ref.host !== location.host) step.referrer = ref.host.replace(/^www\./, "");
      const q = new URLSearchParams(location.search);
      step.source = q.get("utm_source") || undefined;
      step.campaign = q.get("utm_campaign") || undefined;
    }
    if (v.steps.length >= MAX) v.steps.splice(1, 1); // keep where they came in
    v.steps.push(step);
    save(v);
  };
  // Time on the page and scroll depth go onto its own step.
  const rememberTime = (pid, engaged, scroll) => {
    const v = load();
    const step = v?.steps.findLast?.((s) => s.pid === pid) || v?.steps.filter((s) => s.pid === pid).pop();
    if (!step) return;
    Object.assign(step, { engaged, scroll });
    save(v);
  };
  const clock = (t) => new Date(t).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
  const span = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`; };
  const quote = (s) => (s ? `“${s}”` : "");
  const line = (s) => {
    const where = s.area && s.area !== "Page" ? ` (${s.area}${s.item ? `, ${s.item}` : ""})` : s.item ? ` (${s.item})` : "";
    switch (s.type) {
      case "pageview": {
        const extra = [s.status === 404 ? "page not found" : "", s.engaged ? span(s.engaged) : "", s.scroll ? `read ${s.scroll}%` : ""].filter(Boolean).join(", ");
        return `Viewed ${(s.title || s.path).replace(/ \| EDS$/, "")} – ${s.path}${extra ? ` (${extra})` : ""}`;
      }
      case "link": return `Clicked ${quote(s.label)}${where}`;
      case "button": return `Pressed ${quote(s.label)}${where}`;
      case "toggle": return `${s.target === "open" ? "Opened" : "Closed"} ${quote(s.label)}${where}`;
      case "tab": return `Picked the ${quote(s.label)} tab${where}`;
      case "download": return `Downloaded ${quote(s.label)} – ${s.target}`;
      case "contact": return `Clicked ${s.target.replace(/^(mailto|tel):/i, "")}`;
      case "outbound": return `Went to ${s.target}${s.label ? ` via ${quote(s.label)}` : ""}`;
      case "search": return `Searched for ${quote(s.label)}${where}`;
      case "choice": return `Chose ${quote(s.label)}${s.item ? ` for ${s.item}` : ""}`;
      case "form": return `Sent the ${s.label}`;
      default: return s.label || s.type;
    }
  };
  // Plain text for the email: when and how they came, then each step.
  const summary = () => {
    const v = load();
    if (!v?.steps.length) return "";
    const first = v.steps[0];
    const from = first.source ? `, from ${first.source}` : first.referrer ? `, from ${first.referrer}` : ", typed in or bookmarked";
    const head = `Visit started ${clock(v.start)}${from}${first.campaign ? ` (campaign “${first.campaign}”)` : ""}. Times are the visitor's own.`;
    const lines = v.steps.map((s) => `${clock(s.t)}  ${line(s)}`);
    let text = [head, ...lines].join("\n");
    // Web3Forms takes plenty, but an email should stay readable.
    while (text.length > 6000 && lines.length > 2) { lines.splice(1, 1); text = [head, "…", ...lines].join("\n"); }
    return text;
  };
  window.EDS_VISIT = { summary };

  // text/plain keeps the request "simple", so it works across origins too
  const send = (data) => {
    if (data.type === "engagement") rememberTime(data.pid, data.engaged, data.scroll);
    else remember(data);
    if (quiet) return;
    const body = JSON.stringify({ ...data, url: location.href });
    if (!navigator.sendBeacon?.(endpoint, body)) fetch(endpoint, { method: "POST", body, keepalive: true, mode: "no-cors" }).catch(() => {});
  };

  /* ---- page views, time on screen, scroll depth ---- */
  let pid, shownAt, engaged, reported, depth;
  const pageview = () => {
    pid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    engaged = reported = depth = 0;
    shownAt = document.visibilityState === "visible" ? performance.now() : 0;
    send({
      type: "pageview", pid, title: document.title, referrer: document.referrer, width: window.innerWidth || screen.width,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone, status: Number(me.dataset.status) || undefined,
    });
  };
  const measure = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    depth = Math.max(depth, max > 0 ? Math.round(Math.min(1, window.scrollY / max) * 100) : 100);
  };
  const flush = () => {
    if (shownAt) { engaged += performance.now() - shownAt; shownAt = 0; }
    measure();
    if (pid && engaged - reported > 500) { reported = engaged; send({ type: "engagement", pid, engaged: Math.round(engaged), scroll: depth }); }
  };
  window.addEventListener("scroll", measure, { passive: true });
  document.addEventListener("visibilitychange", () => (document.visibilityState === "hidden" ? flush() : (shownAt = performance.now())));
  window.addEventListener("pagehide", flush);
  window.addEventListener("pageshow", (e) => { if (e.persisted) pageview(); }); // back/forward cache

  /* ---- what was clicked, named the way a person would name it ---- */
  const FILE = /\.(pdf|zip|exe|msi|dmg|docx?|xlsx?|pptx?|csv)$/i;
  const words = (s, max = 120) => (s || "").replace(/\s+/g, " ").trim().slice(0, max);
  // the element's words, with a space between nested elements ("Datasheet PDF", not "DatasheetPDF")
  const text = (el) => {
    const parts = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest("kbd, [hidden]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
    return words(parts.join(" "));
  };
  // A card that is one big link reads as its heading, not every word on it.
  const nameOf = (el) => {
    const own = el.dataset.trackLabel || el.getAttribute("aria-label");
    if (own) return words(own);
    const all = text(el);
    const head = all.length > 60 && el.querySelector("h2, h3, h4, b, strong");
    return (head && text(head)) || all || words(el.querySelector("img[alt]")?.alt || el.title || el.value);
  };
  // Which product, way of working or question a button belongs to, when its own words do not say.
  const itemOf = (el, label) => {
    const holder = el.closest("[data-track-item], article, dialog.qv, .way, .result, .office, .faq-item");
    const name = holder && words(holder.dataset.trackItem || text(holder.querySelector("#qv-name, h2, h3, h4, summary") || document.createElement("i")), 100);
    return name && !label.includes(name) ? name : undefined;
  };
  // Where on the page it was: the header, the footer, a named section…
  const AREAS = [
    [".header", "Header"], [".drawer", "Phone menu"], [".actionbar", "Phone action bar"], ["dialog.search", "Site search"],
    ["dialog.qv", "Product quick view"], ["dialog.ask", "Enquiry panel"], [".quote-toast", "Quote list message"], [".crumbs", "Breadcrumb trail"], [".hero-toc", "“On this page” list"],
    [".footer", "Footer"], [".aside", "Sidebar"], ["#enquiry, .enquiry", "Enquiry form"], [".finder", "Instrument finder"],
  ];
  const areaOf = (el) => {
    for (const [sel, name] of AREAS) {
      if (!el.closest(sel)) continue;
      const menu = sel === ".header" && el.closest(".mega")?.parentElement.querySelector(".nav-link");
      return menu ? `Header › ${text(menu)} menu` : name;
    }
    const section = el.closest("section");
    if (!section) return "Page";
    if (section.matches(".hero, .page-hero")) return "Top of the page";
    const head = section.querySelector("h1, h2");
    return head ? `“${text(head).slice(0, 80)}” section` : section.id ? `${section.id.replace(/-/g, " ")} section` : "Page";
  };

  /* ---- searches: what people typed into site search and the instrument finder ---- */
  let typed = null, typedTimer, lastSearch = "";
  const flushSearch = () => {
    clearTimeout(typedTimer);
    if (!typed) return;
    const q = words(typed.value, 100), el = typed;
    typed = null;
    if (q.length < 2 || q.toLowerCase() === lastSearch) return;
    lastSearch = q.toLowerCase();
    send({ type: "search", label: q, area: areaOf(el) });
  };
  document.addEventListener("input", (e) => {
    if (!e.target.matches?.("input[type=search]")) return;
    typed = e.target;
    clearTimeout(typedTimer);
    typedTimer = setTimeout(flushSearch, 1500);
  }, true);
  document.addEventListener("focusout", (e) => { if (e.target === typed) flushSearch(); }, true);

  /* ---- clicks: every link and button ---- */
  let lastClick = "", lastClickAt = 0;
  const report = (data) => {
    // a double click, or one click seen twice, is one action
    const key = JSON.stringify(data);
    if (key === lastClick && performance.now() - lastClickAt < 800) return;
    lastClick = key;
    lastClickAt = performance.now();
    send(data);
  };
  const CLICKABLE = "a[href], button, summary, [role=button], [role=tab], [role=menuitem], input[type=submit], input[type=button]";
  const onClick = (e) => {
    if (e.type === "auxclick" && e.button !== 1) return;
    const el = e.target.closest?.(CLICKABLE);
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
    flushSearch();
    let label = nameOf(el);
    const area = areaOf(el);
    // In search, the words searched for say which results these were.
    const item = el.closest("dialog.search") ? (() => { const q = words(el.closest("dialog").querySelector("input")?.value, 100); return q ? `search results for “${q}”` : "suggested search results"; })() : itemOf(el, label);
    if (el.matches("a[href]")) {
      if (/^(mailto|tel):/i.test(el.href)) return report({ type: "contact", target: el.href.split("?")[0], label, area });
      let u;
      try { u = new URL(el.href); } catch { return; }
      if (FILE.test(u.pathname)) return report({ type: "download", target: u.origin + u.pathname, label, area, item });
      if (u.host !== location.host) return /^https?:$/.test(u.protocol) && report({ type: "outbound", target: u.origin + u.pathname, label, area, item });
      // a link on this site: where it goes, from the site root, with any section it jumps to
      const samePage = u.pathname === location.pathname && u.search === location.search;
      return report({ type: "link", target: samePage && u.hash ? u.hash : u.pathname + u.search + u.hash, label, area, item });
    }
    // Menus, questions and panels that open and close say which way they went.
    const expandable = el.matches("summary") ? el.parentElement : el.hasAttribute("aria-expanded") ? el : null;
    if (expandable) {
      // A header menu that hover has opened stays open when clicked (site.js).
      const open = expandable.matches("details") ? expandable.open : el.matches(".nav-toggle") ? el.closest(".nav-item").dataset.by === "click" : el.getAttribute("aria-expanded") === "true";
      return report({ type: "toggle", target: open ? "close" : "open", label, area, item });
    }
    if (el.getAttribute("role") === "tab") return report({ type: "tab", label, area, item });
    if (el.matches(".quote-add")) label = el.classList.contains("added") ? "Remove from quote" : "Add to quote";
    report({ type: "button", label, area, item });
  };
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);

  /* ---- choices in forms: the option picked, never anything typed ---- */
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!el.matches?.("select, input[type=radio], input[type=checkbox]") || el.hidden || el.name === "botcheck") return;
    const field = words(el.getAttribute("aria-label") || el.closest("fieldset")?.querySelector("legend")?.textContent || (el.type === "checkbox" ? "" : el.labels?.[0]?.firstChild?.nodeValue) || el.name, 80).replace(/\s*\(?optional\)?$/i, "");
    let label;
    if (el.matches("select")) label = words(el.selectedOptions[0]?.textContent);
    else if (el.type === "radio") label = text(el.labels?.[0] || el) || el.value;
    else label = `${el.checked ? "Ticked" : "Unticked"} “${text(el.labels?.[0] || el) || el.name}”`;
    if (label) send({ type: "choice", label, item: field || undefined, area: areaOf(el) });
  }, true);

  /* ---- forms ---- */
  // Recorded once site.js knows whether Web3Forms took it, so a form that
  // failed to send shows as such rather than as sent.
  document.addEventListener("eds:form", (e) => {
    const f = e.target, { sent, subject } = e.detail;
    send({ type: "form", label: `${f.dataset.track || "Form"}${subject ? ` · ${subject}` : ""}${sent ? "" : " · NOT SENT"}`, area: areaOf(f) });
  });
  window.addEventListener("pagehide", flushSearch);

  // The not-found page first checks whether the address was a near miss (a
  // space or full stop on the end of a pasted link) and moves on if so; only
  // a real miss is counted.
  const recover = window.EDS_RECOVER;
  if (recover) recover.then((moved) => moved || pageview()); else pageview();
})();
