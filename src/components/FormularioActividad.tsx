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
import { claseBoton } from "@/components/boton";
import { claseEnlace } from "@/components/enlace";
import EnlaceTransicion from "@/components/EnlaceTransicion";
import Hecho from "@/components/Hecho";
import MasInfo from "@/components/MasInfo";
import estilosCampo from "./campo.module.css";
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
      <Hecho
        titulo="Actividad registrada"
        nombre={state.valores?.nombre}
        dia={state.valores?.fecha}
        acciones={
          <>
            <EnlaceTransicion href="/socios" prefetch className={claseBoton("principal")}>
              Volver a la zona de socios
            </EnlaceTransicion>
            {/* <a> y no Link: recargar deja el formulario limpio
                (ver FormularioReserva). */}
            <a href="/socios/actividades/nueva" className={claseBoton("secundario")}>
              Registrar otra
            </a>
          </>
        }
      />
    );
  }

  // Para rellenar de nuevo los campos si hubo un error de validación.
  const v = state.valores ?? {};
  const e = state.errores ?? {};

  /** Pinta el mensaje de error de un campo, si tiene. */
  const Error = ({ campo }: { campo: string }) =>
    e[campo] ? (
      <p className={estilosCampo.error} role="alert">
        {e[campo]}
      </p>
    ) : null;

  // Fecha por defecto: la de hoy. Es solo una sugerencia — se puede cambiar
  // a mano, que es justamente el motivo de escribirla en el formulario.
  const hoy = new Date().toISOString().split("T")[0];

  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>Registrar actividad</h2>
        <MasInfo>
          <li>
            Quedas como responsable
            {discordNombre && ` (${discordNombre})`} de la actividad.
          </li>
          <li>El día es cuando ocurrió: puedes registrar una actividad pasada.</li>
          <li>
            En la lista solo aparecen quienes tienen el rol Socio en Discord. Se
            actualiza cada 5 minutos.
          </li>
          <li>Los DNI/NIE también se pueden separar con comas, y la letra puede ir en minúscula.</li>
        </MasInfo>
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
                <Link className={claseEnlace} href={state.enlace.href}>
                  {state.enlace.texto}
                </Link>
              </>
            )}
          </p>
        )}

        {/* --- Datos de la actividad --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos de la actividad</legend>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="nombre">
              Nombre de la actividad
            </label>
            <input
              className={estilosCampo.control}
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
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="tipo">
                Tipo de actividad
              </label>
              <span className={estilosCampo.lista}>
                <select
                  className={estilosCampo.control}
                  id="tipo"
                  name="tipo"
                  defaultValue={v.tipo ?? ""}
                  aria-invalid={!!e.tipo}
                >
                  <option value="" disabled>
                    Elige una opción
                  </option>
                  {TIPOS_ACTIVIDAD.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.etiqueta}
                    </option>
                  ))}
                </select>
              </span>
              <Error campo="tipo" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="fecha">
                Día de la actividad
              </label>
              {/*
                `defaultValue` y no `value`: es un campo no controlado.
                Si fuera `value`, React lo reescribiría en cada render y el
                usuario no podría escribir en él.
              */}
              <input
                className={estilosCampo.control}
                id="fecha"
                name="fecha"
                type="date"
                defaultValue={v.fecha ?? hoy}
                aria-invalid={!!e.fecha}
              />
              <Error campo="fecha" />
            </div>
          </div>
        </fieldset>

        {/* --- Participantes --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>
            Socios participantes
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
                <label key={s.discordId} className={estilosCampo.casilla}>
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

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="invitados">
              DNI/NIE de los invitados<span className={estilosCampo.opcional}> (opcional)</span>
            </label>
            <textarea
              className={estilosCampo.control}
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
            <p className={styles.hint}>Uno por línea. Tienen que estar dados de alta.</p>
          </div>
        </fieldset>

        <button
          type="submit"
          className={claseBoton("principal", { ancho: true })}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Guardando…" : "Guardar actividad"}
        </button>
      </form>
    </section>
  );
}
