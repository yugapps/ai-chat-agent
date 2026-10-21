import Link from "next/link";
import type { Reference } from "@/lib/catalog";

/**
 * Ficha de una referencia.
 *
 * Sin precio, sin boton de compra y sin "consultar": aqui se entra a
 * documentar el reloj, no a adquirirlo.
 */
export function ReferenceCard({
  reference,
  index = 0,
  priority = false,
}: {
  reference: Reference;
  index?: number;
  priority?: boolean;
}) {
  const cover = reference.images[0];

  return (
    <article
      className="group panel panel-hover relative flex flex-col"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      {/* La etiqueta superpuesta va fuera del enlace de la foto: el texto
          visible debe coincidir con el nombre accesible del enlace. */}
      <div className="relative">
        <Link
          href={`/referencia/${reference.slug}/`}
                    prefetch={false}
          className="block aspect-[4/5] overflow-hidden bg-ink-2"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={`${reference.name} — ${reference.house}`}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-display text-4xl text-brass-soft/40">
              {reference.house.slice(0, 2).toUpperCase()}
            </div>
          )}
        </Link>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-ink via-ink/70 to-transparent p-3 pt-10"
        >
          <span className="eyebrow text-[9px] text-brass">{reference.house}</span>
          <span className="font-mono text-[10px] text-bone-dim">{reference.caseSize}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{reference.line}</p>
        <h3 className="font-display text-lg leading-tight text-bone">
          <Link href={`/referencia/${reference.slug}/`}
                    prefetch={false} className="hover:text-brass">
            {reference.name}
          </Link>
        </h3>
        <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-brass/10 pt-3.5 text-[11px]">
          <div>
            <dt className="text-muted">Movimiento</dt>
            <dd className="text-bone-dim">{reference.movement}</dd>
          </div>
          <div>
            <dt className="text-muted">Caja</dt>
            <dd className="truncate text-bone-dim">{reference.caseMaterial}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
