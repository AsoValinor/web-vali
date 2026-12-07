"use client";

// Componente de cliente: maneja el estado del formulario (enviando,
// errores, campos rellenos). La lógica pesada vive en el servidor, en
// las server actions "guardarReserva" (crear) y "modificarReserva"
// (editar) — que son quienes comprueban si el hueco está libre y si
// quien envía tiene permiso, leyendo la base de datos.
//
// El socio responsable NO se pide aquí: sale de la sesión en el
// servidor, así que no se puede reservar a nombre de otro. Al editar,
// además, la acción comprueba que la reserva sea del que envía.
import { useActionState } from "react";
import Link from "next/link";
import { guardarReserva, modificarReserva } from "@/lib/actions-reservas";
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

/** Los datos con los que se precarga el formulario al editar. */
type ReservaEditable = {
  id: string;
  nombre: string;
  dia: string;
  inicio: string;
  fin: string;
  sala: string;
  participantes: string;
};

/**
 * Formulario de una reserva de sala.
 *
 * Sin `reserva` crea una nueva; con `reserva` modifica la que se pasa
 * (y el botón de envío llama a `modificarReserva` en vez de
 * `guardarReserva`).
 *
 * @param discordNombre el usuario de Discord de quien lo rellena; solo
 *                      se muestra como aviso. El responsable real lo lee
 *                      la acción desde la sesión.
 * @param reserva       reserva a editar; si falta, es una alta nueva.
 */
export default function FormularioReserva({
  discordNombre,
  reserva,
}: {
  discordNombre?: string;
  reserva?: ReservaEditable;
}) {
  const modoEdicion = !!reserva;

  // `.bind(null, id)` "atasca" el id de la reserva a la acción: el
  // formulario sigue mandando solo (prevState, FormData), como exige
  // useActionState.
  const accion: (
    prevState: EstadoReserva,
    formData: FormData
  ) => Promise<EstadoReserva> = modoEdicion
    ? modificarReserva.bind(null, reserva.id)
    : guardarReserva;

  const [state, formAction, pending] = useActionState(accion, ESTADO_INICIAL);

  // Si ya está guardada, mostramos solo la confirmación.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <span className={styles.successIcon}>✅</span>
          <h2 className={styles.successTitle}>
            {modoEdicion ? "Cambios guardados" : "Reserva hecha"}
          </h2>
          <p className={styles.successText}>{state.mensaje}</p>
          <div className={styles.successAcciones}>
            <Link href="/socios/reservas" className={styles.successLink}>
              Ver las reservas del día →
            </Link>
            {/* <a> normal a propósito: al recargar la página entera vuelve
                a montarse el formulario con estado limpio (con un Link a
                la misma URL React no lo desmontaría). */}
            <a
              href={
                modoEdicion
                  ? `/socios/reservas/editar/${reserva.id}`
                  : "/socios/reservas/nueva"
              }
              className={styles.successLink}
            >
              {modoEdicion ? "Seguir modificando" : "Reservar otro hueco"}
            </a>
          </div>
        </div>
      </section>
    );
  }

  // Para rellenar de nuevo los campos si hubo un error de validación.
  // Al editar, si todavía no hay estado de error, se parte de los datos
  // ACTUALES de la reserva (el formulario sale precargado).
  // El `as` es porque `state.valores` es un Record<string, string>
  // genérico y aquí solo nos interesan estos seis campos.
  const v = (state.valores ?? reserva ?? {}) as Partial<ReservaEditable>;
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
        <h2 className={styles.title}>
          {modoEdicion ? "✏️ Modificar reserva" : "🗓️ Nueva reserva"}
        </h2>
        <p className={styles.subtitle}>
          {modoEdicion ? (
            <>
              Cambia el nombre, el día, las horas, el espacio o los
              participantes. Los cambios
              se guardan <strong>a tu nombre</strong>: solo tú puedes
              modificar esta reserva.
            </>
          ) : (
            <>
              Elige el día, la hora, el espacio y cuántos participantes
              sois. Quedas como{" "}
              <strong>responsable</strong> automáticamente
              {discordNombre && (
                <>
                  {" "}
                  (como{" "}
                  <strong className={styles.discordName}>
                    {discordNombre}
                  </strong>
                </>
              )}
              .
            </>
          )}{" "}
          <Link href="/socios/reservas" className={styles.enlace}>
            Consulta qué está ocupado
          </Link>
          .
        </p>
      </div>

      {/* `action` apunta a la server action; no usamos onSubmit */}
      <form action={formAction} className={styles.form} noValidate>
        {/* Mensaje general (choque de horario, sin permiso, error...) */}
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

          {/* --- Cuánta gente viene --- */}
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="participantes">
                Participantes <span aria-hidden="true">*</span>
              </label>
              {/*
                `type="number"` con `min`/`max` ayuda a escribirlo bien,
                pero la regla de verdad (entero >= 1) la comprueba el
                servidor: el navegador se puede saltar con la consola.
              */}
              <input
                className={styles.input}
                id="participantes"
                name="participantes"
                type="number"
                min={1}
                max={999}
                step={1}
                inputMode="numeric"
                placeholder="4"
                defaultValue={v.participantes ?? ""}
                aria-invalid={!!e.participantes}
              />
              <Error campo="participantes" />
              <p className={styles.hint}>
                Cuántos vais a ser. Es solo informativo: no cambia qué
                espacio queda reservado.
              </p>
            </div>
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
          {pending
            ? modoEdicion
              ? "Guardando…"
              : "Reservando…"
            : modoEdicion
              ? "Guardar cambios"
              : "Reservar"}
        </button>

        <p className={styles.note}>
          {modoEdicion
            ? "Si al cambiar el horario choca con otra reserva, te lo avisaremos sin guardar nada."
            : "Si el hueco está ocupado por otra reserva (en este espacio o en uno que lo incluya), te lo avisaremos sin guardar nada."}
        </p>

        {modoEdicion && (
          <p className={styles.note}>
            <a href="/socios/reservas" className={styles.enlace}>
              ← Volver al listado sin cambiar nada
            </a>
          </p>
        )}
      </form>
    </section>
  );
}
