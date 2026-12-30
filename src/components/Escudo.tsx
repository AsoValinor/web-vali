import styles from "./escudo.module.css";

/** El escudo de la asociación. Coge el color del texto; el tamaño lo pone `className`. */
export default function Escudo({ className }: { className: string }) {
  return (
    <div
      className={`${styles.escudo} ${className}`}
      role="img"
      aria-label="Asociación Valinor Elkartea"
    />
  );
}
