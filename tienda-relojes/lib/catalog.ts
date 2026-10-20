import fs from "node:fs";
import path from "node:path";

/**
 * Capa de datos de la biblioteca.
 *
 * Se lee en tiempo de build (el sitio es un export estatico), por eso todo
 * vive en un unico JSON que genera `npm run catalogo`.
 *
 * IMPORTANTE: este archivo no conoce precios. El schema no tiene ningun
 * campo de precio y el generador los descarta antes de escribir. No hay forma
 * de que un precio llegue al sitio.
 */

export type WatchColor = {
  name: string;
  /** Ruta local de la foto de la variante. */
  image?: string;
  dial: string;
  hands: string;
  case: string;
  strap: string;
};

export type Reference = {
  id: string;
  ref: string;
  name: string;
  slug: string;
  /** Casa: Rolex, Omega, Cartier... */
  house: string;
  houseSlug: string;
  /** Linea de modelo: Submariner, GMT Master, Seamaster... */
  line: string;
  lineSlug: string;
  collection: string;
  movement: string;
  caseSize: string;
  caseMaterial: string;
  crystal: string;
  waterResistance: string;
  powerReserve: string;
  strap: string;
  lugWidth: string;
  weight: string;
  description: string;
  highlights: string[];
  colors: WatchColor[];
  images: string[];
  options: Record<string, string[]>;
  tags: string[];
  featured: boolean;
  stock: number;
};

export type House = {
  name: string;
  slug: string;
  count: number;
  lineCount: number;
  summary: string;
  era: string;
  signature: string[];
};

export type Line = {
  name: string;
  slug: string;
  house: string;
  houseSlug: string;
  count: number;
  summary: string;
  origin: string;
  lookFor: string[];
};

export type CatalogFile = {
  generatedAt: string;
  source: string;
  mode: string;
  note: string;
  houses: House[];
  lines: Line[];
  products: Reference[];
};

const DATA = path.join(process.cwd(), "data", "catalog.json");

let cache: CatalogFile | null = null;

export function getCatalog(): CatalogFile {
  if (cache) return cache;
  cache = JSON.parse(fs.readFileSync(DATA, "utf8")) as CatalogFile;
  return cache;
}

export function getReferences(): Reference[] {
  return getCatalog().products;
}

export function getReference(slug: string): Reference | undefined {
  return getReferences().find((p) => p.slug === slug);
}

export function getHouses(): House[] {
  return getCatalog().houses;
}

export function getHouse(slug: string): House | undefined {
  return getHouses().find((h) => h.slug === slug);
}

export function getLines(): Line[] {
  return getCatalog().lines;
}

export function getLine(slug: string): Line | undefined {
  return getLines().find((l) => l.slug === slug);
}

export function getReferencesByHouse(slug: string): Reference[] {
  return getReferences().filter((p) => p.houseSlug === slug);
}

export function getReferencesByLine(slug: string): Reference[] {
  return getReferences().filter((p) => p.lineSlug === slug);
}

/** Referencias parecidas: misma linea primero, luego la misma casa. */
export function getRelated(reference: Reference, limit = 6): Reference[] {
  const sameLine = getReferencesByLine(reference.lineSlug).filter(
    (p) => p.id !== reference.id,
  );
  const sameHouse = getReferencesByHouse(reference.houseSlug).filter(
    (p) => p.id !== reference.id && p.lineSlug !== reference.lineSlug,
  );
  const others = getReferences().filter(
    (p) => p.id !== reference.id && p.houseSlug !== reference.houseSlug,
  );
  return [...sameLine, ...sameHouse, ...others].slice(0, limit);
}

/** Casas con mas referencias: la entrada natural a la biblioteca. */
export function getTopHouses(limit = 12): House[] {
  return getHouses().filter((h) => h.slug !== "all-products" && h.slug !== "general").slice(0, limit);
}

/** Lineas mas pobladas. */
export function getTopLines(limit = 12): Line[] {
  return getLines().filter((l) => l.slug !== "general").slice(0, limit);
}

export function getMovements(): string[] {
  return [...new Set(getReferences().map((p) => p.movement).filter(Boolean))].sort();
}

export function getSizes(): string[] {
  return [
    ...new Set(getReferences().map((p) => p.caseSize).filter(Boolean)),
  ].sort((a, b) => parseFloat(a) - parseFloat(b));
}

export function getMaterials(): string[] {
  return [...new Set(getReferences().map((p) => p.caseMaterial).filter(Boolean))].sort();
}
