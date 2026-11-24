import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import FormularioInvitado from "@/components/FormularioInvitado";
import styles from "./invitados.module.css";

/**
 * Sección de INVITADOS (/socios/invitados).
 *
 * Visibilidad: cualquier SOCIO. Un socio puede apuntar a una actividad
 * a gente que no es socio, pero antes hay que darla de alta aquí.
 *
 * NO se lista a los invitados ya registrados en esta página: para eso
 * está el listado de la junta (/socios/invitados/listado), que es quien
 * tiene acceso a todos. Así los DNI de los demás no se filtran.
 */
export default async function InvitadosPage() {
  const session = await auth();
  const user = session?.user as
    | { name?: string; isSocio?: boolean; esJunta?: boolean }
    | undefined;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // Sin rol de Socio -> fuera de aquí.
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
          <Link href="/socios" className={styles.navLink}>
            Zona de socios
          </Link>
          <Link href="/socios/actividades/nueva" className={styles.navLink}>
            Registrar actividad
          </Link>
          {/* El listado completo es cosa de la junta: a los demás ni se
              les ofrece la puerta (la página además lo comprueba). */}
          {user.esJunta && (
            <Link href="/socios/invitados/listado" className={styles.navLink}>
              Ver todos los invitados
            </Link>
          )}
          <span className={styles.user}>{user.name}</span>
        </nav>
      </header>

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>🎟️ Invitados</h1>
          <p className={styles.subtitle}>
            Da de alta a las personas <strong>no socias</strong> que van a
            asistir a alguna actividad. Solo hace falta registrarlo una vez:
            después, para apuntarlo, se escribe su DNI/NIE en el formulario
            de la actividad.
          </p>
        </div>

        <FormularioInvitado />
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
