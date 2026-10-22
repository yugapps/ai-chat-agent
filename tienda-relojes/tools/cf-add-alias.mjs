#!/usr/bin/env node
/**
 * cf-add-alias.mjs
 *
 * Añade un alias a una distribucion de CloudFront y le pasa el certificado
 * ACM correspondiente.
 *
 * Ojo con una cosa de CloudFront: al declarar un alias, la distribucion deja
 * de servir su dominio por defecto (dXXXX.cloudfront.net). No es que se
 * apague: es que AWS solo permite el certificado por defecto cuando no hay
 * ningun alias, y un certificado ACM no puede cubrir un dominio de AWS.
 *
 * Uso:
 *   node tools/cf-add-alias.mjs --dist E12D1UUKBGI5W0 \
 *        --cert arn:aws:acm:us-east-1:...:certificate/... \
 *        --alias relojes.goodinfluencemarketing.com \
 *        --alias www.relojes.goodinfluencemarketing.com
 */

import { execFileSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const arg = (flag, fallback = null) => {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const argAll = (flag) =>
  process.argv
    .map((a, i) => (a === flag ? process.argv[i + 1] : null))
    .filter(Boolean);

const DIST = arg("--dist");
const CERT = arg("--cert");
const ALIASES = argAll("--alias");

if (!DIST || !CERT || !ALIASES.length) {
  console.error("Faltan --dist, --cert o --alias");
  process.exit(1);
}

const aws = (args) =>
  execFileSync("aws", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();

const actual = JSON.parse(
  aws(["cloudfront", "get-distribution", "--id", DIST, "--output", "json"]),
);
const config = actual.Distribution.DistributionConfig;

config.Aliases = { Quantity: ALIASES.length, Items: ALIASES };
config.ViewerCertificate = {
  CertificateSource: "acm",
  ACMCertificateArn: CERT,
  SSLSupportMethod: "sni-only",
  MinimumProtocolVersion: "TLSv1.2_2021",
  Certificate: CERT,
  CertificateSource: "acm",
};

const archivo = join(tmpdir(), `cf-alias-${Date.now()}.json`);
writeFileSync(archivo, JSON.stringify(config, null, 2));

try {
  const res = JSON.parse(
    aws([
      "cloudfront",
      "update-distribution",
      "--id",
      DIST,
      "--distribution-config",
      `file://${archivo}`,
      "--if-match",
      actual.ETag,
      "--output",
      "json",
    ]),
  );
  console.log(`  alias: ${ALIASES.join(", ")}`);
  console.log(`  estado: ${res.Distribution?.Status ?? "ok"}`);
  console.log(
    `  aviso: el dominio por defecto (${actual.Distribution.DomainName}) deja de servir`,
  );
} catch (e) {
  console.error("  error:", e.message?.slice(0, 500));
  process.exit(1);
} finally {
  try {
    unlinkSync(archivo);
  } catch {
    /* nada */
  }
}
