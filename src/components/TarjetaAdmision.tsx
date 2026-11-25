"use client";

// Tarjeta de una solicitud dentro del panel de admisiones.
//
// Es un componente de cliente porque contiene el formulario de voto
// (usa useActionState para el estado de "enviando" y los errores).
//
// IMPORTANTE: los datos que llegan aquí ya vienen filtrados desde la
// página. El ID de quien votó NUNCA se pasa al cliente, así que no
// puede filtrarse ni en el HTML ni en el JavaScript.
import { useActionState, useState } from "react";
import {
  votarEnContra,
  reactivarVotacion,
  marcarTramitada,
} from "@/lib/actions-admision";
import type { EstadoVoto, SolicitudVisible } from "@/lib/admision";
import { ETIQUETAS_TIPO } from "@/lib/admision";
import styles from "./tarjeta-admision.module.css";

/** Estado inicial del formulario de voto (para useActionState). */
const ESTADO_VOTO: EstadoVoto = { ok: false };

function formatearFecha(fecha: Date): string {
  return new Date(fecha).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
/**
 * Cuenta los días que quedan hasta el cierre de la votación.
 * `Math.max(0, ...)`: si la fecha ya pasó devuelve 0, nunca negativo.
 */
function diasRestantes(fechaLimite: Date): number {
  const ms = new Date(fechaLimite).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export default function TarjetaAdmision({
  solicitud,
  puedeVotar,
  esJunta,
  votosParaRechazar,
  yaVotado = false,
}: {
  solicitud: SolicitudVisible;
  /** false cuando la tarjeta está en la lista de "reactivables". */
  puedeVotar: boolean;
  esJunta: boolean;
  votosParaRechazar: number;
  /**
   * true si YA voté en contra de esta solicitud. Un socio solo puede votar
   * una vez cada solicitud, así que en ese caso se oculta el botón y se
   * avisa. (Solo se comprueban LOS PROPIOS votos: no rompe el anonimato.)
   */
  yaVotado?: boolean;
}) {
  const [state, formAction, pending] = useActionState(votarEnContra, ESTADO_VOTO);
  const [mostrarForm, setMostrarForm] = useState(false);

  const dias = diasRestantes(solicitud.fechaLimite);
  const votos = solicitud.votos;
  const yaRechazada = solicitud.estado === "RECHAZADA";

  // Mensaje de esta tarjeta concreta (las acciones devuelven el id).
  const mensaje =
    state.solicitudId === solicitud.id && state.mensaje ? state.mensaje : null;

  return (
    <article className={styles.tarjeta}>
      {/* --- Cabecera: quién es --- */}
      <header className={styles.cabecera}>
        <div>
          <h3 className={styles.nombre}>
            {solicitud.nombre} {solicitud.apellidos}
          </h3>
          <span className={styles.tipo}>
            {ETIQUETAS_TIPO[solicitud.tipoSocio] ?? solicitud.tipoSocio}
          </span>
        </div>

        <div className={styles.meta}>
          {yaRechazada ? (
            <span className={styles.badgeRechazada}>Rechazada</span>
          ) : (
            <span className={styles.badge}>
              ⏳ {dias} {dias === 1 ? "día" : "días"} restantes
            </span>
          )}
          <span
            className={
              votos.length >= votosParaRechazar
                ? styles.contadorRojo
                : styles.contador
            }
          >
            {votos.length}/{votosParaRechazar} votos en contra
          </span>
        </div>
      </header>

      {/* --- Las 3 respuestas (lo único que se muestra del formulario) --- */}
      <div className={styles.respuestas}>
        <div className={styles.pregunta}>
          <span className={styles.preguntaLabel}>
            ¿Cómo nos has conocido? ¿En qué actividades has participado?
          </span>
          <p className={styles.respuesta}>{solicitud.comoNosConociste}</p>
        </div>

        <div className={styles.pregunta}>
          <span className={styles.preguntaLabel}>
            ¿Por qué quieres asociarte? ¿Qué te interesa?
          </span>
          <p className={styles.respuesta}>{solicitud.porqueQuieres}</p>
        </div>

        {solicitud.presentacion && (
          <div className={styles.pregunta}>
            <span className={styles.preguntaLabel}>
              Presentación (opcional)
            </span>
            <p className={styles.respuesta}>{solicitud.presentacion}</p>
          </div>
        )}
      </div>

      {/* --- Motivos de los votos en contra (anónimos) --- */}
      {votos.length > 0 && (
        <div className={styles.motivos}>
          <span className={styles.motivosTitle}>
            Motivos aportados (anónimos)
          </span>
          <ul className={styles.motivosLista}>
            {votos.map((v, i) => (
              <li key={i} className={styles.motivo}>
                “{v.motivo}”
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* --- Acciones --- */}
      <div className={styles.acciones}>
        {puedeVotar && !yaRechazada && !yaVotado && (
          <button
            type="button"
            className={styles.btnContra}
            onClick={() => setMostrarForm((v) => !v)}
            aria-expanded={mostrarForm}
          >
            {mostrarForm ? "Cancelar" : "✕ Votar en contra"}
          </button>
        )}

        {/* Ya emití mi voto aquí: no puedo repetir, así que solo aviso. */}
        {puedeVotar && !yaRechazada && yaVotado && (
          <span className={styles.yaVotado}>
            ✓ Ya votaste en contra — no puedes volver a votar
          </span>
        )}

        {/* Acciones de la JUNTA. OJO: estas dos NO usan useActionState:
            son `<form action={() => ...}>` a pelo, así que su resultado
            no se pinta aquí (no llega a `state`): el efecto visible es
            que la página se refresca con revalidatePath y la tarjeta
            cambia de estado. Solo el voto en contra, que sí necesita
            mostrar un error de campo, va con useActionState. */}
        {esJunta && yaRechazada && dias > 0 && (
          <form action={() => reactivarVotacion(solicitud.id)}>
            <button type="submit" className={styles.btnJunta}>
              ♻️ Reactivar votación
            </button>
          </form>
        )}

        {esJunta && !yaRechazada && (
          <form action={() => marcarTramitada(solicitud.id)}>
            <button type="submit" className={styles.btnAceptar}>
              ✓ Marcar como tramitada
            </button>
          </form>
        )}
      </div>

      {/* --- Formulario de voto en contra --- */}
      {puedeVotar && !yaRechazada && !yaVotado && mostrarForm && (
        <form action={formAction} className={styles.formVoto} noValidate>
          {/* El campo oculto le dice a la acción a qué solicitud va. */}
          <input type="hidden" name="solicitudId" value={solicitud.id} />

          <label className={styles.labelVoto} htmlFor={`motivo-${solicitud.id}`}>
            Motivo del voto en contra (obligatorio y anónimo)
          </label>
          <textarea
            className={styles.textareaVoto}
            id={`motivo-${solicitud.id}`}
            name="motivo"
            rows={3}
            placeholder="Explica por qué no crees que deba entrar. Solo se guarda el texto, no tu identidad."
          />

          {mensaje && (
            <p
              className={state.ok ? styles.msgOk : styles.msgError}
              role="alert"
            >
              {mensaje}
            </p>
          )}

          <button type="submit" className={styles.btnConfirmar} disabled={pending}>
            {pending ? "Enviando…" : "Confirmar voto en contra"}
          </button>
        </form>
      )}

      {/* Mensajes de reactivar / tramitar (esos no son useActionState) */}
      {mensaje && !mostrarForm && (
        <p className={state.ok ? styles.msgOk : styles.msgError} role="alert">
          {mensaje}
        </p>
      )}
    </article>
  );
}
