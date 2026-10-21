import Link from "next/link";
import {
  getHouses,
  getLines,
  getReferences,
  getTopHouses,
  getTopLines,
} from "@/lib/catalog";
import { WatchFace } from "@/components/watch-face";
import { WatchFaceGmt } from "@/components/watch-face-gmt";
import { site } from "@/lib/site";

const HERO_COLOR = {
  name: "Obsidiana",
  dial: "#0d1014",
  hands: "#d4af6a",
  case: "#b9bcc0",
  strap: "#1d2024",
};

const GMT_COLOR = {
  name: "Medianoche",
  dial: "#0f1216",
  hands: "#e3e9f1",
  case: "#c3c7cc",
  strap: "#16202f",
};

const COMO = [
  {
    n: "01",
    t: "Elige una casa",
    d: "Cuarenta casas, de Rolex a Ulysse Nardin. Cada ficha cuenta su historia y su Lenguaje de diseño.",
  },
  {
    n: "02",
    t: "Baja a la linea",
    d: "Submariner, GMT Master, Seamaster, Nautilus, Tank. Donde una casa se convierte en una familia de relojes.",
  },
  {
    n: "03",
    t: "Compara referencias",
    d: "Movimiento, diámetro, material y qué mirar en cada una. Todo el indice, filtrable, sin precios.",
  },
];

export default function HomePage() {
  const houses = getTopHouses(12);
  const lines = getTopLines(10);
  const total = getReferences().length;
  const totalHouses = getHouses().filter(
    (h) => h.slug !== "all-products" && h.slug !== "general",
  ).length;
  const totalLines = getLines().filter((l) => l.slug !== "general").length;

  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:px-8 lg:py-24">
          <div className="rise">
            <p className="eyebrow">Biblioteca de relojería · Bogotá</p>
            <h1 className="mt-6 font-display text-[clamp(2.5rem,1.5rem+4.2vw,4.8rem)] leading-[0.96] text-bone">
              Entender un reloj
              <br />
              empieza por
              <br />
              <span className="text-brass italic">mirarlo bien.</span>
            </h1>
            <p className="lede mt-7">
              {total.toLocaleString("es-CO")} referencias de {totalHouses} casas,
              indexadas por línea y documentadas: qué distingue a un buceo de un
              GMT, cómo se lee una esfera y por qué un bisel de 24 horas tiene
              forma de media luna y no de arco completo.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link href="/catalogo/" className="btn btn-brass">
                Abrir el indice
              </Link>
              <Link href="/guia/" className="btn btn-ghost">
                Empezar por la guia
              </Link>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-px overflow-hidden border border-brass/12 bg-brass/12">
              {[
                [total.toLocaleString("es-CO"), "referencias"],
                [String(totalHouses), "casas"],
                [String(totalLines), "lineas de modelo"],
              ].map(([v, k]) => (
                <div key={k} className="bg-ink px-4 py-5">
                  <dt className="font-display text-2xl text-brass">{v}</dt>
                  <dd className="mt-1 text-[11px] leading-snug text-muted">{k}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative fade" style={{ animationDelay: "150ms" }}>
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_45%,rgba(212,175,106,0.16),transparent_62%)]" />
            <WatchFace
              color={HERO_COLOR}
              seed={1042}
              animated
              className="mx-auto w-full max-w-[520px] drop-shadow-[0_40px_80px_rgba(0,0,0,0.7)]"
            />
            <div className="mx-auto mt-4 flex max-w-md items-center justify-between border-t border-brass/12 pt-4 font-mono text-[11px] text-muted">
              <span>El tiempo tambien se disena</span>
              <span className="text-brass">kala bhairava</span>
            </div>

            {/* Segundo diseño de la casa: el GMT de la familia Meridian. */}
            <Link
              href="/linea/meridian-gmt-40/"
              className="group mx-auto mt-8 flex max-w-md items-center gap-5 border border-brass/12 p-4 transition-colors hover:border-brass/40 hover:bg-surface/40"
            >
              <WatchFaceGmt
                color={GMT_COLOR}
                seed={1042}
                className="h-24 w-24 shrink-0 drop-shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
              />
              <div className="min-w-0">
                <p className="eyebrow text-[9px]">Segundo diseño</p>
                <h2 className="mt-1.5 font-display text-lg leading-tight text-bone transition-colors group-hover:text-brass">
                  Meridian GMT 40
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Bisel de 24 horas a dos tonos y una cuarta aguja con punta
                  triangular.
                </p>
              </div>
              <span className="ml-auto shrink-0 text-brass transition-transform duration-300 group-hover:translate-x-1.5">
                →
              </span>
            </Link>
          </div>
        </div>

        <div className="tick-rule mx-auto max-w-[1400px]" />
      </section>

      {/* ---------------- COMO SE USA ---------------- */}
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-lg font-display text-[clamp(1.9rem,1.3rem+2vw,3rem)] leading-tight text-bone">
            De la casa a la referencia, en tres pasos.
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            Un archivo no se recorre de corrido: se baja por niveles. Primero la
            casa, luego la línea y por último la referencia concreta.
          </p>
        </div>

        <ol className="mt-14 grid gap-px overflow-hidden border border-brass/12 bg-brass/12 md:grid-cols-3">
          {COMO.map((s) => (
            <li key={s.n} className="bg-ink p-8 transition-colors hover:bg-ink-2 lg:p-10">
              <span className="font-mono text-sm text-brass">{s.n}</span>
              <h3 className="mt-6 font-display text-2xl text-bone">{s.t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- CASAS ---------------- */}
      <section className="border-y border-brass/12 bg-ink-2">
        <div className="mx-auto max-w-[1400px] px-5 py-20 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Casas</p>
              <h2 className="mt-4 font-display text-[clamp(1.9rem,1.3rem+2vw,3rem)] leading-tight text-bone">
                Cuarenta maneras de hacer un reloj.
              </h2>
            </div>
            <Link href="/casas/" className="btn btn-ghost self-start text-[11px]">
              Ver las {totalHouses} casas
            </Link>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden border border-brass/12 bg-brass/12 sm:grid-cols-2 lg:grid-cols-3">
            {houses.map((h) => (
              <Link
                key={h.slug}
                href={`/casa/${h.slug}/`}
                className="group relative bg-ink p-8 transition-colors hover:bg-surface lg:p-10"
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-display text-3xl text-bone transition-colors group-hover:text-brass">
                    {h.name}
                  </h3>
                  <span className="font-mono text-xs text-brass-soft">
                    {String(h.count).padStart(3, "0")}
                  </span>
                </div>
                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted">
                  {h.summary}
                </p>
                <span className="mt-7 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
                  Ver la casa
                  <span className="transition-transform duration-300 group-hover:translate-x-1.5">
                    →
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- LINEAS ---------------- */}
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Lineas de modelo</p>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,1.3rem+2vw,3rem)] leading-tight text-bone">
              Donde una casa se vuelve familia.
            </h2>
          </div>
          <Link href="/lineas/" className="btn btn-ghost self-start text-[11px]">
            Ver las {totalLines} lineas
          </Link>
        </div>

        <div className="mt-12 divide-y divide-brass/10 border-y border-brass/10">
          {lines.map((l) => (
            <Link
              key={l.slug}
              href={`/linea/${l.slug}/`}
              className="group grid gap-2 py-6 transition-colors hover:bg-surface/40 sm:grid-cols-[280px_1fr_60px] sm:items-center sm:gap-8"
            >
              <div>
                <h3 className="font-display text-2xl text-bone transition-colors group-hover:text-brass">
                  {l.name}
                </h3>
                <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                  {l.house}
                </p>
              </div>
              <p className="line-clamp-2 text-sm leading-relaxed text-muted">
                {l.summary}
              </p>
              <span className="font-mono text-xs text-brass-soft sm:text-right">
                {String(l.count).padStart(3, "0")}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------------- ALCANCE ---------------- */}
      <section className="border-y border-brass/12 bg-ink-2">
        <div className="mx-auto grid max-w-[1400px] gap-14 px-5 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-24">
          <div>
            <p className="eyebrow">Alcance</p>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,1.3rem+2vw,3rem)] leading-tight text-bone">
              Esto es un archivo, no una tienda.
            </h2>
            <p className="lede mt-6">
              No hay precios, no hay carrito y no hay forma de pago. Las referencias
              se documentan para poder compararlas.
            </p>
          </div>
          <div className="prose-kb self-start">
            <p>
              La biblioteca reune el catalogo de un proveedor y lo ordena por casa
              y línea de modelo, con la ficha tecnica de cada referencia y una
              lectura de qué mirar en cada una.
            </p>
            <p>
              Las fotografias de producto provienen del catalogo publico del
              proveedor. Los relojes que las casas venden originales no están a
              la venta aqui, y este sitio no esta autorizado por ninguna de esas
              marcas.
            </p>
            <p>
              Si buscas comprar un reloj original, la{" "}
              <Link href="/guia/#comprar" className="text-brass underline underline-offset-4">
                guia de compra
              </Link>{" "}
              explica por donde empezar y como verificar que lo que te ofrecen es
              autentico.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- CIERRE ---------------- */}
      <section className="mx-auto max-w-[1400px] px-5 pb-8 pt-20 lg:px-8 lg:pt-24">
        <div className="panel relative overflow-hidden p-10 text-center lg:p-20">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_120%,rgba(200,68,46,0.18),transparent_60%)]" />
          <p className="eyebrow">Empieza por aqui</p>
          <h2 className="mx-auto mt-5 max-w-3xl font-display text-[clamp(2rem,1.3rem+2.6vw,3.4rem)] leading-tight text-bone">
            Aprende a leer una esfera en diez minutos.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted">
            La guia cubre las cinco cosas que hay que mirar en un reloj: caja,
            esfera, agujas, bisel y movimiento. Con ejemplos de la biblioteca.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link href="/guia/" className="btn btn-brass">
              Leer la guia
            </Link>
            <Link href="/glosario/" className="btn btn-ghost">
              Abrir el glosario
            </Link>
          </div>
          <p className="mt-8 font-mono text-[11px] text-muted">
            {site.city}, {site.country} · {site.phoneDisplay}
          </p>
        </div>
      </section>
    </>
  );
}
