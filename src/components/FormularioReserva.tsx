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
import { guardarReserva, modificarReserva } from "@/lib/actions-reservas";
import type { EstadoReserva } from "@/lib/actions-reservas";
import { SALAS, etiquetaCortaSala, type SalaValor } from "@/lib/reservas";
import { claseBoton } from "@/components/boton";
import Flecha from "@/components/Flecha";
import Hecho from "@/components/Hecho";
import { claseEnlace } from "@/components/enlace";
import MasInfo from "@/components/MasInfo";
import estilosCampo from "./campo.module.css";
import EnlaceTransicion from "@/components/EnlaceTransicion";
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
    const { nombre, dia, inicio, fin, sala } = state.valores ?? {};
    return (
      <Hecho
        titulo={modoEdicion ? "Cambios guardados" : "Reserva hecha"}
        nombre={nombre}
        dia={dia}
        acciones={
          <>
            <EnlaceTransicion
              href={`/socios/reservas?dia=${dia}`}
              className={claseBoton("principal")}
            >
              Ver las reservas del día
              <Flecha />
            </EnlaceTransicion>
            {/* <a> normal a propósito: al recargar la página entera vuelve
                a montarse el formulario con estado limpio (con un Link a
                la misma URL React no lo desmontaría). */}
            <a
              href={
                modoEdicion
                  ? `/socios/reservas/editar/${reserva.id}`
                  : "/socios/reservas/nueva"
              }
              className={claseBoton("secundario")}
            >
              {modoEdicion ? "Seguir modificando" : "Reservar otro hueco"}
            </a>
          </>
        }
      >
        {inicio} – {fin} · {etiquetaCortaSala(sala as SalaValor)}
      </Hecho>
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
      <p className={estilosCampo.error} role="alert">
        {e[campo]}
      </p>
    ) : null;

  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>
          {modoEdicion ? "Modificar reserva" : "Nueva reserva"}
        </h2>
        <MasInfo>
          <li>
            Quedas como responsable
            {discordNombre && ` (${discordNombre})`}: solo tú puedes modificar la reserva.
          </li>
          <li>El nombre ayuda a los demás a saber qué pasa en esa sala.</li>
          <li>El número de participantes es solo informativo.</li>
          <li>La sala grande completa ocupa también sus dos mesas. La sala pequeña va aparte.</li>
          <li>Una reserva puede empezar a la misma hora a la que acaba otra.</li>
          <li>Si el hueco ya está ocupado, te avisamos y no se guarda nada.</li>
          <li>
            <EnlaceTransicion href="/socios/reservas" className={claseEnlace}>
              Consulta qué está ocupado
            </EnlaceTransicion>
          </li>
        </MasInfo>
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

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="nombre">
              Nombre
            </label>
            <input
              className={estilosCampo.control}
              id="nombre"
              name="nombre"
              type="text"
              placeholder="Torneo de Magic"
              defaultValue={v.nombre ?? ""}
              aria-invalid={!!e.nombre}
            />
            <Error campo="nombre" />
          </div>

          {/* --- Cuánta gente viene --- */}
          <div className={styles.row}>
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="participantes">
                Participantes
              </label>
              {/*
                `type="number"` con `min`/`max` ayuda a escribirlo bien,
                pero la regla de verdad (entero >= 1) la comprueba el
                servidor: el navegador se puede saltar con la consola.
              */}
              <input
                className={estilosCampo.control}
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
            </div>
          </div>
        </fieldset>

        {/* --- Cuándo y dónde --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Cuándo y dónde</legend>

          <div className={styles.row}>
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="dia">
                Día
              </label>
              {/*
                `defaultValue` y no `value`: es un campo no controlado.
                Si fuera `value`, React lo reescribiría en cada render y el
                usuario no podría escribir en él.
              */}
              <input
                className={estilosCampo.control}
                id="dia"
                name="dia"
                type="date"
                defaultValue={v.dia ?? hoyLocal()}
                aria-invalid={!!e.dia}
              />
              <Error campo="dia" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="sala">
                Espacio
              </label>
              <span className={estilosCampo.lista}>
                <select
                  className={estilosCampo.control}
                  id="sala"
                  name="sala"
                  defaultValue={v.sala ?? ""}
                  aria-invalid={!!e.sala}
                >
                  <option value="" disabled>
                    Elige una opción
                  </option>
                  {SALAS.map((s) => (
                    <option key={s.valor} value={s.valor}>
                      {s.etiqueta}
                    </option>
                  ))}
                </select>
              </span>
              <Error campo="sala" />
            </div>
          </div>

          <div className={styles.row}>
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="inicio">
                Hora de inicio
              </label>
              <input
                className={estilosCampo.control}
                id="inicio"
                name="inicio"
                type="time"
                defaultValue={v.inicio ?? ""}
                aria-invalid={!!e.inicio}
              />
              <Error campo="inicio" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="fin">
                Hora de fin
              </label>
              <input
                className={estilosCampo.control}
                id="fin"
                name="fin"
                type="time"
                defaultValue={v.fin ?? ""}
                aria-invalid={!!e.fin}
              />
              <Error campo="fin" />
            </div>
          </div>
        </fieldset>

        <button
          type="submit"
          className={claseBoton("principal", { ancho: true })}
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

        {modoEdicion && (
          <div className={styles.volver}>
            <a
              href="/socios/reservas"
              className={claseBoton("secundario", { ancho: true })}
            >
              <Flecha atras />
              Volver sin guardar
            </a>
          </div>
        )}
      </form>
    </section>
  );
}
