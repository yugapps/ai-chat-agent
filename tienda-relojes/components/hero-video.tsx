"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Video del hero.
 *
 * El video es un bucle mudo de 9,7 segundos. Tres cosas importan:
 *
 *  - Se reproduce sin sonido (autoplay lo exige) y con playsinline, para que
 *    en iOS no se abra a pantalla completa.
 *  - Tiene boton de pausa. Un bucle que dura mas de 5 segundos necesita una
 *    forma de pararlo (WCAG 2.2.2), y ademas hay gente que simplemente no
 *    quiere que se mueva nada.
 *  - Si la persona pide menos movimiento, no se reproduce solo: se queda el
 *    fotograma del poster.
 */
export function HeroVideo({
  src,
  webm,
  poster,
  className = "",
  label,
}: {
  src: string;
  webm?: string;
  poster: string;
  className?: string;
  label: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [pausado, setPausado] = useState(false);
  const [movimientoReducido, setMovimientoReducido] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const aplicar = () => {
      setMovimientoReducido(mq.matches);
      const v = ref.current;
      if (!v) return;
      if (mq.matches) {
        v.pause();
      } else {
        v.play().catch(() => {
          // Algunos navegadores bloquean el autoplay: se queda en el poster.
        });
      }
    };
    aplicar();
    mq.addEventListener("change", aplicar);
    return () => mq.removeEventListener("change", aplicar);
  }, []);

  const alternar = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPausado(false);
    } else {
      v.pause();
      setPausado(true);
    }
  };

  return (
    <div className={`relative overflow-hidden bg-ink-2 ${className}`}>
      <video
        ref={ref}
        className="h-full w-full object-cover"
        poster={poster}
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        aria-label={label}
      >
        {webm && <source src={webm} type="video/webm" />}
        <source src={src} type="video/mp4" />
      </video>

      {/* Viñeta para que el texto de al lado no compita con la imagen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/20"
      />

      <button
        type="button"
        onClick={alternar}
        aria-label={pausado ? "Reproducir el video" : "Pausar el video"}
        className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center border border-bone/25 bg-ink/70 text-bone backdrop-blur transition-colors hover:border-brass hover:text-brass"
      >
        {pausado ? (
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
            <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
          </svg>
        )}
      </button>

      {movimientoReducido && (
        <p className="absolute bottom-3 left-3 bg-ink/80 px-2 py-1 font-mono text-[10px] text-muted backdrop-blur">
          video en pausa
        </p>
      )}
    </div>
  );
}
