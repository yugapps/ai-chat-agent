#!/usr/bin/env node
/**
 * check-links.mjs
 *
 * Revisa que todos los enlaces internos del sitio apunten a una pagina que
 * exista de verdad.
 *
 * Sin esto, un enlace a una linea que ya no esta en el catalogo se publica
 * roto y el visitante aterriza en un error 404 sin saber que paso.
 *
 * Uso:  node tools/check-links.mjs [--dir out]
 */

import { readFile, readdir, stat } from "node:fs/promises";
import { resolve, join, relative } from "node:path";

const arg = (flag, fallback) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const DIR = resolve(process.cwd(), arg("--dir", "out"));

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function collect(dir, acc = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    if (e.name === "_next" || e.name === "fotos") continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) await collect(p, acc);
    else if (e.name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

/**
 * Normaliza un href interno.
 *
 * Un href puede apuntar a una pagina (una carpeta con index.html) o a un
 * asset (una foto, un script, un css). Next tambien emite
 * `<link rel="preload" as="image" href="/fotos/x.webp">`, asi que hay que
 * distinguir los dos casos o se reporta como roto lo que no lo esta.
 */
function esAsset(href) {
  return /\.[a-z0-9]{2,5}$/i.test(href.split("#")[0].split("?")[0]);
}

function destinoPagina(href) {
  let h = href.split("#")[0].split("?")[0];
  if (h === "/") h = "/index.html";
  else h = h.replace(/\/$/, "") + "/index.html";
  return h;
}

function destinoAsset(href) {
  return href.split("#")[0].split("?")[0];
}

const htmls = await collect(DIR);
const rotos = new Map();
let total = 0;

const marcar = (dest, fuente) => {
  if (!rotos.has(dest)) rotos.set(dest, new Set());
  rotos.get(dest).add(fuente);
};

for (const file of htmls) {
  const html = await readFile(file, "utf8");
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

  for (const href of hrefs) {
    if (/^(https?:|mailto:|tel:|javascript:|#)/i.test(href)) continue;
    if (!href.startsWith("/")) continue;
    if (href.startsWith("//")) continue;
    total += 1;

    const origen = relative(DIR, file);

    if (esAsset(href)) {
      const abs = join(DIR, destinoAsset(href));
      if (!(await exists(abs))) marcar(destinoAsset(href), origen);
      continue;
    }

    const abs = join(DIR, destinoPagina(href));
    if (!(await exists(abs))) marcar(destinoPagina(href), origen);
  }
}

console.log(`\nRevision de enlaces — ${DIR}`);
console.log(`  paginas revisadas: ${htmls.length}`);
console.log(`  enlaces internos:  ${total}\n`);

if (rotos.size) {
  console.error(`  ROTOS: ${rotos.size}\n`);
  for (const [dest, fuentes] of [...rotos].sort((a, b) => b[1].size - a[1].size)) {
    const lista = [...fuentes].slice(0, 2).join(", ");
    console.error(`  x ${dest}`);
    console.error(`      desde: ${lista}${fuentes.size > 2 ? ` (+${fuentes.size - 2} mas)` : ""}`);
  }
  console.error("");
  process.exit(1);
}

console.log("  OK: todos los enlaces internos apuntan a paginas que existen\n");
