"use client";

import { useState } from "react";
import type { Reference } from "@/lib/catalog";

/**
 * Ficha de referencia con galeria.
 *
 * Cada foto de la galeria es una variante de color de la misma referencia, tal
 * como las publica el proveedor. Se recorren con los controles o con las
 * miniaturas.
 */
export function ReferenceDetail({ reference }: { reference: Reference }) {
  const [foto, setFoto] = useState(0);
  const fotos = reference.images.length ? reference.images : [];
  const actual = fotos[foto];

  return (
    <div>
      <div className="panel relative aspect-square overflow-hidden bg-ink-2">
        {actual ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={actual}
            alt={`${reference.name} — ${reference.house} ${reference.line}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-6xl text-brass-soft/30">
            {reference.house.slice(0, 2).toUpperCase()}
          </div>
        )}
        <span className="absolute left-4 top-4 bg-ink/85 px-3 py-1.5 font-mono text-[11px] tracking-widest text-brass backdrop-blur">
          {reference.ref}
        </span>
        {fotos.length > 1 && (
          <span className="absolute right-4 top-4 bg-ink/85 px-3 py-1.5 font-mono text-[11px] text-bone-dim backdrop-blur">
            {foto + 1} / {fotos.length}
          </span>
        )}
      </div>

      {fotos.length > 1 && (
        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
          {fotos.map((f, i) => (
            <button
              key={f + i}
              type="button"
              onClick={() => setFoto(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-pressed={i === foto}
              className={`h-20 w-20 shrink-0 overflow-hidden border transition-all duration-200 ${
                i === foto
                  ? "border-brass opacity-100"
                  : "border-brass/15 opacity-60 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
