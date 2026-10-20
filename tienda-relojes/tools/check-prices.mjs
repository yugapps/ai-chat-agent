import fs from "node:fs";

const c = JSON.parse(fs.readFileSync("data/catalog.json", "utf8"));
const re = /price|USD|\$|\d+[.,]\d{2}/i;

const hits = c.products.filter((p) => re.test(JSON.stringify(p)));
console.log("productos con rastro de precio:", hits.length);

for (const p of hits.slice(0, 10)) {
  const s = JSON.stringify(p);
  const i = s.search(re);
  console.log("---", p.name);
  console.log("   ", s.slice(Math.max(0, i - 80), i + 80));
}

// Chequeo profundo: campos numericos que podrian ser precios
const campos = new Set();
for (const p of c.products) {
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (typeof v === "number") campos.add(k);
    if (typeof v === "string" && re.test(v)) campos.add(`str:${k}`);
  }
}
console.log("campos sospechosos:", [...campos].join(", ") || "ninguno");
