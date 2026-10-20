import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLines, getLine, getReferencesByLine } from "@/lib/catalog";
import { ReferenceCard } from "@/components/reference-card";
import { PageHero } from "@/components/page-hero";

export const dynamicParams = false;

export function generateStaticParams() {
  return getLines()
    .filter((l) => l.slug !== "general")
    .map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const line = getLine(slug);
  if (!line) return { title: "Linea no encontrada" };
  return {
    title: line.name,
    description: line.summary,
  };
}

export default async function LineaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const line = getLine(slug);
  if (!line) notFound();

  const references = getReferencesByLine(line.slug);

  return (
    <>
      <PageHero
        eyebrow={`${line.house} · ${references.length} referencias`}
        title={line.name}
        lede={line.summary}
        breadcrumb={[
          { href: "/casas/", label: "Casas" },
          { href: `/casa/${line.houseSlug}/`, label: line.house },
          { href: `/linea/${line.slug}/`, label: line.name },
        ]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8 lg:py-18">
        <div className="grid gap-14 lg:grid-cols-[320px_1fr]">
          <aside className="grid content-start gap-8">
            {line.origin && (
              <div className="panel p-7">
                <h2 className="eyebrow mb-4">De donde viene</h2>
                <p className="text-sm leading-relaxed text-muted">{line.origin}</p>
              </div>
            )}

            {line.lookFor.length > 0 && (
              <div className="panel p-7">
                <h2 className="eyebrow mb-5">Que mirar</h2>
                <ul className="space-y-4">
                  {line.lookFor.map((s) => (
                    <li key={s} className="flex gap-3 text-sm leading-relaxed text-bone-dim">
                      <span className="mt-2 h-px w-4 shrink-0 bg-brass" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          <div>
            {references.length > 0 ? (
              <>
                <div className="flex items-end justify-between gap-6">
                  <h2 className="font-display text-3xl text-bone">Referencias</h2>
                  <span className="font-mono text-xs text-muted">
                    {references.length.toLocaleString("es-CO")}
                  </span>
                </div>
                <div className="stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {references.map((r, i) => (
                    <ReferenceCard
                      key={r.id}
                      reference={r}
                      index={i}
                      priority={i < 4}
                    />
                  ))}
                </div>
              </>
            ) : (
              <p className="text-muted">
                Esta linea todavia no tiene referencias documentadas.
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
