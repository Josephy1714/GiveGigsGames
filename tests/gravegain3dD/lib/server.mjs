import http from "node:http";
import fs from "node:fs";
import path from "node:path";

export const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

const NO_CONTENT_PATHS = new Set([
  "/favicon.ico",
  "/_vercel/insights/script.js",
]);

export async function startStaticServer(repoRoot) {
  const root = path.resolve(repoRoot);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  const requests = [];

  const server = http.createServer((req, res) => {
    const rawUrl = req.url || "/";
    const queryIdx = rawUrl.indexOf("?");
    const rawPath = queryIdx >= 0 ? rawUrl.slice(0, queryIdx) : rawUrl;

    let pathname;
    try {
      pathname = decodeURIComponent(rawPath);
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Bad Request");
      return;
    }

    if (NO_CONTENT_PATHS.has(pathname)) {
      requests.push({ method: req.method, path: pathname, status: 204 });
      res.writeHead(204);
      res.end();
      return;
    }

    const rel = pathname.replace(/^\/+/, "");
    let resolved = path.resolve(root, rel);

    if (resolved !== root && !resolved.startsWith(rootPrefix)) {
      requests.push({ method: req.method, path: pathname, status: 403 });
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    try {
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        resolved = path.join(resolved, "index.html");
        if (!resolved.startsWith(rootPrefix)) {
          res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Forbidden");
          return;
        }
      }

      if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
        requests.push({ method: req.method, path: pathname, status: 404 });
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }

      const ext = path.extname(resolved).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      requests.push({ method: req.method, path: pathname, status: 200 });
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      });
      fs.createReadStream(resolved).pipe(res);
    } catch (err) {
      requests.push({ method: req.method, path: pathname, status: 500 });
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(err?.message || "Internal Server Error");
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve();
    });
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    server,
    baseUrl,
    requests,
    async close() {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
