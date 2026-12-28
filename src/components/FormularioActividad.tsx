"use client";

// Componente de cliente: maneja el estado del formulario (enviando,
// errores, campos rellenos). La lógica pesada vive en el servidor, en la
// server action "guardarActividad".
//
// OJO: la lista de socios NO se pide aquí. Esta función necesita el token
// del bot de Discord, que nunca puede salir del servidor. Por eso la página
// (de servidor) la obtiene y se la pasa a este componente como prop.
import { useActionState } from "react";
import Link from "next/link";
import { guardarActividad } from "@/lib/actions-actividades";
import type { EstadoActividad } from "@/lib/actions-actividades";
import { TIPOS_ACTIVIDAD } from "@/lib/validaciones";
import type { SocioDiscord } from "@/lib/discord";
import styles from "./formulario-actividad.module.css";

// Estado con el que empieza el formulario: sin errores, sin enviar.
// (No puede vivir en un archivo "use server": esos solo admite exports async.)
const ESTADO_INICIAL: EstadoActividad = { ok: false };

/**
 * Formulario de registro de una actividad.
 *
 * Patrón de TODOS los formularios del proyecto (el mismo que en
 * FormularioSocio, FormularioInvitado y FormularioReserva):
 *
 *   1. `useActionState(guardarActividad, ESTADO_INICIAL)` enlaza el
 *      <form> con la server action y guarda SU devolución en `state`.
 *   2. La validación de verdad está en el servidor
 *      (lib/validaciones.ts + la action). Aquí no se comprueba nada:
 *      cualquiera puede enviar el formulario a mano.
 *   3. La action devuelve `{ ok, errores, valores, mensaje?, enlace? }`:
 *      - `errores`: mensaje por campo, pintado por <Error campo="..." />.
 *      - `valores`: lo escrito, para no perderlo si algo falla.
 *      - `enlace`: enlace de apoyo bajo el aviso general (p. ej. "ir a
 *        dar de alta al invitado").
 *   4. `pending` deshabilita el botón mientras la petición está en vuelo.
 *   5. Los campos usan `defaultValue` (no controlados): React no los
 *      reescribe en cada render y siguen siendo editables.
 *
 * @param socios   lista de socios del servidor de Discord (viene de la
 *                 página, que sí puede llamar a la API con el token).
 * @param discordNombre  el usuario de Discord de quien lo rellena; se
 *                 muestra solo como aviso, el responsable real lo lee
 *                 la acción desde la sesión.
 */
export default function FormularioActividad({
  socios,
  miDiscordId,
  discordNombre,
}: {
  socios: SocioDiscord[];
  /** ID de Discord de quien está rellenando: para premarcar su casilla. */
  miDiscordId?: string;
  discordNombre?: string;
}) {
  const [state, formAction, pending] = useActionState(
    guardarActividad,
    ESTADO_INICIAL
  );

  // Si ya está guardada, mostramos solo la confirmación.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <span className={styles.successIcon}>✅</span>
          <h2 className={styles.successTitle}>Actividad registrada</h2>
          <p className={styles.successText}>{state.mensaje}</p>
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

  // Fecha por defecto: la de hoy. Es solo una sugerencia — se puede cambiar
  // a mano, que es justamente el motivo de escribirla en el formulario.
  const hoy = new Date().toISOString().split("T")[0];

  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>📅 Registrar actividad</h2>
        <p className={styles.subtitle}>
          Apunta lo que ha hecho la asociación. Quien la rellena queda como{" "}
          <strong>responsable</strong> automáticamente.
          {discordNombre && (
            <>
              {" "}
              En este caso,{" "}
              <strong className={styles.discordName}>{discordNombre}</strong>.
            </>
          )}
        </p>
      </div>

      {/* `action` apunta a la server action; no usamos onSubmit */}
      <form action={formAction} className={styles.form} noValidate>
        {/* Mensaje general (error de servidor o duplicado) */}
        {state.mensaje && !state.ok && (
          <p className={styles.formError} role="alert">
            {state.mensaje}
            {/* Enlace de apoyo: p. ej. "ir a dar de alta al invitado". */}
            {state.enlace && (
              <>
                {" "}
                <Link className={styles.formErrorLink} href={state.enlace.href}>
                  {state.enlace.texto}
                </Link>
              </>
            )}
          </p>
        )}

        {/* --- Datos de la actividad --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos de la actividad</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="nombre">
              Nombre de la actividad <span aria-hidden="true">*</span>
            </label>
            <input
              className={styles.input}
              id="nombre"
              name="nombre"
              type="text"
              placeholder="Tarde de juegos de mesa"
              defaultValue={v.nombre ?? ""}
              aria-invalid={!!e.nombre}
            />
            <Error campo="nombre" />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="tipo">
                Tipo de actividad <span aria-hidden="true">*</span>
              </label>
              <select
                className={styles.select}
                id="tipo"
                name="tipo"
                defaultValue={v.tipo ?? ""}
                aria-invalid={!!e.tipo}
              >
                <option value="" disabled>
                  -- Selecciona una opción --
                </option>
                {TIPOS_ACTIVIDAD.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.etiqueta}
                  </option>
                ))}
              </select>
              <Error campo="tipo" />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="fecha">
                Día de la actividad <span aria-hidden="true">*</span>
              </label>
              {/*
                `defaultValue` y no `value`: es un campo no controlado.
                Si fuera `value`, React lo reescribiría en cada render y el
                usuario no podría escribir en él.
              */}
              <input
                className={styles.input}
                id="fecha"
                name="fecha"
                type="date"
                defaultValue={v.fecha ?? hoy}
                aria-invalid={!!e.fecha}
              />
              <Error campo="fecha" />
              <p className={styles.hint}>
                El día en que ocurrió, no el de hoy: puedes registrar una
                actividad de hace una semana.
              </p>
            </div>
          </div>
        </fieldset>

        {/* --- Participantes --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>
            Socios participantes <span aria-hidden="true">*</span>
          </legend>

          {/*
            Casillas de ver, todas con el MISMO nombre "participantes".
            El navegador las agrupa en un array al enviar, y la acción las
            lee con formData.getAll("participantes") — con `get()` solo
            llegaría la última marcada.

            El `value` es el discordId: el ID es lo que se guarda, el
            nombre es solo lo que se ve en pantalla.
          */}
          <div className={styles.listaSocios}>
            {socios.length === 0 ? (
              <p className={styles.listaVacia}>
                No se han podido cargar los socios de Discord. Comprueba que
                el bot esté en el servidor y que{" "}
                <code>SOCIO_ROLE_ID</code> esté bien escrito.
              </p>
            ) : (
              socios.map((s) => (
                <label key={s.discordId} className={styles.opcion}>
                  <input
                    type="checkbox"
                    name="participantes"
                    value={s.discordId}
                    // Marca por defecto al responsable: suele participar.
                    defaultChecked={s.discordId === miDiscordId}
                  />
                  <span className={styles.opcionNombre}>{s.displayName}</span>
                  {/* El @ es el que no cambia: ayuda a distinguir si dos
                      socios tienen el mismo nombre visible. Solo se pinta
                      si aporta algo, es decir, si es distinto del nombre
                      que ya se muestra justo encima. */}
                  {s.username !== s.displayName && (
                    <span className={styles.opcionUsuario}>@{s.username}</span>
                  )}
                </label>
              ))
            )}
          </div>
          <Error campo="participantes" />

          <p className={styles.hint}>
            Solo aparecen los miembros con el rol <strong>Socio</strong> del
            servidor de Discord. La lista se actualiza cada 5 minutos.
          </p>
        </fieldset>

        {/* --- Invitados (no socios) --- */}
        {/*
          AQUÍ NO HAY LISTA a propósito: se escribe el DNI/NIE a mano,
          uno por línea. Si existiera un desplegable con todos los
          invitados, cualquiera que mirara la pantalla leería los DNI de
          personas ya apuntadas.

          El servidor los contrasta con la tabla Invitado: si alguno no
          está dado de alta, rechaza el envío y enlaza a la sección.
        */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Invitados (no socios)</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="invitados">
              DNI/NIE de los invitados
            </label>
            <textarea
              className={styles.textarea}
              id="invitados"
              name="invitados"
              rows={3}
              placeholder={"12345678A\nX1234567A"}
              autoCapitalize="characters"
              spellCheck={false}
              defaultValue={v.invitados ?? ""}
              aria-invalid={!!e.invitados}
            />
            <Error campo="invitados" />
            <p className={styles.hint}>
              Uno por línea (también sirven comas). Cada invitado tiene que
              estar dado de alta antes: si alguno no lo está, te llevaremos
              a la sección de invitados. La letra puede ir en minúscula.
            </p>
          </div>
        </fieldset>

        <button
          type="submit"
          className={styles.submit}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Guardando…" : "Guardar actividad"}
        </button>

        <p className={styles.note}>
          Esta actividad quedará registrada a tu nombre como responsable.
        </p>
      </form>
    </section>
  );
}
