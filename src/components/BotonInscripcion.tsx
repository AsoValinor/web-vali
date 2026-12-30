"use client";

// Componente de cliente solo por el ESTADO del botón: mientras la
// apuesta viaja al servidor se deshabilita ("Apuntando…") y, si el
// servidor la rechaza (p. ej. la última plaza se acaba de llenar), el
// motivo se pinta debajo del propio botón.
//
// La comprobación de VERDAD (¿quedan plazas?, ¿ya estaba apuntado?,
// ¿ya pasó la actividad?) está en la server action `apuntarseActividad`,
// que es quien lee la sesión y la base de datos. Aquí solo se pinta.
//
// El desapunte no necesita estado: es una acción normal sin devolución
// (igual que BotonCancelarReserva); la feedback es que el botón vuelve a
// "Apuntarse" cuando la página se refresca.
import { useActionState } from "react";
import {
  apuntarseActividad,
  desapuntarseActividad,
} from "@/lib/actions-actividades";
import type { EstadoInscripcion } from "@/lib/actions-actividades";
import { claseBoton } from "@/components/boton";
import Flecha from "@/components/Flecha";
import styles from "./boton-inscripcion.module.css";

const ESTADO_INICIAL: EstadoInscripcion = { ok: false };

export default function BotonInscripcion({
  actividadId,
  apuntado,
  plazasLibres,
}: {
  actividadId: string;
  /** true si el socio de la sesión ya sale en la lista. */
  apuntado: boolean;
  /** Huecos que quedan. null = la actividad no tiene tope. */
  plazasLibres: number | null;
}) {
  const [state, formAction, pending] = useActionState(
    apuntarseActividad,
    ESTADO_INICIAL
  );

  // --- Ya está apuntado: el estado es un texto y QUITARSE, un botón ----
  if (apuntado) {
    return (
      <div className={styles.apuntado}>
        <p className={styles.estado}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10.5l4 4 8-9" />
          </svg>
          Apuntado
        </p>
        <form action={desapuntarseActividad} className={styles.form}>
          {/* El id viaja oculto; aunque alguien lo cambie a mano, la action
              solo lo usa para buscar la actividad: quién se desapunta sale
              SIEMPRE de la sesión. */}
          <input type="hidden" name="id" value={actividadId} />
          <button type="submit" className={claseBoton("peligro")}>
            Desapuntarse
          </button>
        </form>
      </div>
    );
  }

  // Sin huecos no hay nada que pulsar; la tarjeta ya dice "Plazas completas".
  if (plazasLibres === 0) return null;

  // --- Apuntarse ------------------------------------------------------
  return (
    <div className={styles.grupo}>
      <form action={formAction} className={styles.form}>
        <input type="hidden" name="id" value={actividadId} />
        <button
          type="submit"
          className={claseBoton("principal")}
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Apuntando…" : "Apuntarse"}
          {!pending && <Flecha />}
        </button>
      </form>

      {/* Solo se muestran los RECHAZOS: el éxito se ve solo, porque el
          botón deja paso a "Apuntado" y tu nombre aparece en la lista. */}
      {state.mensaje && !state.ok && (
        <p className={styles.aviso} role="alert">
          {state.mensaje}
        </p>
      )}
    </div>
  );
}
