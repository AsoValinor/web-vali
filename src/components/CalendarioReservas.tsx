import type { CSSProperties } from "react";
import {
  etiquetaCortaSala,
  minutosATexto,
  textoPersonas,
  textoResponsable,
  type ReservaVista,
  type SalaValor,
} from "@/lib/reservas";
import AccionesReserva from "@/components/AccionesReserva";
import styles from "./listado-reservas.module.css";

// Las columnas son los tres huecos físicos. Lo que ocupa varios (la sala
// grande, el local) se extiende sobre todos ellos: así se ve qué bloquea.
const COLUMNAS: Record<SalaValor, string> = {
  LOCAL: "2 / 5",
  SALA_PEQUENA: "2 / 3",
  SALA_GRANDE: "3 / 5",
  MESA_GRANDE: "3 / 4",
  MESA_PEQUENA: "4 / 5",
};

/** Alto de una hora, en rem. */
const ALTO_HORA = 3;

/** Las reservas de un día sobre una rejilla de horas y espacios. */
export default function CalendarioReservas({ reservas }: { reservas: ReservaVista[] }) {
  // De 10 a 22; si hay algo antes o después, se estira para que quepa.
  const desde = Math.min(10, ...reservas.map((r) => Math.floor(r.inicio / 60)));
  const hasta = Math.max(22, ...reservas.map((r) => Math.ceil(r.fin / 60)));

  // Dos filas de títulos y, debajo, una por MINUTO: el formulario admite
  // cualquier hora, y con filas más gordas dos reservas seguidas (una hasta
  // las 10:20 y otra desde las 10:20) compartirían fila y se taparían.
  const fila = (minutos: number) => minutos - desde * 60 + 3;
  // La última fila es solo para la hora de cierre.
  const filas = `auto auto repeat(${(hasta - desde) * 60}, ${ALTO_HORA / 60}rem) auto`;
  const jornada = `3 / ${fila(hasta * 60)}`;

  return (
    <div
      className={styles.calendario}
      style={{ gridTemplateRows: filas, "--hora": `${ALTO_HORA}rem` } as CSSProperties}
    >
      <span className={styles.sala} style={{ gridArea: "1 / 2 / 3 / 3" }}>
        Sala pequeña
      </span>
      <span className={styles.sala} style={{ gridArea: "1 / 3 / 2 / 5" }}>
        Sala grande
      </span>
      <span className={styles.mesa} style={{ gridArea: "2 / 3 / 3 / 4" }}>
        Mesa grande
      </span>
      <span className={styles.mesa} style={{ gridArea: "2 / 4 / 3 / 5" }}>
        Mesa pequeña
      </span>

      {/* Un carril por sala, con sus líneas de hora. */}
      <span className={styles.carril} style={{ gridColumn: "2 / 3", gridRow: jornada }} />
      <span
        className={`${styles.carril} ${styles.conMesas}`}
        style={{ gridColumn: "3 / 5", gridRow: jornada }}
      />

      {/* Cada hora, a la altura de su línea; la de cierre también. Sin los
          minutos: son siempre en punto y así las salas ganan ancho. */}
      {Array.from({ length: hasta - desde + 1 }, (_, i) => (
        <span
          key={i}
          className={styles.hora}
          style={{ gridRow: fila((desde + i) * 60) }}
          aria-hidden="true"
        >
          {desde + i}
        </span>
      ))}

      {reservas.map((r) => {
        const horas = `${minutosATexto(r.inicio)}–${minutosATexto(r.fin)}`;
        const panel = `reserva-${r.id}`;

        return (
          <div
            key={r.id}
            className={styles.hueco}
            style={{
              gridColumn: COLUMNAS[r.sala],
              gridRow: `${fila(r.inicio)} / ${fila(r.fin)}`,
            }}
          >
            <button
              type="button"
              popoverTarget={panel}
              className={`${styles.bloque} ${r.esMia ? styles.mia : ""}`}
            >
              <strong>{r.nombre}</strong>
              <span>{horas}</span>
              <span>{textoResponsable(r)}</span>
            </button>
            {/* popover: se cierra solo al tocar fuera o con Escape. */}
            <div id={panel} popover="auto" className={styles.panel}>
              <h2>{r.nombre}</h2>
              <p>
                {horas} · {etiquetaCortaSala(r.sala)}
              </p>
              <p>
                {textoPersonas(r.participantes)} · {textoResponsable(r)}
              </p>
              <AccionesReserva reserva={r} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
