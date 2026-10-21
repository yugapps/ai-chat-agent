#!/usr/bin/env node
/**
 * preview.mjs
 *
 * Servidor estatico para `out/`.
 *
 * No es lo mismo que `python3 -m http.server`:
 *
 *  - sirve `404.html` con estado 404 en las rutas que no existen, igual que
 *    hace Vercel o Netlify. Con el servidor de Python se veía una pagina de
 *    error del navegador en vez de la pagina 404 del sitio.
 *  - comprime el texto con gzip, como cualquier hosting. Asi las medidas de
 *    peso en local coinciden con las de produccion.
 *
 * Uso:  node tools/preview.mjs [--puerto 4321] [--dir out]
 */

import { createServer } from "node:http";
import { createReadStream, statSync, existsSync } from "node:fs";
import { resolve, extname, join, normalize } from "node:path";
import { createGzip } from "node:zlib";

const arg = (flag, fallback) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const PUERTO = Number(arg("--puerto", "4321"));
const DIR = resolve(process.cwd(), arg("--dir", "out"));

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

const COMPRIMIBLE = new Set([
  ".html",
  ".js",
  ".css",
  ".json",
  ".svg",
  ".txt",
  ".xml",
]);

/** Resuelve una URL a un archivo dentro de out/, sin salirse del directorio. */
function resolver(urlPath) {
  const limpio = normalize(decodeURIComponent(urlPath.split("?")[0]));
  if (limpio.includes("..")) return null;

  const base = join(DIR, limpio);
  if (!base.startsWith(DIR)) return null;

  if (existsSync(base) && statSync(base).isFile()) return base;

  if (limpio.endsWith("/")) {
    const idx = join(base, "index.html");
    if (existsSync(idx)) return idx;
  } else {
    const idx = join(base, "index.html");
    if (existsSync(idx)) return idx;
  }

  return null;
}

const server = createServer((req, res) => {
  const archivo = resolver(req.url || "/");

  if (!archivo) {
    // 404 del propio sitio, con su codigo correcto
    const notFound = join(DIR, "404.html");
    if (existsSync(notFound)) {
      const cuerpo = createReadStream(notFound);
      res.writeHead(404, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": statSync(notFound).size,
      });
      cuerpo.pipe(res);
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("404");
    return;
  }

  const ext = extname(archivo).toLowerCase();
  const headers = {
    "Content-Type": TIPOS[ext] ?? "application/octet-stream",
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
  };

  const aceptaGzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  if (aceptaGzip && COMPRIMIBLE.has(ext)) {
    headers["Content-Encoding"] = "gzip";
    headers.Vary = "Accept-Encoding";
    res.writeHead(200, headers);
    createReadStream(archivo).pipe(createGzip()).pipe(res);
    return;
  }

  headers["Content-Length"] = statSync(archivo).size;
  res.writeHead(200, headers);
  createReadStream(archivo).pipe(res);
});

server.listen(PUERTO, () => {
  console.log(`\n  Kala Bhairava en http://localhost:${PUERTO}`);
  console.log(`  sirviendo ${DIR}`);
  console.log(`  404 propio y gzip activados\n`);
});
