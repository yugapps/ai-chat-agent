import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { company } from "@/lib/site";

export const metadata: Metadata = {
  title: "Alcance y terminos",
  description:
    "Que es y que no es la biblioteca Kala Bhairava, que derechos tienen las marcas citadas y bajo que condiciones se usa el contenido.",
};

export default function TerminosPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Alcance y terminos de uso"
        lede="La biblioteca documenta diseño y especificaciones de relojería con fines de estudio y comparacion. No es una tienda, no vende y no esta autorizada por ninguna de las marcas citadas."
        breadcrumb={[{ href: "/terminos/", label: "Terminos" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="prose-kb max-w-3xl">
          <h2>1. Naturaleza del sitio</h2>
          <p>
            {company.razonSocial}, {company.domicilio}, edita este sitio como un
            archivo personal de diseño de relojería. Su contenido es
            documental: ficha tecnica, historia de la casa, historia de la linea
            y una lista de qué mirar en cada referencia.
          </p>
          <p>
            <strong className="text-bone">
              El sitio no vende, no cotiza precios, no tiene carrito ni pasarela de
              pago, y no es un canal de distribucion de ningun tipo.
            </strong>{" "}
            Ninguna compra puede completarse desde estas paginas.
          </p>

          <h2>2. Marcas citadas</h2>
          <p>
            Los nombres de casas y modelos que aparecen en la biblioteca
            pertenecen a sus titulares. El sitio los usa de forma informativa y
            editorial, para describir y comparar el diseño de relojería.{" "}
            <strong className="text-bone">
              No estamos autorizados por ninguna de esas marcas
            </strong>{" "}
            y no vendemos productos de ninguna de ellas. Cuando una ficha dice
            que un modelo pertenece a una casa, se refiere al diseño y a las
            especificaciones del modelo original, no a una pieza ofrecida aqui.
          </p>

          <h2>3. Origen de las imagenes</h2>
          <p>
            Las fotografias de producto provienen del catalogo publico de un
            proveedor de relojeria. Se reproducen en este archivo con fines
            de estudio, comparacion y referencia visual. Los relojes que
            las casas venden originales no se comercializan a traves de este
            sitio, y la inclusion de una imagen no implica ninguna oferta de
            venta de esa pieza ni de ningun otro modelo.
          </p>

          <h2>4. Precursor de la informacion</h2>
          <p>
            Las especificaciones provienen del catalogo del proveedor y de la
            documentacion publica de cada casa. Se han contrastado y corregido
            cuando ha sido posible, pero la biblioteca es un archivo de consulta
            y no sustituye la documentacion oficial de cada marca. Para cualquier
            decision de compra o de servicio, consulta la fuente original.
          </p>

          <h2>5. Propiedad intelectual</h2>
          <p>
            El nombre, el logotipo, el diseno de las esferas dibujadas, la
            estructura del indice y los textos editoriales pertenecen a{" "}
            {company.razonSocial}. Puedes citar y enlazar este sitio con
            atribucion. No esta permitida la copia masiva del contenido ni su
            republicacion.
          </p>

          <h2>6. Responsabilidad</h2>
          <p>
            La biblioteca se ofrece como esta. No respondemos por errores en las
            fichas, por la disponibilidad de las imagenes alojadas en el servidor
            del proveedor ni por decisiones que se tomen a partir de la
            informacion publicada. Un reloj autentico debe comprarse a un
            distribuidor autorizado, nunca por intermediarios sin garantia.
          </p>

          <h2>7. Ley aplicable</h2>
          <p>
            Estos terminos se rigen por la legislacion colombiana. Cualquier
            controversia se somete a los jueces de Bogota, D.C.
          </p>

          <p className="mt-10 border-t border-brass/12 pt-6 font-mono text-xs text-muted">
            Ultima actualizacion: enero de 2026
          </p>
        </div>
      </section>
    </>
  );
}
