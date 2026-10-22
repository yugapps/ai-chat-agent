#!/usr/bin/env node
/**
 * check-movil.mjs
 *
 * Comprueba, en un movil de verdad, que cada pagina:
 *   - no se sale horizontalmente de la pantalla
 *   - muestra el boton de menu
 *
 * Usa la emulacion de dispositivos de Chrome por el protocolo DevTools:
 * viewport de 390x844, factor de escala 3, emulacion tactil y movil de
 * verdad. Asi las consultas de medios se evaluan contra el ancho del
 * telefono, que es lo que pasa cuando alguien abre la pagina en el.
 *
 * Por que no vale con un iframe de 390px: dentro de un iframe la pagina ve
 * el ancho del iframe, pero el Chrome de escritorio no aplica la meta
 * viewport, y las capturas con --window-size no siempre ajustan el viewport
 * de maquetacion. La emulacion si.
 *
 * Uso:
 *   node tools/check-movil.mjs [--url http://localhost:4321] [--ancho 390]
 *                               [--chrome /ruta] [--capturas] [--todas]
 */

import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const arg = (flag, fallback = null) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const tiene = (flag) => process.argv.includes(flag);

const URL_BASE = arg("--url", "http://localhost:4321");
const ANCHO = Number(arg("--ancho", "390"));
const ALTO = Number(arg("--alto", "844"));
const CHROME =
  arg("--chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
const CAPTURAS = tiene("--capturas");
const PUERTO = 9333 + Math.floor(Math.random() * 400);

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

/* ---------------------------------------------------------------
   Cliente minimo del protocolo DevTools
   --------------------------------------------------------------- */

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pendientes = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener("open", () => res());
      this.ws.addEventListener("error", rej);
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pendientes.has(msg.id)) {
        const { res, rej } = this.pendientes.get(msg.id);
        this.pendientes.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pendientes.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pendientes.has(id)) {
          this.pendientes.delete(id);
          rej(new Error("timeout en " + method));
        }
      }, 30000);
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      /* nada */
    }
  }
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------------------------------------------------------
   Arranque de Chrome
   --------------------------------------------------------------- */

if (!existsSync(CHROME)) {
  console.error(`  No se encuentra Chrome en ${CHROME}`);
  process.exit(1);
}
const perfil = resolve(process.cwd(), ".cache", "chrome-movil");
mkdirSync(perfil, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    `--user-data-dir=${perfil}`,
    `--remote-debugging-port=${PUERTO}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

process.on("exit", () => {
  try {
    chrome.kill();
  } catch {
    /* nada */
  }
});

let version = null;
for (let i = 0; i < 40; i++) {
  try {
    version = JSON.parse(
      execFileSync("curl", ["-s", `http://127.0.0.1:${PUERTO}/json/version`], {
        encoding: "utf8",
      }),
    );
    break;
  } catch {
    await esperar(300);
  }
}
if (!version) {
  console.error("  No se pudo conectar con Chrome");
  process.exit(1);
}

const targets = JSON.parse(
  execFileSync("curl", ["-s", `http://127.0.0.1:${PUERTO}/json/list`], {
    encoding: "utf8",
  }),
);
const objetivo = targets.find((t) => t.type === "page");
const cdp = new CDP(objetivo.webSocketDebuggerUrl);
await cdp.ready;

await cdp.send("Page.enable");
await cdp.send("Runtime.enable");
await cdp.send("Emulation.setDeviceMetricsOverride", {
  width: ANCHO,
  height: ALTO,
  deviceScaleFactor: 3,
  mobile: true,
  screenWidth: ANCHO,
  screenHeight: ALTO,
});
await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await cdp.send("Emulation.setUserAgentOverride", {
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
});

const MEDIR = `(() => {
  const w = document.documentElement.clientWidth;
  const culpables = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > w + 1) {
      culpables.push(el.tagName + '.' + String(el.className).slice(0, 50) + ' right=' + Math.round(r.right));
    }
  }
  const btn = document.querySelector('header button[aria-label*="men" i]');
  let menu = { visible: false, left: 0, right: 0 };
  if (btn) {
    const r = btn.getBoundingClientRect();
    menu = { visible: r.width > 0 && r.right <= w + 1, left: Math.round(r.left), right: Math.round(r.right) };
  }
  return {
    viewport: w,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: document.documentElement.scrollWidth - w,
    menu,
    culpables: culpables.slice(0, 6),
    titulo: document.title.slice(0, 40)
  };
})()`;

let fallos = 0;
console.log(`\nComprobacion movil a ${ANCHO} px — ${URL_BASE}\n`);

if (CAPTURAS) mkdirSync(resolve(process.cwd(), ".capturas"), { recursive: true });

for (const pagina of PAGINAS) {
  const url = URL_BASE + pagina;
  let m = {};
  try {
    await cdp.send("Page.navigate", { url });
    await esperar(2200);
    const r = await cdp.send("Runtime.evaluate", {
      expression: MEDIR,
      returnByValue: true,
    });
    m = r.result?.value ?? {};
  } catch (e) {
    m = { error: e.message };
  }

  const ok = m.overflow === 0 && m.menu?.visible === true;
  if (!ok) fallos += 1;

  console.log(
    `  ${ok ? "OK   " : "FALLA"}  ${pagina.padEnd(38)} overflow=${m.overflow ?? "?"}px  menu=${
      m.menu?.visible ? "visible" : "NO VISIBLE"
    }`,
  );
  if (!ok) {
    if (m.culpables?.length) m.culpables.forEach((c) => console.log(`          ${c}`));
    if (m.error) console.log(`          ${m.error}`);
  }

  if (CAPTURAS) {
    const archivo = resolve(
      process.cwd(),
      ".capturas",
      "movil-" + pagina.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") + ".png",
    );
    try {
      const cap = await cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(archivo, Buffer.from(cap.data, "base64"));
    } catch {
      /* la captura es un extra */
    }
  }
}

cdp.close();
chrome.kill();
try {
  rmSync(perfil, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
} catch {
  // Chrome puede seguir teniendo el perfil abierto: da igual, esta en .cache/
}

console.log("");
if (fallos) {
  console.error(`  ${fallos} pagina(s) con problemas en movil\n`);
  process.exit(1);
}
console.log(`  Todas las paginas caben en ${ANCHO} px y el menu se ve\n`);
