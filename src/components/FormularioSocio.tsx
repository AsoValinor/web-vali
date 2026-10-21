"use client";

// Componente de cliente: maneja el estado del formulario (enviando,
// errores, campos rellenos). La lógica pesada vive en el servidor,
// en la server action "enviarSolicitudSocio".
import { useActionState } from "react";
import { enviarSolicitudSocio } from "@/lib/actions";
import type { EstadoFormulario } from "@/lib/actions";
import { TIPOS_SOCIO } from "@/lib/validaciones";
import styles from "./formulario-socio.module.css";

// Estado con el que empieza el formulario: sin errores, sin enviar.
// (No puede vivir en el archivo "use server": ese solo admite exports async.)
const ESTADO_INICIAL: EstadoFormulario = { ok: false };

/**
 * Formulario de solicitud de alta.
 * Solo lo ve un usuario que ha iniciado sesión y NO tiene el rol Socio.
 * El usuario de Discord no se pide aquí: lo lee la acción de servidor
 * directamente de la sesión.
 */
export default function FormularioSocio({ discordNombre }: { discordNombre?: string }) {
  const [state, formAction, pending] = useActionState(
    enviarSolicitudSocio,
    ESTADO_INICIAL
  );

  // Si ya está enviada y aceptada, mostramos solo la confirmación.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <span className={styles.successIcon}>✅</span>
          <h2 className={styles.successTitle}>Solicitud enviada</h2>
          <p className={styles.successText}>{state.mensaje}</p>
        </div>
      </section>
    );
  }

  // Para rellenar de nuevo los campos si hubo un error de validación.
  const v = state.valores ?? {};
  const e = state.errores ?? {};

  // Edad mínima de 16 años -> la fecha máxima que se puede elegir.
  const hoy = new Date();
  const fechaMaxima = new Date(hoy.getFullYear() - 16, hoy.getMonth(), hoy.getDate())
    .toISOString()
    .split("T")[0];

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
        <h2 className={styles.title}>📝 Solicitud de alta</h2>
        <p className={styles.subtitle}>
          Rellena estos datos y la junta revisará tu solicitud.
          {discordNombre && (
            <>
              {" "}
              Se asociará a tu cuenta de Discord{" "}
              <strong className={styles.discordName}>{discordNombre}</strong>.
            </>
          )}
        </p>
      </div>

      {/* `action` apunta a la server action; no usamos onSubmit */}
      <form action={formAction} className={styles.form} noValidate>
        {/* Mensaje general (ya enviada / error de servidor) */}
        {state.mensaje && !state.ok && (
          <p className={styles.formError} role="alert">
            {state.mensaje}
          </p>
        )}

        {/* --- Datos personales --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos personales</legend>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="nombre">
                Nombre <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
                id="nombre"
                name="nombre"
                type="text"
                defaultValue={v.nombre ?? ""}
                autoComplete="given-name"
                aria-invalid={!!e.nombre}
              />
              <Error campo="nombre" />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="apellidos">
                Apellidos <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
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
            <div className={styles.field}>
              <label className={styles.label} htmlFor="dniNie">
                DNI / NIE <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
                id="dniNie"
                name="dniNie"
                type="text"
                placeholder="12345678A"
                defaultValue={v.dniNie ?? ""}
                aria-invalid={!!e.dniNie}
              />
              <Error campo="dniNie" />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="fechaNacimiento">
                Fecha de nacimiento <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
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
            <div className={styles.field}>
              <label className={styles.label} htmlFor="email">
                Email <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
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

            <div className={styles.field}>
              <label className={styles.label} htmlFor="telefono">
                Teléfono <span aria-hidden="true">*</span>
              </label>
              <input
                className={styles.input}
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
          <div className={styles.field}>
            <label className={styles.label} htmlFor="tipoSocio">
              Elige tu cuota <span aria-hidden="true">*</span>
            </label>
            <select
              className={styles.select}
              id="tipoSocio"
              name="tipoSocio"
              defaultValue={v.tipoSocio ?? ""}
              aria-invalid={!!e.tipoSocio}
            >
              <option value="" disabled>
                -- Selecciona una opción --
              </option>
              {TIPOS_SOCIO.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.etiqueta} — {t.descripcion}
                </option>
              ))}
            </select>
            <Error campo="tipoSocio" />
          </div>
        </fieldset>

        {/* --- Las 3 preguntas --- */}
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Unas preguntas</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="comoNosConociste">
              ¿Cómo nos has conocido? ¿En qué actividades de la asociación has
              participado? <span aria-hidden="true">*</span>
            </label>
            <textarea
              className={styles.textarea}
              id="comoNosConociste"
              name="comoNosConociste"
              rows={3}
              defaultValue={v.comoNosConociste ?? ""}
              aria-invalid={!!e.comoNosConociste}
            />
            <Error campo="comoNosConociste" />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="porqueQuieres">
              ¿Por qué quieres asociarte? ¿Qué es lo que más te interesa de la
              asociación? <span aria-hidden="true">*</span>
            </label>
            <textarea
              className={styles.textarea}
              id="porqueQuieres"
              name="porqueQuieres"
              rows={3}
              defaultValue={v.porqueQuieres ?? ""}
              aria-invalid={!!e.porqueQuieres}
            />
            <Error campo="porqueQuieres" />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="presentacion">
              (Opcional) Preséntate. Convence a esos socios que aún no te
              conocen.
            </label>
            <textarea
              className={styles.textarea}
              id="presentacion"
              name="presentacion"
              rows={3}
              defaultValue={v.presentacion ?? ""}
              aria-invalid={!!e.presentacion}
            />
            <Error campo="presentacion" />
          </div>
        </fieldset>

        <button
          type="submit"
          className={styles.submit}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Enviando…" : "Enviar solicitud"}
        </button>

        <p className={styles.note}>
          Tus datos se usan únicamente para gestionar tu alta en la
          asociación.
        </p>
      </form>
    </section>
  );
}
