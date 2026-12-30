import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import FormularioInvitado from "@/components/FormularioInvitado";
import Cabecera from "@/components/Cabecera";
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
  const user = session?.user;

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
      <Cabecera href="/socios" a="la zona de socios" user={user} />

      <main className={styles.content}>
        <FormularioInvitado />
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
