"use client";

// Componente de cliente solo por el `confirm()`: antes de mandar la
// cancelación al servidor preguntamos "¿de verdad?". Sin eso, un clic
// torcido borraría la reserva sin vuelta atrás.
//
// La comprobación de PERMISO no está aquí: está en la server action
// (cancelarReserva), que es quien de verdad lee la sesión y la BD.
// Esto es solo cortesía visual: cualquiera puede invocar la action a
// mano, y ella se niega si no es el creador o la junta.
import { cancelarReserva } from "@/lib/actions-reservas";
import { claseBoton } from "@/components/boton";
import styles from "./boton-cancelar.module.css";

export default function BotonCancelarReserva({
  id,
  nombre,
}: {
  id: string;
  nombre: string;
}) {
  return (
    <form
      action={cancelarReserva}
      // Si el socio cancela el diálogo, no se envía nada (preventDefault
      // impide que se dispare la server action).
      onSubmit={(e) => {
        const seguro = window.confirm(
          `¿Cancelar la reserva "${nombre}"? Esta acción no se puede deshacer.`
        );
        if (!seguro) e.preventDefault();
      }}
      className={styles.form}
    >
      {/* El id viaja en un campo oculto; aunque alguien lo cambie a mano,
          la action vuelve a comprobar quién es quién en el servidor. */}
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={claseBoton("peligro")}>
        Cancelar
      </button>
    </form>
  );
}
