/**
 * Modelo de RESERVAS DE SALAS.
 *
 * Este fichero es lógica PURA: no toca Prisma, ni la sesión, ni el
 * navegador. Por eso lo comparten la página del listado (servidor), el
 * formulario (cliente) y la server action. No puede importar nada de
 * servidor.
 *
 * ===========================================================================
 * LOS ESPACIOS Y QUÉ SE PISA CON QUÉ
 * ===========================================================================
 * La asociación reserva estos cinco huecos:
 *
 *   LOCAL (todo el local)
 *   ├── SALA_PEQUENA (sala pequeña completa)
 *   └── SALA_GRANDE  (sala grande completa)
 *       ├── MESA_GRANDE  (mesa grande de la sala grande)
 *       └── MESA_PEQUENA (mesa pequeña de la sala grande)
 *
 * Dos reservas CHO CAN cuando un espacio CONTIENE al otro (o son el
 * mismo espacio):
 *
 *   - Reservar "todo el local" bloquea todo lo demás.
 *   - Reservar la "sala grande completa" bloquea sus dos mesas.
 *   - Reservar la "sala pequeña" NO bloquea la sala grande (son salas
 *     distintas) y viceversa.
 *   - Las DOS MESAS de la sala grande NO se pisan entre sí: son espacios
 *     distintos, así que caben a la vez.
 *   - Reservar la "mesa grande" sí bloquea la "sala grande completa" al
 *     revés: no se puede alquilar la sala entera si hay una mesa ocupada.
 *
 * Y el solape en el TIEMPO es el clásico: dos reservas se pisan si sus
 * rangos se cruzan (`inicio < finAjena && fin > inicioAjena`). Una que
 * acaba a las 15:00 y otra que empieza a las 15:00 NO se pisan.
 */

// ---------------------------------------------------------------------------
// Espacios
// ---------------------------------------------------------------------------

// Las opciones del desplegable "Sala" / "Espacio".
// `valor` coincide con el enum `SalaReserva` de prisma/schema.prisma, así
// que lo que llega a la base de datos viene sin tener que convertir.
// `corta` es el nombre para los listados, donde no sobra sitio.
export const SALAS = [
  { valor: "LOCAL", etiqueta: "Todo el local", corta: "Todo el local" },
  { valor: "SALA_PEQUENA", etiqueta: "Sala pequeña completa", corta: "Sala pequeña" },
  { valor: "SALA_GRANDE", etiqueta: "Sala grande completa", corta: "Sala grande" },
  { valor: "MESA_GRANDE", etiqueta: "Mesa grande de la sala grande", corta: "Mesa grande" },
  { valor: "MESA_PEQUENA", etiqueta: "Mesa pequeña de la sala grande", corta: "Mesa pequeña" },
] as const;

export type SalaValor = (typeof SALAS)[number]["valor"];

/** Nombre corto de un valor del enum ("SALA_GRANDE" -> "Sala grande"). */
export function etiquetaCortaSala(valor: SalaValor): string {
  return SALAS.find((s) => s.valor === valor)?.corta ?? valor;
}

// Para CADA espacio, qué espacios contiene (él mismo incluido).
// Es la tabla de la jerarquía del diagrama de arriba: leerla como
// "si reservo X, también queda ocupado...".
const CONTIENE: Record<SalaValor, SalaValor[]> = {
  LOCAL: ["LOCAL", "SALA_PEQUENA", "SALA_GRANDE", "MESA_GRANDE", "MESA_PEQUENA"],
  SALA_PEQUENA: ["SALA_PEQUENA"],
  SALA_GRANDE: ["SALA_GRANDE", "MESA_GRANDE", "MESA_PEQUENA"],
  MESA_GRANDE: ["MESA_GRANDE"],
  MESA_PEQUENA: ["MESA_PEQUENA"],
};

/** ¿El espacio `a` cubre al espacio `b` (o son el mismo)? */
function contiene(a: SalaValor, b: SalaValor): boolean {
  return CONTIENE[a].includes(b);
}

/** ¿Se pisan entre sí dos espacios distintos o iguales? */
export function chocan(a: SalaValor, b: SalaValor): boolean {
  return contiene(a, b) || contiene(b, a);
}

/**
 * Los espacios que NO se pueden reservar a la vez que `sala`.
 * Es lo que la server action mete en `sala: { in: [...] }` para buscar
 * choques: por ejemplo, para SALA_GRANDE devuelve la propia sala grande
 * y sus dos mesas (pero no la sala pequeña ni el local entero... en
 * realidad el local SÍ, porque él contiene a todos).
 */
export function espaciosQueChocanCon(sala: SalaValor): SalaValor[] {
  return SALAS.filter((s) => chocan(sala, s.valor)).map((s) => s.valor);
}

// ---------------------------------------------------------------------------
// Horas (minutos desde medianoche <-> "HH:MM")
// ---------------------------------------------------------------------------

/** 840 -> "14:00". Rango admitido: 0..1439. */
export function minutosATexto(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "14:00" -> 840. Devuelve null si el texto no es una hora válida. */
export function textoAMinutos(texto: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(texto.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

// ---------------------------------------------------------------------------
// Días ("YYYY-MM-DD" <-> Date a medianoche UTC)
// ---------------------------------------------------------------------------

/**
 * "2026-11-15" -> Date a medianoche UTC de ese día.
 * Devuelve null si el texto no es una fecha de verdad ("2026-02-30"
 * no existe, así que también lo rechaza).
 *
 * Se usa SIEMPRE esta función para leer el día: así todas las fechas del
 * sistema son medianoche UTC y comparar dos días es comparar números.
 */
export function fechaADateUTC(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;

  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);

  const fecha = new Date(Date.UTC(anio, mes - 1, dia));

  // Date.UTC "normaliza" lo imposible (mes 13 -> enero del año siguiente,
  // día 30 de febrero -> 2 de marzo). Si al volver a leerla no coincide
  // con lo que se escribió, es que la fecha no existe.
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }

  return fecha;
}

/** Date guardado en la BD -> "2026-11-15". */
export function dateAFechaISO(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** Hoy en "YYYY-MM-DD" según el reloj del servidor. */
export function hoyISO(): string {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/** "2026-11-15" + n días -> "2026-11-16" (n puede ser negativo). */
export function sumarDias(iso: string, n: number): string {
  const fecha = fechaADateUTC(iso);
  if (!fecha) return iso;
  // +86400000 ms = 1 día. Se suma en UTC para que no se cuele el huso
  // horario (un +1 o +2 local podría desplazar el día en algunos casos).
  const otra = new Date(fecha.getTime() + n * 86_400_000);
  return dateAFechaISO(otra);
}

/** "2026-11-15" -> "domingo, 15 de noviembre de 2026". */
export function diaLegible(iso: string): string {
  const fecha = fechaADateUTC(iso) ?? fechaADateUTC(hoyISO())!;
  return fecha.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    // El Date es medianoche UTC = el día calendario; sin esta opción el
    // navegador desplazaría la fecha hacia atrás según el huso horario.
    timeZone: "UTC",
  });
}

// ---------------------------------------------------------------------------
// Reserva en los listados (agenda y calendario)
// ---------------------------------------------------------------------------

/** Lo que necesitan las dos vistas del día para pintar una reserva. */
export type ReservaVista = {
  id: string;
  nombre: string;
  sala: SalaValor;
  /** Minutos desde medianoche. */
  inicio: number;
  fin: number;
  participantes: number;
  responsable: string;
  esMia: boolean;
  /** Solo decide si se pinta el botón: lo comprueba la server action. */
  puedeCancelar: boolean;
};

/** 1 -> "1 persona", 4 -> "4 personas". */
export function textoPersonas(n: number): string {
  return `${n} ${n === 1 ? "persona" : "personas"}`;
}

/** Quién reservó: "Tuya" si es de quien mira; si no, su nombre. */
export function textoResponsable(reserva: ReservaVista): string {
  return reserva.esMia ? "Tuya" : reserva.responsable;
}

// ---------------------------------------------------------------------------
// Reserva <-> valores de formulario
// ---------------------------------------------------------------------------

/**
 * Convierte una reserva guardada en los valores que espera el
 * formulario, para precargarlo al MODIFICAR.
 *
 * Es el camino inverso de lo que hace la server action al guardar:
 * día Date -> "YYYY-MM-DD", minutos -> "HH:MM".
 */
export function valoresDeReserva(reserva: {
  nombre: string;
  dia: Date;
  inicio: number;
  fin: number;
  sala: string;
  participantes: number;
}) {
  return {
    nombre: reserva.nombre,
    dia: dateAFechaISO(reserva.dia),
    inicio: minutosATexto(reserva.inicio),
    fin: minutosATexto(reserva.fin),
    sala: reserva.sala,
    // El formulario trabaja con texto (como el resto de valores); la
    // conversión a número la hace la server action al guardar.
    participantes: String(reserva.participantes),
  };
}
