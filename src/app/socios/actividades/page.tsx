import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TIPOS_ACTIVIDAD } from "@/lib/validaciones";
import { claseBoton } from "@/components/boton";
import Cabecera from "@/components/Cabecera";
import estilosCampo from "@/components/campo.module.css";
import styles from "./actividades.module.css";

/**
 * Listado de actividades CON FILTROS (/socios/actividades).
 *
 * Visibilidad:
 *   - La Junta Directiva ve TODAS las actividades y puede filtrar.
 *   - Un socio que no es junta se manda a la página de registro, porque
 *     este listado es exclusivo de la junta.
 *
 * Toda esta página funciona SIN JavaScript: el formulario de filtros usa
 * `method="GET"`, así que los parámetros llegan en la URL y Next.js los
 * entrega en `searchParams`. Nada de estado en el cliente.
 */

// Etiquetas legibles para cada tipo (para mostrarlas y para el desplegable).
const ETIQUETAS_TIPO: Record<string, string> = Object.fromEntries(
  TIPOS_ACTIVIDAD.map((t) => [t.valor, t.etiqueta])
);

export default async function ActividadesPage({
  searchParams,
}: {
  // OJO con Next 15: searchParams es una PROMESA y hay que esperarla.
  // En Next 14 no hacía falta el `await`. Si te sale un error raro
  // diciendo que no es un objeto, es por esto.
  searchParams: Promise<{ tipo?: string; desde?: string; hasta?: string }>;
}) {
  const { tipo, desde, hasta } = await searchParams;

  const session = await auth();
  const user = session?.user;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // El listado es de la junta. El resto va a registrar actividades.
  if (!user.esJunta) {
    redirect("/socios/actividades/nueva");
  }

  // ---------------------------------------------------------------------
  // Filtros
  // ---------------------------------------------------------------------
  // Se monta el objeto `where` SOLO con los criterios que el usuario ha
  // rellenado. Si no pone nada, queda vacío y Prisma devuelve todo.
  const where: Record<string, unknown> = {};

  // El tipo solo se acepta si es uno de los conocidos: sin esta guarda,
  // alguien podría mandar cualquier texto por la URL y ensuciar el filtro.
  // El `as` es necesario porque `tiposValidos` es un array de literales
  // ("JUEGOS_MESA" | "WARGAME" | ...) y `tipo` es un string cualquiera que
  // llega de la URL. TypeScript no deja compararlos sin convertir.
  const tiposValidos = TIPOS_ACTIVIDAD.map((t) => t.valor);
  const tipoFiltrado =
    tipo && tiposValidos.includes(tipo as (typeof tiposValidos)[number])
      ? tipo
      : "";
  if (tipoFiltrado) where.tipo = tipoFiltrado;

  const rango: Record<string, Date> = {};

  if (desde) {
    const d = new Date(desde);
    if (!Number.isNaN(d.getTime())) rango.gte = d;
  }

  if (hasta) {
    const d = new Date(hasta);
    if (!Number.isNaN(d.getTime())) {
      // TRAMPA CLÁSICA DE LOS RANGOS DE FECHAS:
      // `new Date("2026-12-12")` es MEDIANOCHE. Si filtramos hasta esa
      // fecha y hay una actividad a las 10:00 del día 12, QUEDARÍA FUERA.
      // Añadiendo la hora del final del día incluimos todo el día 12.
      d.setHours(23, 59, 59, 999);
      rango.lte = d;
    }
  }

  if (Object.keys(rango).length > 0) where.fecha = rango;

  // ---------------------------------------------------------------------
  // Consulta
  // ---------------------------------------------------------------------
  // `include: participantes` trae la lista completa en la misma llamada.
  // Sin eso, cada actividad saldría sin socios y habría que hacer otra
  // consulta por cada una (eso se llama "problema de las N+1 consultas").
  // Igual con `invitados`: los no socios apuntados por DNI/NIE.
  const actividades = await prisma.actividad.findMany({
    where,
    include: { participantes: true, invitados: true },
    // La más reciente arriba.
    orderBy: { fecha: "desc" },
  });

  /** Formatea la fecha como "12 de octubre de 2026". */
  const fmt = (f: Date) =>
    new Date(f).toLocaleDateString("es-ES", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // Para pintar los botones de borrar/quitar filtros sin perder la URL.
  const hayFiltros = !!(tipoFiltrado || desde || hasta);

  return (
    <div className={styles.page}>
      <Cabecera href="/socios" a="la zona de socios" user={user} />

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Actividades</h1>
          <p className={styles.subtitle}>
            Histórico de actividades registradas por los socios. Puedes
            filtrarlas por tipo y por rango de fechas.
          </p>
        </div>

        {/* ------------------------- FILTROS ------------------------- */}
        {/*
          method="GET" es lo que hace que esto funcione sin JavaScript:
          el navegador recarga la página con los parámetros en la URL
          (?tipo=ROL&desde=2026-01-01) y Next.js los entrega en
          searchParams. Un <select> sin `name` no se envía, por eso
          TODOS los campos lo llevan.
        */}
        <form method="GET" className={styles.filtros}>
          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="tipo">
              Tipo
            </label>
            <span className={estilosCampo.lista}>
              <select
                className={estilosCampo.control}
                id="tipo"
                name="tipo"
                defaultValue={tipoFiltrado}
              >
                <option value="">Todos</option>
                {TIPOS_ACTIVIDAD.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.etiqueta}
                  </option>
                ))}
              </select>
            </span>
          </div>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="desde">
              Desde
            </label>
            <input
              className={estilosCampo.control}
              id="desde"
              name="desde"
              type="date"
              defaultValue={desde ?? ""}
            />
          </div>

          <div className={estilosCampo.campo}>
            <label className={estilosCampo.etiqueta} htmlFor="hasta">
              Hasta
            </label>
            <input
              className={estilosCampo.control}
              id="hasta"
              name="hasta"
              type="date"
              defaultValue={hasta ?? ""}
            />
          </div>

          <div className={styles.filtroAcciones}>
            <button type="submit" className={claseBoton("principal")}>
              Filtrar
            </button>
            {/* `hayFiltros &&` solo pinta el enlace si hay algo que borrar.
                Un href vacío = quitar todos los filtros de una vez. */}
            {hayFiltros && (
              <a href="/socios/actividades" className={claseBoton("secundario")}>
                Limpiar
              </a>
            )}
          </div>
        </form>

        {/* ------------------------- LISTA --------------------------- */}
        <p className={styles.contador}>
          {actividades.length === 0
            ? "Sin resultados"
            : `${actividades.length} ${
                actividades.length === 1 ? "actividad" : "actividades"
              }`}
          {hayFiltros && " con estos filtros"}
        </p>

        {actividades.length === 0 ? (
          <p className={styles.vacio}>
            {hayFiltros
              ? "Ninguna actividad coincide con esos filtros. Prueba a ampliar el rango de fechas."
              : "Todavía no hay actividades registradas. Puedes registrar la primera."}
          </p>
        ) : (
          <ul className={styles.lista}>
            {actividades.map((a) => (
              <li key={a.id} className={styles.tarjeta}>
                <div className={styles.tarjetaCabecera}>
                  <div>
                    <h3 className={styles.tarjetaNombre}>{a.nombre}</h3>
                    <p className={styles.tarjetaFecha}>
                      {ETIQUETAS_TIPO[a.tipo] ?? a.tipo} · {fmt(a.fecha)}
                      {a.responsableNombre && (
                        <>
                          {" · "}Registrada por{" "}
                          <strong>{a.responsableNombre}</strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Participantes (socios) e invitados (no socios) */}
                <div className={styles.participantes}>
                  {a.participantes.length === 0 && a.invitados.length === 0 && (
                    <p className={styles.sinParticipantes}>
                      Sin participantes apuntados
                    </p>
                  )}
                  {a.participantes.length > 0 && (
                    <p>
                      <span className={styles.participantesLabel}>
                        Socios ({a.participantes.length})
                      </span>
                      {a.participantes.map((p) => p.nombre).join(", ")}
                    </p>
                  )}
                  {/* Con su DNI: quien consulta (la junta) puede
                      identificarlos. */}
                  {a.invitados.length > 0 && (
                    <p>
                      <span className={styles.participantesLabel}>
                        Invitados ({a.invitados.length})
                      </span>
                      {a.invitados.map((i) => `${i.nombre} (${i.dniNie})`).join(", ")}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
