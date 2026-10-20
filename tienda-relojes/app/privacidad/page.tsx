import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { company, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Politica de privacidad",
  description:
    "Tratamiento de datos personales conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013 en Colombia.",
};

export default function PrivacidadPage() {
  return (
    <>
      <PageHero
        eyebrow="Habeas data"
        title="Politica de privacidad y tratamiento de datos"
        lede="Cumplimos la Ley 1581 de 2012 y el Decreto 1377 de 2013. Esta politica explica que datos recogemos, para que los usamos y como puedes conocer, corregir o eliminar los tuyos."
        breadcrumb={[{ href: "/privacidad/", label: "Privacidad" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="prose-kb max-w-3xl">
          <h2>1. Responsable del tratamiento</h2>
          <p>
            {company.razonSocial}, {company.domicilio}, es responsable del
            tratamiento de los datos personales que recogemos en este sitio web y
            a traves de nuestros canales de consulta.
          </p>

          <h2>2. Que datos recogemos</h2>
          <ul>
            <li>
              <strong className="text-bone">Datos de contacto:</strong> nombre,
              correo o numero de telefono, que das voluntariamente para resolver
              una consulta sobre una referencia.
            </li>
            <li>
              <strong className="text-bone">Datos de navegacion:</strong> tipo de
              dispositivo, navegador y paginas visitadas, registrados por
              herramientas de analítica.
            </li>
          </ul>
          <p>
            No solicitamos datos sensibles, no tratamos datos de menores de edad
            y no hay ninguna pasarela de pago, porque el sitio no vende nada.
          </p>

          <h2>3. Para que los usamos</h2>
          <ul>
            <li>
              <strong className="text-bone">Responder consultas:</strong> con tu
              consentimiento, para escribirte por correo o WhatsApp.
            </li>
            <li>
              <strong className="text-bone">Mejorar el indice:</strong> con tu
              consentimiento, para corregir fichas y agregar referencias que
              falten.
            </li>
            <li>
              <strong className="text-bone">Cumplir obligaciones legales:</strong>{" "}
              conservacion de los soportes por los plazos exigidos.
            </li>
          </ul>

          <h2>4. Cesion a terceros</h2>
          <p>
            Solo compartimos tus datos con los proveedores que hacen posible la
            operacion y unicamente lo necesario: el servicio de correo que
            procesa el formulario de contacto y las herramientas de analítica
            web. Ninguno de ellos vende tus datos ni los usa para sus propios
            fines.
          </p>

          <h2>5. Tus derechos como titular</h2>
          <p>
            Puedes solicitar en cualquier momento y de forma gratuita la
            <strong className="text-bone"> informacion sobre tus datos</strong>, su{" "}
            <strong className="text-bone">rectificacion</strong>,{" "}
            <strong className="text-bone">supresion</strong>,{" "}
            <strong className="text-bone">limitacion del uso</strong> o{" "}
            <strong className="text-bone">oposicion</strong> al tratamiento.
            Tambien puedes revocar tu consentimiento en cualquier momento.
          </p>
          <p>
            Escribenos a{" "}
            <a href={`mailto:${company.email}`} className="text-brass underline">
              {company.email}
            </a>{" "}
            o por WhatsApp al {company.telefono}. Respondemos dentro de los plazos
            que fija la ley: diez dias habiles para las peticiones de acceso y
            entre cinco y diez para las demas.
          </p>

          <h2>6. Conservacion</h2>
          <p>
            Los datos de contacto se conservan mientras dure la relacion de
            consulta y hasta dos anos despues de la ultima comunicacion. Los
            datos tecnicos de navegacion se conservan segun los plazos del
            proveedor de analítica.
          </p>

          <h2>7. Seguridad</h2>
          <p>
            Aplicamos medidas tecnicas y administrativas razonables para proteger
            tus datos contra acceso no autorizado, perdida o alteracion. El
            acceso a los correos de la biblioteca esta restringido a la persona
            que administra el sitio.
          </p>

          <h2>8. Cambios en esta politica</h2>
          <p>
            Cualquier modificacion se publica en esta misma pagina con la fecha
            de actualizacion. Si el cambio afecta de manera sustancial tus
            derechos, te avisamos por el mismo medio de contacto.
          </p>

          <p className="mt-10 border-t border-brass/12 pt-6 font-mono text-xs text-muted">
            Ultima actualizacion: enero de 2026 · {site.name}
          </p>
        </div>
      </section>
    </>
  );
}
