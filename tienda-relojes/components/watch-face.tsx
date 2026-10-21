import type { WatchColor } from "@/lib/catalog";

/**
 * Esfera dibujada en SVG.
 *
 * El catalogo de la casa no tiene fotografia de producto todavia: en vez de
 * poner un placeholder gris, cada reloj se renderiza como una esfera real con
 * su color, sus indices y sus agujas. Cuando el catalogo venga con fotos
 * (modo proveedor), las fotos tienen prioridad y esto se usa como respaldo.
 */

type Props = {
  color: WatchColor;
  seed?: number;
  className?: string;
  detail?: boolean;
  /** El segundero gira en tiempo real (relojes del hero). */
  animated?: boolean;
};

/** Angulos de las agujas derivados del id: cada modelo tiene "su" hora. */
function handAngles(seed: number) {
  const s = Math.abs(Math.floor(seed));
  const hour = (s % 12) * 30 + ((s >> 4) % 60) * 0.5;
  const minute = ((s >> 3) % 60) * 6;
  const second = ((s >> 7) % 60) * 6;
  return { hour, minute, second };
}

export function WatchFace({
  color,
  seed = 0,
  className = "",
  detail = true,
  animated = false,
}: Props) {
  const { hour, minute, second } = handAngles(seed || 1);
  const ticks = Array.from({ length: 60 }, (_, i) => i);
  const id = `wf-${Math.abs(Math.floor(seed))}-${color.dial.replace("#", "")}`;

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label={`Esfera del reloj, variante ${color.name}`}
    >
      <defs>
        <radialGradient id={`${id}-dial`} cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor={color.dial} stopOpacity="1" />
          <stop offset="70%" stopColor={color.dial} stopOpacity="1" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id={`${id}-case`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color.case} />
          <stop offset="28%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="48%" stopColor={color.case} />
          <stop offset="72%" stopColor="#000000" stopOpacity="0.45" />
          <stop offset="100%" stopColor={color.case} />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity="0.6" />
        </filter>
      </defs>

      {/* Correas insinuadas */}
      {detail && (
        <>
          <rect x="168" y="-14" width="64" height="70" rx="10" fill={color.strap} opacity="0.85" />
          <rect x="168" y="344" width="64" height="70" rx="10" fill={color.strap} opacity="0.85" />
        </>
      )}

      {/* Corona */}
      {detail && <rect x="392" y="188" width="16" height="24" rx="4" fill={color.case} opacity="0.9" />}

      <g filter={`url(#${id}-shadow)`}>
        {/* Caja */}
        <circle cx="200" cy="200" r="150" fill={`url(#${id}-case)`} />
        <circle cx="200" cy="200" r="150" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="2" />
        {/* Bisel */}
        <circle cx="200" cy="200" r="141" fill="#0a0908" opacity="0.35" />
        {/* Esfera */}
        <circle cx="200" cy="200" r="130" fill={`url(#${id}-dial)`} />

        {/* Marcas de minuto */}
        <g opacity="0.9">
          {ticks.map((i) => {
            const major = i % 5 === 0;
            const a = (i * 6 - 90) * (Math.PI / 180);
            const r1 = major ? 118 : 123;
            const r2 = 127;
            return (
              <line
                key={i}
                x1={200 + Math.cos(a) * r1}
                y1={200 + Math.sin(a) * r1}
                x2={200 + Math.cos(a) * r2}
                y2={200 + Math.sin(a) * r2}
                stroke={color.hands}
                strokeOpacity={major ? 0.95 : 0.45}
                strokeWidth={major ? 3.4 : 1.2}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Indices aplicados */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => {
          const a = (h * 30 - 90) * (Math.PI / 180);
          const r = 100;
          const w = h % 3 === 0 ? 9 : 6;
          const hgt = h % 3 === 0 ? 24 : 17;
          return (
            <rect
              key={h}
              x={200 + Math.cos(a) * r - w / 2}
              y={200 + Math.sin(a) * r - hgt / 2}
              width={w}
              height={hgt}
              rx="1.5"
              fill={color.hands}
              opacity={h % 3 === 0 ? 0.98 : 0.82}
              transform={`rotate(${h * 30} ${200 + Math.cos(a) * r} ${200 + Math.sin(a) * r})`}
            />
          );
        })}

        {/* Marca partida en dos lineas: "KALA" encima y "BHAIRAVA" debajo.
            Cada linea lleva su propio tamano y su propio tracking para que
            ambas midan lo mismo y el conjunto se lea como un logotipo. */}
        <g
          fill={color.hands}
          textAnchor="middle"
          fontFamily="var(--font-display), serif"
        >
          <text x="200" y="135" fontSize="21" letterSpacing="5.6" opacity="0.96">
            KALA
          </text>
          <text
            x="200"
            y="153"
            fontSize="11.5"
            letterSpacing="2.5"
            opacity="0.7"
            fontFamily="var(--font-body), sans-serif"
          >
            BHAIRAVA
          </text>
        </g>
        <text
          x="200"
          y="279"
          textAnchor="middle"
          fill={color.hands}
          opacity="0.45"
          fontSize="9.5"
          letterSpacing="2.2"
          fontFamily="var(--font-body), sans-serif"
        >
          AUTOMATIC
        </text>

        {/* Ventana de fecha */}
        <g>
          <rect x="288" y="190" width="26" height="20" rx="2" fill="#f3ede3" opacity="0.92" />
          <text
            x="301"
            y="205"
            textAnchor="middle"
            fill="#17120e"
            fontSize="14"
            fontFamily="var(--font-mono), monospace"
          >
            {String((Math.abs(Math.floor(seed)) % 28) + 1).padStart(2, "0")}
          </text>
        </g>

        {/* Agujas */}
        <g>
          <rect
            x="196"
            y="130"
            width="8"
            height="76"
            rx="4"
            fill={color.hands}
            transform={`rotate(${hour} 200 200)`}
          />
          <rect
            x="197.5"
            y="98"
            width="5"
            height="108"
            rx="2.5"
            fill={color.hands}
            transform={`rotate(${minute} 200 200)`}
          />
          <rect
            x="199"
            y="118"
            width="2"
            height="112"
            rx="1"
            fill="#c8442e"
            transform={`rotate(${second} 200 200)`}
            className={animated ? "kb-seconds" : undefined}
          />
          <circle cx="200" cy="200" r="7" fill={color.case} />
          <circle cx="200" cy="200" r="3" fill="#0e0b09" />
        </g>

        {/* Cristal */}
        <circle cx="200" cy="200" r="132" fill={`url(#${id}-glass)`} />
        <path
          d="M 96 128 A 128 128 0 0 1 214 74 A 96 96 0 0 0 106 160 Z"
          fill="#ffffff"
          opacity="0.07"
        />
      </g>
    </svg>
  );
}
