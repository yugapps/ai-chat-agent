#!/usr/bin/env node
/**
 * sync-catalog.mjs
 *
 * Descarga el catalogo completo del proveedor y lo normaliza para la tienda.
 *
 * REGLA INNEGOCIABLE: los precios NUNCA se escriben en disco. El script
 * elimina `prices`, `price_html` y `on_sale` antes de serializar, asi que el
 * sitio no puede mostrar un precio aunque alguien loQUIREa.
 *
 * Uso:  node tools/sync-catalog.mjs [--base https://watchaaa.com]
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, "..", "data", "supplier-catalog.json");

const arg = (flag, fallback) => {
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const BASE = arg("--base", "https://watchaaa.com").replace(/\/$/, "");
const STORE = `${BASE}/wp-json/wc/store/v1`;
const PER_PAGE = 100;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, attempt = 1) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36",
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    if (attempt < 4) {
      await sleep(attempt * 1500);
      return getJSON(url, attempt + 1);
    }
    throw new Error(`HTTP ${res.status} ${url}`);
  }
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Respuesta no-JSON (${res.status}) en ${url}`);
  }
}

/** Quita todo rastro de precio de un objeto de la Store API. */
function stripPrices(node) {
  if (Array.isArray(node)) return node.map(stripPrices);
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === "prices" || k === "price_html" || k === "on_sale" || k === "add_to_cart") continue;
      out[k] = stripPrices(v);
    }
    return out;
  }
  return node;
}

function normalizeProduct(raw) {
  const p = stripPrices(raw);
  const options = {};
  for (const attr of p.attributes ?? []) {
    const terms = (attr.terms ?? []).map((t) => t.name).filter(Boolean);
    if (terms.length) options[attr.name] = terms;
  }
  const variations = (p.variations ?? []).map((v) => {
    const attrs = {};
    for (const a of v.attributes ?? []) attrs[a.name] = a.value;
    return { id: v.id, attrs };
  });

  return {
    id: p.id,
    ref: p.sku || `W-${p.id}`,
    title: p.name,
    slug: p.slug,
    type: p.type,
    inStock: p.is_in_stock !== false,
    permalink: p.permalink,
    images: (p.images ?? []).map((i) => ({
      src: i.src,
      thumb: i.thumbnail || i.src,
      alt: i.alt || "",
    })),
    categories: (p.categories ?? []).map((c) => c.slug),
    categoryNames: (p.categories ?? []).map((c) => c.name),
    options,
    variations,
  };
}

async function fetchAllProducts() {
  const products = [];
  let page = 1;
  for (;;) {
    const batch = await getJSON(`${STORE}/products?per_page=${PER_PAGE}&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    products.push(...batch.map(normalizeProduct));
    process.stdout.write(`  productos: ${products.length}\n`);
    if (batch.length < PER_PAGE) break;
    page += 1;
    await sleep(400);
  }
  return products;
}

async function fetchCategories() {
  const cats = [];
  let page = 1;
  for (;;) {
    const batch = await getJSON(`${STORE}/products/categories?per_page=${PER_PAGE}&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const c of batch) {
      cats.push({ id: c.id, name: c.name, slug: c.slug, count: c.count ?? 0 });
    }
    if (batch.length < PER_PAGE) break;
    page += 1;
    await sleep(300);
  }

  // Jerarquia: "Rolex Submariner" es una linea de la casa "Rolex". La API de
  // WordPress no expone el parent, asi que se deduce por prefijo: la casa es
  // el nombre mas corto que sea prefijo de la linea (sin distinguir mayusculas,
  // porque el proveedor escribe "Omega" y "OMEGA" para la misma casa).
  // "All Products" es una categoriatechnical, no una casa.
  const real = cats.filter((c) => c.name.toLowerCase() !== "all products");
  const names = real
    .map((c) => c.name)
    .sort((a, b) => a.length - b.length || a.localeCompare(b));
  for (const c of cats) {
    if (c.name.toLowerCase() === "all products") {
      c.house = "General";
      c.line = "General";
      c.isLine = false;
      c.technical = true;
      continue;
    }
    const lower = c.name.toLowerCase();
    const house = names.find((n) => n.toLowerCase() !== lower && lower.startsWith(`${n.toLowerCase()} `));
    c.house = house ?? c.name;
    c.line = c.name;
    c.isLine = Boolean(house);
    c.technical = false;
  }
  return cats;
}

console.log(`Sincronizando catalogo desde ${BASE} ...`);
const [products, categories] = await Promise.all([fetchAllProducts(), fetchCategories()]);

const payload = {
  generatedAt: new Date().toISOString(),
  source: BASE,
  note: "Catalogo sin precios. Los precios se cotizan por WhatsApp.",
  categories,
  products,
};

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(payload, null, 0), "utf8");

const size = (JSON.stringify(payload).length / 1024 / 1024).toFixed(2);
console.log(`\nListo -> ${OUT}`);
console.log(`  productos:  ${products.length}`);
console.log(`  categorias: ${categories.length}`);
console.log(`  tamano:     ${size} MB`);
