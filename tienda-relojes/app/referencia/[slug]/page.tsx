import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getReferences, getReference, getRelated, getLine, getHouse } from "@/lib/catalog";
import { ReferenceDetail } from "@/components/reference-detail";
import { ReferenceCard } from "@/components/reference-card";
import { PageHero } from "@/components/page-hero";
import { site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return getReferences().map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const reference = getReference(slug);
  if (!reference) return { title: "Referencia no encontrada" };
  return {
    title: `${reference.name} · ${reference.house}`,
    description: `${reference.name}, de ${reference.house} (${reference.line}). ${reference.movement}, caja de ${reference.caseSize} en ${reference.caseMaterial}. Ficha de estudio en la biblioteca Kala Bhairava.`,
    openGraph: {
      title: `${reference.name} · ${reference.house}`,
      description: `${reference.movement}, caja de ${reference.caseSize} en ${reference.caseMaterial}.`,
      images: reference.images[0] ? [reference.images[0]] : undefined,
    },
  };
}

export default async function ReferenciaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const reference = getReference(slug);
  if (!reference) notFound();

  const line = getLine(reference.lineSlug);
  const house = getHouse(reference.houseSlug);
  const related = getRelated(reference, 6);

  const specs: [string, string][] = [
    ["Casa", reference.house],
    ["Linea", reference.line],
    ["Referencia del catalogo", reference.ref],
    ["Movimiento", reference.movement],
    ["Material de caja", reference.caseMaterial],
    ["Diametro de caja", reference.caseSize],
    ["Variantes documentadas", String(reference.images.length)],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: reference.name,
    sku: reference.ref,
    brand: { "@type": "Brand", name: reference.house },
    description: `${reference.movement}, caja de ${reference.caseSize} en ${reference.caseMaterial}.`,
    category: reference.line,
    material: reference.caseMaterial,
    image: reference.images.slice(0, 3),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PageHero
        eyebrow={
          reference.lineSlug === reference.houseSlug
            ? reference.house
            : `${reference.house} · ${reference.line}`
        }
        title={reference.name}
        breadcrumb={[
          { href: "/catalogo/", label: "Catalogo" },
          { href: `/casa/${reference.houseSlug}/`, label: reference.house },
          ...(reference.lineSlug === reference.houseSlug
            ? []
            : [{ href: `/linea/${reference.lineSlug}/`, label: reference.line }]),
        ]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-12 lg:px-8 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+30px)] lg:self-start">
            <ReferenceDetail reference={reference} />
          </div>

          <div>
            {house?.summary && (
              <div className="prose-kb">
                <p className="text-[15px] leading-relaxed">{house.summary}</p>
              </div>
            )}

            {line?.summary && (
              <div className="mt-6 rounded-sm border border-brass/12 p-6">
                <p className="eyebrow mb-3 text-[10px]">La linea {line.name}</p>
                <p className="text-sm leading-relaxed text-bone-dim">{line.summary}</p>
                {line.lookFor.length > 0 && (
                  <ul className="mt-5 space-y-2.5">
                    {line.lookFor.map((s) => (
                      <li key={s} className="flex gap-3 text-sm leading-relaxed text-muted">
                        <span className="mt-2 h-px w-4 shrink-0 bg-brass" />
                        {s}
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href={`/linea/${line.slug}/`}
                  className="mt-6 inline-block text-[11px] font-semibold uppercase tracking-[0.16em] text-brass hover:text-bone"
                >
                  Ver la linea completa →
                </Link>
              </div>
            )}

            <div className="mt-10">
              <h2 className="eyebrow mb-4">Ficha</h2>
              <dl className="divide-y divide-brass/10 border-y border-brass/10">
                {specs.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-6 py-3">
                    <dt className="text-xs uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="text-right text-sm text-bone-dim">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {reference.options && Object.keys(reference.options).length > 0 && (
              <div className="mt-10">
                <h2 className="eyebrow mb-4">Opciones en el catalogo</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(reference.options).map(([k, values]) => (
                    <div key={k} className="border border-brass/12 p-5">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-brass">
                        {k}
                      </p>
                      <p className="mt-2 font-mono text-xs text-muted">
                        {values.slice(0, 14).join(" · ")}
                        {values.length > 14 ? ` (+${values.length - 14})` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-10 border-t border-brass/10 pt-6 text-[11px] leading-relaxed text-muted/90">
              Ficha de estudio generada a partir del catalogo publico de un
              proveedor. Kala Bhairava no vende este reloj ni esta autorizado por{" "}
              {reference.house}. Las marcas citadas pertenecen a sus titulares.
            </p>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-brass/12 bg-ink-2">
          <div className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
            <div className="flex items-end justify-between gap-6">
              <h2 className="font-display text-[clamp(1.6rem,1.2rem+1.4vw,2.4rem)] text-bone">
                De la misma familia
              </h2>
              <Link href="/catalogo/" className="btn btn-ghost text-[11px]">
                Ver el indice
              </Link>
            </div>
            <div className="stagger mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {related.map((r, i) => (
                <ReferenceCard key={r.id} reference={r} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
