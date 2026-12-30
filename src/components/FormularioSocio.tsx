"use client";

// Componente de cliente: maneja el estado del formulario (enviando,
// errores, campos rellenos). La lógica pesada vive en el servidor,
// en la server action "enviarSolicitudSocio".
import { useActionState } from "react";
import { enviarSolicitudSocio } from "@/lib/actions";
import type { EstadoFormulario } from "@/lib/actions";
import { TIPOS_SOCIO } from "@/lib/validaciones";
import { claseBoton } from "@/components/boton";
import MasInfo from "@/components/MasInfo";
import estilosCampo from "./campo.module.css";
import styles from "./formulario-socio.module.css";

// Estado con el que empieza el formulario: sin errores, sin enviar.
// (No puede vivir en el archivo "use server": ese solo admite exports async.)
const ESTADO_INICIAL: EstadoFormulario = { ok: false };

/**
 * Formulario de solicitud de alta.
 * Solo lo ve un usuario que ha iniciado sesión y NO tiene el rol Socio.
 * El usuario de Discord no se pide aquí: lo lee la acción de servidor
 * directamente de la sesión.
 *
 * Cómo funciona por dentro (patrón que siguen TODOS los formularios
 * del proyecto):
 *
 *   1. `useActionState(enviarSolicitudSocio, ESTADO_INICIAL)` enlaza el
 *      <form> con la server action y guarda SU devolución en `state`.
 *   2. La validación de verdad está en el servidor (lib/validaciones.ts
 *      + la propia action). Aquí NO se comprueba nada: cualquiera puede
 *      enviar el formulario a mano, así que fíate siempre del servidor.
 *   3. Si hay errores, la action devuelve `{ ok, errores, valores }`:
 *      - `errores`: mensaje por campo, pintado por el helper <Error/>.
 *      - `valores`: lo que el usuario había escrito, para no perderlo.
 *   4. `pending` es true mientras la petición está en vuelo: se usa
 *      para deshabilitar el botón y evitar dobles envíos.
 *
 * Por eso los inputs usan `defaultValue` (campo NO controlado): si
 * fueran `value`, React los reescribiría en cada render y el usuario
 * no podría escribir. El valor "se reaprovecha" solo tras un error.
 */
export default function FormularioSocio({ discordNombre }: { discordNombre?: string }) {
  const [state, formAction, pending] = useActionState(
    enviarSolicitudSocio,
    ESTADO_INICIAL
  );

  // Si ya está enviada y aceptada, mostramos solo la confirmación.
  // `aria-live="polite"`: los lectores de pantalla anuncian el cambio
  // sin interrumpir lo que estuviera leyendo.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <h2 className={styles.successTitle}>Solicitud enviada</h2>
          <p className={styles.successText}>{state.mensaje}</p>
        </div>
      </section>
    );
  }

  // Para rellenar de nuevo los campos si hubo un error de validación.
  const v = state.valores ?? {};
  const e = state.errores ?? {};

  // Edad mínima de 16 años -> la fecha máxima que se puede elegir en el
  // calendario. OJO: es solo una SUGESTIÓN del navegador (atributo
  // `max`); quien envíe el formulario a mano se salta esto, por lo que
  // la cifra que manda es EDAD_MINIMA en lib/validaciones.ts (ahora
  // mismo 14). Si queréis que coincidan, cambiadlas en los dos sitios.
  const hoy = new Date();
  const fechaMaxima = new Date(hoy.getFullYear() - 16, hoy.getMonth(), hoy.getDate())
    .toISOString()
    .split("T")[0];

  /**
   * Pinta el mensaje de error de un campo, si tiene.
   * Se define como componente para poder usarlo como <Error campo="x" />
   * y que quede igual de legible que el resto del JSX.
   */
  const Error = ({ campo }: { campo: string }) =>
    e[campo] ? (
      <p className={estilosCampo.error} role="alert">
        {e[campo]}
      </p>
    ) : null;

  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>Solicitud de alta</h2>
        <MasInfo>
          <li>La junta revisará tu solicitud.</li>
          <li>
            Se asociará a tu cuenta de Discord
            {discordNombre && ` (${discordNombre})`}.
          </li>
        </MasInfo>
      </div>

      {/*
        `action` apunta a la server action; no usamos onSubmit porque
        el envío lo gestiona React (useActionState) y así funciona
        también con JavaScript desactivado.

        `noValidate`: desactivamos la validación del navegador para que
        los mensajes sean SIEMPRE los del servidor (los mismos en todos
        los idiomas/dispositivos) y no haya dos fuentes de verdad.
      */}
      <form action={formAction} className={styles.form} noValidate>
        {/* Mensaje general (ya enviada / error de servidor) */}
        {state.mensaje && !state.ok && (
          <p className={styles.formError} role="alert">
            {state.mensaje}
          </p>
        )}

        {/* --- Datos personales ---
            Cada campo lleva:
              - `id` + `<label htmlFor>`: etiqueta ligada al input
                (al pinchar en el texto entra el cursor) y accesible.
              - `defaultValue={v.campo ?? ""}`: lo reescrito tras un
                error de validación, vacío la primera vez.
              - `aria-invalid`: lo usan el CSS (borde rojo) y los
                lectores de pantalla para señalar el campo fallido.
              - `<Error campo="..." />`: el mensaje que devolvió el
                servidor. Si no hay error, no pinta nada.
        */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos personales</legend>

          <div className={styles.row}>
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="nombre">
                Nombre
              </label>
              <input
                className={estilosCampo.control}
                id="nombre"
                name="nombre"
                type="text"
                defaultValue={v.nombre ?? ""}
                autoComplete="given-name"
                aria-invalid={!!e.nombre}
              />
              <Error campo="nombre" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="apellidos">
                Apellidos
              </label>
              <input
                className={estilosCampo.control}
                id="apellidos"
                name="apellidos"
                type="text"
                defaultValue={v.apellidos ?? ""}
                autoComplete="family-name"
                aria-invalid={!!e.apellidos}
              />
              <Error campo="apellidos" />
            </div>
          </div>

          <div className={styles.row}>
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="dniNie">
                DNI / NIE
              </label>
              <input
                className={estilosCampo.control}
                id="dniNie"
                name="dniNie"
                type="text"
                placeholder="12345678A"
                defaultValue={v.dniNie ?? ""}
                aria-invalid={!!e.dniNie}
              />
              <Error campo="dniNie" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="fechaNacimiento">
                Fecha de nacimiento
              </label>
              <input
                className={estilosCampo.control}
                id="fechaNacimiento"
                name="fechaNacimiento"
                type="date"
                max={fechaMaxima}
                defaultValue={v.fechaNacimiento ?? ""}
                aria-invalid={!!e.fechaNacimiento}
              />
              <Error campo="fechaNacimiento" />
            </div>
          </div>
        </fieldset>

        {/* --- Contacto --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Contacto</legend>

          <div className={styles.row}>
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="email">
                Email
              </label>
              <input
                className={estilosCampo.control}
                id="email"
                name="email"
                type="email"
                placeholder="tu@email.com"
                defaultValue={v.email ?? ""}
                autoComplete="email"
                aria-invalid={!!e.email}
              />
              <Error campo="email" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="telefono">
                Teléfono
              </label>
              <input
                className={estilosCampo.control}
                id="telefono"
                name="telefono"
                type="tel"
                placeholder="612345678"
                defaultValue={v.telefono ?? ""}
                autoComplete="tel"
                aria-invalid={!!e.telefono}
              />
              <Error campo="telefono" />
            </div>
          </div>
        </fieldset>

        {/* --- Tipo de socio --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Tipo de socio</legend>
          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="tipoSocio">
              Elige tu cuota
            </label>
            <span className={estilosCampo.lista}>
              <select
                className={estilosCampo.control}
                id="tipoSocio"
                name="tipoSocio"
                defaultValue={v.tipoSocio ?? ""}
                aria-invalid={!!e.tipoSocio}
              >
                <option value="" disabled>
                  Elige una opción
                </option>
                {TIPOS_SOCIO.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.etiqueta} — {t.descripcion}
                  </option>
                ))}
              </select>
            </span>
            <Error campo="tipoSocio" />
          </div>
        </fieldset>

        {/* --- Las 3 preguntas --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Unas preguntas</legend>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="comoNosConociste">
              ¿Cómo nos has conocido? ¿En qué actividades de la asociación has
              participado?
            </label>
            <textarea
              className={estilosCampo.control}
              id="comoNosConociste"
              name="comoNosConociste"
              rows={3}
              defaultValue={v.comoNosConociste ?? ""}
              aria-invalid={!!e.comoNosConociste}
            />
            <Error campo="comoNosConociste" />
          </div>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="porqueQuieres">
              ¿Por qué quieres asociarte? ¿Qué es lo que más te interesa de la
              asociación?
            </label>
            <textarea
              className={estilosCampo.control}
              id="porqueQuieres"
              name="porqueQuieres"
              rows={3}
              defaultValue={v.porqueQuieres ?? ""}
              aria-invalid={!!e.porqueQuieres}
            />
            <Error campo="porqueQuieres" />
          </div>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="presentacion">
              Preséntate. Convence a esos socios que aún no te
              conocen.<span className={estilosCampo.opcional}> (opcional)</span>
            </label>
            <textarea
              className={estilosCampo.control}
              id="presentacion"
              name="presentacion"
              rows={3}
              defaultValue={v.presentacion ?? ""}
              aria-invalid={!!e.presentacion}
            />
            <Error campo="presentacion" />
          </div>
        </fieldset>

        {/* Mientras `pending`, el botón se deshabilita: si el socio
            pulsa dos veces seguidas no se envía la solicitud dos veces. */}
        <button
          type="submit"
          className={claseBoton("principal", { ancho: true })}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Enviando…" : "Enviar solicitud"}
        </button>

        {/* Aviso de privacidad: los datos solo se usan para el alta
            (y la junta solo ve lo que la página decide mostrar). */}
        <p className={styles.note}>
          Tus datos se usan únicamente para gestionar tu alta en la
          asociación.
        </p>
      </form>
    </section>
  );
}
