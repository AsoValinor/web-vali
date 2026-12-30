import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  diaLegible,
  fechaADateUTC,
  hoyISO,
  sumarDias,
  type ReservaVista,
} from "@/lib/reservas";
import { claseBoton } from "@/components/boton";
import AgendaReservas from "@/components/AgendaReservas";
import SelectorDia from "@/components/SelectorDia";
import Cabecera from "@/components/Cabecera";
import CalendarioReservas from "@/components/CalendarioReservas";
import CambioVista from "@/components/CambioVista";
import EnlaceTransicion from "@/components/EnlaceTransicion";
import styles from "./reservas.module.css";

/**
 * Listado de reservas de salas (/socios/reservas).
 *
 * Visibilidad: cualquier SOCIO (no es exclusivo de la junta). Aquí se
 * viene a mirar "¿está libre el jueves por la tarde?" antes de reservar.
 *
 * El día y la vista (agenda, o calendario con `?vista=calendario`) llegan en
 * la URL, así que se pueden compartir y sobreviven a recargar.
 */

export default async function ReservasPage({
  searchParams,
}: {
  // OJO con Next 15: searchParams es una PROMESA y hay que esperarla.
  searchParams: Promise<{ dia?: string; vista?: string }>;
}) {
  const { dia, vista } = await searchParams;

  const session = await auth();
  const user = session?.user;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // Las reservas son cosa de socios.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  // ---------------------------------------------------------------------
  // Día y vista
  // ---------------------------------------------------------------------
  // El día: si llega uno válido por la URL se usa ese; si no, HOY.
  // (Sin esta guarda, alguien mandaría "banana" por la URL y la consulta
  // reventaría; con ella, caemos en el día de hoy y ya está.)
  const diaISO = fechaADateUTC(dia ?? "") ? (dia as string) : hoyISO();

  const calendario = vista === "calendario";

  // ---------------------------------------------------------------------
  // Consulta
  // ---------------------------------------------------------------------
  const reservas = await prisma.reservaSala.findMany({
    where: { dia: fechaADateUTC(diaISO)! },
    // De la más temprana a la más tardía: así se lee como un horario.
    orderBy: { inicio: "asc" },
  });

  // Qué puede hacer cada cual: modificar, solo quien la creó; cancelar, quien
  // la creó o la junta. Es solo pintura: la comprobación de verdad está en
  // las server actions, que son quienes leen la sesión y la BD.
  const lista: ReservaVista[] = reservas.map((r) => {
    const esMia = !!user.discordId && r.responsableId === user.discordId;
    return {
      id: r.id,
      nombre: r.nombre,
      sala: r.sala,
      inicio: r.inicio,
      fin: r.fin,
      participantes: r.participantes,
      responsable: r.responsableNombre ?? "Un socio",
      esMia,
      puedeCancelar: esMia || !!user.esJunta,
    };
  });

  const enlace = (d: string, enCalendario = calendario) =>
    `/socios/reservas?dia=${d}${enCalendario ? "&vista=calendario" : ""}`;
  // "lunes, 28 de diciembre de 2026" -> "lunes": la fecha ya está en el campo.
  const diaSemana = diaLegible(diaISO).split(",")[0];

  return (
    <div className={styles.page}>
      <Cabecera href="/socios" a="la zona de socios" user={user} />

      <main className={styles.content}>
        <div className={styles.cabecera}>
          <h1 className={styles.title}>Reservas</h1>
          <EnlaceTransicion href="/socios/reservas/nueva" prefetch className={claseBoton("principal")}>
            Reservar
          </EnlaceTransicion>
        </div>

        <SelectorDia
          dia={diaISO}
          anterior={enlace(sumarDias(diaISO, -1))}
          siguiente={enlace(sumarDias(diaISO, 1))}
          vista={calendario ? "calendario" : undefined}
        />

        <div className={styles.barra}>
          <p className={styles.resumen}>
            <strong>{diaSemana}</strong>{" "}
            <span>
              {lista.length === 0
                ? "Sin reservas"
                : `${lista.length} ${lista.length === 1 ? "reserva" : "reservas"}`}
            </span>
          </p>
          <CambioVista
            calendario={calendario}
            agendaHref={enlace(diaISO, false)}
            calendarioHref={enlace(diaISO, true)}
          />
        </div>

        {calendario ? (
          <CalendarioReservas reservas={lista} />
        ) : (
          <AgendaReservas reservas={lista} />
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
