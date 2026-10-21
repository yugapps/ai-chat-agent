#!/usr/bin/env node
/**
 * build-static.mjs
 *
 * Genera los archivos estaticos que dependen del dominio:
 *
 *  - public/robots.txt   (con la URL real del sitemap)
 *  - public/og.png       (imagen para compartir en redes y en el buscador)
 *
 * El dominio sale de NEXT_PUBLIC_SITE_URL, con el mismo valor que usa
 * lib/site.ts. Si no esta definido, usa https://kalabhairava.co.
 */

import { writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const SITIO = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kalabhairava.co").replace(
  /\/$/,
  "",
);

await mkdir(resolve(ROOT, "public"), { recursive: true });

/* ---------------- robots.txt ---------------- */

const robots = `User-agent: *
Allow: /

Sitemap: ${SITIO}/sitemap.xml
`;
await writeFile(resolve(ROOT, "public", "robots.txt"), robots, "utf8");
console.log(`  robots.txt  -> ${SITIO}/sitemap.xml`);

/* ---------------- imagen social ---------------- */

const OG = `#f3ede3`;
const TINTA = "#0e0b09";
const BRASS = "#d4af6a";

/**
 * La imagen se dibuja con la misma esfera del sitio: un diver en pose
 * 10:10 con la marca partida en dos lineas. Se genera con sharp para que no
 * dependa de un runtime de imagenes en el despliegue.
 */
const esfera = `
<defs>
  <radialGradient id="d" cx="38%" cy="30%" r="78%">
    <stop offset="0%" stop-color="#0d1014"/><stop offset="70%" stop-color="#0d1014"/>
    <stop offset="100%" stop-color="#000" stop-opacity="0.55"/>
  </radialGradient>
  <linearGradient id="c" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#b9bcc0"/><stop offset="28%" stop-color="#fff" stop-opacity="0.55"/>
    <stop offset="48%" stop-color="#b9bcc0"/><stop offset="72%" stop-color="#000" stop-opacity="0.45"/>
    <stop offset="100%" stop-color="#b9bcc0"/>
  </linearGradient>
</defs>
<circle cx="300" cy="300" r="186" fill="url(#c)"/>
<circle cx="300" cy="300" r="170" fill="#0a0908" opacity="0.35"/>
<circle cx="300" cy="300" r="158" fill="url(#d)"/>
${Array.from({ length: 60 }, (_, i) => {
  const a = ((i * 6 - 90) * Math.PI) / 180;
  const mayor = i % 5 === 0;
  const r1 = mayor ? 144 : 150;
  const r2 = 155;
  return `<line x1="${300 + Math.cos(a) * r1}" y1="${300 + Math.sin(a) * r1}" x2="${
    300 + Math.cos(a) * r2
  }" y2="${300 + Math.sin(a) * r2}" stroke="${BRASS}" stroke-opacity="${
    mayor ? 0.95 : 0.45
  }" stroke-width="${mayor ? 4 : 1.4}" stroke-linecap="round"/>`;
}).join("")}
${Array.from({ length: 12 }, (_, h) => {
  const a = ((h * 30 - 90) * Math.PI) / 180;
  const r = 126;
  const w = h % 3 === 0 ? 11 : 8;
  const hgt = h % 3 === 0 ? 30 : 21;
  return `<rect x="${300 + Math.cos(a) * r - w / 2}" y="${300 + Math.sin(a) * r - hgt / 2}" width="${w}" height="${hgt}" rx="2" fill="${BRASS}" opacity="${
    h % 3 === 0 ? 0.98 : 0.82
  }" transform="rotate(${h * 30} ${300 + Math.cos(a) * r} ${300 + Math.sin(a) * r})"/>`;
}).join("")}
<g fill="${BRASS}" text-anchor="middle" font-family="Georgia, serif">
  <text x="300" y="216" font-size="34" letter-spacing="9">KALA</text>
  <text x="300" y="248" font-size="18" letter-spacing="4" font-family="Helvetica, Arial, sans-serif" opacity="0.72">BHAIRAVA</text>
</g>
<text x="300" y="418" text-anchor="middle" fill="${BRASS}" opacity="0.45" font-size="15" letter-spacing="3.5" font-family="Helvetica, Arial, sans-serif">AUTOMATIC</text>
<rect x="284" y="278" width="32" height="26" rx="3" fill="${OG}" opacity="0.92"/>
<text x="300" y="297" text-anchor="middle" fill="#17120e" font-size="19" font-family="monospace">14</text>
<g>
  <rect x="295" y="200" width="10" height="104" rx="5" fill="${BRASS}" transform="rotate(305 300 300)"/>
  <rect x="297" y="150" width="6" height="156" rx="3" fill="${BRASS}" transform="rotate(60 300 300)"/>
  <rect x="299" y="170" width="3" height="166" rx="1.5" fill="#c8442e" transform="rotate(48 300 300)"/>
  <circle cx="300" cy="300" r="10" fill="#b9bcc0"/><circle cx="300" cy="300" r="4" fill="#0e0b09"/>
</g>
`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${TINTA}"/>
  <circle cx="300" cy="300" r="300" fill="${BRASS}" opacity="0.06"/>
  <g transform="translate(30,45) scale(0.85)">${esfera}</g>
  <text x="660" y="228" fill="${BRASS}" font-family="Helvetica, Arial, sans-serif" font-size="15" letter-spacing="5">BIBLIOTECA DE RELOJERÍA</text>
  <text x="660" y="300" fill="${OG}" font-family="Georgia, serif" font-size="64">Kala Bhairava</text>
  <text x="660" y="352" fill="${OG}" opacity="0.66" font-family="Helvetica, Arial, sans-serif" font-size="21">1.877 referencias de relojería</text>
  <text x="660" y="386" fill="${OG}" opacity="0.66" font-family="Helvetica, Arial, sans-serif" font-size="21">indexadas por casa y línea de modelo</text>
  <line x1="660" y1="420" x2="1060" y2="420" stroke="${BRASS}" stroke-opacity="0.3"/>
  <text x="660" y="462" fill="${BRASS}" font-family="Helvetica, Arial, sans-serif" font-size="15" letter-spacing="2.4">SIN PRECIOS · SIN TIENDA · ARCHIVO DE ESTUDIO</text>
  <text x="660" y="502" fill="${OG}" opacity="0.45" font-family="Helvetica, Arial, sans-serif" font-size="16">kalabhairava.co</text>
</svg>`;

const { default: sharp } = await import("sharp");
await sharp(Buffer.from(svg))
  .png({ quality: 92, compressionLevel: 9 })
  .toFile(resolve(ROOT, "public", "og.png"));

console.log(`  og.png      -> 1200x630`);
