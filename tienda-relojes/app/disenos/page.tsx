import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { WatchFace } from "@/components/watch-face";
import { WatchFaceGmt } from "@/components/watch-face-gmt";

export const metadata: Metadata = {
  title: "Disenos de la casa",
  description:
    "Los dibujos de Kala Bhairava: dos esferas dibujadas a mano para explicar, con la misma geometria, como se construye un buceo y un GMT.",
};

const VENTA_COLOR = {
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

const DISENOS = [
  {
    slug: "/linea/rolex-gmt-master/",
    nombre: "El segundo huso",
    familia: "Meridian",
    tipo: "GMT · 40 mm",
    resumen:
      "Un bisel de 24 horas a dos tonos y una cuarta aguja con punta triangular. Es el gesto que convierte un reloj de dos agujas en uno de dos tiempos.",
    mirar: [
      "El bisel se lee de noche en el color claro y de dia en el oscuro: azul de 6 a 18, negro de 18 a 6.",
      "La cuarta aguja gira 24 horas en una vuelta y lleva punta triangular para no confundirse con el segundero.",
      "El disco interno suma la hora de un segundo huso mientras la esfera sigue marcando la local.",
    ],
    enlace: "Los GMT Master del indice",
  },
  {
    slug: "/linea/rolex-submariner/",
    nombre: "El buceo",
    familia: "Vanta",
    tipo: "Diver · 42 mm",
    resumen:
      "Caja de acero macizo, corona roscada,indices aplicados con lume y ventana de fecha. El reloj de buceo es un instrumento antes de ser una estetica.",
    mirar: [
      "La corona roscada y la tapa de fondo roscada: ahi esta la hermeticidad, no en la marca.",
      "Los indices con lume BGW9, mas anchos y con borde redondeado para no raspar la correa.",
      "La ventana de fecha a las 3, sin lente, porque un lente estorba con los guantes.",
    ],
    enlace: "Los Submariner del indice",
  },
];

export default function DisenosPage() {
  return (
    <>
      <PageHero
        eyebrow="Los dibujos de la casa"
        title="Dos esferas, dibujadas para explicar."
        lede="La biblioteca indexa relojes ajenos. Estos dos son los nuestros: dibujos de trabajo, hechos con la misma geometria que usamos para explicar como se construye un buceo y un GMT."
        breadcrumb={[{ href: "/disenos/", label: "Disenos" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8 lg:py-18">
        <div className="grid gap-16 lg:grid-cols-2 lg:gap-12">
          {DISENOS.map((d, i) => (
            <article key={d.nombre} className="grid gap-8 sm:grid-cols-[minmax(0,320px)_1fr] sm:gap-10">
              <div className="relative">
                <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_45%,rgba(212,175,106,0.13),transparent_65%)]" />
                {i === 0 ? (
                  <WatchFaceGmt
                    color={GMT_COLOR}
                    seed={1042}
                    className="w-full drop-shadow-[0_30px_60px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <WatchFace
                    color={VENTA_COLOR}
                    seed={1042}
                    className="w-full drop-shadow-[0_30px_60px_rgba(0,0,0,0.65)]"
                  />
                )}
              </div>

              <div>
                <p className="eyebrow text-[10px]">
                  {d.familia} · {d.tipo}
                </p>
                <h2 className="mt-3 font-display text-3xl leading-tight text-bone">
                  {d.nombre}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-muted">{d.resumen}</p>

                <h3 className="eyebrow mb-4 mt-8 text-[10px]">Que mirar</h3>
                <ul className="space-y-3">
                  {d.mirar.map((m) => (
                    <li key={m} className="flex gap-3 text-sm leading-relaxed text-bone-dim">
                      <span className="mt-2 h-px w-4 shrink-0 bg-brass" />
                      {m}
                    </li>
                  ))}
                </ul>

                <Link
                  href={d.slug}
                  className="mt-8 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brass transition-colors hover:text-bone"
                >
                  {d.enlace} →
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="panel mt-20 p-8 lg:p-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div>
              <p className="eyebrow">Para que sirvan</p>
              <h2 className="mt-4 font-display text-3xl leading-tight text-bone">
                Un dibujo enseña mejor que una foto.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                En una fotografia de producto el bisel esta ahi, pero no se ve
                que el 24 va de 6 a 18 ni que la cuarta aguja tiene punta
                triangular. Dibujado, cada pieza se puede señalar y nombrar. Por
                eso la guia usa estos dibujos y no las fotos del indice.
              </p>
              <Link href="/guia/" className="btn btn-brass mt-7">
                Abrir la guia
              </Link>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              Los dibujos son originales de Kala Bhairava y se pueden usar libremente
              con atribucion. Las fotografias del indice pertenecen al
              catalogo del proveedor y se reproducen con fines de estudio.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
