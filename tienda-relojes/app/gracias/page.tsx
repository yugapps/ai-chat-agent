import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { site } from "@/lib/site";
import { waGeneralLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Mensaje enviado",
  description: "Tu mensaje a la biblioteca de Kala Bhairava fue recibido.",
};

export default function GraciasPage() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[1400px] flex-col items-center justify-center px-5 py-24 text-center lg:px-8">
      <BrandMark className="h-12 w-12 text-brass" />
      <p className="eyebrow mt-8">Mensaje recibido</p>
      <h1 className="mt-5 max-w-2xl font-display text-[clamp(2.2rem,1.5rem+2.6vw,3.6rem)] leading-tight text-bone">
        Gracias, ya lo tengo.
      </h1>
      <p className="lede mt-5 text-center">
        Respondo al correo o al teléfono que me diste. Si es una corrección de
        una ficha, la incorporo al índice en el siguiente build.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <Link href="/catalogo/" className="btn btn-brass">
          Volver al indice
        </Link>
        <a
          href={waGeneralLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost"
        >
          Escribir por WhatsApp
        </a>
      </div>
      <p className="mt-10 font-mono text-[11px] text-muted">
        {site.name} · {site.phoneDisplay}
      </p>
    </section>
  );
}
