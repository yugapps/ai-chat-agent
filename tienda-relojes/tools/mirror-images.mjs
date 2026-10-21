#!/usr/bin/env node
/**
 * mirror-images.mjs
 *
 * Descarga las fotografias del catalogo del proveedor y las deja en
 * `public/fotos/`, con un mapa en `data/fotos.json`.
 *
 * Por que no se hace hotlinking: si el proveedor cambia de dominio o borra
 * las imagenes, la biblioteca se queda sin caras. Ademas, 1.907 fichas con
 * imagenes remotas golpean el servidor del proveedor cada vez que alguien
 * navega.
 *
 * Se descargan las variantes de 400x400 de WordPress, que para este tipo de
 * foto de producto es la version que se usa en la ficha y suficiente para la
 * galeria en movil.
 *
 * Uso:
 *   node tools/mirror-images.mjs                 # todas
 *   node tools/mirror-images.mjs --limite=200    # prueba rapida
 *   node tools/mirror-images.mjs --max-por=6     # maximo de fotos por producto
 */

import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { createHash } from "node:crypto";
import sharp from "sharp";

const ROOT = resolve(process.cwd());
const OUT_DIR = resolve(ROOT, "public", "fotos");
const MAP = resolve(ROOT, "data", "fotos.json");
const SOURCE = resolve(ROOT, "data", "supplier-catalog.json");
const TMP_DIR = resolve(ROOT, ".cache", "fotos");

const arg = (flag, fallback) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const LIMITE = Number(arg("--limite", "0")) || Infinity;
const MAX_POR = Number(arg("--max-por", "0"));  // 0 = todas
const CONCURRENCY = Number(arg("--concurrencia", "12"));
const ANCHO = Number(arg("--ancho", "500"));
const CALIDAD = Number(arg("--calidad", "72"));

/**
 * WordPress genera variantes -400x400, -800x800, etc., pero solo si el
 * original es mas grande que ese tamano. Para fotos pequenas ninguna existe
 * y el original ya es ligero, asi que se prueba la cadena completa.
 */
function variantes(src) {
  try {
    const u = new URL(src);
    const base = u.pathname.replace(/\.jpg$/i, "");
    const out = ["400x400", "800x800", "768x768", "510x510"].map(
      (s) => `${base}-${s}.jpg`,
    );
    out.push(u.pathname);
    return out.map((p) => {
      const x = new URL(u.toString());
      x.pathname = p;
      return x.toString();
    });
  } catch {
    return [];
  }
}

const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 16);

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function download(url, dest, attempt = 1) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36",
        Referer: "https://watchaaa.com/",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
    return true;
  } catch (e) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, attempt * 800));
      return download(url, dest, attempt + 1);
    }
    return false;
  }
}

async function main() {
  const catalog = JSON.parse(await readFile(SOURCE, "utf8"));
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(TMP_DIR, { recursive: true });

  // Recolecta las imagenes: hasta MAX_POR por producto.
  const targets = [];
  const seen = new Set();
  for (const p of catalog.products ?? []) {
    let n = 0;
    for (const img of p.images ?? []) {
      if (MAX_POR > 0 && n >= MAX_POR) break;
      if (seen.has(img.src)) continue;
      seen.add(img.src);
      targets.push(img.src);
      n += 1;
    }
  }

  const lista = LIMITE === Infinity ? targets : targets.slice(0, LIMITE);
  console.log(`\nEspejando ${lista.length} imagenes (de ${targets.length} referencias)`);
  console.log(`  destino: public/fotos/\n`);

  let ok = 0;
  let fail = 0;
  let saltadas = 0;

  const cola = [...lista];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (cola.length) {
      const src = cola.pop();
      const name = `${hash(src)}.webp`;
      const dest = resolve(OUT_DIR, name);
      if (await exists(dest)) {
        saltadas += 1;
        ok += 1;
        continue;
      }
      const urls = variantes(src);
      // El archivo intermedio va fuera de public/: si se descargara dentro,
      // el build de Next (que copia public/ a out/) se encontraria con
      // archivos a medio escribir.
      const tmp = resolve(TMP_DIR, `${hash(src)}.tmp`);
      let good = false;
      for (const url of urls) {
        if (await download(url, tmp)) {
          good = true;
          break;
        }
        try {
          const { unlink } = await import("node:fs/promises");
          await unlink(tmp);
        } catch {
          /* no existia */
        }
      }
      if (good) {
        // Se convierte a WebP y se limita el ancho: 1.907 fichas no pueden
        // pesar lo mismo que una galeria de revista.
        const dest = resolve(OUT_DIR, `${hash(src)}.webp`);
        const tmpWebp = resolve(TMP_DIR, `${hash(src)}.webp`);
        try {
          await sharp(tmp)
            .rotate()
            .resize({ width: ANCHO, withoutEnlargement: true })
            .webp({ quality: CALIDAD })
            .toFile(tmpWebp);
          // rename es atomico: el build de Next nunca ve un webp a medias.
          const { rename } = await import("node:fs/promises");
          await rename(tmpWebp, dest);
          ok += 1;
        } catch (e) {
          console.error(`  conversion fallida: ${e.message}`);
          fail += 1;
        }
        try {
          const { unlink } = await import("node:fs/promises");
          await unlink(tmp);
        } catch {
          /* nada que borrar */
        }
      } else {
        fail += 1;
      }
      if ((ok + fail) % 200 === 0) {
        process.stdout.write(`  ${ok + fail}/${lista.length}\n`);
      }
    }
  });
  await Promise.all(workers);

  // Mapa: url original -> ruta local (o null si no se pudo)
  const map = {};
  for (const src of targets) {
    const name = `${hash(src)}.webp`;
    const dest = resolve(OUT_DIR, name);
    map[src] = (await exists(dest)) ? `/fotos/${name}` : null;
  }
  await mkdir(resolve(ROOT, "data"), { recursive: true });
  await writeFile(MAP, JSON.stringify(map), "utf8");

  const locales = Object.values(map).filter(Boolean).length;
  console.log(`\n  descargadas: ${ok}`);
  console.log(`  fallidas:    ${fail}`);
  console.log(`  ya locales:  ${saltadas}`);
  console.log(`  mapa:        data/fotos.json (${locales} locales de ${Object.keys(map).length})`);
  console.log(`\n  Para que el build use las fotos locales, ejecuta: npm run catalogo\n`);
}

main();
