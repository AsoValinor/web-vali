import Link from "next/link";
import Icono from "@/components/Icono";
import styles from "./listado-reservas.module.css";

/** Agenda | Calendario. Son enlaces: la vista viaja en la URL. */
export default function CambioVista({
  calendario,
  agendaHref,
  calendarioHref,
}: {
  /** true si la vista actual es el calendario. */
  calendario: boolean;
  agendaHref: string;
  calendarioHref: string;
}) {
  return (
    <nav className={styles.vistas} aria-label="Vista">
      <Link href={agendaHref} aria-current={calendario ? undefined : "true"}>
        <Icono nombre="agenda" />
        Agenda
      </Link>
      <Link href={calendarioHref} aria-current={calendario ? "true" : undefined}>
        <Icono nombre="reserva" />
        Calendario
      </Link>
    </nav>
  );
}
