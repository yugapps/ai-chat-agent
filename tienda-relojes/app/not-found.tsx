import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[1400px] flex-col items-center justify-center px-5 py-24 text-center lg:px-8">
      <BrandMark className="h-14 w-14 text-brass" />
      <p className="eyebrow mt-8">Error 404</p>
      <h1 className="mt-5 font-display text-[clamp(2.4rem,1.6rem+3vw,4rem)] leading-tight text-bone">
        Esa referencia no está en el índice.
      </h1>
      <p className="lede mt-5 text-center">
        La página que buscas no existe o cambió de dirección. Vuelve al catálogo o
        escríbenos y te cotizamos lo que necesites.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
        <Link href="/catalogo/" className="btn btn-brass">
          Ver el indice
        </Link>
        <Link href="/" className="btn btn-ghost">
          Ir al inicio
        </Link>
      </div>
    </section>
  );
}
