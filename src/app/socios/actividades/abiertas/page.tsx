import { Fragment } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ETIQUETAS_TIPO, fechaLegible, plazasLibres } from "@/lib/actividades";
import FormularioActividadAbierta from "@/components/FormularioActividadAbierta";
import BotonInscripcion from "@/components/BotonInscripcion";
import Plazas from "@/components/Plazas";
import Cabecera from "@/components/Cabecera";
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
  const user = session?.user;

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
      <Cabecera href="/socios" a="la zona de socios" user={user} />

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Actividades abiertas</h1>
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

              return (
                <li key={a.id} className={styles.tarjeta}>
                  <div className={styles.tarjetaCabecera}>
                    <div>
                      <h3 className={styles.tarjetaNombre}>{a.nombre}</h3>
                      <p className={styles.tarjetaFecha}>
                        {ETIQUETAS_TIPO[a.tipo] ?? a.tipo} · {fechaLegible(a.fecha)}
                        {a.responsableNombre && (
                          <>
                            {" · "}Anunciada por{" "}
                            <strong>{a.responsableNombre}</strong>
                          </>
                        )}
                      </p>
                    </div>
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
                      <span>
                        {a.participantes.map((p, i) => (
                          <Fragment key={p.discordId}>
                            {i > 0 && ", "}
                            {/* En negrita: te localizas sin leer toda la lista. */}
                            {p.discordId === user.discordId ? <strong>tú</strong> : p.nombre}
                          </Fragment>
                        ))}
                      </span>
                    )}
                  </div>

                  {/* Plazas a la izquierda, botón a la derecha. */}
                  <div className={styles.acciones}>
                    <div className={styles.plazas}>
                      <Plazas apuntados={apuntados} tope={a.topePlazas} />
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
