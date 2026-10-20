import type { Metadata } from "next";
import { getReferences, getHouses, getLines, getMovements, getSizes } from "@/lib/catalog";
import { ReferenceIndex, type IndexItem } from "@/components/reference-index";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Indice de referencias",
  description:
    "1.907 referencias de relojería indexadas por casa, línea, movimiento y tamaño de caja. Filtros para comparar sin precios.",
};

export default function CatalogoPage() {
  const references = getReferences();

  const items: IndexItem[] = references.map((r) => ({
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

  const houses = getHouses()
    .filter((h) => h.slug !== "all-products" && h.slug !== "general")
    .map((h) => ({ name: h.name, slug: h.slug }));

  const lines = getLines()
    .filter((l) => l.slug !== "general")
    .map((l) => ({ name: l.name, slug: l.slug, houseSlug: l.houseSlug }));

  return (
    <>
      <PageHero
        eyebrow={`${references.length.toLocaleString("es-CO")} referencias`}
        title="El indice completo."
        lede="Filtra por casa, línea de modelo, movimiento o tamaño de caja. Cada ficha documenta el reloj con su ficha técnica y con lo que conviene mirar en él. Sin precios: esto es un archivo de estudio."
        breadcrumb={[{ href: "/catalogo/", label: "Catalogo" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-12 lg:px-8 lg:py-16">
        <ReferenceIndex
          items={items}
          houses={houses}
          lines={lines}
          movements={getMovements()}
          sizes={getSizes()}
        />
      </section>
    </>
  );
}
