"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

/**
 * Indice navegable de referencias.
 *
 * El indice completo (1.907 fichas) se pide como un asset estatico
 * (`/catalogo.json`) en lugar de venir serializado dentro del HTML. Con el
 * indice en props, el HTML de esta pagina pesaba mas de 1 MB y ademas Next
 * precargaba ese mismo HTML desde el menu de todas las demas paginas.
 *
 * Como asset aparte, el HTML queda liviano, el indice se cachea una vez y el
 * filtrado sigue siendo instantaneo en el navegador.
 */

export type IndexItem = {
  id: string;
  ref: string;
  name: string;
  slug: string;
  house: string;
  houseSlug: string;
  line: string;
  lineSlug: string;
  movement: string;
  caseSize: string;
  caseMaterial: string;
  cover: string;
  extra: number;
};

type Sort = "relevancia" | "nombre" | "tamano" | "movimiento";

const SORTS: { id: Sort; label: string }[] = [
  { id: "relevancia", label: "Orden del indice" },
  { id: "nombre", label: "Nombre A-Z" },
  { id: "tamano", label: "Tamano de caja" },
  { id: "movimiento", label: "Movimiento" },
];

const select =
  "w-full appearance-none border border-brass/20 bg-ink-2 px-4 py-3 text-sm text-bone outline-none transition-colors focus:border-brass/60";

export function ReferenceIndex({
  houses,
  lines,
  movements,
  sizes,
}: {
  houses: { name: string; slug: string }[];
  lines: { name: string; slug: string; houseSlug: string }[];
  movements: string[];
  sizes: string[];
}) {
  const [items, setItems] = useState<IndexItem[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [house, setHouse] = useState("todas");
  const [line, setLine] = useState("todas");
  const [movement, setMovement] = useState("todos");
  const [size, setSize] = useState("todos");
  const [sort, setSort] = useState<Sort>("relevancia");
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    let vivo = true;
    fetch("/catalogo.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: IndexItem[]) => {
        if (vivo) setItems(data);
      })
      .catch(() => {
        if (vivo) setError(true);
      });
    return () => {
      vivo = false;
    };
  }, []);

  // Escape cierra el panel de filtros.
  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [abierto]);

  const lineNames = useMemo(() => {
    const m = new Map(lines.map((l) => [l.slug, l.name]));
    return m;
  }, [lines]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const needle = q.trim().toLowerCase();
    const out = items.filter((it) => {
      if (house !== "todas" && it.houseSlug !== house) return false;
      if (line !== "todas" && it.lineSlug !== line) return false;
      if (movement !== "todos" && it.movement !== movement) return false;
      if (size !== "todos" && it.caseSize !== size) return false;
      if (!needle) return true;
      return (
        it.name.toLowerCase().includes(needle) ||
        it.ref.toLowerCase().includes(needle) ||
        it.house.toLowerCase().includes(needle) ||
        it.line.toLowerCase().includes(needle) ||
        it.movement.toLowerCase().includes(needle)
      );
    });

    if (sort === "nombre") {
      return [...out].sort((a, b) => a.name.localeCompare(b.name, "es"));
    }
    if (sort === "tamano") {
      return [...out].sort(
        (a, b) => parseFloat(a.caseSize || "0") - parseFloat(b.caseSize || "0"),
      );
    }
    if (sort === "movimiento") {
      return [...out].sort((a, b) => a.movement.localeCompare(b.movement, "es"));
    }
    return out;
  }, [items, q, house, line, movement, size, sort]);

  const reset = () => {
    setQ("");
    setHouse("todas");
    setLine("todas");
    setMovement("todos");
    setSize("todos");
    setSort("relevancia");
  };

  const lineOptions = useMemo(
    () =>
      lines
        .filter((l) => house === "todas" || l.houseSlug === house)
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [lines, house],
  );

  const limit = 240;

  const activos = [
    house !== "todas" ? house : null,
    line !== "todas" ? line : null,
    movement !== "todos" ? movement : null,
    size !== "todos" ? size : null,
  ].filter(Boolean).length + (q.trim() ? 1 : 0);

  return (
    <div>
      {/*
        Barra compacta: se queda pegada al encabezado pero ocupa una sola
        fila, asi no tapa las fichas. Los filtros completos viven en un panel
        desplegable que solo aparece cuando se pide.
      */}
      <div className="sticky top-[var(--header-h)] z-30 mb-6" data-filtros-barra>
        <div className="panel flex items-center gap-2 p-2 backdrop-blur-md sm:gap-3 sm:p-2.5">
          <div className="relative min-w-[110px] flex-1">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar modelo, referencia, casa o linea…"
              aria-label="Buscar referencias"
              className={`${select} py-2 pl-9 sm:pl-10`}
            />
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brass-soft"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </div>

          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-controls="panel-filtros"
            className={`btn shrink-0 px-3.5 py-2 text-[11px] sm:px-5 ${
              abierto ? "btn-brass" : "btn-ghost"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M3 6h18M6 12h12M10 18h4" />
            </svg>
            Filtros
            {activos > 0 && (
              <span className="rounded-full bg-vermilion px-1.5 py-0.5 font-mono text-[10px] leading-none text-bone">
                {activos}
              </span>
            )}
          </button>

          <p className="hidden font-mono text-xs text-muted sm:block">
            {items
              ? `${filtered.length.toLocaleString("es-CO")} ${
                  filtered.length === 1 ? "referencia" : "referencias"
                }`
              : "Cargando indice…"}
          </p>

          {activos > 0 && (
            <button
              type="button"
              onClick={reset}
              className="px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brass transition-colors hover:text-bone"
            >
              Limpiar
            </button>
          )}
        </div>

        {/* Panel desplegable: aparece sobre el contenido y se cierra al tocar fuera */}
        {abierto && (
          <>
            <button
              type="button"
              aria-label="Cerrar filtros"
              onClick={() => setAbierto(false)}
              className="fixed inset-0 z-20 cursor-default"
              tabIndex={-1}
            />
            <div
              id="panel-filtros"
              className="panel absolute inset-x-0 top-full z-30 mt-2 p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] sm:p-5"
            >
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <select
                  value={house}
                  onChange={(e) => {
                    setHouse(e.target.value);
                    setLine("todas");
                  }}
                  aria-label="Filtrar por casa"
                  className={select}
                >
                  <option value="todas">Todas las casas</option>
                  {houses.map((h) => (
                    <option key={h.slug} value={h.slug}>
                      {h.name}
                    </option>
                  ))}
                </select>

                <select
                  value={line}
                  onChange={(e) => setLine(e.target.value)}
                  aria-label="Filtrar por linea"
                  className={select}
                >
                  <option value="todas">Todas las lineas</option>
                  {lineOptions.map((l) => (
                    <option key={l.slug} value={l.slug}>
                      {l.name}
                    </option>
                  ))}
                </select>

                <select
                  value={movement}
                  onChange={(e) => setMovement(e.target.value)}
                  aria-label="Filtrar por movimiento"
                  className={select}
                >
                  <option value="todos">Todo movimiento</option>
                  {movements.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  aria-label="Filtrar por tamano de caja"
                  className={select}
                >
                  <option value="todos">Todo tamano</option>
                  {sizes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  aria-label="Ordenar"
                  className={select}
                >
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center justify-between gap-3 border-t border-brass/10 pt-3 sm:col-span-2 lg:col-span-1 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <p className="font-mono text-xs text-muted">
                    {filtered.length.toLocaleString("es-CO")}{" "}
                    {filtered.length === 1 ? "referencia" : "referencias"}
                    {line !== "todas" && lineNames.has(line)
                      ? ` · ${lineNames.get(line)}`
                      : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    className="btn btn-ghost px-4 py-2 text-[11px]"
                  >
                    Ver resultados
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {error ? (
        <div className="panel px-6 py-20 text-center">
          <p className="font-display text-2xl text-bone">No pudimos cargar el indice.</p>
          <p className="mt-3 text-sm text-muted">
            Recarga la pagina o escribe por WhatsApp: te busco la referencia que
            necesites.
          </p>
          <button
            type="button"
            onClick={() => location.reload()}
            className="btn btn-ghost mt-7 text-[11px]"
          >
            Reintentar
          </button>
        </div>
      ) : !items ? (
        <div
          aria-hidden="true"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="panel overflow-hidden">
              <div className="aspect-[4/5] animate-pulse bg-surface-2" />
              <div className="space-y-2 p-4">
                <div className="h-2 w-1/3 animate-pulse rounded bg-surface-2" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="panel px-6 py-20 text-center">
          <p className="font-display text-2xl text-bone">Nada coincide con esa busqueda.</p>
          <p className="mt-3 text-sm text-muted">
            Prueba con otro termino, o quita algun filtro.
          </p>
          <button type="button" onClick={reset} className="btn btn-ghost mt-7 text-[11px]">
            Ver todo el indice
          </button>
        </div>
      ) : (
        <>
          <h2 className="sr-only">Referencias del indice</h2>
          <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.slice(0, limit).map((it, i) => (
              <article
                key={it.id}
                className="group panel panel-hover flex flex-col"
                style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
              >
                {/* El enlace de la foto no lleva texto visible dentro: el
                    nombre accesible sale del alt de la imagen. La etiqueta
                    superpuesta va fuera del enlace para que el texto que se
                    ve coincida con el nombre accesible. */}
                <div className="relative">
                  <Link
                    href={`/referencia/${it.slug}/`}
                    prefetch={false}
                    className="block aspect-[4/5] overflow-hidden bg-ink-2"
                  >
                    {it.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={it.cover}
                        alt={`${it.name} — ${it.house}`}
                        loading={i < 8 ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-4xl text-brass-soft/30">
                        {it.house.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </Link>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-ink via-ink/70 to-transparent p-3 pt-10"
                  >
                    <span className="eyebrow text-[9px] text-brass">{it.house}</span>
                    <span className="font-mono text-[10px] text-bone-dim">{it.caseSize}</span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2 p-4">
                  <p className="truncate text-[10px] uppercase tracking-[0.14em] text-muted">
                    {it.line}
                  </p>
                  <h3 className="font-display text-base leading-tight text-bone">
                    <Link href={`/referencia/${it.slug}/`}
                    prefetch={false} className="hover:text-brass">
                      {it.name}
                    </Link>
                  </h3>
                  <dl className="mt-auto grid grid-cols-2 gap-x-3 border-t border-brass/10 pt-3 text-[10px]">
                    <div>
                      <dt className="text-muted">Movimiento</dt>
                      <dd className="truncate text-bone-dim">{it.movement}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Fotos</dt>
                      <dd className="text-bone-dim">{it.extra}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>

          {filtered.length > limit && (
            <p className="mt-10 text-center font-mono text-xs text-muted">
              Mostrando {limit} de {filtered.length.toLocaleString("es-CO")}. Afina los
              filtros para ver el resto.
            </p>
          )}
        </>
      )}
    </div>
  );
}
