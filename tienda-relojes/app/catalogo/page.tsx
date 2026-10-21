import type { Metadata } from "next";
import Link from "next/link";
import { getReferences, getHouses, getLines, getMovements, getSizes } from "@/lib/catalog";
import { ReferenceIndex } from "@/components/reference-index";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Indice de referencias",
  description:
    "1.907 referencias de relojería indexadas por casa, línea, movimiento y tamaño de caja. Filtros para comparar sin precios.",
};

export default function CatalogoPage() {
  const references = getReferences();

  const houses = getHouses()
    .filter((h) => h.slug !== "all-products" && h.slug !== "general")
    .map((h) => ({ name: h.name, slug: h.slug }));

  const lines = getLines()
    .filter((l) => l.slug !== "general")
    .map((l) => ({ name: l.name, slug: l.slug, houseSlug: l.houseSlug }));

  return (
    <>
      {/*
        El indice completo se pide como asset estatico: meterlo en el HTML
        haria que esta pagina pesara mas de 1 MB y que Next lo precargara
        desde el menu de las demas. El preload lo trae en paralelo con el
        HTML para que no haya espera visible.
      */}
      <link
        rel="preload"
        href="/catalogo.json"
        as="fetch"
        type="application/json"
        crossOrigin="anonymous"
      />

      <PageHero
        eyebrow={`${references.length.toLocaleString("es-CO")} referencias`}
        title="El indice completo."
        lede="Filtra por casa, línea de modelo, movimiento o tamaño de caja. Cada ficha documenta el reloj con su ficha técnica y con lo que conviene mirar en él. Sin precios: esto es un archivo de estudio."
        breadcrumb={[{ href: "/catalogo/", label: "Catalogo" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-12 lg:px-8 lg:py-16">
        <ReferenceIndex
          houses={houses}
          lines={lines}
          movements={getMovements()}
          sizes={getSizes()}
        />
      </section>

      {/*
        Indice estatico para los rastreadores: el HTML de arriba se dibuja
        en el navegador, asi que aqui queda la version que un buscador puede
        leer sin ejecutar JavaScript.
      */}
      <section className="mx-auto max-w-[1400px] px-5 pb-16 lg:px-8">
        <h2 className="eyebrow mb-6">Casas del indice</h2>
        <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {houses.map((h) => (
            <li key={h.slug}>
              <Link
                href={`/casa/${h.slug}/`}
                className="text-muted transition-colors hover:text-brass"
              >
                {h.name}
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="eyebrow mb-6 mt-12">Lineas de modelo</h2>
        <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {lines.map((l) => (
            <li key={l.slug}>
              <Link
                href={`/linea/${l.slug}/`}
                className="text-muted transition-colors hover:text-brass"
              >
                {l.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
