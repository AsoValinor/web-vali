import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { COLOR_TIPO, ETIQUETAS_TIPO, fechaLegible, plazasLibres } from "@/lib/actividades";
import FormularioActividadAbierta from "@/components/FormularioActividadAbierta";
import BotonInscripcion from "@/components/BotonInscripcion";
import styles from "../actividades.module.css";

/**
 * Sección de actividades ABIERTAS al apuntarse (/socios/actividades/abiertas).
 *
 * Es la "cara pública" de las actividades, frente a /socios/actividades/
 * nueva (que REGISTRA algo hecho y elige a los participantes) y a
 * /socios/actividades (histórico con filtros, solo junta).
 *
 * En esta página conviven DOS cosas, ambas para cualquier socio:
 *   1. Arriba: el formulario para CREAR una actividad (título,
 *      descripción, tipo, día y tope de plazas).
 *   2. Abajo: el listado de las que aún no han pasado, con su botón de
 *      APUNTARSE / DESAPUNTARSE.
 *
 * El listado es una consulta directa: `fecha >= hoy`, de la más próxima
 * a la más lejana. Quien organiza no tiene que publicar nada aparte: en
 * cuanto guarda, la actividad ya está aquí.
 */
export default async function ActividadesAbiertasPage() {
  const session = await auth();
  const user = session?.user as
    | {
        name?: string;
        isSocio?: boolean;
        discordId?: string;
        esJunta?: boolean;
      }
    | undefined;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // Con sesión pero sin rol Socio -> fuera de aquí.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  // ---------------------------------------------------------------------
  // Listado: las que aún NO han pasado
  // ---------------------------------------------------------------------
  // `inicioDeHoy` = medianoche de hoy: así una actividad de HOY sigue
  // saliendo (y sigue pudiéndose apuntar hasta que acabe el día). Las
  // de ayer ya no interesan aquí: quedan en el histórico de la junta.
  const inicioDeHoy = new Date();
  inicioDeHoy.setHours(0, 0, 0, 0);

  // `include.participantes` trae la lista en la MISMA consulta. Sin eso,
  // cada actividad saldría sin apuntados y habría que hacer otra consulta
  // por cada una (el "problema de las N+1 consultas").
  //
  // Solo se piden los dos campos que se pintan: ni la fecha de apunte ni
  // el id de la fila aportan nada a esta pantalla.
  const actividades = await prisma.actividad.findMany({
    where: { fecha: { gte: inicioDeHoy } },
    include: {
      participantes: { select: { discordId: true, nombre: true } },
    },
    // La más próxima arriba: es la que más urge apuntarse.
    orderBy: { fecha: "asc" },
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
          {/* El histórico con filtros es de la junta: a los demás no se
              les ofrece el enlace (la página los rebotaría igual). */}
          {user.esJunta && (
            <Link href="/socios/actividades" className={styles.navLink}>
              Histórico
            </Link>
          )}
          <span className={styles.user}>{user.name}</span>
        </nav>
      </header>

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>🎉 Actividades abiertas</h1>
          <p className={styles.subtitle}>
            Crea una actividad con su tope de plazas y apúntate a las que
            organizan el resto de socios. Solo se puede apuntar mientras la
            actividad no haya pasado y queden huecos.
          </p>
        </div>

        {/* ------------------------ CREAR --------------------------- */}
        <FormularioActividadAbierta discordNombre={user.name ?? undefined} />

        {/* ------------------------ LISTA --------------------------- */}
        <h2 className={styles.listaTitulo}>Próximas actividades</h2>

        <p className={styles.contador}>
          {actividades.length === 0
            ? "Sin actividades abiertas"
            : `${actividades.length} ${
                actividades.length === 1 ? "actividad" : "actividades"
              } por apuntarse`}
        </p>

        {actividades.length === 0 ? (
          <p className={styles.vacio}>
            Todavía no hay ninguna actividad abierta. Crea la primera con el
            formulario de arriba y el resto de socios podrá apuntarse.
          </p>
        ) : (
          <ul className={styles.lista}>
            {actividades.map((a) => {
              const apuntados = a.participantes.length;
              const huecos = plazasLibres(a.topePlazas, apuntados);
              const estoyApuntado = a.participantes.some(
                (p) => p.discordId === user.discordId
              );

              // Porcentaje para la barra de plazas. Sin tope no hay barra,
              // así que el mínimo (0) solo se usa cuando el tope es 0, que
              // la validación no deja pasar.
              const llenado =
                a.topePlazas && a.topePlazas > 0
                  ? Math.min(100, Math.round((apuntados / a.topePlazas) * 100))
                  : 0;

              return (
                <li key={a.id} className={styles.tarjeta}>
                  <div className={styles.tarjetaCabecera}>
                    <div>
                      <h3 className={styles.tarjetaNombre}>{a.nombre}</h3>
                      <p className={styles.tarjetaFecha}>
                        {fechaLegible(a.fecha)}
                        {a.responsableNombre && (
                          <>
                            {" · "}Anunciada por{" "}
                            <strong>{a.responsableNombre}</strong>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Pastilla de color según el tipo. El color sale de
                        COLOR_TIPO (src/lib/actividades.ts), por eso va con
                        `style`: en CSS no se puede saber qué tipo le toca. */}
                    <span
                      className={styles.pastilla}
                      style={{
                        background: `${COLOR_TIPO[a.tipo] ?? "#5865f2"}33`,
                        color: COLOR_TIPO[a.tipo] ?? "#5865f2",
                        borderColor: `${COLOR_TIPO[a.tipo] ?? "#5865f2"}66`,
                      }}
                    >
                      {ETIQUETAS_TIPO[a.tipo] ?? a.tipo}
                    </span>
                  </div>

                  {/* Descripción: lo que lee el socio antes de apuntarse. */}
                  {a.descripcion && (
                    <p className={styles.descripcion}>{a.descripcion}</p>
                  )}

                  {/* Participantes ya apuntados (socios). */}
                  <div className={styles.participantes}>
                    <span className={styles.participantesLabel}>
                      Apuntados ({apuntados}
                      {a.topePlazas !== null && ` de ${a.topePlazas}`})
                    </span>
                    {apuntados === 0 ? (
                      <span className={styles.sinParticipantes}>
                        Nadie apuntado todavía: sé el primero.
                      </span>
                    ) : (
                      <ul className={styles.participantesLista}>
                        {a.participantes.map((p) => (
                          <li
                            key={p.discordId}
                            // Tu propia píldora se pinta en verde: así te
                            // localizas en un listado largo sin leer todos.
                            className={
                              p.discordId === user.discordId
                                ? styles.participanteYo
                                : styles.participante
                            }
                          >
                            {p.nombre}
                            {p.discordId === user.discordId && " (tú)"}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Plazas a la izquierda, botón a la derecha. */}
                  <div className={styles.acciones}>
                    <div className={styles.plazas}>
                      {a.topePlazas === null ? (
                        <span className={styles.plazasTexto}>
                          Sin límite de plazas
                        </span>
                      ) : (
                        <>
                          <span className={styles.plazasTexto}>
                            {huecos === 0
                              ? "Completa"
                              : `${huecos} ${huecos === 1 ? "plaza libre" : "plazas libres"}`}
                          </span>
                          {/* Barra de progreso: `width` va por `style`
                              porque es un dato, no una clase. */}
                          <span
                            className={styles.plazasBarra}
                            role="img"
                            aria-label={`${apuntados} de ${a.topePlazas} plazas ocupadas`}
                          >
                            <span
                              className={
                                huecos === 0
                                  ? styles.plazasLleno
                                  : styles.plazasRelleno
                              }
                              style={{ width: `${llenado}%` }}
                            />
                          </span>
                        </>
                      )}
                    </div>

                    <BotonInscripcion
                      actividadId={a.id}
                      apuntado={estoyApuntado}
                      plazasLibres={huecos}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
