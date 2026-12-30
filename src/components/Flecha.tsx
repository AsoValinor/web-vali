import styles from "./boton.module.css";

/**
 * Flecha para los botones que llevan a otro sitio. Va dentro de un elemento
 * con claseBoton, que es quien la mueve al pasar por encima y al pulsar.
 * Decorativa: el texto del botón tiene que entenderse sin ella.
 */
export default function Flecha({ atras = false }: { atras?: boolean }) {
  return (
    <svg
      className={`${styles.trazo} ${styles.flecha} ${atras ? styles.atras : ""}`}
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d={atras ? "M13 8H3M7 4 3 8l4 4" : "M3 8h10M9 4l4 4-4 4"} />
    </svg>
  );
}
