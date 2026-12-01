"use client";

// Componente de cliente: maneja el estado del formulario (enviando,
// errores, campos rellenos). La lógica pesada vive en el servidor, en la
// server action "crearActividadAbierta".
//
// A DIFFERENCIA de FormularioActividad, aquí NO hay lista de socios ni
// cuadro de invitados: los participantes se apuntan solos desde el
// listado. Por eso este formulario no necesita ningún dato del servidor
// (ni token de Discord): se puede montar sin pasarle props.
//
// Los estilos se reutilizan de formulario-actividad.module.css: las
// clases base (wrapper, form, field, input...) son idénticas en los dos
// formularios y así no se duplica la CSS.
import { useActionState } from "react";
import Link from "next/link";
import { crearActividadAbierta } from "@/lib/actions-actividades";
import type { EstadoActividad } from "@/lib/actions-actividades";
import { TIPOS_ACTIVIDAD } from "@/lib/validaciones";
import styles from "./formulario-actividad.module.css";

// Estado con el que empieza el formulario: sin errores, sin enviar.
// (No puede vivir en un archivo "use server": esos solo admite exports async.)
const ESTADO_INICIAL: EstadoActividad = { ok: false };

/**
 * Formulario de NUEVA actividad abierta al apuntarse.
 *
 * Mismo patrón que el resto de formularios del proyecto:
 *
 *   1. `useActionState(crearActividadAbierta, ESTADO_INICIAL)` enlaza el
 *      <form> con la server action y guarda SU devolución en `state`.
 *   2. La validación de verdad está en el servidor (lib/validaciones.ts
 *      → validarFormularioActividadAbierta + la action). Aquí no se
 *      comprueba nada: cualquiera puede enviar el formulario a mano.
 *   3. La action devuelve `{ ok, errores, valores, mensaje? }`.
 *   4. `pending` deshabilita el botón mientras la petición está en vuelo.
 *   5. Los campos usan `defaultValue` (no controlados).
 */
export default function FormularioActividadAbierta({
  discordNombre,
}: {
  /** El usuario de Discord de quien lo rellena; solo se muestra como
   *  aviso. El responsable real lo lee la acción desde la sesión. */
  discordNombre?: string;
}) {
  const [state, formAction, pending] = useActionState(
    crearActividadAbierta,
    ESTADO_INICIAL
  );

  // Si ya está creada, mostramos solo la confirmación. El listado de
  // aquí debajo se ha refrescado con la actividad recién creada.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <span className={styles.successIcon}>🎉</span>
          <h2 className={styles.successTitle}>Actividad creada</h2>
          <p className={styles.successText}>{state.mensaje}</p>
          <Link className={styles.successLink} href="/socios/actividades/abiertas">
            Ver las actividades abiertas →
          </Link>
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

  // Fecha por defecto: la de hoy. Es solo una sugerencia — una actividad
  // se anuncia normalmente para dentro de unos días.
  const hoy = new Date().toISOString().split("T")[0];

  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>🎉 Crear actividad</h2>
        <p className={styles.subtitle}>
          Describe qué vas a organizar y ponle tope de plazas: el resto de
          socios se apuntará desde el listado de aquí abajo.
          {discordNombre && (
            <>
              {" "}
              Quedará anunciada a nombre de{" "}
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
          </p>
        )}

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos de la actividad</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="nombre">
              Título de la actividad <span aria-hidden="true">*</span>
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
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="descripcion">
              Descripción <span aria-hidden="true">*</span>
            </label>
            <textarea
              className={styles.textarea}
              id="descripcion"
              name="descripcion"
              rows={4}
              placeholder="¿De qué va? Dónde es, qué hace falta traer, a quién va dirigido…"
              defaultValue={v.descripcion ?? ""}
              aria-invalid={!!e.descripcion}
            />
            <Error campo="descripcion" />
            <p className={styles.hint}>
              Es lo único que lee el resto de socios antes de apuntarse:
              cuanta más claridad, más apuntes.
            </p>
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
                Mientras no pase ese día, el resto de socios podrá
                apuntarse.
              </p>
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="topePlazas">
              Tope de plazas
            </label>
            <input
              className={styles.input}
              id="topePlazas"
              name="topePlazas"
              type="number"
              min={1}
              max={500}
              inputMode="numeric"
              placeholder="12"
              defaultValue={v.topePlazas ?? ""}
              aria-invalid={!!e.topePlazas}
            />
            <Error campo="topePlazas" />
            <p className={styles.hint}>
              Número máximo de socios apuntados. Déjalo vacío si no quieres
              límite. Solo cuenta socios: los invitados se apuntan aparte.
            </p>
          </div>
        </fieldset>

        <button
          type="submit"
          className={styles.submit}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Creando…" : "Crear actividad"}
        </button>

        <p className={styles.note}>
          Una vez creada, aparecerá abajo en el listado para que el resto de
          socios se apunten.
        </p>
      </form>
    </section>
  );
}
