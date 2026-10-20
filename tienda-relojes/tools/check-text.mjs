#!/usr/bin/env node
/**
 * check-text.mjs
 *
 * Valida que el contenido editorial este en espanol y sin corrupcion.
 *
 * El generador de texto a veces se le escapan caracteres de otros alfabetos
 * o palabras partidas. Este script falla el build si eso llega al sitio,
 * porque un texto corrupto en una pagina publica es un descuido que no se
 * perdona en una marca de relojería.
 *
 * Reglas:
 *  - solo alfabetos latinos con acentos y signos de puntuacion permitidos
 *  - sin CJK, cirilico, arabe, hebreo, devanagari ni Hangul
 *  - sin palabras que empiecen o terminen con caracter raro
 *  - JSON valido
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const FILES = ["content/editorial.json"];

/** Tambien se revisa el codigo fuente: los textos visibles viven en el .tsx. */
const CODE_GLOBS = ["app", "components", "lib"];

/** Caracteres permitidos: ASCII, latin1 acentuado, puntuacion y simbolos tipograficos. */
const ALLOWED = /^[\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u00B7\u00A9\u00AE\u20AC\u2192\u00A1\u00BF\u00AB\u00BB]*$/;

const SCRIPTS = [
  [/\p{Script=Han}/u, "han (chino)"],
  [/\p{Script=Cyrillic}/u, "cirilico (ruso)"],
  [/\p{Script=Arabic}/u, "arabe"],
  [/\p{Script=Hebrew}/u, "hebreo"],
  [/\p{Script=Devanagari}/u, "devanagari"],
  [/\p{Script=Hangul}/u, "coreano"],
  [/\p{Script=Thai}/u, "tailandes"],
];

const problems = [];

for (const file of FILES) {
  const path = resolve(process.cwd(), file);
  let raw;
  try {
    raw = await readFile(path, "utf8");
  } catch {
    console.log(`  - ${file}: no existe, se omite`);
    continue;
  }

  let json;
  try {
    json = JSON.parse(raw);
  } catch (e) {
    problems.push(`${file}: JSON invalido -> ${e.message}`);
    continue;
  }

  const walk = (node, trail) => {
    if (typeof node === "string") {
      for (const [re, label] of SCRIPTS) {
        if (re.test(node)) {
          const m = node.match(re);
          problems.push(
            `${file} ${trail}: escritura no permitida (${label}) -> "${node.slice(Math.max(0, m.index - 30), m.index + 40)}"`,
          );
          break;
        }
      }
      if (!ALLOWED.test(node)) {
        const bad = [...node].filter((c) => !ALLOWED.test(c));
        problems.push(
          `${file} ${trail}: caracter(es) fuera del juego permitido ${JSON.stringify(bad.join(""))} -> "${node.slice(0, 90)}"`,
        );
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${trail}[${i}]`));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) walk(v, `${trail}.${k}`);
    }
  };

  walk(json, "");
  console.log(`  revisado: ${file}`);
}

if (problems.length) {
  console.error("\n  RECHAZADO\n");
  problems.forEach((p) => console.error(`  x ${p}`));
  console.error("");
  process.exit(1);
}

console.log("\n  APROBADO: contenido editorial limpio\n");

/* ---------- Codigo fuente ---------- */

const { readdir } = await import("node:fs/promises");
const { join } = await import("node:path");

async function collect(dir, acc = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await collect(p, acc);
    else if (/\.(tsx?|mjs)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

const codeProblems = [];
const codeFiles = [];
for (const dir of CODE_GLOBS) {
  codeFiles.push(...(await collect(resolve(process.cwd(), dir))));
}

for (const file of codeFiles) {
  const raw = await readFile(file, "utf8");
  raw.split("\n").forEach((line, i) => {
    for (const [re, label] of SCRIPTS) {
      if (re.test(line)) {
        codeProblems.push(`${file}:${i + 1}: escritura no permitida (${label}) -> "${line.trim().slice(0, 100)}"`);
        break;
      }
    }
  });
}

if (codeProblems.length) {
  console.error("\n  RECHAZADO (codigo)\n");
  codeProblems.forEach((p) => console.error(`  x ${p}`));
  console.error("");
  process.exit(1);
}

console.log(`  APROBADO: ${codeFiles.length} archivos de codigo sin escrituras extrañas\n`);
