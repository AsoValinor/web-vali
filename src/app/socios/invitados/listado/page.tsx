import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import styles from "../invitados.module.css";

/**
 * Listado de TODOS los invitados (/socios/invitados/listado).
 *
 * Visibilidad: SOLO la Junta Directiva. Un socio normal que escriba la
 * URL a mano es redirigido: los DNI/NIE son datos personales y solo la
 * junta necesita el censo completo.
 *
 * Se muestran únicamente DNI/NIE y nombre completo: es lo que hace
 * falta para identificar a cada persona. El resto de datos (nacimiento,
 * género, código postal) no se expone aquí.
 */

export default async function ListadoInvitadosPage() {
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

  // SOLO la junta ve el censo completo. Se comprueba en el servidor:
  // ocultar el enlace en el menú no basta, cualquiera puede escribir
  // la dirección a mano.
  if (!user.esJunta) {
    redirect("/socios/invitados");
  }

  // El más reciente arriba: así se ve enseguida a quién se acaba de dar
  // de alta. `orderBy createdAt` porque el nombre no dice cuándo entró.
  const invitados = await prisma.invitado.findMany({
    orderBy: { createdAt: "desc" },
  });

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
          <Link href="/socios/invitados" className={styles.navLink}>
            + Dar de alta
          </Link>
          <span className={styles.user}>{user.name}</span>
        </nav>
      </header>

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>📋 Censo de invitados</h1>
          <p className={styles.subtitle}>
            Todas las personas no socias dadas de alta. Solo se muestran el
            DNI/NIE y el nombre: son los datos necesarios para identificar a
            cada invitado.
          </p>
        </div>

        <p className={styles.contador}>
          {invitados.length === 0
            ? "Sin invitados registrados"
            : `${invitados.length} ${
                invitados.length === 1 ? "invitado" : "invitados"
              }`}
        </p>

        {invitados.length === 0 ? (
          <p className={styles.vacio}>
            Todavía no se ha dado de alta a ningún invitado. Puedes hacerlo
            desde la sección de invitados.
          </p>
        ) : (
          <div className={styles.tablaEnvoltura}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th scope="col">DNI/NIE</th>
                  <th scope="col">Nombre completo</th>
                </tr>
              </thead>
              <tbody>
                {invitados.map((i) => (
                  <tr key={i.id}>
                    {/* `tabular-nums` + mayúsculas: los DNI se leen en
                        columna y no se confunden unos con otros. */}
                    <td className={styles.dni}>{i.dniNie}</td>
                    <td className={styles.nombre}>{i.nombreCompleto}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
