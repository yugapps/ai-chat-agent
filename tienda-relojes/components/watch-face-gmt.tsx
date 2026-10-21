import type { WatchColor } from "@/lib/catalog";

/**
 * Segundo diseño de esfera: GMT con bisel de 24 horas.
 *
 * Es un reloj de otra familia, no una variante del anterior. Cambian la
 * geometria (bisel con numeracion horaria en vez de indice de buceo), la
 * jerarquia de las agujas (una cuarta mano, la del segundo huso, con punta
 * triangular) y el tratamiento del dial.
 *
 * El bisel va a dos tonos, azul de noche arriba y negro abajo, con la
 * empunadura fina en laton que usa toda la casa.
 */

type Props = {
  color: WatchColor;
  seed?: number;
  className?: string;
  detail?: boolean;
  animated?: boolean;
};

/** Punto sobre un circulo, con el angulo medido desde las 12 en sentido horario. */
function polar(r: number, grados: number) {
  const rad = ((grados - 90) * Math.PI) / 180;
  return [200 + r * Math.cos(rad), 200 + r * Math.sin(rad)];
}

/** Arco sobre un circulo entre dos angulos (sentido horario). */
function arco(r: number, a0: number, a1: number) {
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a1);
  const grande = (a1 - a0 + 360) % 360 > 180 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${grande} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

function angulos(seed: number) {
  const s = Math.abs(Math.floor(seed));
  return {
    hora: (s % 12) * 30 + ((s >> 4) % 60) * 0.5,
    minuto: ((s >> 3) % 60) * 6,
    segundo: ((s >> 7) % 60) * 6,
    gmt: ((s >> 5) % 24) * 15,
  };
}

export function WatchFaceGmt({
  color,
  seed = 0,
  className = "",
  detail = true,
  animated = false,
}: Props) {
  const a = angulos(seed || 3);
  const id = `g-${Math.abs(Math.floor(seed))}-${color.dial.replace("#", "")}`;

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label={`Esfera del reloj GMT, variante ${color.name}`}
    >
      <defs>
        <linearGradient id={`${id}-case`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color.case} />
          <stop offset="30%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="52%" stopColor={color.case} />
          <stop offset="76%" stopColor="#000000" stopOpacity="0.45" />
          <stop offset="100%" stopColor={color.case} />
        </linearGradient>
        <radialGradient id={`${id}-dial`} cx="36%" cy="28%" r="76%">
          <stop offset="0%" stopColor={color.dial} />
          <stop offset="72%" stopColor={color.dial} />
          <stop offset="100%" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity="0.6" />
        </filter>
      </defs>

      {/* Correas */}
      {detail && (
        <>
          <rect x="170" y="-14" width="60" height="72" rx="9" fill={color.strap} opacity="0.85" />
          <rect x="170" y="342" width="60" height="72" rx="9" fill={color.strap} opacity="0.85" />
        </>
      )}

      <g filter={`url(#${id}-shadow)`}>
        {/* Caja */}
        <circle cx="200" cy="200" r="152" fill={`url(#${id}-case)`} />
        <circle cx="200" cy="200" r="152" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="2" />

        {/* Bisel de 24 horas: un anillo entre 118 y 142, a dos tonos.
            La mitad diurna (6 a 18) va en azul y la nocturna en negro. */}
        <circle cx="200" cy="200" r="130" fill="none" stroke="#0e1013" strokeWidth="24" />
        <path
          d={arco(130, 180, 360)}
          fill="none"
          stroke="#1b3550"
          strokeWidth="24"
        />
        <circle
          cx="200"
          cy="200"
          r="142"
          fill="none"
          stroke={color.case}
          strokeWidth="1.4"
          strokeOpacity="0.8"
        />
        <circle
          cx="200"
          cy="200"
          r="118"
          fill="none"
          stroke={color.case}
          strokeWidth="1"
          strokeOpacity="0.45"
        />

        {/* Numeracion horaria, grabada en el bisel */}
        {Array.from({ length: 12 }).map((_, i) => {
          const grados = i * 30;
          const [x, y] = polar(130, grados);
          const esPar = i % 2 === 0;
          return (
            <text
              key={i}
              x={x}
              y={y + 4}
              textAnchor="middle"
              fontSize={esPar ? 13 : 10}
              fontFamily="var(--font-mono), monospace"
              fill={color.hands}
              opacity={esPar ? 0.92 : 0.52}
            >
              {i === 0 ? "24" : String(i * 2)}
            </text>
          );
        })}

        {/* Esfera */}
        <circle cx="200" cy="200" r="117" fill={`url(#${id}-dial)`} />

        {/* Pista de minutos */}
        {Array.from({ length: 60 }).map((_, i) => {
          const mayor = i % 5 === 0;
          const [x0, y0] = polar(109, i * 6);
          const [x1, y1] = polar(mayor ? 100 : 105, i * 6);
          return (
            <line
              key={i}
              x1={x0}
              y1={y0}
              x2={x1}
              y2={y1}
              stroke={color.hands}
              strokeOpacity={mayor ? 0.8 : 0.32}
              strokeWidth={mayor ? 2.4 : 0.9}
            />
          );
        })}

        {/* Indices aplicados */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => {
          const [x, y] = polar(86, h * 30);
          const largo = h % 3 === 0 ? 20 : 14;
          const ancho = h % 3 === 0 ? 8 : 5.5;
          return (
            <rect
              key={h}
              x={x - ancho / 2}
              y={y - largo / 2}
              width={ancho}
              height={largo}
              rx="1.5"
              fill={color.hands}
              opacity={h % 3 === 0 ? 0.98 : 0.8}
              transform={`rotate(${h * 30} ${x} ${y})`}
            />
          );
        })}

        {/* Marca partida en dos lineas, por debajo del indice de las 12 */}
        <g fill={color.hands} textAnchor="middle" fontFamily="var(--font-display), serif">
          <text x="200" y="142" fontSize="18" letterSpacing="4.6" opacity="0.96">
            KALA
          </text>
          <text
            x="200"
            y="158"
            fontSize="10"
            letterSpacing="2.2"
            opacity="0.7"
            fontFamily="var(--font-body), sans-serif"
          >
            BHAIRAVA
          </text>
        </g>
        <text
          x="200"
          y="268"
          textAnchor="middle"
          fill={color.hands}
          opacity="0.42"
          fontSize="8.5"
          letterSpacing="2"
          fontFamily="var(--font-body), sans-serif"
        >
          GMT · 24 HORAS
        </text>

        {/* Ventana de fecha, dentro del indice de las 3 */}
        <rect x="256" y="190" width="26" height="21" rx="2" fill="#f3ede3" opacity="0.92" />
        <text
          x="269"
          y="205"
          textAnchor="middle"
          fill="#17120e"
          fontSize="14"
          fontFamily="var(--font-mono), monospace"
        >
          {String((Math.abs(Math.floor(seed)) % 28) + 1).padStart(2, "0")}
        </text>

        {/* Agujas: la del segundo huso es la mas fina y lleva punta triangular */}
        <g>
          <rect
            x="196.5"
            y="128"
            width="7"
            height="78"
            rx="3.5"
            fill={color.hands}
            transform={`rotate(${a.hora} 200 200)`}
          />
          <rect
            x="197.8"
            y="96"
            width="4.4"
            height="110"
            rx="2.2"
            fill={color.hands}
            transform={`rotate(${a.minuto} 200 200)`}
          />
          <g transform={`rotate(${a.gmt} 200 200)`}>
            <rect x="199" y="104" width="2" height="88" fill="#c8442e" />
            <path d="M 200 88 L 205 104 L 195 104 Z" fill="#c8442e" />
          </g>
          <rect
            x="199"
            y="116"
            width="2"
            height="114"
            rx="1"
            fill="#d4af6a"
            className={animated ? "kb-seconds" : undefined}
            transform={`rotate(${a.segundo} 200 200)`}
          />
          <circle cx="200" cy="200" r="6.5" fill={color.case} />
          <circle cx="200" cy="200" r="2.6" fill="#0e0b09" />
        </g>

        {/* Cristal */}
        <circle cx="200" cy="200" r="119" fill={`url(#${id}-glass)`} />
        <path
          d="M 112 142 A 114 114 0 0 1 214 88 A 82 82 0 0 0 120 170 Z"
          fill="#ffffff"
          opacity="0.06"
        />
      </g>
    </svg>
  );
}
