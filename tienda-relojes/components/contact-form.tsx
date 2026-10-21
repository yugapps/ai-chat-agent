"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { site } from "@/lib/site";

/**
 * Formulario de contacto.
 *
 * Envia a Formspree. Si hay JavaScript, se manda por fetch con la cabecera
 * `Accept: application/json` y la respuesta se muestra en la pagina, sin
 * navegar. Si no lo hay, el formulario hace un POST normal y Formspree
 * redirige a la pagina de gracias.
 *
 * El campo `_gotcha` es la trampa para bots de Formspree: si se rellena, la
 * entrega se descarta en silencio.
 */

const ENDPOINT = "https://formspree.io/f/xvkzewly";

const campo =
  "border border-brass/20 bg-ink-2 px-4 py-3 text-sm text-bone outline-none transition-colors placeholder:text-muted/50 focus:border-brass/60";

type Estado = "idle" | "enviando" | "ok" | "error";

export function ContactForm() {
  const [estado, setEstado] = useState<Estado>("idle");
  const [error, setError] = useState("");
  const pathname = usePathname();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);

    setEstado("enviando");
    setError("");

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        body: datos,
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        const detalle = await res.json().catch(() => null);
        throw new Error(
          detalle?.errors?.[0]?.message ??
            `El servidor respondio ${res.status}.`,
        );
      }

      form.reset();
      setEstado("ok");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos enviar el mensaje. Escribenos por WhatsApp.",
      );
      setEstado("error");
    }
  }

  return (
    <form
      className="mt-8 grid gap-5"
      action={ENDPOINT}
      method="POST"
      onSubmit={onSubmit}
    >
      <input type="hidden" name="_subject" value="Consulta desde la biblioteca" />
      <input
        type="hidden"
        name="_next"
        value={`${site.url}/gracias/`}
      />
      <input type="hidden" name="pagina" value={pathname} />
      {/* Trampa para bots: si se rellena, Formspree descarta el envio. */}
      <input
        type="text"
        name="_gotcha"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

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
            className={campo}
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
            placeholder="+1 347 678 0942"
            className={campo}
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
          className={campo}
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
          className={`${campo} resize-y`}
        />
      </label>

      {estado === "ok" && (
        <p
          role="status"
          className="border border-brass/40 bg-brass/5 px-5 py-4 text-sm text-brass"
        >
          Mensaje enviado. Te respondo por el medio que indicaste, normalmente
          en menos de un día hábil.
        </p>
      )}

      {estado === "error" && (
        <p
          role="alert"
          className="border border-vermilion/50 bg-vermilion/10 px-5 py-4 text-sm text-vermilion-soft"
        >
          {error} También puedes escribirnos por WhatsApp al{" "}
          {site.phoneDisplay}.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" className="btn btn-brass" disabled={estado === "enviando"}>
          {estado === "enviando" ? "Enviando…" : "Enviar mensaje"}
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
  );
}
