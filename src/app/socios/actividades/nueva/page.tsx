import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
// getSocios usa el token del bot, así que SOLO puede estar en un
// componente de servidor. De aquí se lo pasamos al formulario como prop.
import { getSocios } from "@/lib/discord";
import FormularioActividad from "@/components/FormularioActividad";
import Cabecera from "@/components/Cabecera";
import styles from "../actividades.module.css";

/**
 * Página de registro de una actividad (/socios/actividades/nueva).
 *
 * Es un componente de SERVIDOR por dos motivos:
 *   1. Necesita `getSocios()`, que usa el token del bot de Discord.
 *      Ese token jamás debe llegar al navegador.
 *   2. Comprueba la sesión antes de pintar nada.
 *
 * El formulario de verdad vive en FormularioActividad (componente de
 * cliente): aquí solo se le pasan los datos ya preparados.
 */
export default async function NuevaActividadPage() {
  const session = await auth();
  const user = session?.user;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // Con sesión pero sin rol Socio -> fuera de aquí.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  // La lista de socios se trae UNA sola vez aquí, en el servidor.
  const socios = await getSocios();

  return (
    <div className={styles.page}>
      <Cabecera href="/socios" a="la zona de socios" user={user} />

      <main className={styles.content}>
        <FormularioActividad
          socios={socios}
          miDiscordId={user.discordId}
          discordNombre={user.name ?? undefined}
        />
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
