// Big files on the server's disk: taking them in from the admin dashboard a
// piece at a time, and sending them out in whatever byte range is asked for.
// Used by the private videos (watch.mjs) and the EMS-Flow installer
// (software.mjs).
import { createReadStream, createWriteStream } from "node:fs";
import { stat, statfs, truncate } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";

const CHUNK_MAX = 16 * 2 ** 20; // the dashboard sends 8 MiB at a time

export const refuse = (req, status, error) => { req.resume(); return [status, { error }]; };
export const clean = (s, max) => String(s || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
export const roomIn = (dir) => statfs(dir).then((d) => d.bavail * d.bsize, () => null);

// One piece of an upload, added to the file `part`. Pieces come in order, with
// ?offset=<bytes so far>&total=<file size>. Answers [status, data] for the
// dashboard, or null once the last piece is in and `part` is the whole file.
export async function receive(req, q, { part, max, full }) {
  const offset = Number(q.offset), total = Number(q.total);
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(total) || offset < 0 || offset >= total) return refuse(req, 400, "That upload request wasn't complete.");
  if (total > max) return refuse(req, 413, `That file is over ${max / 1e6} MB.`);
  if (offset === 0) {
    const room = await roomIn(path.dirname(part));
    if (room != null && room < total + 50e6) return refuse(req, 507, full);
  } else {
    // A piece sent again (its answer was lost) replaces what came of it before.
    const have = await stat(part).then((s) => s.size, () => -1);
    if (have < offset) return refuse(req, 409, "The upload was interrupted. Please start it again.");
    if (have > offset) await truncate(part, offset);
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
    }, createWriteStream(part, { flags: offset === 0 ? "w" : "a" }));
  } catch {
    if (offset > 0) await truncate(part, offset).catch(() => {}); // so the piece can be sent again
    return [400, { error: "The upload was interrupted. Please start it again." }];
  }
  return offset + received < total ? [200, { received: offset + received }] : null;
}

// Sends a file, or the byte range asked for, so a player can seek and a
// browser can pick up a download that stopped. `gone` answers when the file is
// not there. Resolves to true once the last byte of the file has gone out, so a
// download that stopped and was picked up again finishes once.
export async function sendFile(req, res, file, headers, gone) {
  let info;
  try { info = await stat(file); } catch { gone(); return false; }
  const size = info.size;
  const modified = info.mtime.toUTCString();
  const head = { ...headers, "Accept-Ranges": "bytes", "Last-Modified": modified };
  let start = 0, end = size - 1, status = 200;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || "").trim());
  const ifRange = req.headers["if-range"];
  if (m && (m[1] || m[2]) && (!ifRange || ifRange === modified)) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(Number(m[2]), size - 1); }
    else start = Math.max(0, size - Number(m[2]));
    if (start > end) { res.writeHead(416, { ...head, "Content-Range": `bytes */${size}` }); res.end(); return false; }
    status = 206;
    head["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }
  head["Content-Length"] = end - start + 1;
  res.writeHead(status, head);
  if (req.method === "HEAD") { res.end(); return false; }
  const sent = await pipeline(createReadStream(file, { start, end }), res).then(() => true, () => false); // false: the other end seeked or left
  return sent && end === size - 1;
}
