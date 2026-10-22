#!/usr/bin/env node
/**
 * check-movil.mjs
 *
 * Comprueba que las paginas no se salen de la pantalla en un movil de 390 px
 * y que el boton de menu se ve.
 *
 * El problema: el navegador de las pruebas se abre a 806 px, que ya es menor
 * que el corte de las 1024 px, asi que el menu movil si aparece, pero no
 * hay forma de ver el desbordamiento real de 390 px. La solucion es cargar
 * la pagina en un iframe de 390 px: ahi dentro el viewport si es de 390 px
 * y las consultas de medios se evaluan contra ese ancho.
 *
 * Uso:
 *   node tools/check-movil.mjs [--url http://localhost:4321] [--chrome /ruta]
 *                                [--capturas] [--todas]
 */

import { execFileSync } from "node:child_process";
import { copyFileSync, rmSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const arg = (flag, fallback = null) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const tiene = (flag) => process.argv.includes(flag);

const URL_BASE = arg("--url", "http://localhost:4321");
const CHROME =
  arg("--chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
const CAPTURAS = tiene("--capturas");
const OUT = resolve(process.cwd(), "out");

const PAGINAS = [
  "/",
  "/catalogo/",
  "/casas/",
  "/casa/rolex/",
  "/lineas/",
  "/linea/rolex-gmt-master/",
  "/referencia/tr48-automatic-76281ab2/",
  "/guia/",
  "/glosario/",
  "/disenos/",
  "/contacto/",
  "/nosotros/",
  "/privacidad/",
  "/terminos/",
  "/gracias/",
];

if (!existsSync(CHROME)) {
  console.error(`  No se encuentra Chrome en ${CHROME}`);
  process.exit(1);
}
if (!existsSync(resolve(OUT, "index.html"))) {
  console.error("  No existe out/. Ejecuta primero: npm run build");
  process.exit(1);
}

// El harness tiene que servirse desde el mismo origen que el sitio, si no el
// navegador no deja leer el iframe desde el script.
copyFileSync(resolve(process.cwd(), "tools", "movil-test.html"), resolve(OUT, "movil-test.html"));

if (CAPTURAS) mkdirSync(resolve(process.cwd(), ".capturas"), { recursive: true });

let fallos = 0;

console.log(`\nComprobacion movil a 390 px — ${URL_BASE}\n`);

for (const pagina of PAGINAS) {
  const url = URL_BASE + pagina;
  const dest = URL_BASE + "/movil-test.html?url=" + encodeURIComponent(url);

  let salida = "";
  try {
    salida = execFileSync(
      CHROME,
      [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--window-size=1000,900",
        "--virtual-time-budget=9000",
        "--dump-dom",
        dest,
      ],
      { encoding: "utf8", maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] },
    );
  } catch (e) {
    salida = e.stdout || "";
  }

  const m = salida.match(/id="datos"[^>]*>([\s\S]*?)<\/pre>/);
  const texto = m ? m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "";

  const overflow = Number(texto.match(/OVERFLOW: (-?\d+)/)?.[1] ?? "-1");
  const menuVisible = /boton de menu:.*visible=true/.test(texto);
  const ok = overflow === 0 && menuVisible;

  if (!ok) fallos += 1;

  console.log(
    `  ${ok ? "OK  " : "FALLA"}  ${pagina.padEnd(38)} overflow=${overflow}px  menu=${menuVisible ? "visible" : "NO VISIBLE"}`,
  );
  if (!ok && texto) {
    console.log(`        ${texto.slice(0, 300)}`);
  }

  if (CAPTURAS) {
    const archivo = resolve(
      process.cwd(),
      ".capturas",
      "movil-" + pagina.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") + ".png",
    );
    try {
      execFileSync(
        CHROME,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--window-size=390,844",
          "--force-device-scale-factor=2",
          "--virtual-time-budget=9000",
          `--screenshot=${archivo}`,
          url,
        ],
        { stdio: "ignore" },
      );
    } catch {
      /* la captura es un extra, no un requisito */
    }
  }
}

rmSync(resolve(OUT, "movil-test.html"), { force: true });

console.log("");
if (fallos) {
  console.error(`  ${fallos} pagina(s) con problemas en movil\n`);
  process.exit(1);
}
console.log("  Todas las paginas caben en 390 px y el menu se ve\n");
