import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { site } from "@/lib/site";
import { waGeneralLink } from "@/lib/whatsapp";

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

            <form
              className="mt-8 grid gap-5"
              action="https://formsubmit.co/hola@kalabhairava.co"
              method="POST"
            >
              <input type="hidden" name="_subject" value="Consulta desde la biblioteca" />
              <input type="hidden" name="_captcha" value="false" />

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                    Nombre
                  </span>
                  <input
                    type="text"
                    name="nombre"
                    required
                    placeholder="Tu nombre"
                    className="border border-brass/20 bg-ink-2 px-4 py-3 text-sm text-bone outline-none transition-colors placeholder:text-muted/50 focus:border-brass/60"
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                    Correo o telefono
                  </span>
                  <input
                    type="text"
                    name="contacto"
                    required
                    placeholder="+57 300 000 0000"
                    className="border border-brass/20 bg-ink-2 px-4 py-3 text-sm text-bone outline-none transition-colors placeholder:text-muted/50 focus:border-brass/60"
                  />
                </label>
              </div>

              <label className="grid gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                  Referencia o tema
                </span>
                <input
                  type="text"
                  name="tema"
                  placeholder="Rolex GMT Master · diferencia con el Seiko GMT"
                  className="border border-brass/20 bg-ink-2 px-4 py-3 text-sm text-bone outline-none transition-colors placeholder:text-muted/50 focus:border-brass/60"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brass">
                  Mensaje
                </span>
                <textarea
                  name="mensaje"
                  rows={5}
                  required
                  placeholder="Que querias saber, o que correccion hay que hacer."
                  className="resize-y border border-brass/20 bg-ink-2 px-4 py-3 text-sm text-bone outline-none transition-colors placeholder:text-muted/50 focus:border-brass/60"
                />
              </label>

              <div className="flex flex-wrap items-center gap-5">
                <button type="submit" className="btn btn-brass">
                  Enviar mensaje
                </button>
                <p className="text-[11px] leading-relaxed text-muted/90">
                  Al enviar aceptas nuestra{" "}
                  <a href="/privacidad/" className="text-brass underline underline-offset-2">
                    politica de privacidad
                  </a>
                  .
                </p>
              </div>
            </form>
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
