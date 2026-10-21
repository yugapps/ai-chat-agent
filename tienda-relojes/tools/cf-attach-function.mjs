#!/usr/bin/env node
/**
 * cf-attach-function.mjs
 *
 * Conecta (o desconecta) una CloudFront Function al comportamiento por
 * defecto de una distribucion.
 *
 * Es el paso que hace que /catalogo/ sirva /catalogo/index.html: S3 no
 * resuelve indices de directorio y, sin esto, responde 403.
 *
 * Uso:
 *   node tools/cf-attach-function.mjs --dist E12D1UUKBGI5W0 --function <ARN> [--detach]
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const arg = (flag, fallback = null) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const DIST = arg("--dist");
const FUNC = arg("--function");
const DETACH = process.argv.includes("--detach");

if (!DIST) {
  console.error("Falta --dist");
  process.exit(1);
}

const aws = (args) =>
  execFileSync("aws", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const actual = JSON.parse(
  aws(["cloudfront", "get-distribution", "--id", DIST, "--output", "json"]),
);
const dist = actual.Distribution;
const config = dist.DistributionConfig;

// El ETag va en la cabecera If-Match del update.
const etag = actual.ETag;

if (DETACH) {
  config.DefaultCacheBehavior.FunctionAssociations = { Quantity: 0, Items: [] };
} else {
  if (!FUNC) {
    console.error("Falta --function (o usa --detach)");
    process.exit(1);
  }
  config.DefaultCacheBehavior.FunctionAssociations = {
    Quantity: 1,
    Items: [{ FunctionARN: FUNC, EventType: "viewer-request" }],
  };
}

const archivo = join(tmpdir(), `cf-dist-${Date.now()}.json`);
writeFileSync(archivo, JSON.stringify(config, null, 2));

try {
  const salida = aws([
    "cloudfront",
    "update-distribution",
    "--id",
    DIST,
    "--distribution-config",
    `file://${archivo}`,
    "--if-match",
    etag,
    "--output",
    "json",
  ]);
  const res = JSON.parse(salida);
  console.log(
    `  distribucion ${DIST} actualizada (${res.Distribution?.Status ?? "ok"})`,
  );
} catch (e) {
  console.error("  error al actualizar:", e.message?.slice(0, 400));
  process.exit(1);
} finally {
  try {
    unlinkSync(archivo);
  } catch {
    /* nada */
  }
}
