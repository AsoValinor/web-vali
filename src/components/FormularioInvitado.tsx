"use client";

// Componente de cliente: maneja el estado del formulario de ALTA de un
// invitado (enviando, errores, campos rellenos). La lógica pesada vive
// en el servidor, en la server action "guardarInvitado".
//
// A diferencia de la lista de socios (que sale de Discord), aquí NO se
// muestra a nadie: el invitado se identifica escribiendo su DNI/NIE.
import { useState, useActionState } from "react";
import { guardarInvitado } from "@/lib/actions-invitados";
import type { EstadoInvitado } from "@/lib/actions-invitados";
import { GENEROS_INVITADO } from "@/lib/validaciones";
import { claseBoton } from "@/components/boton";
import MasInfo from "@/components/MasInfo";
import estilosCampo from "./campo.module.css";
import EnlaceTransicion from "@/components/EnlaceTransicion";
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
          <h2 className={styles.successTitle}>Invitado registrado</h2>
          <p className={styles.successText}>{state.mensaje}</p>
          <div className={styles.successAcciones}>
            <button type="button" className={claseBoton("principal")} onClick={alRegistrarOtro}>
              Registrar otro invitado
            </button>
            <EnlaceTransicion href="/socios" prefetch className={claseBoton("secundario")}>
              Volver a la zona de socios
            </EnlaceTransicion>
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
      <p className={estilosCampo.error} role="alert">
        {e[campo]}
      </p>
    ) : null;

  // Fecha por defecto: vacía a propósito. A diferencia del resto de
  // fechas del sitio, aquí NO sugerimos "hoy": rellenar por defecto la
  // fecha de nacimiento de un invitado sería casi siempre una errata.
  return (
    <section className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>Dar de alta a un invitado</h2>
        <MasInfo>
          <li>Un invitado es una persona no socia que viene a una actividad.</li>
          <li>Se registra una sola vez. Después, para apuntarlo, basta con su DNI/NIE.</li>
          <li>El DNI/NIE no se puede repetir. La letra puede ir en minúscula.</li>
          <li>El DNI/NIE no se muestra en las listas de actividades: solo lo escribe quien apunta al invitado.</li>
        </MasInfo>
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

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="dniNie">
              DNI/NIE
            </label>
            <input
              className={estilosCampo.control}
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
          </div>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="nombreCompleto">
              Nombre completo
            </label>
            <input
              className={estilosCampo.control}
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
            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="fechaNacimiento">
                Fecha de nacimiento
              </label>
              {/*
                `defaultValue` y no `value`: es un campo no controlado.
                Si fuera `value`, React lo reescribiría en cada render y
                el usuario no podría escribir en él.
              */}
              <input
                className={estilosCampo.control}
                id="fechaNacimiento"
                name="fechaNacimiento"
                type="date"
                defaultValue={v.fechaNacimiento ?? ""}
                aria-invalid={!!e.fechaNacimiento}
              />
              <Error campo="fechaNacimiento" />
            </div>

            <div className={estilosCampo.campo}>
              <label className={estilosCampo.etiqueta} htmlFor="genero">
                Género
              </label>
              <span className={estilosCampo.lista}>
                <select
                  className={estilosCampo.control}
                  id="genero"
                  name="genero"
                  defaultValue={v.genero ?? ""}
                  aria-invalid={!!e.genero}
                >
                  <option value="" disabled>
                    Elige una opción
                  </option>
                  {GENEROS_INVITADO.map((g) => (
                    <option key={g.valor} value={g.valor}>
                      {g.etiqueta}
                    </option>
                  ))}
                </select>
              </span>
              <Error campo="genero" />
            </div>
          </div>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="codigoPostal">
              Código postal
            </label>
            <input
              className={estilosCampo.control}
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
          </div>
        </fieldset>

        <button
          type="submit"
          className={claseBoton("principal", { ancho: true })}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Guardando…" : "Registrar invitado"}
        </button>
      </form>
    </section>
  );
}
