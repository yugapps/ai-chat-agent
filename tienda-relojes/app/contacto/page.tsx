import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { site } from "@/lib/site";
import { waGeneralLink } from "@/lib/whatsapp";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Consultas sobre una referencia, correcciones al indice o dudas de relojería. Escríbenos por WhatsApp o por el formulario.",
};

export default function ContactoPage() {
  return (
    <>
      <PageHero
        eyebrow="Contacto"
        title="Consultas, correcciones y dudas."
        lede="Si una referencia esta mal documentada, si falta alguna o si quieres saber como se lee una complicación concreta, escribeme. La biblioteca mejora con las preguntas."
        breadcrumb={[{ href: "/contacto/", label: "Contacto" }]}
      />

      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="panel p-8 lg:p-12">
            <p className="eyebrow">Formulario</p>
            <h2 className="mt-4 font-display text-3xl text-bone">Cuéntame</h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
              Este formulario se procesa con un servicio de correo externo y llega
              directo a la biblioteca. Si prefieres no dejar datos, escríbenos por
              WhatsApp y te respondo igual de rápido.
            </p>

            <ContactForm />
          </div>

          <div className="grid content-start gap-px overflow-hidden border border-brass/12 bg-brass/12">
            {[
              ["WhatsApp", site.phoneDisplay, "El canal más rápido para consultas cortas."],
              ["Correo", site.email, "Correcciones al indice y temas largos."],
              ["Base", site.address, "Archivo personal, sin tienda fisica."],
              ["Horario", "Lunes a sabado, 9:00 – 6:00", "Fuera de ese horario se responde por WhatsApp."],
            ].map(([k, v, d]) => (
              <div key={k} className="bg-ink p-7">
                <p className="eyebrow text-[10px]">{k}</p>
                <p className="mt-3 font-display text-xl text-bone">{v}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted">{d}</p>
              </div>
            ))}
            <div className="bg-ink p-7">
              <a
                href={waGeneralLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-brass w-full"
              >
                Abrir WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
