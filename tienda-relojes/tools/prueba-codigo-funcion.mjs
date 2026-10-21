#!/usr/bin/env node
/**
 * prueba-codigo-funcion.mjs
 *
 * Prueba las distintas formas de codificar el codigo de una CloudFront
 * Function hasta que CloudFront la ejecute sin error.
 *
 * El CLI espera el codigo comprimido con zlib y codificado en base64, pero
 * el orden exacto y el formato de la compresion (con cabecera zlib o deflate
 * crudo) cambian segun la version. Si se equivoca, CloudFront responde
 * "The CloudFront function ... is invalid" con un 503 en todas las rutas.
 *
 * Uso: node tools/prueba-codigo-funcion.mjs <nombre-de-la-funcion>
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";

const NOMBRE = process.argv[2] ?? "kala-bhairava-index";
const CODIGO = readFileSync("tools/cf-function-index.js");
const DIST = readFileSync(".aws-deploy.dist", "utf8").trim();

const aws = (args) =>
  execFileSync("aws", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).trim();

const variantes = [
  { nombre: "base64(zlib(codigo))", valor: zlib.deflateSync(CODIGO).toString("base64") },
  { nombre: "base64(deflate-raw(codigo))", valor: zlib.deflateRawSync(CODIGO).toString("base64") },
  { nombre: "base64(gzip(codigo))", valor: zlib.gzipSync(CODIGO).toString("base64") },
  { nombre: "base64(codigo)", valor: CODIGO.toString("base64") },
  { nombre: "codigo en crudo", valor: CODIGO.toString("utf8") },
];

for (const v of variantes) {
  const archivo = "/tmp/cf-proba.b64";
  writeFileSync(archivo, v.valor);

  const etag = aws([
    "cloudfront", "describe-function", "--name", NOMBRE,
    "--stage", "DEVELOPMENT", "--query", "ETag", "--output", "text",
  ]);

  try {
    aws([
      "cloudfront", "update-function", "--name", NOMBRE,
      "--if-match", etag,
      "--function-config", "Comment=prueba,Runtime=cloudfront-js-2.0",
      "--function-code", `file://${archivo}`,
    ]);
    const etag2 = aws([
      "cloudfront", "describe-function", "--name", NOMBRE,
      "--stage", "DEVELOPMENT", "--query", "ETag", "--output", "text",
    ]);
    aws([
      "cloudfront", "publish-function", "--name", NOMBRE, "--if-match", etag2,
    ]);
  } catch (e) {
    console.log(`  ${v.nombre.padEnd(30)} -> error al subir: ${e.message.slice(0, 120)}`);
    continue;
  }

  // La funcion ya esta publicada y asociada: probamos contra el sitio.
  await new Promise((r) => setTimeout(r, 12000));
  let codigo = "?";
  try {
    codigo = await fetch("https://d261er2o289mtr.cloudfront.net/sitemap.xml", {
      redirect: "manual",
    }).then((r) => r.status);
  } catch {
    codigo = "sin respuesta";
  }

  console.log(`  ${v.nombre.padEnd(30)} -> HTTP ${codigo}`);
  if (codigo === 200) {
    console.log(`\n  FUNCIONA: ${v.nombre}\n`);
    break;
  }
}
