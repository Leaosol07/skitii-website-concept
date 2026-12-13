/**
 * Tiny zero-dependency static server for local preview.
 * Usage: node serve.mjs  (or npm run dev)
 */
import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve(process.cwd());
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    let pathname = decodeURIComponent(url.pathname);

    // Dev-only endpoint: the browser page posts an extracted UI spec here so it
    // can be saved without going through the MCP size limits.
    if (request.method === "POST" && pathname === "/__save-spec") {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString("utf8");
      const name = (url.searchParams.get("name") || "spec").replace(/[^a-zA-Z0-9_-]/g, "-");
      const dir = join(root, "design", "specs");
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, name + ".json"), body, "utf8");
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ ok: true, name, bytes: body.length }));
      return;
    }

    if (pathname.endsWith("/")) pathname += "index.html";

    let filePath = resolve(join(root, normalize(pathname)));
    if (filePath !== root && !filePath.startsWith(root + sep)) {
      response.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
      response.end("Forbidden");
      return;
    }

    let info = await stat(filePath).catch(() => null);
    if (info?.isDirectory()) {
      filePath = join(filePath, "index.html");
      info = await stat(filePath).catch(() => null);
    }

    if (!info?.isFile()) {
      response.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      response.end(
        '<!doctype html><meta charset="utf-8"><title>Not found</title><body style="font-family:system-ui;padding:48px;background:#071624;color:#fff"><h1>Page not found</h1><p><a style="color:#2FC0B6" href="/">Back to the Skitii concept</a></p>',
      );
      return;
    }

    const data = await readFile(filePath);
    response.writeHead(200, {
      "content-type": MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-cache",
      "x-content-type-options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : data);
  } catch (error) {
    response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    response.end(`Server error: ${error.message}`);
  }
});

server.listen(port, host, () => {
  console.log(`Skitii concept preview running at http://${host}:${port}`);
});
