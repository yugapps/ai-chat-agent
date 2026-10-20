import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Glosario de relojería",
  description:
    "Los terminos de relojería explicados: coronas, biseles, escapement, jewels, lume, tachymeter, COSC, Oyster, complicación y mas.",
};

const GRUPOS: { t: string; terms: [string, string][] }[] = [
  {
    t: "La caja y el exterior",
    terms: [
      ["Bisel", "El aro que gira sobre la caja. En buceo lleva la escala de minutos; en GMT, las 24 horas."],
      ["Corona", "El boton que se desenrosca para dar cuerda y poner la hora. En un Oyster va roscada."],
      ["Tapa de fondo", "La pieza trasera. En los automaticos deja ver el rotor."],
      ["Lug width", "La distancia entre las asas, que define que correa le sirve."],
      ["Asas", "Las dos prolongaciones que sujetan la correa. En el Nautilus se funden con la caja."],
      ["PVD", "Un baño de color aplicado sobre el acero: negro, oro o rosa. Es una capa, no el metal."],
    ],
  },
  {
    t: "La esfera",
    terms: [
      ["Indices", "Los marcadores de hora. Aplicados significa que van fijados encima de la esfera."],
      ["Lume", "El material fosforescente de los indices y las agujas. BGW9 y C3 son los mas comunes."],
      ["Sunburst", "El acabado radial de una esfera, con reflejos que se mueven con la luz."],
      ["Guilloche", "Un grabado mecanico de patrones geometricos, sobre todo en las esferas de Patek."],
      ["Sandwich", "Esfera de dos piezas: la inferior tiene los hoyos y la superior los indices. Era de Panerai."],
      ["Cyclops", "La lupa sobre la fecha. Es una marca registrada de Rolex."],
      ["Chiffres", "Numeros en arabigos de joyeria: en Cartier y Vacheron son las cifras romanas o arabes con perfil."],
    ],
  },
  {
    t: "El movimiento",
    terms: [
      ["Movimiento", "El mecanismo que mueve las agujas. Calibre es la referencia del movimiento dentro de una casa."],
      ["Escapement", "El organo que regula el flujo de energia. En un Co-Axial hay tres ruedas de escape en serie."],
      ["Jewels", "Los rubis sinteticos que reducen el desgaste. Un automatico tiene entre 21 y 35."],
      ["Frecuencia", "Las vibraciones por hora del organo de regulacion: 28.800 vph en un automatico moderno."],
      ["Reserva de marcha", "Las horas que el reloj funciona sin darle cuerda. Entre 38 y 72 en un automatico actual."],
      ["Rotor", "El medio rotor giratorio que carga el resorte con el movimiento de la muñeca."],
      ["Codorniz", "El segundero que avanza a saltos, en vez de continuo. Es de Patek y de Omega."],
      ["Cronometro", "Un reloj cuya precision esta certificada por una institucion independiente, el COSC, con una desviacion maxima de menos 4 o menos 2 segundos al dia."],
    ],
  },
  {
    t: "Complicaciones",
    terms: [
      ["Complication", "Cualquier funcion mas alla de mostrar la hora."],
      ["GMT", "Un segundero de 24 horas para leer un segundo huso."],
      ["Tachymeter", "La escala del bisel de un cronografo: mide la velocidad a partir del tiempo de un kilometro."],
      ["Calendario perpetuo", "Un calendario que sabe cuantos dias tiene cada mes, con correccion con un boton."],
      ["Tourbillon", "Una jaula giratoria que promedia los errores de posicion del escape."],
      ["Minuto repetidor", "Un mecanismo que golpea las horas y los minutos con una camana."],
      ["Flyback", "Un cronografo cuyo segundero central salta a cero al pulsar el boton de reset."],
    ],
  },
  {
    t: "Marcas y sellos",
    terms: [
      ["Oyster", "El sistema de caja hermetica de Rolex, con corona y fondo roscados. Es de 1926."],
      ["Hermeticidad", "El grado de resistencia al agua. Segun la ISO 6425, un buceo debe aguantar 300 metros de inmersion real."],
      ["Superlative Chronometer", "La certificacion de Rolex: de menos 2 a mas 2 segundos al dia."],
      ["Master Chronometer", "La certificacion de Omega: ocho dias de prueba y una desviacion de 0 a mas 5 segundos."],
      ["Aviador", "Un reloj de aviacion: esfera de lectura rapida con minutos y horas diferenciados."],
    ],
  },
];

export default function GlosarioPage() {
  return (
    <>
      <PageHero
        eyebrow="Glosario"
        title="Las palabras que aparecen en las fichas."
        lede="Cuando leas una ficha tecnica, cada palabra de esta lista cambia lo que esperas del reloj. De nada sirve saber que un caliber tiene 24 jewels si no sabes que hace un jewel."
        breadcrumb={[{ href: "/glosario/", label: "Glosario" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="grid gap-14 lg:grid-cols-[1fr_300px]">
          <div className="grid gap-12">
            {GRUPOS.map((g) => (
              <div key={g.t}>
                <h2 className="font-display text-2xl text-bone">{g.t}</h2>
                <dl className="mt-6 divide-y divide-brass/10 border-y border-brass/10">
                  {g.terms.map(([term, def]) => (
                    <div key={term} className="grid gap-2 py-5 sm:grid-cols-[220px_1fr] sm:gap-8">
                      <dt className="font-mono text-sm text-brass">{term}</dt>
                      <dd className="text-sm leading-relaxed text-muted">{def}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <aside className="panel h-fit p-7 lg:sticky lg:top-[135px]">
            <p className="eyebrow">Siguiente</p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Con el vocabulario listo, la guia explica que mirar en un reloj y
              como distinguir una copia de un original.
            </p>
            <Link href="/guia/" className="btn btn-brass mt-6 w-full">
              Abrir la guia
            </Link>
            <Link href="/catalogo/" className="btn btn-ghost mt-3 w-full">
              Volver al indice
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
