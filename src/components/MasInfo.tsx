import Icono from "@/components/Icono";
import styles from "./mas-info.module.css";

/**
 * "Más información" desplegable, para lo que ayuda pero no hace falta para
 * rellenar el formulario. Lo imprescindible va junto a su campo, siempre a la
 * vista. Es un <details>: funciona sin JavaScript. Dentro van varios <li>.
 */
export default function MasInfo({ children }: { children: React.ReactNode }) {
  return (
    <details className={styles.info}>
      <summary className={styles.abrir}>
        <Icono nombre="info" />
        Más información
      </summary>
      <ul className={styles.lista}>{children}</ul>
    </details>
  );
}
