import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import TarjetaAdmision from "@/components/TarjetaAdmision";
import { VOTOS_PARA_RECHAZAR } from "@/lib/admision";
import styles from "./admisiones.module.css";

/**
 * Panel de ADMISIONES (solo para socios).
 *
 * Muestra las solicitudes de alta que están en periodo de votación.
 * A los socios solo se les enseña: nombre, apellidos, tipo de socio y
 * las 3 preguntas. NUNCA el email, DNI, teléfono ni fecha de nacimiento.
 *
 * La "Junta Directiva" ve además:
 *   - Un botón para marcar una solicitud como tramitada.
 *   - Las rechazadas que aún se pueden reactivar (dentro de los 7 días).
 */
export default async function AdmisionesPage() {
  const session = await auth();
  const user = session?.user as
    | {
        name?: string;
        isSocio?: boolean;
        esJunta?: boolean;
        discordId?: string;
      }
    | undefined;

  // Sin sesión -> a la home.
  if (!user) {
    redirect("/");
  }

  // Con sesión pero sin rol Socio -> fuera de aquí.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  // ---- Datos -----------------------------------------------------
  // Seleccionamos SOLO lo que se puede mostrar. Los campos privados
  // (email, DNI, teléfono, discordId) ni siquiera se leen de la BD,
  // así que no pueden acabar en el HTML.
  const camposVisibles = {
    id: true,
    nombre: true,
    apellidos: true,
    tipoSocio: true,
    comoNosConociste: true,
    porqueQuieres: true,
    presentacion: true,
    estado: true,
    fechaLimite: true,
    // Del voto solo importa el MOTIVO. El ID de quien votó NO se pide.
    votos: { select: { motivo: true, createdAt: true } },
  };

  const ahora = Date.now();

  // ¿En cuáles de estas ya ha votado ESTE socio? Saberlo nos permite:
  //   - No ofrecerle el botón de votar en las que ya votó.
  //   - Calcular el globo de /socios con el número real de votos pendientes.
  // OJO: esto NO rompe el anonimato. Cada socio solo consulta SUS propIOS
  // votos (los de su discordId). Nadie puede preguntar por los de otro.
  const misVotos = await prisma.votoContra.findMany({
    where: { discordIdVotante: user.discordId },
    select: { solicitudId: true },
  });
  const idsYaVotadas = new Set(misVotos.map((v) => v.solicitudId));

  // En votación (lo ve todo socio).
  const enVotacion = await prisma.solicitudSocio.findMany({
    where: { estado: "PENDIENTE" },
    select: camposVisibles,
    orderBy: { createdAt: "asc" },
  });

  // Rechazadas que la junta todavía puede reactivar (solo si quedan días).
  const reactivables = user.esJunta
    ? await prisma.solicitudSocio.findMany({
        where: {
          estado: "RECHAZADA",
          fechaLimite: { gt: new Date(ahora) },
        },
        select: camposVisibles,
        orderBy: { createdAt: "asc" },
      })
    : [];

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
          <span className={styles.user}>{user.name}</span>
        </nav>
      </header>

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>🗳️ Admisiones</h1>
          <p className={styles.subtitle}>
            Cada solicitud está abierta a votación <strong>7 días</strong>. Si
            recibe <strong>{VOTOS_PARA_RECHAZAR} votos en contra</strong> se
            rechaza automáticamente. Tu voto es anónimo, pero{" "}
            <strong>estas obligad@ a justificarlo</strong>.
          </p>
        </div>

        {/* ---- En votación ---- */}
        <section className={styles.seccion}>
          <h2 className={styles.seccionTitle}>
            En votación{" "}
            <span className={styles.contador}>{enVotacion.length}</span>
          </h2>

          {enVotacion.length === 0 ? (
            <p className={styles.vacio}>
              No hay solicitudes pendientes de admisión ahora mismo.
            </p>
          ) : (
            <div className={styles.lista}>
              {enVotacion.map((s) => (
                <TarjetaAdmision
                  key={s.id}
                  solicitud={s}
                  puedeVotar={true}
                  esJunta={!!user.esJunta}
                  votosParaRechazar={VOTOS_PARA_RECHAZAR}
                  yaVotado={idsYaVotadas.has(s.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* ---- Reactivaciones (solo junta) ---- */}
        {user.esJunta && (
          <section className={styles.seccion}>
            <h2 className={styles.seccionTitle}>
              Rechazadas que puedes reactivar{" "}
              <span className={styles.contador}>{reactivables.length}</span>
            </h2>
            <p className={styles.notaSeccion}>
              Al reactivar, la solicitud vuelve a votación y{" "}
              <strong>se borran todos sus votos</strong>. Solo es posible
              mientras no se cumplan los 7 días.
            </p>

            {reactivables.length === 0 ? (
              <p className={styles.vacio}>
                No hay ninguna rechazada reactivable (o ya pasó el plazo).
              </p>
            ) : (
              <div className={styles.lista}>
                {reactivables.map((s) => (
                  <TarjetaAdmision
                    key={s.id}
                    solicitud={s}
                    puedeVotar={false}
                    esJunta={true}
                    votosParaRechazar={VOTOS_PARA_RECHAZAR}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
