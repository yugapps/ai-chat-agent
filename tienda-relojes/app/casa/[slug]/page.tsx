import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getHouses, getHouse, getLines, getReferencesByHouse } from "@/lib/catalog";
import { ReferenceCard } from "@/components/reference-card";
import { PageHero } from "@/components/page-hero";

export const dynamicParams = false;

export function generateStaticParams() {
  return getHouses()
    .filter((h) => h.slug !== "all-products" && h.slug !== "general")
    .map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const house = getHouse(slug);
  if (!house) return { title: "Casa no encontrada" };
  return {
    title: house.name,
    description: house.summary,
  };
}

export default async function CasaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const house = getHouse(slug);
  if (!house) notFound();

  const lines = getLines().filter((l) => l.houseSlug === house.slug);
  const references = getReferencesByHouse(house.slug);
  const muestra = references.slice(0, 8);

  return (
    <>
      <PageHero
        eyebrow={`Casa · ${house.count} referencias · ${house.era}`}
        title={house.name}
        lede={house.summary}
        breadcrumb={[
          { href: "/casas/", label: "Casas" },
          { href: `/casa/${house.slug}/`, label: house.name },
        ]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8 lg:py-18">
        <div className="grid gap-14 lg:grid-cols-[1fr_320px]">
          <div>
            {house.signature.length > 0 && (
              <div className="panel p-7 lg:p-9">
                <h2 className="eyebrow mb-6">Como se reconoce</h2>
                <ul className="space-y-4">
                  {house.signature.map((s) => (
                    <li key={s} className="flex gap-4 text-sm leading-relaxed text-bone-dim">
                      <span className="mt-2 h-px w-5 shrink-0 bg-brass" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {lines.length > 0 && (
              <div className="mt-12">
                <h2 className="font-display text-3xl text-bone">Lineas de la casa</h2>
                <div className="mt-6 divide-y divide-brass/10 border-y border-brass/10">
                  {lines.map((l) => (
                    <Link
                      key={l.slug}
                      href={`/linea/${l.slug}/`}
                      prefetch={false}
                      className="group grid gap-2 py-5 transition-colors hover:bg-surface/40 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8"
                    >
                      <div>
                        <h3 className="font-display text-xl text-bone transition-colors group-hover:text-brass">
                          {l.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
                          {l.summary}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-brass-soft">
                        {String(l.count).padStart(3, "0")}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {muestra.length > 0 && (
              <div className="mt-14">
                <div className="flex items-end justify-between gap-6">
                  <h2 className="font-display text-3xl text-bone">Referencias</h2>
                  <Link href="/catalogo/" prefetch={false} className="btn btn-ghost text-[11px]">
                    Ir al indice
                  </Link>
                </div>
                <div className="stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {muestra.map((r, i) => (
                    <ReferenceCard key={r.id} reference={r} index={i} priority={i < 4} />
                  ))}
                </div>
                {references.length > muestra.length && (
                  <p className="mt-8 text-center font-mono text-xs text-muted">
                    Y {references.length - muestra.length} referencias más en el
                    indice, filtrables por movimiento y tamaño.
                  </p>
                )}
              </div>
            )}
          </div>

          <aside className="grid content-start gap-8">
            <div className="panel p-7">
              <h2 className="eyebrow mb-5">Ficha de la casa</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-brass/10 pb-3">
                  <dt className="text-muted">Referencias</dt>
                  <dd className="font-mono text-bone-dim">{house.count}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-brass/10 pb-3">
                  <dt className="text-muted">Lineas</dt>
                  <dd className="font-mono text-bone-dim">{house.lineCount}</dd>
                </div>
                {house.era && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Periodo</dt>
                    <dd className="font-mono text-bone-dim">{house.era}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="panel p-7">
              <h2 className="eyebrow mb-4">Siguiente paso</h2>
              <p className="text-sm leading-relaxed text-muted">
                Baja a una línea concreta para ver su historia y qué mirar en cada
                referencia.
              </p>
              {lines[0] && (
                <Link href={`/linea/${lines[0].slug}/`} className="btn btn-ghost mt-5 w-full text-[11px]">
                  {lines[0].name}
                </Link>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
