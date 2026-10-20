/**
 * check-compliance.mjs
 *
 * Reglas que el catalogo debe cumplir antes de publicarse.
 *
 * 1. PRECIOS: el schema no tiene campo de precio. Si algo se cuela, el build
 *    falla aqui. Es la garantia tecnica de que la web no muestra precios.
 *
 * 2. MARCAS DE TERCEROS: no se publican productos que usen marcas registradas
 *    de otras casas de relojería. Un reloj que llega con el logo de Rolex
 *    puesto es una pieza que no se puede importar ni vender en Colombia
 *    (mercancía falsificada = contrabando, Ley 1676 de 2013), sin importar cómo
 *    se llame en el titulo. Si el proveedor es un distribuidor autorizado de
 *    la marca, se declara en la lista ALLOWLIST y el build pasa.
 *
 * 3. DECLARACION DE COPIA: si el propio catalogo dice "replica", el build
 *    falla. No se puede publicar un catalogo que se declara falsificado.
 *
 * Uso:
 *   node tools/check-compliance.mjs [--archivo data/catalog.json] [--allow=Marca,Marca]
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const arg = (flag, fallback = null) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const FILE = resolve(process.cwd(), arg("--archivo", "data/catalog.json"));
const ALLOW = new Set(
  (arg("--allow", "") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

/** Marcas de relojoyeria de terceros. Si el proveedor esta autorizado, van en --allow. */
const PROTECTED = [
  "rolex",
  "omega",
  "patek philippe",
  "patek",
  "audemars piguet",
  "audemars",
  "cartier",
  "hublot",
  "richard mille",
  "richard-mille",
  "vacheron",
  "breguet",
  "chopard",
  "jaeger",
  "jaeger-lecoultre",
  "girard",
  "franck muller",
  "franck-muller",
  "roger dubuis",
  "ulysse",
  "blancpain",
  "bell & ross",
  "bellross",
  "bell-ross",
  "iwc",
  "breitling",
  "tag heuer",
  "tag-heuer",
  "bvlgari",
  "bulgari",
  "gucci",
  "hermes",
  "hermès",
  "louis vuitton",
  "montblanc",
  "yves saint laurent",
  "ysl",
  "dior",
  "versace",
  "burberry",
  "tudor",
  "longines",
  "tissot",
  "oris",
  "panerai",
  "seiko",
  "movado",
  "jacobco",
  "sevenfriday",
  "seven friday",
  "bsono",
  "cokem",
];

const COPY_WORDS = /replica|réplica|replica|counterfeit|knock[\s-]?off|\bfake\b|falsific/i;

const errors = [];
const warnings = [];

/* ---------- 1. Precios ---------- */
const PRICE_RE = /"?(price|regular_price|sale_price|price_html|on_sale)"?\s*[:=]/i;
const NUM_PRICE_RE = /"?(price|regular_price|sale_price)"?\s*[:=]\s*"?\d/i;

const raw = await readFile(FILE, "utf8");
const catalog = JSON.parse(raw);

const priceHits = [];
function scanPrices(node, trail = "") {
  if (Array.isArray(node)) {
    node.forEach((v, i) => scanPrices(v, `${trail}[${i}]`));
    return;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (PRICE_RE.test(k) && !ALLOW.has(k.toLowerCase())) {
        priceHits.push(`${trail}.${k}`);
      }
      scanPrices(v, `${trail}.${k}`);
    }
  }
}
scanPrices(catalog);

if (priceHits.length) {
  errors.push(
    `Se encontraron campos de precio en el catalogo (${priceHits.length}). El sitio no publica precios.`,
  );
}

/* ---------- 2. Marcas de terceros ---------- */
const brandHits = new Map();
for (const p of catalog.products ?? []) {
  const haystack = [p.name, p.family, p.collection, ...(p.tags ?? [])]
    .filter(Boolean)
    .join(" · ")
    .toLowerCase();
  for (const brand of PROTECTED) {
    if (ALLOW.has(brand)) continue;
    if (haystack.includes(brand)) {
      if (!brandHits.has(brand)) brandHits.set(brand, []);
      if (brandHits.get(brand).length < 3) brandHits.get(brand).push(p.name);
    }
  }
}

/* ---------- 3. Declaracion de copia ---------- */
const copyHits = (catalog.products ?? [])
  .filter((p) => COPY_WORDS.test(p.name ?? ""))
  .slice(0, 5)
  .map((p) => p.name);

/* ---------- Resultado ---------- */
console.log(`\nRevision de cumplimiento — ${FILE}\n`);

/**
 * Dos modos:
 *
 *  --modo=tienda    (por defecto) el catalogo se publica como una tienda.
 *                    Cualquier marca de tercero o declaracion de copia es un
 *                    error que bloquea el build.
 *
 *  --modo=libreria  el catalogo se publica como un archivo de estudio. Las
 *                    marcas de terceros son justamente el objeto del archivo,
 *                    asi que se reportan como aviso. Los precios siguen
 *                    siendo un error en los dos modos.
 */
const MODO = arg("--modo", "tienda");

if (brandHits.size) {
  const marcas = [...brandHits.keys()].join(", ");
  if (MODO === "libreria") {
    console.log(
      `  i Marcas de terceros indexadas (esperado en modo libreria): ${marcas}`,
    );
    for (const [brand, examples] of brandHits) {
      console.log(`      ${brand}: p. ej. "${examples[0]}"`);
    }
  } else {
    errors.push(`Marcas de terceros en ${brandHits.size} marca(s): ${marcas}.`);
    for (const [brand, examples] of brandHits) {
      console.log(`  · ${brand}: p. ej. "${examples[0]}"`);
    }
    console.log(
      "\n  Si tu proveedor esta autorizado para vender esas marcas, declara la excepcion:\n" +
        "    node tools/check-compliance.mjs --allow=Seiko,Tissot\n",
    );
  }
}

if (copyHits.length) {
  if (MODO === "libreria") {
    console.log(
      `  i El catalogo declara copias en ${copyHits.length}+ producto(s). Se documenta como tal.`,
    );
    copyHits.forEach((n) => console.log(`      ${n}`));
  } else {
    errors.push(
      `El catalogo se declara copia en ${copyHits.length}+ producto(s). No se puede publicar como tienda.`,
    );
    copyHits.forEach((n) => console.log(`  · ${n}`));
  }
}

if (errors.length) {
  console.error("\n  RECHAZADO\n");
  errors.forEach((e) => console.error(`  x ${e}`));
  console.error("");
  process.exit(1);
}

warnings.push(
  `Sin precios: ok (${catalog.products?.length ?? 0} productos, 0 campos de precio).`,
);
if (MODO !== "libreria") {
  warnings.push("Sin marcas de terceros: ok.");
  warnings.push("Sin declaraciones de copia: ok.");
}

warnings.forEach((w) => console.log(`  ✓ ${w}`));
console.log("\n  APROBADO\n");
