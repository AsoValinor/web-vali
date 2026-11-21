import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { valoresDeReserva } from "@/lib/reservas";
import FormularioReserva from "@/components/FormularioReserva";
import styles from "../../reservas.module.css";

/**
 * Página de modificación de una reserva (/socios/reservas/editar/[id]).
 *
 * Es un componente de SERVIDOR porque necesita `auth()` y la reserva
 * guardada antes de pintar nada.
 *
 * PERMISO (comprobado AQUÍ y otra vez en la server action):
 *   - Solo el socio que creó la reserva puede modificarla.
 *   - La junta directiva NO puede modificarla (solo cancelar).
 *
 * La comprobación de la página evita enseñar el formulario a quien no
 * puede usarlo; la de la action es la que protege de verdad, porque
 * cualquiera puede invocar una server action a mano.
 */
export default async function EditarReservaPage({
  params,
}: {
  // OJO con Next 15: params es una PROMESA y hay que esperarla.
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await auth();
  const user = session?.user as
    | { name?: string; isSocio?: boolean; discordId?: string }
    | undefined;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // Con sesión pero sin rol Socio -> fuera de aquí.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  const reserva = await prisma.reservaSala.findUnique({ where: { id } });

  // Id inexistente o basura en la URL -> 404 de verdad.
  if (!reserva) {
    notFound();
  }

  // Existe pero no es suya -> de vuelta al listado, sin enseñar nada.
  if (reserva.responsableId !== user.discordId) {
    redirect("/socios/reservas");
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>
          Asociación<span> VALINOR </span>Elkartea
        </div>
        <nav className={styles.nav}>
          <a href="/socios" className={styles.navLink}>
            Zona de socios
          </a>
          <a href="/socios/reservas" className={styles.navLink}>
            Ver reservas
          </a>
          <span className={styles.user}>{user.name}</span>
        </nav>
      </header>

      <main className={styles.content}>
        {/* El formulario sale PRECARGADO con los datos actuales: la
            conversión Date/minutos -> "YYYY-MM-DD"/"HH:MM" la hace
            `valoresDeReserva`. El botón enviar llama a
            `modificarReserva(id, ...)`. */}
        <FormularioReserva
          discordNombre={user.name ?? undefined}
          reserva={{ id: reserva.id, ...valoresDeReserva(reserva) }}
        />
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
