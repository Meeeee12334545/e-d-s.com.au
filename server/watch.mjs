// Private links for FlowSense videos. The films tell competitors too much to
// sit on the public site (EDS, 11 November 2026), and this repository is
// public, so they are never committed: EDS uploads them in the admin dashboard
// and they stay on the server's disk, in DATA_DIR/video. EDS makes a link for
// each client, choosing which videos it plays. A link is /watch/<code>, where
// <code> is 32 random characters. Nothing links there and search engines are
// told to stay away, so only people who are sent a link can find it. Making a
// new address for a link, or deleting it, stops the old one working. The only
// thing recorded is how many times each video was played through each link.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createReadStream, createWriteStream, mkdirSync, readFileSync } from "node:fs";
import { open, rename, rm, stat, statfs, truncate, writeFile } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { site } from "../src/data/content.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(HERE, "..", "dist");
const MAX_BYTES = 500e6; // the disk is shared with the analytics database
const CHUNK_MAX = 16 * 2 ** 20; // the dashboard sends 8 MiB at a time

const ASSETS = {
  "watch.css": [path.join(HERE, "watch", "watch.css"), "text/css; charset=utf-8"],
  "watch.js": [path.join(HERE, "watch", "watch.js"), "text/javascript; charset=utf-8"],
  "logo.png": [path.join(DIST, "assets/img/eds-logo-colour.png"), "image/png"],
  "favicon.png": [path.join(DIST, "assets/img/favicon-32.png"), "image/png"],
  "saira.woff2": [path.join(DIST, "assets/fonts/saira-semiexpanded-latin.woff2"), "font/woff2"],
  "aileron-400.woff2": [path.join(DIST, "assets/fonts/aileron-latin-400-normal.woff2"), "font/woff2"],
  "aileron-600.woff2": [path.join(DIST, "assets/fonts/aileron-latin-600-normal.woff2"), "font/woff2"],
};

// Inline styles are allowed only because WebKit's own video controls use them.
const HEADERS = {
  "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const mail = `<a href="mailto:${site.email}">${site.email}</a>`;
const call = `<a href="${site.phoneHref}">${site.phone}</a>`;

const page = (title, main) => `<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<title>${title}</title>
<link rel="icon" type="image/png" sizes="32x32" href="/watch/assets/favicon.png">
<link rel="stylesheet" href="/watch/assets/watch.css">
<script src="/watch/assets/watch.js" defer></script>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="logo" href="${site.url}/"><img src="/watch/assets/logo.png" alt="EDS, Environmental Data Services" width="189" height="48"></a>
</div></header>
<main class="wrap">
${main}
</main>
<footer class="foot"><div class="wrap">
  <p>${site.name} · ${call} · ${mail}</p>
</div></footer>
</body>
</html>`;

const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const minutes = (seconds) => (seconds >= 90 ? `${Math.round(seconds / 60)} minutes` : "");
const player = (code, v) => `<div class="player">
    <video controls playsinline preload="metadata" controlslist="nodownload" src="/watch/${code}/${v.id}.mp4#t=0.1" data-played="/watch/${code}/played?v=${v.id}">
      <p>Your browser can't play this video. Call ${call} and we'll show you FlowSense another way.</p>
    </video>
  </div>`;

// One film fills the page under its own title; several sit one under another.
const filmPage = (link, films) => {
  const one = films.length === 1 && films[0];
  const total = minutes(films.reduce((sum, v) => sum + v.seconds, 0));
  const lede = one
    ? [link.label && `For ${esc(link.label)}.`, esc(one.note), minutes(one.seconds) && `${minutes(one.seconds)}.`].filter(Boolean).join(" ")
    : `${WORDS[films.length] || films.length} videos${total ? `, ${total} in all` : ""}.`;
  const heading = one ? esc(one.title) : `FlowSense videos${link.label ? ` for ${esc(link.label)}` : ""}`;
  return page(`${one ? esc(one.title) : "FlowSense videos"} | EDS`, `
  <p class="eyebrow">EDS FlowSense</p>
  <h1>${heading}</h1>
  ${lede ? `<p class="lede">${lede}</p>` : ""}
  ${one ? player(link.code, one) : films.map((v) => `<section class="film">
    <h2>${esc(v.title)}</h2>
    ${minutes(v.seconds) ? `<p class="meta">${minutes(v.seconds)}</p>` : ""}
    ${player(link.code, v)}
  </section>`).join("\n  ")}
  <div class="after">
    <p>Questions about what you've seen? Call ${call} or email ${mail}.</p>
    <a class="btn" href="${site.url}/enquire.html?topic=EDS+FlowSense">Request a walkthrough</a>
  </div>
  <p class="fine">This link is private. Please keep it within your organisation.</p>`);
};

const goneHtml = page("Link not found | EDS", `
  <p class="eyebrow">EDS FlowSense</p>
  <h1>This link isn't working</h1>
  <p class="lede">It may have been replaced with a new one. Ask the person who sent it, or call ${call} or email ${mail} and we'll send you the current link.</p>`);

// A film's running time, from the mvhd box inside moov, and the title its
// maker gave it (moov > udta > meta > ilst > ©nam), if it has one.
async function describe(file) {
  const fh = await open(file);
  try {
    const { size } = await fh.stat();
    const box = Buffer.alloc(16);
    const find = async (type, from, to) => {
      for (let at = from; at + 8 <= to;) {
        await fh.read(box, 0, 16, at);
        let len = box.readUInt32BE(0), head = 8;
        if (len === 1) { len = Number(box.readBigUInt64BE(8)); head = 16; } else if (len === 0) len = to - at;
        if (len < head) return null;
        if (box.toString("latin1", 4, 8) === type) return { at: at + head, end: at + len };
        at += len;
      }
      return null;
    };
    const moov = await find("moov", 0, size);
    const mvhd = moov && await find("mvhd", moov.at, moov.end);
    if (!mvhd) return { seconds: 0, title: "" };
    const b = Buffer.alloc(32);
    await fh.read(b, 0, 32, mvhd.at);
    const v1 = b[0] === 1;
    const scale = b.readUInt32BE(v1 ? 20 : 12);
    const units = v1 ? Number(b.readBigUInt64BE(24)) : b.readUInt32BE(16);
    const seconds = scale ? Math.round(units / scale) : 0;

    let title = "";
    const udta = await find("udta", moov.at, moov.end);
    const meta = udta && await find("meta", udta.at, udta.end);
    const ilst = meta && await find("ilst", meta.at + 4, meta.end); // meta starts with 4 bytes of version and flags
    const nam = ilst && await find("©nam", ilst.at, ilst.end);
    const data = nam && await find("data", nam.at, nam.end);
    if (data && data.end - data.at > 8 && data.end - data.at < 600) {
      const text = Buffer.alloc(data.end - data.at - 8);
      await fh.read(text, 0, text.length, data.at + 8); // after its type and locale
      title = text.toString("utf8");
    }
    return { seconds, title };
  } finally {
    await fh.close();
  }
}

const clean = (s, max) => String(s || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const titleFrom = (name) => clean(String(name || "").replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " "), 100) || "FlowSense video";

export function openVideo(dataDir) {
  const DIR = path.join(dataDir, "video");
  const PART = path.join(DIR, "upload.part");
  const STATE = path.join(DIR, "videos.json");
  const fileOf = (id) => path.join(DIR, `${id}.mp4`);
  mkdirSync(DIR, { recursive: true });

  // videos: the films on the disk, each <id>.mp4 with a title for its page.
  // links: the private pages. code is a link's secret part, label who it is
  // for (shown on the page), videos the ids it plays, in order, and plays how
  // many times each was played through it.
  let state = { videos: [], links: [] };
  try {
    state = { ...state, ...JSON.parse(readFileSync(STATE, "utf8")) };
  } catch {
    // Before December 2026 there was one film at one link, in link.json. It
    // keeps its file (tour.mp4) and its link.
    try {
      const old = JSON.parse(readFileSync(path.join(DIR, "link.json"), "utf8"));
      if (old.size) {
        state.videos.push({ id: "tour", title: "The FlowSense video tour", note: "A narrated tour of every screen.", name: old.name || "tour.mp4", size: old.size, seconds: old.seconds || 0, uploaded: old.uploaded || 0 });
        if (old.code) state.links.push({ code: old.code, label: "", videos: ["tour"], made: old.made || 0, plays: { tour: old.plays || 0 }, lastPlay: old.lastPlay || 0 });
      }
    } catch {}
  }
  let saving = Promise.resolve();
  const save = () => (saving = saving
    .then(() => writeFile(`${STATE}.tmp`, JSON.stringify(state, null, 2)))
    .then(() => rename(`${STATE}.tmp`, STATE))
    .catch((err) => console.error("video: could not save the links", err)));
  const newCode = () => randomBytes(24).toString("base64url");
  const videoOf = (id) => state.videos.find((v) => v.id === id);
  const filmsOf = (link) => link.videos.map(videoOf).filter(Boolean);
  const linkOf = (given) => {
    const a = Buffer.from(given || "");
    let found = null;
    for (const link of state.links) {
      const b = Buffer.from(link.code);
      if (a.length === b.length && timingSafeEqual(a, b)) found = link;
    }
    return found;
  };

  const send = (res, code, type, body, extra = {}) => { res.writeHead(code, { ...HEADERS, "Content-Type": type, ...extra }); res.end(body); };
  const gone = (req, res) => send(res, 404, "text/html; charset=utf-8", req.method === "HEAD" ? undefined : goneHtml, { "Cache-Control": "no-store" });

  // A film, in whatever byte range the player asks for, so it can seek.
  async function sendFilm(req, res, file) {
    let info;
    try { info = await stat(file); } catch { return gone(req, res); }
    const size = info.size;
    const modified = info.mtime.toUTCString();
    const headers = { ...HEADERS, "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600", "Last-Modified": modified };
    let start = 0, end = size - 1, status = 200;
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || "").trim());
    const ifRange = req.headers["if-range"];
    if (m && (m[1] || m[2]) && (!ifRange || ifRange === modified)) {
      if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(Number(m[2]), size - 1); }
      else start = Math.max(0, size - Number(m[2]));
      if (start > end) { res.writeHead(416, { ...headers, "Content-Range": `bytes */${size}` }); return res.end(); }
      status = 206;
      headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
    }
    headers["Content-Length"] = end - start + 1;
    res.writeHead(status, headers);
    if (req.method === "HEAD") return res.end();
    await pipeline(createReadStream(file, { start, end }), res).catch(() => {}); // the viewer seeked or left
  }

  // Public: /watch/assets/<file>, /watch/<code>, /watch/<code>/<id>.mp4 and
  // /watch/<code>/played?v=<id> (the page posts it once, when a film first plays).
  async function watch(req, res, url) {
    const [, , first = "", second = "", ...rest] = url.pathname.split("/");
    if (first === "assets" && ASSETS[second] && !rest.length) {
      const [file, type] = ASSETS[second];
      try { return send(res, 200, type, readFileSync(file), { "Cache-Control": "public, max-age=86400" }); } catch { return gone(req, res); }
    }
    const link = linkOf(first);
    const films = link ? filmsOf(link) : [];
    if (!films.length || rest.length) return gone(req, res);
    const read = req.method === "GET" || req.method === "HEAD";
    if (!second && read) return send(res, 200, "text/html; charset=utf-8", req.method === "HEAD" ? undefined : filmPage(link, films), { "Cache-Control": "no-store" });
    const film = second.endsWith(".mp4") && films.find((v) => `${v.id}.mp4` === second);
    if (film && read) return sendFilm(req, res, fileOf(film.id));
    if (second === "played" && req.method === "POST") {
      req.resume();
      const played = films.find((v) => v.id === url.searchParams.get("v")) || films[0];
      link.plays[played.id] = (link.plays[played.id] || 0) + 1;
      link.lastPlay = Date.now();
      save();
      res.writeHead(204, HEADERS);
      return res.end();
    }
    return gone(req, res);
  }

  const view = async (origin) => {
    const disk = await statfs(DIR).catch(() => null);
    return {
      videos: state.videos.map(({ id, title, name, size, seconds, uploaded }) => ({ id, title, name, size, seconds, uploaded })),
      links: state.links.map((link) => {
        const films = filmsOf(link);
        return {
          code: link.code, label: link.label, videos: films.map((v) => v.id), made: link.made, lastPlay: link.lastPlay,
          link: films.length ? `${origin}/watch/${link.code}` : null,
          plays: films.map((v) => ({ id: v.id, count: link.plays[v.id] || 0 })),
        };
      }),
      room: disk ? disk.bavail * disk.bsize : null,
      max: MAX_BYTES,
    };
  };
  const refuse = (req, status, error) => { req.resume(); return [status, { error }]; };
  const idsFrom = (q) => [...new Set(String(q.videos || "").split(",").filter(videoOf))];

  // One piece of an upload, sent in order: ?offset=<bytes so far>&total=<file size>&name=<file name>,
  // with &replace=<id> to put the file in place of a film already here (its
  // links then play the new one). The last piece checks the file is an MP4.
  async function upload(req, q, origin) {
    const offset = Number(q.offset), total = Number(q.total);
    const old = q.replace ? videoOf(q.replace) : null;
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(total) || offset < 0 || offset >= total) return refuse(req, 400, "That upload request wasn't complete.");
    if (q.replace && !old) return refuse(req, 404, "That video is no longer here.");
    if (total > MAX_BYTES) return refuse(req, 413, `That file is over ${MAX_BYTES / 1e6} MB.`);
    if (offset === 0) {
      const disk = await statfs(DIR).catch(() => null);
      if (disk && disk.bavail * disk.bsize < total + 50e6) return refuse(req, 507, "There isn't room for that file on the server's disk. Delete a video you no longer need first.");
    } else {
      // A piece sent again (its answer was lost) replaces what came of it before.
      const have = await stat(PART).then((s) => s.size, () => -1);
      if (have < offset) return refuse(req, 409, "The upload was interrupted. Please start it again.");
      if (have > offset) await truncate(PART, offset);
    }
    const limit = Math.min(CHUNK_MAX, total - offset);
    let received = 0;
    try {
      await pipeline(req, async function* (chunks) {
        for await (const chunk of chunks) {
          received += chunk.length;
          if (received > limit) throw new Error("piece too big");
          yield chunk;
        }
      }, createWriteStream(PART, { flags: offset === 0 ? "w" : "a" }));
    } catch {
      if (offset > 0) await truncate(PART, offset).catch(() => {}); // so the piece can be sent again
      return [400, { error: "The upload was interrupted. Please start it again." }];
    }
    if (offset + received < total) return [200, { received: offset + received }];

    const head = Buffer.alloc(8);
    const fh = await open(PART);
    await fh.read(head, 0, 8, 0).finally(() => fh.close());
    if (head.toString("latin1", 4, 8) !== "ftyp") {
      await rm(PART, { force: true });
      return [415, { error: "That file isn't an MP4 video." }];
    }
    const { seconds, title } = await describe(PART).catch(() => ({ seconds: 0, title: "" }));
    const film = old || { id: randomBytes(6).toString("hex"), title: clean(title, 100) || titleFrom(q.name), note: "" };
    await rename(PART, fileOf(film.id));
    Object.assign(film, { name: clean(q.name, 120).replace(/[^\w .()-]/g, "") || "video.mp4", size: total, seconds, uploaded: Date.now() });
    if (!old) state.videos.push(film);
    await save();
    return [200, { received: total, id: film.id, ...await view(origin) }];
  }

  // The dashboard's calls, behind its sign-in. GET /admin/api/video lists the
  // videos and links. The rest change something and answer with the new list:
  // PUT .../upload, and POST .../rename, .../remove (a video), .../link (a new
  // one), .../link-edit, .../new-link (a new address for a link) and .../link-remove.
  async function api(req, route, q, origin) {
    if (route === "/admin/api/video" && req.method === "GET") return [200, await view(origin)];
    // A custom header makes another site's script ask permission first, which it never gets.
    if (req.headers["x-eds-admin"] !== "1") return refuse(req, 403, "Not allowed.");
    const what = route.slice("/admin/api/video/".length);
    if (what === "upload" && req.method === "PUT") return upload(req, q, origin);
    if (req.method !== "POST") return refuse(req, 404, "Not found.");
    req.resume();

    if (what === "rename" || what === "remove") {
      const film = videoOf(q.id);
      if (!film) return [404, { error: "That video is no longer here." }];
      if (what === "rename") {
        const title = clean(q.title, 100);
        if (!title) return [400, { error: "Give the video a title." }];
        film.title = title;
        film.note = "";
      } else {
        state.videos = state.videos.filter((v) => v !== film);
        for (const link of state.links) { link.videos = link.videos.filter((id) => id !== film.id); delete link.plays[film.id]; }
        await rm(fileOf(film.id), { force: true });
      }
    } else if (what === "link") {
      const videos = idsFrom(q);
      if (!videos.length) return [400, { error: "Choose at least one video for the link." }];
      state.links.push({ code: newCode(), label: clean(q.label, 80), videos, made: Date.now(), plays: {}, lastPlay: 0 });
    } else if (what === "link-edit" || what === "new-link" || what === "link-remove") {
      const link = linkOf(q.code);
      if (!link) return [404, { error: "That link is no longer here." }];
      if (what === "link-edit") {
        if (q.label != null) link.label = clean(q.label, 80);
        if (q.videos != null) {
          const videos = idsFrom(q);
          if (!videos.length) return [400, { error: "A link needs at least one video. Delete the link instead." }];
          link.videos = videos;
        }
      } else if (what === "new-link") {
        Object.assign(link, { code: newCode(), made: Date.now(), plays: {}, lastPlay: 0 });
      } else {
        state.links = state.links.filter((l) => l !== link);
      }
    } else {
      return [404, { error: "Not found." }];
    }
    await save();
    return [200, await view(origin)];
  }

  return { watch, api };
}
