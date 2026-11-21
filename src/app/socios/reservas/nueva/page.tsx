import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
// El formulario es un componente de cliente (tiene estado de envío y
// usa useActionState); aquí solo se comprueba la sesión y se le pasa
// el nombre para mostrarlo como aviso. El socio responsable REAL lo
// lee la server action desde la sesión, nunca del formulario.
import FormularioReserva from "@/components/FormularioReserva";
import styles from "../reservas.module.css";

/**
 * Página de nueva reserva (/socios/reservas/nueva).
 *
 * Es un componente de SERVIDOR porque necesita `auth()` antes de pintar
 * nada. Cualquier socio puede reservar: no es exclusivo de la junta.
 */
export default async function NuevaReservaPage() {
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
        <FormularioReserva discordNombre={user.name ?? undefined} />
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
