// The EMS-Flow installer. At 86 MB it is too big to keep in the repository, so
// EDS uploads it in the admin dashboard and it stays on the server's disk, in
// DATA_DIR/software. The unlisted page at www.e-d-s.com.au/ems-flow/ links to
// /ems-flow/download here, which always sends the current version, and reads
// its version, size and checksum from /ems-flow/release.json. The only thing
// recorded is how many times each version was downloaded.
import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, readFileSync } from "node:fs";
import { open, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { site } from "../src/data/content.mjs";
import { clean, receive, refuse, roomIn, sendFile } from "./files.mjs";

const MAX_BYTES = 250e6; // the disk is shared with the videos and the analytics database
const PAGE = `${(process.env.PAGES_URL || site.url).replace(/\/+$/, "")}/ems-flow/`;
const HEADERS = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow, noarchive" };

export function openSoftware(dataDir) {
  const DIR = path.join(dataDir, "software");
  const PART = path.join(DIR, "upload.part");
  const FILE = path.join(DIR, "ems-flow.exe");
  const STATE = path.join(DIR, "software.json");
  mkdirSync(DIR, { recursive: true });

  // release: the installer on the disk. downloads: how many times each
  // version was downloaded, kept when a new one replaces it.
  let state = { release: null, downloads: {}, lastDownload: 0 };
  try { state = { ...state, ...JSON.parse(readFileSync(STATE, "utf8")) }; } catch {}
  let saving = Promise.resolve();
  const save = () => (saving = saving
    .then(() => writeFile(`${STATE}.tmp`, JSON.stringify(state, null, 2)))
    .then(() => rename(`${STATE}.tmp`, STATE))
    .catch((err) => console.error("software: could not save the release", err)));

  async function serve(req, res, url) {
    const { release } = state;
    if (req.method !== "GET" && req.method !== "HEAD") { req.resume(); res.writeHead(405, { ...HEADERS, Allow: "GET, HEAD" }); return res.end(); }
    if (url.pathname === "/ems-flow/release.json") {
      // The page is on www, so its script needs leave to read this.
      res.writeHead(200, { ...HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" });
      return res.end(req.method === "HEAD" ? undefined : JSON.stringify(release ? { version: release.version, size: release.size, sha256: release.sha256 } : { version: null }));
    }
    // With nothing to send, back to the page, which says to call.
    const gone = () => { res.writeHead(302, { ...HEADERS, "Cache-Control": "no-store", Location: PAGE }); res.end(); };
    if (!release) return gone();
    const done = await sendFile(req, res, FILE, {
      ...HEADERS,
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="EMS-Flow-Setup-${release.version}.exe"`,
      "Cache-Control": "private, no-cache",
    }, gone);
    if (done) {
      state.downloads[release.version] = (state.downloads[release.version] || 0) + 1;
      state.lastDownload = Date.now();
      save();
    }
  }

  const view = async () => {
    const r = state.release;
    return {
      page: PAGE,
      release: r && { version: r.version, size: r.size, uploaded: r.uploaded, downloads: state.downloads[r.version] || 0, lastDownload: state.lastDownload },
      total: Object.values(state.downloads).reduce((sum, n) => sum + n, 0),
      room: await roomIn(DIR),
    };
  };

  // The version comes from the installer's name, as electron-builder writes it.
  async function upload(req, q) {
    const version = /^EMS-Flow-Setup-(\d{1,4}\.\d{1,4}\.\d{1,4})\b.*\.exe$/i.exec(clean(q.name, 120))?.[1];
    if (!version) return refuse(req, 415, "That isn't the EMS-Flow installer. Choose the file named like EMS-Flow-Setup-1.33.1.exe.");
    const more = await receive(req, q, { part: PART, max: MAX_BYTES, full: "There isn't room for that file on the server's disk. Delete a video you no longer need first." });
    if (more) return more;

    const head = Buffer.alloc(2);
    const fh = await open(PART);
    await fh.read(head, 0, 2, 0).finally(() => fh.close());
    if (head.toString("latin1") !== "MZ") { // how every Windows program starts
      await rm(PART, { force: true });
      return [415, { error: "That file isn't a Windows installer." }];
    }
    const sum = createHash("sha256");
    await pipeline(createReadStream(PART), sum);
    await rename(PART, FILE);
    state.release = { version, size: Number(q.total), sha256: sum.digest("hex"), uploaded: Date.now() };
    await save();
    return [200, { received: Number(q.total), ...await view() }];
  }

  // The dashboard's calls, behind its sign-in: GET /admin/api/software, and
  // PUT .../upload and POST .../remove, which answer with the new state.
  async function api(req, route, q) {
    if (route === "/admin/api/software" && req.method === "GET") return [200, await view()];
    // A custom header makes another site's script ask permission first, which it never gets.
    if (req.headers["x-eds-admin"] !== "1") return refuse(req, 403, "Not allowed.");
    if (route === "/admin/api/software/upload" && req.method === "PUT") return upload(req, q);
    if (route !== "/admin/api/software/remove" || req.method !== "POST") return refuse(req, 404, "Not found.");
    req.resume();
    state.release = null;
    await rm(FILE, { force: true });
    await save();
    return [200, await view()];
  }

  return { routes: new Set(["/ems-flow/download", "/ems-flow/release.json"]), serve, api };
}
