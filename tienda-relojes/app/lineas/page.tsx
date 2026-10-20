import type { Metadata } from "next";
import Link from "next/link";
import { getLines, getHouses } from "@/lib/catalog";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Lineas de modelo",
  description:
    "Todas las lineas de modelo del indice: Submariner, GMT Master, Seamaster, Speedmaster, Nautilus, Tank, Royal Oak y mas.",
};

export default function LineasPage() {
  const lines = getLines().filter((l) => l.slug !== "general");
  const houses = getHouses().filter(
    (h) => h.slug !== "all-products" && h.slug !== "general",
  );

  return (
    <>
      <PageHero
        eyebrow={`${lines.length} lineas de modelo`}
        title="Lineas de modelo."
        lede="Una linea es el conjunto de relojes que comparten una idea de diseño. Es donde se ve la diferencia entre una casa que solo hace relojes y una casa que crea familias."
        breadcrumb={[{ href: "/lineas/", label: "Lineas" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        {houses.map((h) => {
          const propias = lines.filter((l) => l.houseSlug === h.slug);
          if (!propias.length) return null;
          return (
            <div key={h.slug} className="mb-14 last:mb-0">
              <div className="flex items-baseline gap-4 border-b border-brass/12 pb-4">
                <Link
                  href={`/casa/${h.slug}/`}
                  className="font-display text-2xl text-bone transition-colors hover:text-brass"
                >
                  {h.name}
                </Link>
                <span className="font-mono text-[11px] text-muted">
                  {propias.length} {propias.length === 1 ? "linea" : "lineas"}
                </span>
              </div>
              <div className="mt-6 grid gap-px overflow-hidden border border-brass/12 bg-brass/12 sm:grid-cols-2 lg:grid-cols-3">
                {propias.map((l) => (
                  <Link
                    key={l.slug}
                    href={`/linea/${l.slug}/`}
                    className="group bg-ink p-6 transition-colors hover:bg-surface"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h2 className="font-display text-xl text-bone transition-colors group-hover:text-brass">
                        {l.name}
                      </h2>
                      <span className="font-mono text-[11px] text-brass-soft">
                        {l.count}
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
                      {l.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}
