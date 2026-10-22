"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Video del hero.
 *
 * El video tiene sonido, pero los navegadores bloquean el autoplay con audio:
 * Chrome y Safari solo lo permiten si el video esta mudo, si el visitante ya
 * interactuo con la pagina, o si el sitio tiene alto engagement. Por eso:
 *
 *  - Arranca mudo, que es la unica forma de que se reproduzca solo.
 *  - Hay un boton de sonido para quitar el mudo a voluntad.
 *  - La preferencia se guarda en localStorage: si la persona lo dejo con
 *    sonido, la siguiente pagina tambien entra con sonido.
 *  - Si pide menos movimiento, no se reproduce solo: se queda el poster.
 */
const PREF = "kb-hero-sonido";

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
  const [silenciado, setSilenciado] = useState(true);
  const [movimientoReducido, setMovimientoReducido] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const v = ref.current;
    if (!v) return;

    // Si el visitante ya habia dejado el sonido activado, se respeta.
    const guardada = window.localStorage.getItem(PREF) === "1";
    if (guardada) {
      v.muted = false;
      setSilenciado(false);
    }

    const reproducir = () => {
      if (mq.matches) {
        v.pause();
        return;
      }
      v.play().catch(() => {
        // El navegador bloquea el autoplay con sonido: se sigue mudo.
        if (!v.muted) {
          v.muted = true;
          setSilenciado(true);
        }
      });
    };

    reproducir();
    mq.addEventListener("change", reproducir);
    return () => mq.removeEventListener("change", reproducir);
  }, []);

  const alternarPausa = () => {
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

  const alternarSonido = () => {
    const v = ref.current;
    if (!v) return;
    const nuevo = !v.muted;
    v.muted = nuevo;
    setSilenciado(nuevo);
    window.localStorage.setItem(PREF, nuevo ? "0" : "1");
    // Si estaba en pausa y le quitan el mudo, se reanuda: el sonido solo sin
    // imagen no tiene sentido.
    if (!nuevo && v.paused) {
      v.play().catch(() => {});
      setPausado(false);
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

      <div className="absolute bottom-3 right-3 flex gap-2">
        <button
          type="button"
          onClick={alternarSonido}
          aria-label={silenciado ? "Activar el sonido del video" : "Silenciar el video"}
          aria-pressed={!silenciado}
          className="flex h-9 w-9 items-center justify-center border border-bone/25 bg-ink/70 text-bone backdrop-blur transition-colors hover:border-brass hover:text-brass"
        >
          {silenciado ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" fill="currentColor" stroke="none" />
              <path d="M16 9.5 20.5 14M20.5 9.5 16 14" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" fill="currentColor" stroke="none" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={alternarPausa}
          aria-label={pausado ? "Reproducir el video" : "Pausar el video"}
          className="flex h-9 w-9 items-center justify-center border border-bone/25 bg-ink/70 text-bone backdrop-blur transition-colors hover:border-brass hover:text-brass"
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
      </div>

      {movimientoReducido && (
        <p className="absolute bottom-3 left-3 bg-ink/80 px-2 py-1 font-mono text-[10px] text-muted backdrop-blur">
          video en pausa
        </p>
      )}
    </div>
  );
}
