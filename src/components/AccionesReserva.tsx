import Link from "next/link";
import type { ReservaVista } from "@/lib/reservas";
import BotonCancelarReserva from "@/components/BotonCancelarReserva";
import { claseBoton } from "@/components/boton";
import styles from "./listado-reservas.module.css";

/**
 * Botones de una reserva, comunes a las dos vistas. No pinta nada si quien
 * mira no puede tocarla. Es solo cortesía visual: el permiso de verdad lo
 * comprueban las server actions.
 */
export default function AccionesReserva({ reserva }: { reserva: ReservaVista }) {
  if (!reserva.esMia && !reserva.puedeCancelar) return null;

  return (
    <div className={styles.acciones}>
      {reserva.esMia && (
        <Link
          href={`/socios/reservas/editar/${reserva.id}`}
          className={claseBoton("secundario")}
        >
          Modificar
        </Link>
      )}
      {reserva.puedeCancelar && (
        <BotonCancelarReserva id={reserva.id} nombre={reserva.nombre} />
      )}
    </div>
  );
}
