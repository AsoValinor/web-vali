import Link from "next/link";
import { auth } from "@/lib/auth";
import { signOutAction } from "@/lib/actions";
import ArrastrarCarne from "@/components/ArrastrarCarne";
import BotonDiscord from "@/components/BotonDiscord";
import Carne from "@/components/Carne";
import EnlaceTransicion from "@/components/EnlaceTransicion";
import Flecha from "@/components/Flecha";
import Icono from "@/components/Icono";
import Llegada from "@/components/Llegada";
import { claseBoton } from "@/components/boton";
import styles from "./page.module.css";

/* ============================================================
   PÁGINA DE INICIO (App Router de Next.js)
   - Server Component: se ejecuta en el servidor y puede leer
     la sesión sin exponer nada al navegador.
   - Tras iniciar sesión, Auth.js redirige a /socios o /no-socio
     según el rol (eso se decide en lib/auth.ts).

   Qué hace, en una frase: es la PORTADA PÚBLICA. Mira quién eres y
   pinta uno de tres estados:
     1. No hay sesión        -> "Entrar con Discord".
     2. Sesión sin rol Socio -> carné de registrado y enlace a /no-socio.
     3. Sesión con rol Socio -> su carné y enlace a /socios.

   La decisión de acceso NO está aquí: esta página solo informa. Las
   que de verdad protegen datos son /socios (y las demás), que
   comprueban el rol y usan redirect().
   ============================================================ */

export default async function Home() {
  const session = await auth();
  const user = session?.user;
  // `isSocio` puede ser undefined si el rol aún no se ha leído de Discord.
  const isSocio = Boolean(user?.isSocio);

  const carne = (
    <Carne
      nombre={user && (user.name ?? "Sin nombre")}
      imagen={user?.image ?? undefined}
      isSocio={isSocio}
      esJunta={user?.esJunta}
    />
  );

  // Un mensaje y una acción, según quién seas.
  const mensaje = (
    <div className={styles.mensaje}>
      {!user ? (
        <>
          <h1 className={styles.title}>Todo Valinor, en un solo lugar</h1>
          <p className={styles.text}>
            Entra con tu cuenta de Discord para ver tu carné y llegar a la
            zona de socios.
          </p>
          <BotonDiscord />
        </>
      ) : isSocio ? (
        <>
          {/* El carné ya lo dice todo; el título queda para lectores
              de pantalla. */}
          <h1 className={styles.oculto}>Tu carné de socio</h1>
          <EnlaceTransicion href="/socios" prefetch className={claseBoton("principal")}>
            Ir a la zona de socios
            <Flecha />
          </EnlaceTransicion>
        </>
      ) : (
        <>
          <h1 className={styles.title}>Todavía no eres socio</h1>
          <p className={styles.text}>
            Tu cuenta de Discord está conectada, pero no tiene el rol Socio
            en el servidor.
          </p>
          <Link href="/no-socio" className={claseBoton("principal")}>
            Cómo hacerte socio
            <Flecha />
          </Link>
        </>
      )}
    </div>
  );

  return (
    <div className={styles.page}>
      <Llegada />
      {user && (
        <form action={signOutAction} className={styles.salir}>
          <button
            type="submit"
            className={claseBoton("secundario", { icono: true })}
            aria-label="Salir"
            title="Salir"
          >
            <Icono nombre="salir" />
          </button>
        </form>
      )}

      <main className={`${styles.content} ${isSocio ? styles.soloCarne : ""}`}>
        {isSocio ? (
          <ArrastrarCarne
            href="/socios"
            hacia="arriba"
            pulsable
            className={styles.carne}
            carne={carne}
          >
            {mensaje}
          </ArrastrarCarne>
        ) : (
          <>
            <div className={styles.carne}>{carne}</div>
            {mensaje}
          </>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
