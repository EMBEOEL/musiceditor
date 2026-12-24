const { readFile, stat } = require("node:fs/promises");
const { createServer } = require("node:http");
const path = require("node:path");

const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".wasm", "application/wasm"],
  [".woff2", "font/woff2"],
]);
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "connect-src 'self' blob: data: https://api.github.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

function getContentType(filePath) {
  return mimeTypes.get(path.extname(filePath)) ?? "application/octet-stream";
}

async function resolveRequestFile(directory, requestUrl) {
  const url = new URL(requestUrl, "http://127.0.0.1");
  const pathname = decodeURIComponent(url.pathname);
  const relativePath =
    pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = path.resolve(directory, relativePath);
  if (
    filePath !== directory &&
    !filePath.startsWith(`${directory}${path.sep}`)
  ) {
    return null;
  }
  const fileStat = await stat(filePath);
  return fileStat.isFile() ? filePath : null;
}

async function startLocalServer(
  directory = path.resolve(__dirname, "../dist"),
) {
  const rootDirectory = path.resolve(directory);
  const server = createServer(async (request, response) => {
    try {
      if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" });
        response.end();
        return;
      }
      const filePath = await resolveRequestFile(
        rootDirectory,
        request.url ?? "/",
      );
      if (!filePath) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      const body = await readFile(filePath);
      response.writeHead(200, {
        "Content-Type": getContentType(filePath),
        "Content-Length": body.byteLength,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": contentSecurityPolicy,
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch (error) {
      const statusCode =
        error?.code === "ENOENT"
          ? 404
          : error instanceof URIError
            ? 400
            : 500;
      response.writeHead(statusCode);
      response.end();
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Lokaler Server-Port ist nicht verfügbar.");
  }
  return {
    server,
    url: `http://127.0.0.1:${address.port}`,
  };
}

module.exports = { startLocalServer };
