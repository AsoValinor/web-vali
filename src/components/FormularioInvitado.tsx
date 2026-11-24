"use client";

// Componente de cliente: maneja el estado del formulario de ALTA de un
// invitado (enviando, errores, campos rellenos). La lógica pesada vive
// en el servidor, en la server action "guardarInvitado".
//
// A diferencia de la lista de socios (que sale de Discord), aquí NO se
// muestra a nadie: el invitado se identifica escribiendo su DNI/NIE.
import { useState, useActionState } from "react";
import Link from "next/link";
import { guardarInvitado } from "@/lib/actions-invitados";
import type { EstadoInvitado } from "@/lib/actions-invitados";
import { GENEROS_INVITADO } from "@/lib/validaciones";
import styles from "./formulario-invitado.module.css";

// Estado con el que empieza el formulario: sin errores, sin enviar.
// (No puede vivir en un archivo "use server": esos solo admite exports async.)
const ESTADO_INICIAL: EstadoInvitado = { ok: false };

/**
 * Formulario de alta de un invitado.
 *
 * Sin props: todo lo que necesita (sesión, validación, duplicados) se
 * resuelve en el servidor.
 */
export default function FormularioInvitado() {
  // `ronda` solo sirve para REINICIAR el formulario: al pulsar
  // "Registrar otro invitado" cambia la `key` del interno y React
  // monta una copia nueva, con el estado inicial de useActionState.
  const [ronda, setRonda] = useState(0);

  return (
    <FormularioInterno
      key={ronda}
      alRegistrarOtro={() => setRonda((r) => r + 1)}
    />
  );
}

function FormularioInterno({ alRegistrarOtro }: { alRegistrarOtro: () => void }) {
  const [state, formAction, pending] = useActionState(
    guardarInvitado,
    ESTADO_INICIAL
  );

  // Si ya está guardado, mostramos solo la confirmación.
  if (state.ok) {
    return (
      <section className={styles.wrapper} aria-live="polite">
        <div className={styles.success}>
          <span className={styles.successIcon}>✅</span>
          <h2 className={styles.successTitle}>Invitado registrado</h2>
          <p className={styles.successText}>{state.mensaje}</p>
          <div className={styles.successAcciones}>
            <button type="button" className={styles.submit} onClick={alRegistrarOtro}>
              Registrar otro invitado
            </button>
            <Link href="/socios" className={styles.successLink}>
              Volver a la zona de socios
            </Link>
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

  // Fecha por defecto: vacía a propósito. A diferencia del resto de
  // fechas del sitio, aquí NO sugerimos "hoy": rellenar por defecto la
  // fecha de nacimiento de un invitado sería casi siempre una errata.
  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>🎟️ Dar de alta a un invitado</h2>
        <p className={styles.subtitle}>
          Los invitados son personas <strong>no socias</strong> que asisten
          a una actividad. Regístralos aquí una sola vez y después, al
          apuntarlos a la actividad, solo tendrás que escribir su DNI/NIE.
        </p>
      </div>

      {/* `action` apunta a la server action; no usamos onSubmit */}
      <form action={formAction} className={styles.form} noValidate>
        {/* Mensaje general (duplicado o error de servidor) */}
        {state.mensaje && !state.ok && (
          <p className={styles.formError} role="alert">
            {state.mensaje}
          </p>
        )}

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Datos del invitado</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="dniNie">
              DNI/NIE <span aria-hidden="true">*</span>
            </label>
            <input
              className={styles.input}
              id="dniNie"
              name="dniNie"
              type="text"
              placeholder="12345678A"
              // La letra se puede escribir en minúscula: en la base de
              // datos se guarda en mayúsculas (lo normaliza la acción).
              autoCapitalize="characters"
              spellCheck={false}
              defaultValue={v.dniNie ?? ""}
              aria-invalid={!!e.dniNie}
            />
            <Error campo="dniNie" />
            <p className={styles.hint}>
              La letra puede ir en mayúscula o en minúscula; se guarda en
              mayúsculas. Este es el identificador del invitado: no puede
              repetirse.
            </p>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="nombreCompleto">
              Nombre completo <span aria-hidden="true">*</span>
            </label>
            <input
              className={styles.input}
              id="nombreCompleto"
              name="nombreCompleto"
              type="text"
              placeholder="María García López"
              defaultValue={v.nombreCompleto ?? ""}
              aria-invalid={!!e.nombreCompleto}
            />
            <Error campo="nombreCompleto" />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="fechaNacimiento">
                Fecha de nacimiento <span aria-hidden="true">*</span>
              </label>
              {/*
                `defaultValue` y no `value`: es un campo no controlado.
                Si fuera `value`, React lo reescribiría en cada render y
                el usuario no podría escribir en él.
              */}
              <input
                className={styles.input}
                id="fechaNacimiento"
                name="fechaNacimiento"
                type="date"
                defaultValue={v.fechaNacimiento ?? ""}
                aria-invalid={!!e.fechaNacimiento}
              />
              <Error campo="fechaNacimiento" />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="genero">
                Género <span aria-hidden="true">*</span>
              </label>
              <select
                className={styles.select}
                id="genero"
                name="genero"
                defaultValue={v.genero ?? ""}
                aria-invalid={!!e.genero}
              >
                <option value="" disabled>
                  -- Selecciona una opción --
                </option>
                {GENEROS_INVITADO.map((g) => (
                  <option key={g.valor} value={g.valor}>
                    {g.etiqueta}
                  </option>
                ))}
              </select>
              <Error campo="genero" />
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="codigoPostal">
              Código postal <span aria-hidden="true">*</span>
            </label>
            <input
              className={styles.input}
              id="codigoPostal"
              name="codigoPostal"
              type="text"
              inputMode="numeric"
              maxLength={5}
              placeholder="28013"
              defaultValue={v.codigoPostal ?? ""}
              aria-invalid={!!e.codigoPostal}
            />
            <Error campo="codigoPostal" />
            <p className={styles.hint}>5 dígitos, por ejemplo 28013.</p>
          </div>
        </fieldset>

        <button
          type="submit"
          className={styles.submit}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Guardando…" : "Registrar invitado"}
        </button>

        <p className={styles.note}>
          Cualquier socio puede registrar invitados. El DNI/NIE no se
          muestra en las listas de actividades: solo lo escribe quien
          apunta al invitado.
        </p>
      </form>
    </section>
  );
}
