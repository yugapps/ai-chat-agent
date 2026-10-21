#!/usr/bin/env node
/**
 * build-catalog.mjs
 *
 * Genera `data/catalog.json`, el unico archivo que lee el sitio.
 *
 * Modos:
 *
 *   npm run catalogo
 *       Catalogo de la casa: los modelos originales Kala Bhairava.
 *
 *   npm run catalogo:libreria
 *       Indexa el catalogo completo del proveedor (1.907 referencias) como
 *       biblioteca de estudio: casa, linea, especificaciones y galeria.
 *       Es el modo por defecto cuando existe data/supplier-catalog.json.
 *
 * En los dos casos el resultado NO contiene precios. El schema no tiene campo
 * de precio y el generador descarta `prices` al mapear.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT = resolve(ROOT, "data", "catalog.json");
const SUPPLIER = resolve(ROOT, "data", "supplier-catalog.json");
const EDITORIAL = resolve(ROOT, "content", "editorial.json");

/** Acepta --flag valor y --flag=valor. */
const arg = (flag, fallback = null) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const MODE = arg("--modo", "auto");

/* =======================================================================
   Utilidades
   ======================================================================= */

function slugify(s) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** "Replica Rolex Automatic Movement Watch 36mm" -> "Rolex Automatic Movement Watch 36mm" */
function cleanTitle(title) {
  return String(title ?? "")
    .replace(/^\s*(Replica|Réplica|REPLICA)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

const MOVEMENTS = [
  ["Automatic Mechanical", "Automático"],
  ["Automatic", "Automático"],
  ["Mechanical", "Mecánico"],
  ["Chronograph", "Cronógrafo"],
  ["Quartz", "Cuartzo"],
  ["Solar", "Solar"],
  ["GMT", "GMT"],
];

/**
 * El proveedor escribe el tipo de movimiento de varias formas: "2813
 * movement", "Japanese movement 8215", "Automatic Mechanical". Se normaliza
 * a un vocabulario corto y legible, y el calibre se conserva entre
 * parentesis porque es informacion util.
 */
function parseMovement(title, options) {
  const explicit = options?.Movement?.[0];
  const fuente = explicit ?? String(title ?? "");
  const f = String(fuente);

  if (/8215|2813/i.test(f)) {
    const cal = f.match(/\b(\d{4})\b/)?.[1] ?? "";
    return `Automático${cal ? ` ${cal}` : ""}`;
  }
  if (/japanese/i.test(f) && !/automatic|quartz|mechanical/i.test(f)) {
    return "Movimiento japonés";
  }
  if (/gmt/i.test(f)) return "GMT";

  for (const [k, v] of MOVEMENTS) {
    if (f.toLowerCase().includes(k.toLowerCase())) {
      // Si ademas dice "japanese" o "swiss", se conserva.
      if (/japanese/i.test(f)) return `Automático japonés`;
      return v;
    }
  }
  if (/japanese/i.test(f)) return "Movimiento japonés";
  if (/swiss/i.test(f)) return "Movimiento suizo";
  return explicit ?? "Sin especificar";
}

/**
 * Diametro de caja.
 *
 * El campo "size" del proveedor es un caos: mezcla diametros de caja
 * (40MM), entreojas (20MM), medidas de correa (15*20CM), tallas de zapato
 * (Men=EU42MM) y medidas de bolso. Aqui se separa lo que de verdad es un
 * diametro de caja: un numero suelto entre 26 y 52 mm.
 */
function parseCaseSize(title, options) {
  const clean = [];
  for (const v of options?.size ?? []) {
    const m = String(v).match(/^(\d+(?:\.\d+)?)\s*MM$/i);
    if (!m) continue;
    const n = parseFloat(m[1]);
    if (n >= 26 && n <= 52) clean.push(n);
  }
  if (clean.length) {
    // Cuando hay varios, el mayor es el diametro de caja y el resto, la
    // version mas pequena de la misma referencia.
    return `${Math.max(...clean)} mm`;
  }
  const t = String(title ?? "").match(/(\d+(?:\.\d+)?)\s*MM\b/i);
  if (t) {
    const n = parseFloat(t[1]);
    if (n >= 26 && n <= 52) return `${n} mm`;
  }
  return "";
}

function parseMaterial(title) {
  const t = String(title ?? "").toLowerCase();
  if (t.includes("904l")) return "Acero 904L";
  if (t.includes("316l")) return "Acero 316L";
  if (t.includes("stainless steel")) return "Acero inoxidable";
  if (t.includes("titanium")) return "Titanio";
  if (t.includes("gold")) return "Oro";
  if (t.includes("platinum")) return "Platino";
  if (t.includes("ceramic")) return "Cerámica";
  return "Acero inoxidable";
}

/* =======================================================================
   1. CATALOGO DE LA CASA — modelos originales Kala Bhairava
   ======================================================================= */

const C = {
  negro: { dial: "#12100f", hands: "#e8dcc6", case: "#c9b28c", strap: "#2b2724" },
  obsidiana: { dial: "#0d1014", hands: "#d4af6a", case: "#b9bcc0", strap: "#1d2024" },
  midnight: { dial: "#101a2b", hands: "#cfd6e2", case: "#c3c7cc", strap: "#16202f" },
  verde: { dial: "#122019", hands: "#cfd8c6", case: "#b7bdb2", strap: "#16241b" },
  arena: { dial: "#e3d6bd", hands: "#2b2621", case: "#c6bfae", strap: "#6b5940" },
  hueso: { dial: "#efe9de", hands: "#2a2622", case: "#cfd1d4", strap: "#8a7a63" },
  vino: { dial: "#3a1520", hands: "#e5cdb6", case: "#c6a06f", strap: "#4a1c27" },
  azul: { dial: "#14243a", hands: "#e3e9f1", case: "#c3c7cc", strap: "#152538" },
  cobre: { dial: "#3b2114", hands: "#f0d9b8", case: "#b5764a", strap: "#4a2a18" },
  titanio: { dial: "#1a1c1f", hands: "#c9cdd3", case: "#8e949c", strap: "#232629" },
  pvd: { dial: "#16130f", hands: "#d4af6a", case: "#2b2723", strap: "#1a1714" },
  oro: { dial: "#1a1508", hands: "#e9c877", case: "#d4af6a", strap: "#241c10" },
};

const FAMILIES = [
  {
    name: "Vanta",
    slug: "vanta",
    pitch:
      "Buceo de acero macizo, corona roscada y anillo de diving. Hechos para agua salada y para gente que no suelta el reloj ni en la nale.",
  },
  {
    name: "Meridian",
    slug: "meridian",
    pitch:
      "Segundero de 24 horas para quien vive entre husos. Escala 24/12 fija bajo la ventana de las 6.",
  },
  {
    name: "Anima",
    slug: "anima",
    pitch:
      "Automático de vestir, caja fina y esfera limpia. El reloj de la cena, no el de la工地.",
  },
  {
    name: "Corvo",
    slug: "corvo",
    pitch:
      "Cronógrafo con corona y pulsadores cónicos. Columna vertical y lectura instantánea.",
  },
  {
    name: "Sarga",
    slug: "sarga",
    pitch:
      "Campo y diario. Cuarzo, lume de larga duración y caja de 38 mm que no estorba bajo la manga.",
  },
  {
    name: "Altura",
    slug: "altura",
    pitch:
      "Caja grande, esfera despejada y mucho aire. Para muñecas que piden reloj grande sin pedir permiso.",
  },
];

const MODELS = [
  {
    name: "Vanta Diver 300",
    slug: "vanta-diver-300",
    family: "Vanta",
    movement: "Automático",
    caseSize: "42 mm",
    caseMaterial: "Acero 316L",
    crystal: "Zafiro",
    waterResistance: "300 m",
    powerReserve: "42 h",
    strap: "Acero, eslabón macizo",
    lugWidth: "20 mm",
    weight: "148 g",
    colors: [C.negro, C.obsidiana, C.midnight, C.verde],
    featured: true,
    tags: ["buceo", "sumergible", "automático", "acero"],
    description:
      "El modelo que define la casa. Caja de acero 316L de 42 mm, bisel unidireccional con 120 clics y corona roscada sellada. El movimiento automático Japanese de 21 jewels corre a 28.800 vibraciones por hora y ofrece 42 horas de reserva de marcha.",
    highlights: [
      "Bisel unidireccional con 120 clics y juego de 120 minutos",
      "Corona y tapa de fondo roscadas, resistencia 300 m",
      "Esfera con lume Super-LumiNova BGW9 en índices y agujas",
    ],
  },
  {
    name: "Vanta Steel 41",
    slug: "vanta-steel-41",
    family: "Vanta",
    movement: "Automático",
    caseSize: "41 mm",
    caseMaterial: "Acero 316L",
    crystal: "Zafiro",
    waterResistance: "200 m",
    powerReserve: "41 h",
    strap: "Caucho de prototipo con hebilla de acero",
    lugWidth: "20 mm",
    weight: "132 g",
    colors: [C.negro, C.azul, C.arena, C.hueso],
    featured: true,
    tags: ["sumergible", "automático", "diario"],
    description:
      "Versión reducida del Diver para quien prefiere 41 mm y correa de caucho. Mantiene corona roscada, lume BGW9 y una esfera de lectura rápida con desfase de minutos deliberado.",
    highlights: [
      "Caja de 41 mm, 11,4 mm de alto total",
      "Correa de caucho con ventilación en la parte inferior",
      "Agujas con relleno lume de alta intensidad",
    ],
  },
  {
    name: "Meridian GMT 40",
    slug: "meridian-gmt-40",
    family: "Meridian",
    movement: "Automático GMT",
    caseSize: "40 mm",
    caseMaterial: "Acero 316L",
    crystal: "Zafiro",
    waterResistance: "100 m",
    powerReserve: "38 h",
    strap: "Acero y caucho",
    lugWidth: "20 mm",
    weight: "138 g",
    colors: [C.azul, C.negro, C.verde],
    featured: true,
    tags: ["gmt", "viajes", "automático", "segundero 24h"],
    description:
      "Segundo huso para leer dos zonas sin convertir. Disco de 24 horas con escala completa, saltador independiente de fecha y ventana de fecha con cyclops. Movimiento base de 26.000 vibraciones con ajuste fino.",
    highlights: [
      "Bisel 24 horas grabado y ahumado en los extremos",
      "Salto de fecha y ajuste rápido del segundero de horas",
      "Ventana de fecha con lente a 3",
    ],
  },
  {
    name: "Anima Automatic 39",
    slug: "anima-automatic-39",
    family: "Anima",
    movement: "Automático",
    caseSize: "39 mm",
    caseMaterial: "Acero 316L pulido",
    crystal: "Zafiro",
    waterResistance: "50 m",
    powerReserve: "41 h",
    strap: "Cuero de becerro con costura",
    lugWidth: "20 mm",
    weight: "96 g",
    colors: [C.hueso, C.arena, C.vino, C.obsidiana],
    featured: true,
    tags: ["automático", "vestir", "esfera limpia"],
    description:
      "Esfera desnuda, índices de batiente y una caja fina de 39 mm. El movimiento se ve a través del cristal trasero y tiene 41 horas de reserva de marcha.",
    highlights: [
      "Caja de 10,8 mm con asas pulidas y lisas",
      "Fondo de cristal de zafiro con rotor de acero",
      "Correa de cuero de curtido vegetal, costura a mano",
    ],
  },
  {
    name: "Corvo Chrono 42",
    slug: "corvo-chrono-42",
    family: "Corvo",
    movement: "Cronógrafo automático",
    caseSize: "42 mm",
    caseMaterial: "Acero 316L",
    crystal: "Zafiro",
    waterResistance: "100 m",
    powerReserve: "40 h",
    strap: "Piel de vacuno conGuarnecho",
    lugWidth: "21 mm",
    weight: "156 g",
    colors: [C.negro, C.cobre, C.azul],
    featured: true,
    tags: ["cronógrafo", "automático", "deportivo"],
    description:
      "Cronógrafo automático con rueda de columnas vertical. Pulsadores cónicos, embrague seco y freno de masa con 40 horas de reserva de marcha.",
    highlights: [
      "Pulsadores cónicos con rosca fina, sin holgura lateral",
      "Esfera con totalizadores a 3, 6 y 9",
      "Corona de dos posiciones con rebobinado rápido",
    ],
  },
  {
    name: "Sarga Field 38",
    slug: "sarga-field-38",
    family: "Sarga",
    movement: "Cuartzo",
    caseSize: "38 mm",
    caseMaterial: "Acero 316L",
    crystal: "Mineral endurecido",
    waterResistance: "100 m",
    powerReserve: "48 meses",
    strap: "Nylon con pasador",
    lugWidth: "20 mm",
    weight: "86 g",
    colors: [C.negro, C.verde, C.arena, C.titanio],
    featured: true,
    tags: ["campo", "cuarzo", "durable", "diario"],
    description:
      "Campo, con GwG9 de 12 años, caja de 38 mm, y correa de nylon que se cambia sin herramientas. Resistente a golpes, agua y la vida real.",
    highlights: [
      "Lume Super-LumiNova C3 con 8 años de luz residual",
      "Correa de nylon con pasador y lazo extra",
      "Corona grande para operar con guantes",
    ],
  },
  {
    name: "Altura 44",
    slug: "altura-44",
    family: "Altura",
    movement: "Automático",
    caseSize: "44 mm",
    caseMaterial: "Acero 904L",
    crystal: "Zafiro",
    waterResistance: "200 m",
    powerReserve: "42 h",
    strap: "Acero 904L",
    lugWidth: "22 mm",
    weight: "168 g",
    colors: [C.obsidiana, C.midnight, C.arena],
    featured: true,
    tags: ["grande", "automático", "904l", "deportivo"],
    description:
      "Caja de 44 mm en acero 904L, el mismo que usan los relojes de buceo de referencia. Toma la luz como el agua toma una piedra.",
    highlights: [
      "Acero 904L, alta resistencia a la corrosión",
      "Esfera abierta con lectura de minutos en arco",
      "Correa de acero 904L con eslabón pulido",
    ],
  },
  {
    name: "Meridian 38 Thin",
    slug: "meridian-38-thin",
    family: "Meridian",
    movement: "Cuartzo",
    caseSize: "38 mm",
    caseMaterial: "Acero 316L",
    crystal: "Zafiro",
    waterResistance: "50 m",
    powerReserve: "36 meses",
    strap: "Cuero italiano",
    lugWidth: "19 mm",
    weight: "74 g",
    colors: [C.arena, C.hueso, C.midnight],
    featured: false,
    tags: ["cuarzo", "fino", "vestir", "mujer"],
    description:
      "La versión delgada de la familia: 9,6 mm de alto, correa de cuero italiano y caja de 38 mm. Pensada para usar a diario sin pensar en ella.",
    highlights: [
      "Perfil de 9,6 mm con caja de 38 mm",
      "Correa de cuero italiano de curtido vegetal",
      "Cuarzo de movimiento de 36 meses",
    ],
  },
];

const COLOR_NAMES = [
  "Negro",
  "Obsidiana",
  "Medianoche",
  "Bosque",
  "Arena",
  "Hueso",
  "Vino",
  "Azul noche",
  "Cobre",
  "Titanio",
  "Negro PVD",
  "Oro",
];

function buildHouseCatalog() {
  const products = MODELS.map((m, i) => {
    const family = FAMILIES.find((f) => f.name === m.family);
    return {
      id: `kb-${String(i + 1).padStart(3, "0")}`,
      ref: `KB-${slugify(m.name).replace(/-/g, "").slice(0, 8).toUpperCase()}`,
      name: m.name,
      slug: m.slug,
      house: m.family,
      houseSlug: family.slug,
      line: m.family,
      lineSlug: family.slug,
      collection: `Kala Bhairava ${m.family}`,
      movement: m.movement,
      caseSize: m.caseSize,
      caseMaterial: m.caseMaterial,
      crystal: m.crystal,
      waterResistance: m.waterResistance,
      powerReserve: m.powerReserve,
      strap: m.strap,
      lugWidth: m.lugWidth,
      weight: m.weight,
      description: m.description,
      highlights: m.highlights,
      colors: m.colors.map((c, ci) => ({
        name: COLOR_NAMES[
          [
            C.negro,
            C.obsidiana,
            C.midnight,
            C.verde,
            C.arena,
            C.hueso,
            C.vino,
            C.azul,
            C.cobre,
            C.titanio,
            C.pvd,
            C.oro,
          ].indexOf(c)
        ] ?? `Variante ${ci + 1}`,
        dial: c.dial,
        hands: c.hands,
        case: c.case,
        strap: c.strap,
      })),
      images: [],
      options: { Color: m.colors.map((_, i) => `Variante ${i + 1}`) },
      tags: m.tags,
      featured: Boolean(m.featured),
      stock: 6 + ((i * 7) % 23),
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    source: "Kala Bhairava — catalogo de la casa",
    mode: "casa",
    note: "Catalogo de modelos originales Kala Bhairava. Sin precios.",
    houses: FAMILIES.map((f) => ({
      name: f.name,
      slug: f.slug,
      count: products.filter((p) => p.houseSlug === f.slug).length,
      pitch: f.pitch,
    })),
    lines: FAMILIES.map((f) => ({
      name: f.name,
      slug: f.slug,
      house: f.name,
      houseSlug: f.slug,
      count: products.filter((p) => p.lineSlug === f.slug).length,
      summary: f.pitch,
      lookFor: [],
    })),
    products,
  };
}

/* =======================================================================
   2. MODO LIBRERIA — indexa el catalogo del proveedor
   ======================================================================= */

async function buildLibraryCatalog() {
  const raw = JSON.parse(await readFile(SUPPLIER, "utf8"));

  let editorial = { houses: {}, lines: {} };
  try {
    editorial = JSON.parse(await readFile(EDITORIAL, "utf8"));
  } catch {
    console.warn("  (sin content/editorial.json: las notas educativas saldran vacias)");
  }

  // Mapa de fotos locales (generado por tools/mirror-images.mjs).
  let fotos = {};
  try {
    fotos = JSON.parse(await readFile(resolve(ROOT, "data", "fotos.json"), "utf8"));
  } catch {
    console.warn("  (sin data/fotos.json: se usaran las imagenes remotas)");
  }
  const local = (src) => fotos[src] ?? src;

  const catBySlug = new Map((raw.categories ?? []).map((c) => [c.slug, c]));

  /**
   * Casas conocidas, para recuperar las referencias que el proveedor dejo en
   * la categoria generica ("All Products"). En esos casos el nombre de la
   * casa sigue estando en el titulo del producto: "Chopard Quartz Movement
   * Watch", "BVLGARI Automatic Movement Watch". Sin esto, 43 referencias se
   * quedaban sin casa y sus enlaces rompian.
   */
  const casasConocidas = [
    // marcas que el proveedor no categorizo pero que aparecen en el titulo
    "Chopin",
    "COACH",
    ...new Set(
      (raw.categories ?? [])
        .map((c) => c.house)
        .filter((h) => h && !["general", "all products"].includes(h.toLowerCase())),
    ),
  ].sort((a, b) => b.length - a.length);

  const casaDelTitulo = (titulo) => {
    const t = String(titulo).toLowerCase();
    return casasConocidas.find((h) => t.startsWith(h.toLowerCase()));
  };

  /**
   * El catalogo del proveedor tambien trae bolsos, zapatillas y accesorios
   * de moda. Esta biblioteca es de relojería, asi que se descartan: no son
   * relojes y no aporta nada al indice.
   */
  const NO_ES_RELOJ = /\b(bag|bags|shoe|shoes|sneaker|dunk|wallet|scarf|sunglass|handbag)\b/i;

  const products = (raw.products ?? [])
    .filter((p) => !NO_ES_RELOJ.test(cleanTitle(p.title)))
    .map((p, i) => {
    const cats = (p.categories ?? []).map((slug) => catBySlug.get(slug)).filter(Boolean);

    // La linea es la categoria mas larga; la casa, la mas corta.
    const byLen = [...cats].sort((a, b) => b.name.length - a.name.length);
    const line = byLen[0];
    const house = [...cats].sort((a, b) => a.name.length - b.name.length)[0];

    const images = (p.images ?? []).map((img) => local(img.src));
    const colorOptions = p.options?.Color ?? [];
    const sizeOptions = p.options?.size ?? [];

    const variants = colorOptions.map((label, vi) => ({
      label,
      image: images[vi] ?? images[0] ?? "",
    }));

    const title = cleanTitle(p.title);

    // Si la categoria no aporta una casa, se busca en el titulo.
    let casaNombre = house?.house ?? house?.name ?? "General";
    let lineaNombre = line?.name ?? house?.name ?? "General";
    if (casaNombre.toLowerCase() === "general") {
      const delTitulo = casaDelTitulo(title);
      if (delTitulo) {
        casaNombre = delTitulo;
        lineaNombre = delTitulo;
      }
    }

    return {
      id: `sp-${p.id}`,
      ref: p.ref || `SP-${p.id}`,
      name: title,
      slug: slugify(p.slug) || slugify(p.ref) || `ref-${p.id}`,
      house: casaNombre,
      houseSlug: slugify(casaNombre),
      line: lineaNombre,
      lineSlug: slugify(lineaNombre),
      collection: line?.name ?? "",
      movement: parseMovement(p.title, p.options),
      caseSize: parseCaseSize(p.title, p.options),
      caseMaterial: parseMaterial(p.title),
      crystal: "",
      waterResistance: "",
      powerReserve: "",
      strap: "",
      lugWidth: "",
      weight: "",
      description: "",
      highlights: [],
      colors: variants.map((v) => ({
        name: v.label,
        image: v.image,
        dial: "#16130f",
        hands: "#d4af6a",
        case: "#c9b28c",
        strap: "#241c10",
      })),
      images,
      options: {
        ...(colorOptions.length ? { Color: colorOptions } : {}),
        ...(sizeOptions.length ? { Tamaño: sizeOptions } : {}),
      },
      variants,
      tags: [],
      featured: false,
      stock: p.inStock ? 10 : 0,
      sourceIndex: i,
    };
    });

  /* ---- casas ---- */
  // Los slugs del proveedor vienen con caracteres no ASCII en algunos casos
  // y pueden repetirse. Se normalizan y se hacen unicos aqui, una sola vez.
  const usados = new Set();
  for (const p of products) {
    let slug = p.slug;
    if (!slug) slug = `ref-${p.id}`;
    if (usados.has(slug)) slug = `${slug}-${p.id}`;
    usados.add(slug);
    p.slug = slug;
  }

  const houseMap = new Map();
  for (const p of products) {
    if (!houseMap.has(p.houseSlug)) {
      houseMap.set(p.houseSlug, {
        name: p.house,
        slug: p.houseSlug,
        count: 0,
        lines: new Set(),
      });
    }
    const h = houseMap.get(p.houseSlug);
    h.count += 1;
    h.lines.add(p.lineSlug);
  }

  const houses = [...houseMap.values()]
    .map((h) => {
      const note = editorial.houses?.[h.slug] ?? {};
      return {
        name: h.name,
        slug: h.slug,
        count: h.count,
        lineCount: h.lines.size,
        summary: note.summary ?? "",
        era: note.era ?? "",
        signature: note.signature ?? [],
      };
    })
    .sort((a, b) => b.count - a.count);

  /* ---- lineas ---- */
  const lineMap = new Map();
  for (const p of products) {
    if (!lineMap.has(p.lineSlug)) {
      lineMap.set(p.lineSlug, {
        name: p.line,
        slug: p.lineSlug,
        house: p.house,
        houseSlug: p.houseSlug,
        count: 0,
      });
    }
    lineMap.get(p.lineSlug).count += 1;
  }

  const lines = [...lineMap.values()]
    .map((l) => {
      // Una linea sin nota propia hereda la de su casa: mejor una ficha
      // repetida que una pagina vacia.
      const note = editorial.lines?.[l.slug] ?? {};
      const casa = editorial.houses?.[l.houseSlug] ?? {};
      return {
        ...l,
        summary: note.summary ?? casa.summary ?? "",
        origin: note.origin ?? "",
        lookFor: note.lookFor ?? [],
      };
    })
    .sort((a, b) => b.count - a.count);

  return {
    generatedAt: new Date().toISOString(),
    source: raw.source ?? "proveedor",
    mode: "libreria",
    note:
      "Biblioteca de referencias de relojería. Indices de diseño, movimiento y caja. Sin precios y sin canal de compra.",
    houses,
    lines,
    products,
  };
}

/* ======================================================================= */

/**
 * Indice compacto del catalogo.
 *
 * Va a `public/catalogo.json` y lo pide el navegador con `fetch`. El motivo
 * es el tamano: las 1.907 referencias serializadas como props del componente
 * cliente hacen que el HTML del catalogo pese mas de 1 MB (y que se Repita
 * dentro del payload RSC, que ademas Next precarga desde el menu de cada
 * pagina). En un JSON aparte, el HTML queda en 15 KB y el indice se cachea
 * como un asset estatico.
 */
async function writeIndex(catalog) {
  const items = catalog.products.map((r) => ({
    id: r.id,
    ref: r.ref,
    name: r.name,
    slug: r.slug,
    house: r.house,
    houseSlug: r.houseSlug,
    line: r.line,
    lineSlug: r.lineSlug,
    movement: r.movement,
    caseSize: r.caseSize,
    caseMaterial: r.caseMaterial,
    cover: r.images[0] ?? "",
    extra: r.images.length,
  }));

  const path = resolve(ROOT, "public", "catalogo.json");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(items), "utf8");

  const raw = (JSON.stringify(items).length / 1024).toFixed(0);
  const gz = (gzipSync(JSON.stringify(items)).length / 1024).toFixed(0);
  console.log(`  indice:    public/catalogo.json (${raw} KB raw, ${gz} KB gzip)`);
  return items.length;
}

const useLibrary =
  MODE === "libreria" ||
  (MODE === "auto" && (await exists(SUPPLIER)));

const catalog = useLibrary ? await buildLibraryCatalog() : buildHouseCatalog();

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(catalog), "utf8");

console.log(`Catalogo generado (modo: ${catalog.mode}) -> ${OUT}`);
console.log(`  casas:     ${catalog.houses.length}`);
console.log(`  lineas:    ${catalog.lines.length}`);
console.log(`  productos: ${catalog.products.length}`);
console.log(`  con fotos: ${catalog.products.filter((p) => p.images.length).length}`);
console.log(`  precios:   0 (el schema no tiene campo de precio)`);

await writeIndex(catalog);

async function exists(p) {
  try {
    await readFile(p);
    return true;
  } catch {
    return false;
  }
}
