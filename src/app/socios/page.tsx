import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { signOutAction } from "@/lib/actions";
import { prisma } from "@/lib/db";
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
  const user = session?.user as
    | {
        name?: string;
        image?: string;
        isSocio?: boolean;
        discordId?: string;
        /** true si tiene el rol "Junta Directiva". Se usa para OCULTAR
         *  la tarjeta de búsqueda de actividades: lo que no se muestra,
         *  no se puede pinchar. (La comprobación de verdad está igual
         *  dentro de /socios/actividades/page.tsx, que es quien protege
         *  los datos.) */
        esJunta?: boolean;
      }
    | undefined;

  // No hay sesión -> que inicie desde la home.
  if (!user) {
    return (
      <main className={styles.wrapper}>
        <div className={styles.card}>
          <h1 className={styles.title}>👥 Zona de Socios</h1>
          <p className={styles.text}>
            Inicia sesión con tu cuenta de Discord para entrar.
          </p>
          <Link href="/" className={styles.link}>
            ← Volver al inicio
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
      <header className={styles.header}>
        <div className={styles.logo}>
          Asociación<span> VALINOR </span>Elkartea
        </div>
        <div className={styles.userBox}>
          {user.image && (
            <Image
              src={user.image}
              alt={user.name ?? "Avatar"}
              width={34}
              height={34}
              className={styles.avatar}
            />
          )}
          <span className={styles.username}>{user.name}</span>
          <form action={signOutAction}>
            <button type="submit" className={styles.btn}>
              Salir
            </button>
          </form>
        </div>
      </header>

      <main className={styles.content}>
        <div className={styles.welcome}>
          <span className={styles.badge}>👥 Socio</span>
          <h1 className={styles.title}>
            ¡Bienvenido, <span>{user.name}</span>!
          </h1>
          <p className={styles.text}>
            Esta es tu zona como socio de la asociación. Aquí encontrarás todo
            el contenido exclusivo.
          </p>
        </div>

        <div className={styles.grid}>
          {/*--- Tarjeta 0: ACTIVIDADES ABIERTAS ------------------------
              La sección "grande" de actividades: crear una con tope de
              plazas y apuntarse a las del resto. Cualquier socio puede. */}
          {/*<div className={styles.card}>
            <h3 className={styles.cardTitle}>🎉 Actividades abiertas</h3>
            <p className={styles.cardText}>
              Crea una actividad (título, descripción, tipo y tope de
              plazas) y apúntate a las que organizan el resto de socios.
            </p>
            <Link
              href="/socios/actividades/abiertas"
              className={styles.cardLink}
            >
              Ver y apuntarse →
            </Link>
          </div>*/}

          {/*<div className={styles.card}>
            <h3 className={styles.cardTitle}>
              🗳️ Admisiones
              {votacionesDisponibles > 0 && (
                <span
                  className={styles.globo}
                  aria-label={`${votacionesDisponibles} votaciones abiertas`}
                >
                  {votacionesDisponibles}
                </span>
              )}
            </h3>
            <p className={styles.cardText}>
              {votacionesDisponibles > 0
                ? `Hay ${votacionesDisponibles} ${
                    votacionesDisponibles === 1
                      ? "solicitud esperando"
                      : "solicitudes esperando"
                  } tu voto.`
                : "No hay admisiones abiertas ahora mismo."}
            </p>
            <Link href="/socios/admisiones" className={styles.cardLink}>
              Entrar al panel →
            </Link>
          </div>*/}
          {/* --- Tarjeta 1: REGISTRAR actividad --------------------------
              Cualquier socio puede registrar: por eso no lleva condición. */}
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>📝 Registro de actividad</h3>
            <p className={styles.cardText}>
              Apunta una actividad nueva: excursiones, talleres, limpiezas,
              reuniones… Tú quedas como responsable.
            </p>
            <Link
              href="/socios/actividades/nueva"
              className={styles.cardLink}
            >
              Registrar actividad →
            </Link>
          </div>

          {/* --- Tarjeta: INVITADOS -------------------------------
              Cualquier socio puede dar de alta a personas no socias
              (su DNI/NIE es el identificador). El censo completo es
              cosa de la junta: aquí solo se ofrece el alta. */}
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>🎟️ Invitados</h3>
            <p className={styles.cardText}>
              Da de alta a personas no socias (DNI/NIE, nombre, fecha de
              nacimiento, género y código postal) para apuntarlas después
              a las actividades.
            </p>
            <Link href="/socios/invitados" className={styles.cardLink}>
              Registrar invitado →
            </Link>
          </div>


          <div className={styles.card}>
            <h3 className={styles.cardTitle}>🗓️ Reservar sala</h3>
            <p className={styles.cardText}>
              Reserva el local, las salas o las mesas de la sala grande.
              Mira primero qué está ocupado: las reservas no se pisan.
            </p>
            <Link href="/socios/reservas" className={styles.cardLink}>
              Ver y reservar →
            </Link>
          </div>

          {/* --- Tarjeta 2: BUSCAR actividades --------------------------
              SOLO para la Junta Directiva. Dos defensas, una delante y
              otra detrás:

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
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>🔍 Buscar actividades</h3>
              <p className={styles.cardText}>
                Consulta el histórico completo con filtros por tipo de
                actividad y rango de fechas. Sección de la junta.
              </p>
              <Link href="/socios/actividades" className={styles.cardLink}>
                Abrir listado →
              </Link>
            </div>
          )}
        </div>
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
