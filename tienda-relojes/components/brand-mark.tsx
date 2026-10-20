/**
 * Marca: una esfera con marcas de minuto atravesada por la espada.
 * El reloj y el tiempo que corta.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.2" opacity="0.9" />
      <circle cx="24" cy="24" r="15.5" stroke="currentColor" strokeWidth="0.7" opacity="0.45" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 - 90) * (Math.PI / 180);
        return (
          <line
            key={i}
            x1={24 + Math.cos(a) * 17.2}
            y1={24 + Math.sin(a) * 17.2}
            x2={24 + Math.cos(a) * 20}
            y2={24 + Math.sin(a) * 20}
            stroke="currentColor"
            strokeWidth={i % 3 === 0 ? 1.5 : 0.8}
            opacity={i % 3 === 0 ? 0.95 : 0.5}
          />
        );
      })}
      {/* Espada de Kala Bhairava */}
      <path d="M24 8.5 L26.6 15.5 L24 39.5 L21.4 15.5 Z" fill="currentColor" />
      <path d="M16.5 18 H31.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
