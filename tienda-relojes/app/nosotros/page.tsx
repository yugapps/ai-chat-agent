import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { getHouses, getLines, getReferences } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Sobre la biblioteca",
  description:
    "Como se hizo este archivo de relojería, que criterio sigue y por que no es una tienda.",
};

export default function NosotrosPage() {
  const references = getReferences();
  const houses = getHouses().filter(
    (h) => h.slug !== "all-products" && h.slug !== "general",
  );
  const lines = getLines().filter((l) => l.slug !== "general");

  return (
    <>
      <PageHero
        eyebrow="Sobre el proyecto"
        title="Un archivo para mirar relojes con calma."
        lede="Kala Bhairava nació de una frustracion: para entender un reloj hay que compararlo con otros veinte, y para eso hace falta un indice ordenado, no un catalogo de ventas."
        breadcrumb={[{ href: "/nosotros/", label: "Sobre la biblioteca" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="grid gap-14 lg:grid-cols-[1fr_1fr]">
          <div className="prose-kb">
            <h2>Por que existe</h2>
            <p>
              La relojería se transmite de forma oral: alguien te enseña un reloj
              en la muñeca y te explica por qué ese bisel tiene un triángulo. Ese
              "alguien" no siempre está disponible, y las fotos de catálogo no
              explican nada: son el producto, no el conocimiento.
            </p>
            <p>
              Esta biblioteca intenta ser ese "alguien" por escrito. Ordena las
              referencias por casa y por línea de modelo, extrae la ficha técnica
              y añade la parte que no está en ningún catálogo: qué mira alguien
              que sabe, y por qué esa línea existe.
            </p>

            <h2>Que hay dentro</h2>
            <ul>
              <li>
                {references.length.toLocaleString("es-CO")} referencias con ficha
                técnica y galería de imágenes.
              </li>
              <li>{houses.length} casas con su historia y su lenguaje de diseño.</li>
              <li>
                {lines.length} líneas de modelo, con su origen y qué mirar en cada
                una.
              </li>
              <li>
                Una guía de relojería y un glosario de los términos que aparecen
                en las fichas.
              </li>
            </ul>

            <h2>Como se construye</h2>
            <p>
              El índice se sincroniza con el catálogo del proveedor mediante un
              script que descarga las referencias y las normaliza. Cada cambio
              del proveedor se incorpora con un comando, y una revisión
              automática comprueba que no entren precios ni referencias que no
              deberían estar.
            </p>
            <p>
              Los textos son originales, escritos para este archivo. No hay
              contenido copiado de los catálogos de las marcas.
            </p>

            <h2>Lo que este sitio no es</h2>
            <ul>
              <li>No es una tienda y no vende nada.</li>
              <li>No muestra precios ni permite comprar.</li>
              <li>No esta autorizado por ninguna de las marcas citadas.</li>
              <li>No es una forma de adquirir relojes originales ni copias.</li>
            </ul>
          </div>

          <div className="grid content-start gap-px self-start overflow-hidden border border-brass/12 bg-brass/12">
            {[
              [
                "Como se organiza",
                "Por casa y por línea de modelo, no por precio ni por novedad. Es el orden en el que se aprende: primero quien hace el reloj, despues para quien lo hace.",
              ],
              [
                "Que no incluye",
                "No hay recomendaciones comerciales, no hay marcas destacadas por conveniencia y no hay nada que comprar. Si una referencia esta, esta porque documenta un diseño.",
              ],
              [
                "Como se citan",
                "Se puede citar y enlazar con atribución. Copiar el contenido en bloque, no. Si quieres tus propias fichas de estudio, escribeme.",
              ],
              [
                "Correcciones",
                "El proveedor actualiza su catálogo sin avisar. Cuando algo cambia, el índice se regenera y las fichas se revisan a mano.",
              ],
            ].map(([t, d]) => (
              <div key={t} className="bg-ink p-7">
                <h3 className="font-display text-xl text-bone">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="panel mt-16 flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center lg:p-12">
          <div className="max-w-xl">
            <p className="eyebrow">Siguiente</p>
            <h2 className="mt-3 font-display text-3xl text-bone">
              Entra al indice y baja por niveles.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Casa, linea, referencia. Ese es el recorrido.
            </p>
          </div>
          <Link href="/catalogo/" className="btn btn-brass">
            Abrir el indice
          </Link>
        </div>
      </section>
    </>
  );
}
