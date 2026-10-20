/**
 * clean.mjs — borra la carpeta de export y la cache de build.
 *
 * Sin esto, Turbopack puede dejar en out/ un CSS viejo junto al nuevo y el
 * sitio sirve los dos. En produccion eso se traduce en estilos viejos
 * cacheados por el navegador.
 */
import { rm } from "node:fs/promises";
import { resolve } from "node:path";

for (const dir of ["out", ".next"]) {
  await rm(resolve(process.cwd(), dir), { recursive: true, force: true });
  console.log(`  borrado: ${dir}/`);
}
