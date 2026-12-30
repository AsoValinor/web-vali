import {
  etiquetaCortaSala,
  minutosATexto,
  textoPersonas,
  textoResponsable,
  type ReservaVista,
} from "@/lib/reservas";
import AccionesReserva from "@/components/AccionesReserva";
import styles from "./listado-reservas.module.css";

/**
 * Las reservas de un día, una fila por reserva y por orden de hora. Las que
 * se pueden tocar se despliegan con sus botones: es un <details>, funciona
 * sin JavaScript.
 */
export default function AgendaReservas({ reservas }: { reservas: ReservaVista[] }) {
  if (reservas.length === 0) {
    return <p className={styles.libre}>Todo libre este día.</p>;
  }

  return (
    <ul className={styles.lista}>
      {reservas.map((r) => {
        const fila = (
          <>
            <span className={styles.horas}>
              <strong>{minutosATexto(r.inicio)}</strong>
              <span>{minutosATexto(r.fin)}</span>
            </span>
            <span className={styles.datos}>
              <strong>{r.nombre}</strong>
              <span>
                {etiquetaCortaSala(r.sala)} · {textoPersonas(r.participantes)} ·{" "}
                {textoResponsable(r)}
              </span>
            </span>
          </>
        );

        return (
          <li key={r.id}>
            {r.esMia || r.puedeCancelar ? (
              <details>
                <summary className={`${styles.fila} ${styles.plegable}`}>
                  {fila}
                </summary>
                <AccionesReserva reserva={r} />
              </details>
            ) : (
              <div className={styles.fila}>{fila}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
