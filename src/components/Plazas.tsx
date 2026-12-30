import styles from "./plazas.module.css";

// Con más, los monigotes dejan de contarse de un vistazo: queda solo el texto.
const MAX_ICONOS = 20;

/** Plazas de una actividad: un monigote por plaza, en color las ocupadas. */
export default function Plazas({
  apuntados,
  tope,
}: {
  apuntados: number;
  /** null = la actividad no tiene tope. */
  tope: number | null;
}) {
  if (tope === null) return <p className={styles.texto}>Sin límite de plazas</p>;

  const libres = Math.max(0, tope - apuntados);
  return (
    <div className={`${styles.plazas} ${libres === 0 ? styles.llena : ""}`}>
      <p className={styles.texto}>
        {libres === 0
          ? "Plazas completas"
          : `${libres} ${libres === 1 ? "plaza libre" : "plazas libres"}`}
      </p>
      {tope <= MAX_ICONOS && (
        <div
          className={styles.gente}
          role="img"
          aria-label={`${apuntados} de ${tope} plazas ocupadas`}
        >
          {Array.from({ length: tope }, (_, i) => (
            <svg
              key={i}
              viewBox="0 0 16 18"
              className={i < apuntados ? styles.ocupada : undefined}
            >
              <circle cx="8" cy="4.5" r="3.75" />
              <path d="M1 18v-2.5A5.5 5.5 0 0 1 6.5 10h3a5.5 5.5 0 0 1 5.5 5.5V18z" />
            </svg>
          ))}
        </div>
      )}
    </div>
  );
}
