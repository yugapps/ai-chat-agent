"use client";

import { useEffect, useState } from "react";
import { waGeneralLink } from "@/lib/whatsapp";

/**
 * Boton flotante de WhatsApp. Aparece cuando el usuario ya va un rato en la
 * pagina: la intencion es no interrumpir la lectura.
 */
export function WhatsAppFab() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`fixed bottom-5 right-5 z-40 transition-all duration-500 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <a
        href={waGeneralLink()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Consultar una duda por WhatsApp"
        className="group flex items-center gap-3 rounded-full bg-[#0c6b36] py-3 pl-3 pr-5 text-bone shadow-[0_18px_40px_-18px_rgba(12,107,54,0.9)] transition-transform duration-300 hover:scale-[1.03]"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-bone" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm5.8 14.06c-.24.68-1.4 1.3-1.94 1.34-.5.05-.98.24-3.3-.69-2.78-1.1-4.55-3.94-4.69-4.13-.14-.19-1.13-1.5-1.13-2.86 0-1.36.71-2.03.96-2.31.25-.28.55-.35.73-.35.18 0 .37 0 .53.01.17.01.4-.07.62.47.24.57.8 1.98.87 2.12.07.14.12.31.02.5-.09.19-.14.31-.28.48-.14.17-.29.38-.42.51-.14.14-.28.29-.12.57.16.28.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.6-.07.16-.19.69-.8.87-1.08.19-.28.37-.23.62-.14.25.09 1.62.76 1.9.9.28.14.46.21.53.32.07.12.07.67-.17 1.35Z" />
        </svg>
        <span className="text-[13px] font-semibold">Consultar</span>
      </a>
    </div>
  );
}
