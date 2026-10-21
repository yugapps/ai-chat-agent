import Link from "next/link";
import { site } from "@/lib/site";
import { getHouses, getLines } from "@/lib/catalog";
import { waGeneralLink } from "@/lib/whatsapp";
import { BrandMark } from "./brand-mark";

export function SiteFooter() {
  const houses = getHouses().filter(
    (h) => h.slug !== "all-products" && h.slug !== "general",
  );
  const lines = getLines().filter((l) => l.slug !== "general").slice(0, 14);
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-24 border-t border-brass/12 bg-ink-2">
      <div className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8">
        <div className="panel flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center lg:p-12">
          <div className="max-w-xl">
            <p className="eyebrow">Falta alguna referencia</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-bone sm:text-4xl">
              Si no esta en el indice, mandamela y la agregamos.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              La biblioteca crece con lo que se consulta. Escribenos con el modelo,
              la referencia o una foto y la incorporamos.
            </p>
          </div>
          <a
            href={waGeneralLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-brass shrink-0"
          >
            {site.phoneDisplay}
          </a>
        </div>
      </div>

      <div className="hairline" />

      <div className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-3">
              <BrandMark className="h-8 w-8 text-brass" />
              <span className="font-display text-xl text-bone">Kala Bhairava</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              {site.description}
            </p>
            <p className="mt-5 font-mono text-xs text-brass-soft">{site.phoneDisplay}</p>
            <p className="font-mono text-xs text-muted">{site.email}</p>
          </div>

          <div>
            <h3 className="eyebrow mb-5">Casas</h3>
            <ul className="space-y-2.5 text-sm">
              {houses.slice(0, 8).map((h) => (
                <li key={h.slug}>
                  <Link
                    href={`/casa/${h.slug}/`}
                    prefetch={false}
                    className="text-muted transition-colors hover:text-brass"
                  >
                    {h.name}
                    <span className="ml-2 font-mono text-[11px] text-brass-soft/90">
                      {h.count}
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/casas/" className="text-brass hover:text-bone">
                  Las 40 casas →
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="eyebrow mb-5">Lineas</h3>
            <ul className="space-y-2.5 text-sm">
              {lines.map((l) => (
                <li key={l.slug}>
                  <Link
                    href={`/linea/${l.slug}/`}
                    prefetch={false}
                    className="text-muted transition-colors hover:text-brass"
                  >
                    {l.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/lineas/" className="text-brass hover:text-bone">
                  Todas las lineas →
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="eyebrow mb-5">La biblioteca</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                ["/disenos/", "Disenos de la casa"],
                ["/catalogo/", "Indice completo"],
                ["/guia/", "Guia de relojería"],
                ["/glosario/", "Glosario"],
                ["/contacto/", "Contacto"],
                ["/privacidad/", "Politica de privacidad"],
                ["/terminos/", "Alcance y terminos"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-muted transition-colors hover:text-brass">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-muted/90">
              {site.address}. Sitio de estudio: no vende, no cobra y no pide datos
              de pago.
            </p>
          </div>
        </div>
      </div>

      <div className="hairline" />

      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-5 py-7 text-[11px] text-muted sm:flex-row sm:items-start sm:justify-between lg:px-8">
        <p>
          © {year} {site.legalName}. Archivo de estudio.
        </p>
        <p className="max-w-xl font-mono tracking-wide">
          Documento de diseño de relojería con fines de comparacion y estudio. Las
          marcas citadas pertenecen a sus titulares; este sitio no esta autorizado
          por ninguna de ellas y no comercializa sus productos.
        </p>
      </div>
    </footer>
  );
}
