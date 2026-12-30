import styles from "./carne.module.css";

export type Diseno = "registrado" | "socio" | "aliado" | "junta";

/** Centro del escudo dentro del carné (ver .escudo en carne.module.css). */
const CX = 654;
const CY = 202;

/**
 * Una franja de mar: ondas de ancho `w` y alto `a` desde la altura `y`.
 * Avanza una cresta y un valle (2w) y vuelve a empezar sin que se note, así que
 * por la derecha le sobra justo eso. Por abajo también sobra: la ola sube y baja.
 */
function Ola({ y, w, a, desfase }: { y: number; w: number; a: number; desfase: number }) {
  const ondas = Math.ceil((856 + desfase) / w) + 2;
  return (
    <path
      d={`M${-desfase} ${y}q${w / 2} ${-a} ${w} 0${`t${w} 0`.repeat(ondas)}V570H${-desfase}z`}
      style={{ "--avance": `${-2 * w}px` } as React.CSSProperties}
    />
  );
}

/** Rayo `i` del sol. Redondeado: servidor y navegador deben pintar lo mismo. */
function rayo(i: number) {
  const angulo = (i * Math.PI) / 48;
  const punto = (r: number) =>
    `${(CX + r * Math.cos(angulo)).toFixed(1)} ${(CY + r * Math.sin(angulo)).toFixed(1)}`;
  return `M${punto(186)}L${punto(i % 4 === 0 ? 330 : i % 2 === 0 ? 270 : 225)}`;
}

/** El viaje del barco del escudo: en calma (registrado), mar (socio), costa
    (aliado) y sol (junta). */
const DIBUJOS: Record<Diseno, React.ReactNode> = {
  // Una sola ola y quieta: el barco todavía no ha zarpado.
  registrado: (
    <g className={styles.calma}>
      <Ola y={352} w={220} a={30} desfase={130} />
    </g>
  ),
  socio: (
    <g className={styles.mar}>
      <Ola y={300} w={92} a={26} desfase={20} />
      <Ola y={352} w={122} a={34} desfase={75} />
      <Ola y={414} w={164} a={44} desfase={40} />
      <Ola y={486} w={220} a={56} desfase={130} />
    </g>
  ),
  // Se salen por los lados para que al moverse no asome el borde.
  aliado: (
    <g className={styles.costa}>
      <path d="M-80 372L70 318 128 352 226 258 300 322 352 290 470 392 560 344 640 402 742 330 936 410V540H-80z" />
      <path d="M-80 420L96 372 190 430 288 356 410 446 520 396 650 462 770 392 936 440V540H-80z" />
      <path d="M-80 470L130 436 262 486 392 430 548 498 700 446 936 490V540H-80z" />
    </g>
  ),
  junta: (
    <path
      className={styles.sol}
      d={Array.from({ length: 96 }, (_, i) => rayo(i)).join("")}
    />
  ),
};

/** El dibujo de cada carné. 856 × 540 = la tarjeta en décimas de mm. */
export default function FondoCarne({ diseno }: { diseno: Diseno }) {
  return (
    <svg
      className={styles.fondo}
      viewBox="0 0 856 540"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {DIBUJOS[diseno]}
    </svg>
  );
}
