import type { ReactNode } from "react";
import Escudo from "@/components/Escudo";
import { diaLegible } from "@/lib/reservas";
import styles from "./hecho.module.css";

/**
 * Confirmación que sustituye a un formulario cuando se ha guardado: un visto,
 * lo que se ha guardado y por dónde seguir. El sello del escudo es decorativo.
 */
export default function Hecho({
  titulo,
  nombre,
  dia,
  children,
  acciones,
}: {
  titulo: string;
  /** Lo que se ha guardado: el nombre de la reserva, del invitado... */
  nombre?: string;
  /** "YYYY-MM-DD" */
  dia?: string;
  /** Un detalle más, en una línea. */
  children?: ReactNode;
  /** Botones: primero el principal. */
  acciones?: ReactNode;
}) {
  return (
    <section className={styles.hecho} aria-live="polite">
      <div className={styles.sello} aria-hidden="true">
        <Escudo className={styles.escudo} />
      </div>
      <svg className={styles.visto} viewBox="0 0 48 48" aria-hidden="true">
        <path d="M8 25l11 11L41 12" pathLength={1} />
      </svg>
      <h2 className={styles.titulo}>{titulo}</h2>
      {nombre && <p className={styles.nombre}>{nombre}</p>}
      {/* Sin el año: casi siempre es este. */}
      {dia && <p className={styles.dato}>{diaLegible(dia).replace(/ de \d+$/, "")}</p>}
      {children && <p className={styles.dato}>{children}</p>}
      {acciones && <div className={styles.acciones}>{acciones}</div>}
    </section>
  );
}
