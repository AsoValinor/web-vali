"use client";

// Componente de cliente: maneja el estado del formulario (enviando,
// errores, campos rellenos). La lógica pesada vive en el servidor, en
// la server action "guardarReserva" — que es quien comprueba si el
// hueco está libre, leyendo la base de datos.
//
// El socio responsable NO se pide aquí: sale de la sesión en el
// servidor, así que no se puede reservar a nombre de otro.
import { useActionState } from "react";
import Link from "next/link";
import { guardarReserva } from "@/lib/actions-reservas";
import type { EstadoReserva } from "@/lib/actions-reservas";
import { SALAS } from "@/lib/reservas";
import styles from "./formulario-reserva.module.css";

// Estado con el que empieza el formulario: sin errores, sin enviar.
// (No puede vivir en un archivo "use server": esos solo admite exports async.)
const ESTADO_INICIAL: EstadoReserva = { ok: false };

/** Hoy en "YYYY-MM-DD" con el RELOJ DEL NAVEGADOR (hora local del socio). */
function hoyLocal(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/**
 * Formulario de una reserva de sala.
 *
 * @param discordNombre el usuario de Discord de quien lo rellena; solo
 *                      se muestra como aviso. El responsable real lo lee
 *                      la acción desde la sesión.
 */
export default function FormularioReserva({
  discordNombre,
}: {
  discordNombre?: string;
}) {
  const [state, formAction, pending] = useActionState(
    guardarReserva,
    ESTADO_INICIAL
  );

  // Si ya está guardada, mostramos solo la confirmación.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <span className={styles.successIcon}>✅</span>
          <h2 className={styles.successTitle}>Reserva hecha</h2>
          <p className={styles.successText}>{state.mensaje}</p>
          <div className={styles.successAcciones}>
            <Link href="/socios/reservas" className={styles.successLink}>
              Ver las reservas del día →
            </Link>
            {/* <a> normal a propósito: al recargar la página entera vuelve
                a montarse el formulario con estado limpio (con un Link a
                la misma URL React no lo desmontaría). */}
            <a href="/socios/reservas/nueva" className={styles.successLink}>
              Reservar otro hueco
            </a>
          </div>
        </div>
      </section>
    );
  }

  // Para rellenar de nuevo los campos si hubo un error de validación.
  const v = state.valores ?? {};
  const e = state.errores ?? {};

  /** Pinta el mensaje de error de un campo, si tiene. */
  const Error = ({ campo }: { campo: string }) =>
    e[campo] ? (
      <p className={styles.error} role="alert">
        {e[campo]}
      </p>
    ) : null;

  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>🗓️ Nueva reserva</h2>
        <p className={styles.subtitle}>
          Elige el día, la hora y el espacio. Quedas como{" "}
          <strong>responsable</strong> automáticamente
          {discordNombre && (
            <>
              {" "}
              (como{" "}
              <strong className={styles.discordName}>{discordNombre}</strong>)
            </>
          )}
          .{" "}
          <Link href="/socios/reservas" className={styles.enlace}>
            Consulta antes qué está ocupado
          </Link>
          .
        </p>
      </div>

      {/* `action` apunta a la server action; no usamos onSubmit */}
      <form action={formAction} className={styles.form} noValidate>
        {/* Mensaje general (choque de horario, error de servidor...) */}
        {state.mensaje && !state.ok && (
          <p className={styles.formError} role="alert">
            {state.mensaje}
          </p>
        )}

        {/* --- De qué va la reserva --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos de la reserva</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="nombre">
              Nombre <span aria-hidden="true">*</span>
            </label>
            <input
              className={styles.input}
              id="nombre"
              name="nombre"
              type="text"
              placeholder="Torneo de Magic"
              defaultValue={v.nombre ?? ""}
              aria-invalid={!!e.nombre}
            />
            <Error campo="nombre" />
            <p className={styles.hint}>
              Para qué es la reserva: así quien llegue después sabe qué
              pasa en esa sala.
            </p>
          </div>
        </fieldset>

        {/* --- Cuándo y dónde --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Cuándo y dónde</legend>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="dia">
                Día <span aria-hidden="true">*</span>
              </label>
              {/*
                `defaultValue` y no `value`: es un campo no controlado.
                Si fuera `value`, React lo reescribiría en cada render y el
                usuario no podría escribir en él.
              */}
              <input
                className={styles.input}
                id="dia"
                name="dia"
                type="date"
                defaultValue={v.dia ?? hoyLocal()}
                aria-invalid={!!e.dia}
              />
              <Error campo="dia" />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="sala">
                Espacio <span aria-hidden="true">*</span>
              </label>
              <select
                className={styles.select}
                id="sala"
                name="sala"
                defaultValue={v.sala ?? ""}
                aria-invalid={!!e.sala}
              >
                <option value="" disabled>
                  -- Selecciona una opción --
                </option>
                {SALAS.map((s) => (
                  <option key={s.valor} value={s.valor}>
                    {s.etiqueta}
                  </option>
                ))}
              </select>
              <Error campo="sala" />
              <p className={styles.hint}>
                Si reservas la sala grande completa, sus mesas quedan
                ocupadas; la sala pequeña sigue siendo libre (y al revés).
              </p>
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="inicio">
                Hora de inicio <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
                id="inicio"
                name="inicio"
                type="time"
                defaultValue={v.inicio ?? ""}
                aria-invalid={!!e.inicio}
              />
              <Error campo="inicio" />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="fin">
                Hora de fin <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
                id="fin"
                name="fin"
                type="time"
                defaultValue={v.fin ?? ""}
                aria-invalid={!!e.fin}
              />
              <Error campo="fin" />
              <p className={styles.hint}>
                Una reserva que acaba a las 15:00 y otra que empieza a las
                15:00 no se pisan.
              </p>
            </div>
          </div>
        </fieldset>

        <button
          type="submit"
          className={styles.submit}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Reservando…" : "Reservar"}
        </button>

        <p className={styles.note}>
          Si el hueco está ocupado por otra reserva (en este espacio o en
          uno que lo incluya), te lo avisaremos sin guardar nada.
        </p>
      </form>
    </section>
  );
}
