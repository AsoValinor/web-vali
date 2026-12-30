import { ETIQUETAS_TIPO } from "@/lib/actividades";
import Icono from "@/components/Icono";
import styles from "./historial-actividades.module.css";

/** Lo que se pinta de cada actividad. */
export type ActividadHistorial = {
  id: string;
  nombre: string;
  tipo: string;
  fecha: Date;
  responsableNombre: string | null;
  participantes: { nombre: string }[];
  invitados: { nombre: string; dniNie: string }[];
};

/** La fecha se guarda como medianoche UTC: en otro huso podría salir el día anterior. */
const parte = (fecha: Date, opciones: Intl.DateTimeFormatOptions) =>
  fecha.toLocaleDateString("es-ES", { ...opciones, timeZone: "UTC" });

/** Agrupa por mes sin cambiar el orden en que llegan. */
function porMeses(actividades: ActividadHistorial[]) {
  const meses = new Map<string, ActividadHistorial[]>();
  for (const a of actividades) {
    const mes = `${parte(a.fecha, { month: "long" })} ${parte(a.fecha, { year: "numeric" })}`;
    meses.set(mes, [...(meses.get(mes) ?? []), a]);
  }
  return [...meses];
}

/**
 * El histórico de la junta, como un cuaderno: por meses y una línea por
 * actividad. Al desplegarla sale quién vino; así los DNI de los invitados no
 * están siempre a la vista. Es un <details>: funciona sin JavaScript.
 */
export default function HistorialActividades({
  actividades,
}: {
  /** Ya ordenadas por fecha. */
  actividades: ActividadHistorial[];
}) {
  return porMeses(actividades).map(([mes, lista]) => (
    <section key={mes} className={styles.mes}>
      <h2 className={styles.titulo}>
        <span>{mes}</span> <span className={styles.cuantas}>{lista.length}</span>
      </h2>
      <ul className={styles.lista}>
        {lista.map((a) => {
          const total = a.participantes.length + a.invitados.length;

          return (
            <li key={a.id}>
              <details>
                <summary className={styles.fila}>
                  <span className={styles.dia}>
                    <strong>{parte(a.fecha, { day: "numeric" })}</strong>
                    {parte(a.fecha, { weekday: "short" })}
                  </span>
                  <span className={styles.datos}>
                    <h3>{a.nombre}</h3>
                    <span>
                      {ETIQUETAS_TIPO[a.tipo] ?? a.tipo}
                      {a.responsableNombre && ` · ${a.responsableNombre}`}
                    </span>
                  </span>
                  <span className={styles.total} title="Participantes">
                    <Icono nombre="grupo" />
                    {total}
                    <span className={styles.oculto}> participantes</span>
                  </span>
                </summary>

                <dl className={styles.detalle}>
                  {total === 0 && <dd>Sin participantes apuntados</dd>}
                  {a.participantes.length > 0 && (
                    <div>
                      <dt>Socios</dt>
                      <dd>{a.participantes.map((p) => p.nombre).join(", ")}</dd>
                    </div>
                  )}
                  {/* Con su DNI: quien consulta (la junta) puede identificarlos. */}
                  {a.invitados.length > 0 && (
                    <div>
                      <dt>Invitados</dt>
                      {a.invitados.map((i) => (
                        <dd key={i.dniNie}>
                          {i.nombre} <span>{i.dniNie}</span>
                        </dd>
                      ))}
                    </div>
                  )}
                  {a.responsableNombre && (
                    <div>
                      <dt>Registrada por</dt>
                      <dd>{a.responsableNombre}</dd>
                    </div>
                  )}
                </dl>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
