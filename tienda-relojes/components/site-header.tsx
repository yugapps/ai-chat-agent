"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import { waGeneralLink } from "@/lib/whatsapp";
import { BrandMark } from "./brand-mark";

const NAV = [
  { href: "/catalogo/", label: "Catalogo" },
  { href: "/casas/", label: "Casas" },
  { href: "/disenos/", label: "Disenos" },
  { href: "/lineas/", label: "Lineas" },
  { href: "/guia/", label: "Guia" },
  { href: "/glosario/", label: "Glosario" },
  { href: "/contacto/", label: "Contacto" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50">
      <div className="relative z-50 border-b border-brass/10 bg-ink-2/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-2 text-[11px] text-muted lg:px-8">
          <p className="truncate">
            Archivo de diseno de relojería · <span className="text-brass-soft">sin precios, sin tienda</span>
          </p>
          <a
            href={waGeneralLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden shrink-0 font-mono tracking-wide text-brass transition-colors hover:text-bone sm:block"
          >
            {site.phoneDisplay}
          </a>
        </div>
      </div>

      <div className="relative z-50 border-b border-brass/12 bg-ink/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-5 py-3 lg:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <BrandMark className="h-9 w-9 shrink-0 text-brass transition-transform duration-500 group-hover:rotate-[24deg]" />
            <span className="flex flex-col leading-none">
              <span className="font-display text-[1.35rem] tracking-[0.02em] text-bone">
                Kala Bhairava
              </span>
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.34em] text-brass-soft">
                Biblioteca de relojería
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href.replace(/\/$/, ""));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative inline-block py-1 text-[13px] font-medium tracking-wide transition-colors ${
                    active ? "text-brass" : "text-bone-dim hover:text-brass"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute -bottom-1.5 left-0 h-px bg-brass transition-all duration-300 ${
                      active ? "w-full" : "w-0"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={waGeneralLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-brass hidden px-5 py-3 text-[11px] sm:inline-flex"
            >
              Consultar una duda
            </a>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              className="flex h-11 w-11 items-center justify-center border border-brass/25 text-bone lg:hidden"
            >
              <span className="relative block h-3 w-5">
                <span
                  className={`absolute left-0 block h-px w-5 bg-current transition-all duration-300 ${
                    open ? "top-1.5 rotate-45" : "top-0"
                  }`}
                />
                <span
                  className={`absolute left-0 top-1.5 block h-px w-5 bg-current transition-opacity duration-200 ${
                    open ? "opacity-0" : "opacity-100"
                  }`}
                />
                <span
                  className={`absolute left-0 block h-px w-5 bg-current transition-all duration-300 ${
                    open ? "top-1.5 -rotate-45" : "top-3"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </div>

      <div
        className={`fixed inset-0 z-40 overflow-y-auto bg-ink/98 pt-[calc(var(--header-h)+1rem)] backdrop-blur-xl transition-all duration-400 lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <nav className="flex flex-col px-5 pt-6">
          {NAV.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className="border-b border-brass/10 py-5 font-display text-3xl text-bone transition-colors hover:text-brass"
              style={{ transitionDelay: `${i * 40}ms` }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-5 py-8">
          <a
            href={waGeneralLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-brass w-full"
          >
            Consultar una duda
          </a>
          <p className="mt-5 text-center font-mono text-xs text-muted">{site.phoneDisplay}</p>
        </div>
      </div>
    </header>
  );
}
