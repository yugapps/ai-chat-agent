import type { Metadata } from "next";
import Link from "next/link";
import { getHouses } from "@/lib/catalog";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Casas de relojería",
  description:
    "Las cuarenta casas indexadas en la biblioteca: su historia, su lenguaje de diseño y sus líneas de modelo.",
};

export default function CasasPage() {
  const houses = getHouses().filter(
    (h) => h.slug !== "all-products" && h.slug !== "general",
  );

  return (
    <>
      <PageHero
        eyebrow={`${houses.length} casas`}
        title="Cuarenta maneras de hacer un reloj."
        lede="Cada casa resuelve el mismo problema —dar la hora de forma durable— con un lenguaje propio. Aquí está qué resuelve cada una y qué la hace reconocible."
        breadcrumb={[{ href: "/casas/", label: "Casas" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="grid gap-px overflow-hidden border border-brass/12 bg-brass/12 sm:grid-cols-2 lg:grid-cols-3">
          {houses.map((h) => (
            <Link
              key={h.slug}
              href={`/casa/${h.slug}/`}
              className="group flex flex-col bg-ink p-7 transition-colors hover:bg-surface lg:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <h2 className="font-display text-2xl text-bone transition-colors group-hover:text-brass">
                  {h.name}
                </h2>
                <span className="shrink-0 font-mono text-[11px] text-brass-soft">
                  {h.count}
                </span>
              </div>
              {h.era && (
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  {h.era}
                </p>
              )}
              <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted">
                {h.summary}
              </p>
              <span className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
                {h.lineCount} {h.lineCount === 1 ? "linea" : "lineas"}
                <span className="transition-transform duration-300 group-hover:translate-x-1.5">
                  →
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
