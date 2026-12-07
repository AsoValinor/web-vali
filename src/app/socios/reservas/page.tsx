import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import BotonCancelarReserva from "@/components/BotonCancelarReserva";
import {
  SALAS,
  diaCorto,
  diaLegible,
  etiquetaSala,
  fechaADateUTC,
  hoyISO,
  minutosATexto,
  sumarDias,
  type SalaValor,
} from "@/lib/reservas";
import styles from "./reservas.module.css";

/**
 * Listado de reservas de salas (/socios/reservas).
 *
 * Visibilidad: cualquier SOCIO (no es exclusivo de la junta). Aquí se
 * viene a mirar "¿está libre el jueves por la tarde?" antes de reservar.
 *
 * Funciona SIN JavaScript: el formulario de filtros usa `method="GET"`,
 * los parámetros llegan en la URL y Next.js se los entrega en
 * `searchParams`. Igual que /socios/actividades.
 */

// Colores por espacio, para que el listado se lea de un vistazo.
// El color va en `style` y no en una clase de CSS porque no se puede
// saber en CSS qué espacio le toca a cada tarjeta (mismo truco que
// COLOR_TIPO en el listado de actividades).
const COLOR_SALA: Record<string, string> = {
  LOCAL: "#f0b232",
  SALA_PEQUENA: "#4bb3d6",
  SALA_GRANDE: "#5865f2",
  MESA_GRANDE: "#2e9e5a",
  MESA_PEQUENA: "#b06ff2",
};

export default async function ReservasPage({
  searchParams,
}: {
  // OJO con Next 15: searchParams es una PROMESA y hay que esperarla.
  searchParams: Promise<{ dia?: string; sala?: string }>;
}) {
  const { dia, sala } = await searchParams;

  const session = await auth();
  const user = session?.user as
    | { name?: string; isSocio?: boolean; esJunta?: boolean; discordId?: string }
    | undefined;

  // Sin sesión -> que inicie desde la home.
  if (!user) {
    redirect("/");
  }

  // Las reservas son cosa de socios.
  if (!user.isSocio) {
    redirect("/no-socio");
  }

  // ---------------------------------------------------------------------
  // Filtros
  // ---------------------------------------------------------------------
  // El día: si llega uno válido por la URL se usa ese; si no, HOY.
  // (Sin esta guarda, alguien mandaría "banana" por la URL y la consulta
  // reventaría; con ella, caemos en el día de hoy y ya está.)
  const diaISO = fechaADateUTC(dia ?? "") ? (dia as string) : hoyISO();

  // La sala: solo si es uno de los espacios conocidos.
  const salasValidas = SALAS.map((s) => s.valor);
  const salaFiltrada =
    sala && salasValidas.includes(sala as SalaValor) ? sala : "";

  const where: { dia: Date; sala?: SalaValor } = {
    dia: fechaADateUTC(diaISO)!,
  };
  if (salaFiltrada) where.sala = salaFiltrada as SalaValor;

  // ---------------------------------------------------------------------
  // Consulta
  // ---------------------------------------------------------------------
  const reservas = await prisma.reservaSala.findMany({
    where,
    // De la más temprana a la más tardía: así se lee como un horario.
    orderBy: { inicio: "asc" },
  });

  // Para los botones de día anterior/siguiente. `sala` se arrastra para
  // no perder el filtro al navegar.
  const params = (d: string) =>
    `?dia=${d}${salaFiltrada ? `&sala=${salaFiltrada}` : ""}`;
  const diaAnterior = sumarDias(diaISO, -1);
  const diaSiguiente = sumarDias(diaISO, 1);
  const haySala = !!salaFiltrada;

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
          <Link href="/socios/reservas/nueva" className={styles.navLink}>
            + Nueva reserva
          </Link>
          <span className={styles.user}>{user.name}</span>
        </nav>
      </header>

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>🗓️ Reservas de salas</h1>
          <p className={styles.subtitle}>
            Consulta qué espacios están ocupados cada día. Si está libre,
            reserva desde el botón de nueva reserva:{" "}
            <strong>dos reservas nunca se pisan</strong>.
          </p>
        </div>

        {/* ------------------------- FILTROS ------------------------- */}
        <form method="GET" className={styles.filtros}>
          <div className={styles.filtroCampo}>
            <label className={styles.filtroLabel} htmlFor="dia">
              Día
            </label>
            <input
              className={styles.filtroInput}
              id="dia"
              name="dia"
              type="date"
              defaultValue={diaISO}
            />
          </div>

          <div className={styles.filtroCampo}>
            <label className={styles.filtroLabel} htmlFor="sala">
              Espacio
            </label>
            <select
              className={styles.filtroInput}
              id="sala"
              name="sala"
              defaultValue={salaFiltrada}
            >
              <option value="">Todos</option>
              {SALAS.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filtroAcciones}>
            <button type="submit" className={styles.btnFiltrar}>
              Ver día
            </button>
            {haySala && (
              <a href={`?dia=${diaISO}`} className={styles.btnLimpiar}>
                Todos
              </a>
            )}
          </div>
        </form>

        {/* --------------------- NAVEGACIÓN DE DÍA ------------------- */}
        <div className={styles.diaNav}>
          <a href={params(diaAnterior)} className={styles.diaBtn}>
            ← {diaCorto(diaAnterior)}
          </a>
          <span className={styles.diaActual}>{diaLegible(diaISO)}</span>
          <a href={params(diaSiguiente)} className={styles.diaBtn}>
            {diaCorto(diaSiguiente)} →
          </a>
        </div>

        {/* -------------------------- REGLAS ------------------------- */}
        <div className={styles.reglas}>
          <p className={styles.reglasTitulo}>Cómo funciona</p>
          <ul className={styles.reglasLista}>
            <li>
              <strong>Todo el local</strong> bloquea el resto de espacios.
            </li>
            <li>
              <strong>La sala grande completa</strong> bloquea sus dos mesas;
              al revés también.
            </li>
            <li>
              <strong>La sala pequeña</strong> y la grande son independientes.
            </li>
            <li>
              Las <strong>dos mesas de la sala grande</strong> caben a la vez
              (son espacios distintos).
            </li>
            <li>
              Una reserva que acaba a las 15:00 y otra que empieza a las 15:00
              conviven: el choque es solo si los rangos se cruzan.
            </li>
          </ul>
        </div>

        {/* ------------------------- LISTA --------------------------- */}
        <p className={styles.contador}>
          {reservas.length === 0
            ? "Sin reservas"
            : `${reservas.length} ${
                reservas.length === 1 ? "reserva" : "reservas"
              }`}
          {haySala && ` de ${etiquetaSala(salaFiltrada)}`}
        </p>

        {reservas.length === 0 ? (
          <p className={styles.vacio}>
            Ese día no hay reservas:{" "}
            <Link href="/socios/reservas/nueva">reserva el primero</Link>.
          </p>
        ) : (
          <ul className={styles.lista}>
            {reservas.map((r) => {
              // Quién puede hacer qué con ESTA reserva:
              //   - Modificar: solo el que la creó.
              //   - Cancelar:  el que la creó O la junta.
              // Es solo pintura: la comprobación de verdad está en las
              // server actions, que es quien lee la sesión y la BD.
              const esMia = !!user.discordId && r.responsableId === user.discordId;
              const puedeCancelar = esMia || !!user.esJunta;

              return (
                <li key={r.id} className={styles.tarjeta}>
                  {/* Hora a la izquierda, como en un horario de clase. */}
                  <div className={styles.horario}>
                    <span className={styles.hora}>
                      {minutosATexto(r.inicio)}
                    </span>
                    <span className={styles.horaGuion}>—</span>
                    <span className={styles.hora}>{minutosATexto(r.fin)}</span>
                  </div>

                  <div className={styles.cuerpo}>
                    <div className={styles.tarjetaCabecera}>
                      <h3 className={styles.tarjetaNombre}>{r.nombre}</h3>
                      <span
                        className={styles.pastilla}
                        style={{
                          background: `${COLOR_SALA[r.sala] ?? "#5865f2"}33`,
                          color: COLOR_SALA[r.sala] ?? "#5865f2",
                          borderColor: `${COLOR_SALA[r.sala] ?? "#5865f2"}66`,
                        }}
                      >
                        {etiquetaSala(r.sala)}
                      </span>
                    </div>
                    <p className={styles.responsable}>
                      Reservado por{" "}
                      <strong>{r.responsableNombre ?? "un socio"}</strong>
                    </p>
                    <p className={styles.responsable}>
                      👥{" "}
                      <strong>
                        {r.participantes}{" "}
                        {r.participantes === 1
                          ? "participante"
                          : "participantes"}
                      </strong>
                    </p>

                    {(esMia || puedeCancelar) && (
                      <div className={styles.acciones}>
                        {esMia && (
                          <Link
                            href={`/socios/reservas/editar/${r.id}`}
                            className={styles.btnEditar}
                          >
                            Modificar
                          </Link>
                        )}
                        {puedeCancelar && (
                          <BotonCancelarReserva id={r.id} nombre={r.nombre} />
                        )}
                      </div>
                    )}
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
