import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { claseBoton } from "@/components/boton";
import ArrastrarCarne from "@/components/ArrastrarCarne";
import Carne from "@/components/Carne";
import Flecha from "@/components/Flecha";
import EnlaceTransicion from "@/components/EnlaceTransicion";
import Icono from "@/components/Icono";
import Cabecera from "@/components/Cabecera";
import styles from "./socios.module.css";

/**
 * Página principal de Socios.
 * Es el destino del login. Aquí se decide hacia dónde va cada usuario:
 * - Sin sesión -> se le pide que inicie sesión.
 * - Sesión sin rol de Socio -> redirect a /no-socio.
 * - Sesión con rol Socio -> contenido exclusivo.
 */
export default async function SociosPage() {
  const session = await auth();
  const user = session?.user;

  // No hay sesión -> que inicie desde la home.
  if (!user) {
    return (
      <main className={styles.wrapper}>
        <div className={styles.card}>
          <h1 className={styles.title}>Zona de socios</h1>
          <p className={styles.text}>
            Inicia sesión con tu cuenta de Discord para entrar.
          </p>
          <Link href="/" className={claseBoton("secundario")}>
            <Flecha atras />
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  // Sesión pero sin rol -> redirigimos de verdad a /no-socio.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  // Es Socio -> contenido principal.

  // ¿Cuántas votaciones le quedan a ESTE socio? Contamos solo las que:
  //   1. Siguen PENDIENTE.
  //   2. Aún no se les ha pasado la fecha límite.
  //   3. Él todavía NO ha votado en contra. (Un socio solo puede votar
  //      una vez cada solicitud, así que las que ya votó no le sirven.)
  // Así el globo no engaña: el número es el de votos que de verdad puede
  // emitir todavía.
  const votacionesDisponibles = await prisma.solicitudSocio.count({
    where: {
      estado: "PENDIENTE",
      fechaLimite: { gt: new Date() },
      // "NOT votos.some" = "excluye las que tengan AL MENOS UN voto mío".
      NOT: {
        votos: { some: { discordIdVotante: user.discordId } },
      },
    },
  });

  return (
    <div className={styles.page}>
      {/* Sin usuario: su nombre y su tipo de socio ya están en el carné. */}
      <Cabecera href="/" a="la portada" sinMenu />

      <main className={styles.content}>
        <h1 className={styles.oculto}>Zona de socios</h1>

        <ArrastrarCarne
          href="/"
          hacia="abajo"
          className={styles.carne}
          carne={
            <Carne
              nombre={user.name ?? "Sin nombre"}
              imagen={user.image ?? undefined}
              isSocio={user.isSocio}
              esJunta={user.esJunta}
            />
          }
        >
          <nav className={styles.menu} aria-label="Zona de socios">
            {/* ACTIVIDADES ABIERTAS: crear una con tope de plazas y apuntarse
                a las del resto. Cualquier socio puede. */}
            {/*<Link href="/socios/actividades/abiertas" className={styles.opcion}>
              <Icono nombre="actividad" />
              Actividades abiertas
            </Link>*/}

            {/*<Link href="/socios/admisiones" className={styles.opcion}>
              <Icono nombre="invitado" />
              Admisiones{votacionesDisponibles > 0 && ` (${votacionesDisponibles})`}
            </Link>*/}

            {/* Cualquier socio puede registrar: por eso no lleva condición. */}
            <EnlaceTransicion href="/socios/actividades/nueva" prefetch className={styles.opcion}>
              <Icono nombre="actividad" />
              Registrar actividad
            </EnlaceTransicion>

            {/* Cualquier socio puede dar de alta a personas no socias. El censo
                completo es cosa de la junta: aquí solo se ofrece el alta. */}
            <EnlaceTransicion href="/socios/invitados" prefetch className={styles.opcion}>
              <Icono nombre="invitado" />
              Registrar invitado
            </EnlaceTransicion>

            <EnlaceTransicion href="/socios/reservas" className={styles.opcion}>
              <Icono nombre="reserva" />
              Reservar sala
            </EnlaceTransicion>

            {/* BUSCAR actividades: SOLO para la Junta Directiva. Dos defensas,
                una delante y otra detrás:

                1. Esta condición evita que el enlace ni siquiera se pinte
                   para el resto de socios (no ven la puerta).
                2. La página /socios/actividades vuelve a comprobarlo en el
                   servidor y redirige a quien no es junta. Si alguien
                   escribiera la URL a mano o entrara por el historial del
                   navegador, igual no pasa. Esto es lo que protege los
                   datos de verdad; lo de arriba solo es cortesía visual.

                Nunca te fíes SOLO de ocultar el botón: cualquiera puede
                escribir la dirección directamente. */}
            {user.esJunta && (
              <EnlaceTransicion href="/socios/actividades" className={styles.opcion}>
                <Icono nombre="buscar" />
                Buscar actividades
              </EnlaceTransicion>
            )}
          </nav>
        </ArrastrarCarne>
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
