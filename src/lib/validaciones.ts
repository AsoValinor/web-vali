/**
 * Validación del formulario de alta.
 *
 * Cada función recibe el valor del campo y devuelve:
 *   - `null`  -> el valor es correcto
 *   - un string -> el mensaje de error que se muestra al usuario
 *
 * Se ejecuta SIEMPRE en el servidor (dentro de la server action).
 * La validación del navegador (atributo `required`) es solo cosmética:
 * cualquiera puede enviar el formulario a mano, así que no te fíes de ella.
 */

// Letras del DNI, en el orden fijado por la normativa española.
const LETRAS_DNI = "TRWAGMYFPDXBNJZSQVHLCKE";

// Opciones y utilidades de las RESERVAS DE SALAS. El modelo de espacios
// (qué se pisa con qué) vive en reservas.ts: aquí solo lo usamos para
// rellenar el desplegable y leer horas/días.
import {
  SALAS,
  fechaADateUTC,
  hoyISO,
  textoAMinutos,
  type SalaValor,
} from "@/lib/reservas";

// Edad mínima para darse de alta. Cámbialo si tu asociación lo requiere.
const EDAD_MINIMA = 14;

function soloContenido(valor: FormDataEntryValue | null): string {
  return typeof valor === "string" ? valor.trim() : "";
}

export function validarEmail(valor: string): string | null {
  if (!valor) return "El email es obligatorio.";
  // Comprobación básica: algo@algo.algo
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) {
    return "El email no tiene un formato válido.";
  }
  return null;
}

export function validarTextoRequerido(
  valor: string,
  etiqueta: string,
  min = 2
): string | null {
  if (!valor) return `${etiqueta} es obligatorio.`;
  if (valor.length < min) {
    return `${etiqueta} debe tener al menos ${min} caracteres.`;
  }
  return null;
}

/**
 * Valida DNI y NIE calculando la letra controladora.
 * DNI:  8 dígitos + letra          -> 12345678A
 * NIE:  X/Y/Z + 7 dígitos + letra  -> X1234567A
 */
export function validarDniNie(valor: string): string | null {
  if (!valor) return "El DNI/NIE es obligatorio.";
  const v = valor.toUpperCase().replace(/\s/g, "");

  const dni = /^(\d{8})([A-Z])$/.exec(v);
  if (dni) {
    const letraEsperada = LETRAS_DNI[parseInt(dni[1], 10) % 23];
    if (dni[2] !== letraEsperada) {
      return `La letra del DNI no es correcta. Debería terminar en "${letraEsperada}".`;
    }
    return null;
  }

  const nie = /^([XYZ])(\d{7})([A-Z])$/.exec(v);
  if (nie) {
    // En el NIE, la X/Y/Z equivale a un dígito al empezar a contar.
    const prefijo = { X: "0", Y: "1", Z: "2" } as const;
    const num = parseInt(prefijo[nie[1] as keyof typeof prefijo] + nie[2], 10);
    const letraEsperada = LETRAS_DNI[num % 23];
    if (nie[3] !== letraEsperada) {
      return `La letra del NIE no es correcta. Debería terminar en "${letraEsperada}".`;
    }
    return null;
  }

  return "Formato no válido. Usa 12345678A (DNI) o X1234567A (NIE).";
}

/** Comprueba que sea una fecha real, en el pasado y con la edad mínima. */
export function validarFechaNacimiento(valor: string): string | null {
  if (!valor) return "La fecha de nacimiento es obligatoria.";

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return "La fecha de nacimiento no es válida.";
  }

  const ahora = new Date();
  if (fecha > ahora) {
    return "La fecha de nacimiento no puede ser en el futuro.";
  }

  // Calculamos la edad teniendo en cuenta si ya cumplió años este año.
  let edad = ahora.getFullYear() - fecha.getFullYear();
  const mes = ahora.getMonth() - fecha.getMonth();
  if (mes < 0 || (mes === 0 && ahora.getDate() < fecha.getDate())) {
    edad--;
  }

  if (edad < EDAD_MINIMA) {
    return `Hay que tener al menos ${EDAD_MINIMA} años para asociarse.`;
  }
  return null;
}

/** Teléfono español: 9 dígitos, empieza por 6-9 (móvil o fijo). */
export function validarTelefono(valor: string): string | null {
  if (!valor) return "El teléfono es obligatorio.";
  const limpio = valor.replace(/[\s\-\.]/g, "").replace(/^\+34/, "");
  if (!/^[6-9]\d{8}$/.test(limpio)) {
    return "El teléfono debe tener 9 dígitos (ejemplo: 612345678).";
  }
  return null;
}

/** Texto largo (las preguntas). `min` protege de respuestas vacías tipo "a". */
export function validarPregunta(
  valor: string,
  etiqueta: string,
  { requerida = true, min = 10 }: { requerida?: boolean; min?: number } = {}
): string | null {
  if (!valor) {
    return requerida ? `${etiqueta} es obligatoria.` : null;
  }
  if (valor.length < min) {
    return `${etiqueta} necesita al menos ${min} caracteres.`;
  }
  return null;
}

// ---- Opciones del desplegable "Tipo de socio" -------------------------
// El `valor` coincide con el enum del esquema de Prisma, así que lo que
// llega a la base de datos ya viene normalizado.
export const TIPOS_SOCIO = [
  {
    valor: "ORDINARIO",
    etiqueta: "Ordinario",
    descripcion: "Cuota estándar de socio (20€/Mes).",
  },
  {
    valor: "ORDINARIO_EXENCION_LIMPIEZA",
    etiqueta: "Ordinario + exención de limpieza",
    descripcion: "Sin el turno de limpieza mensual (25€/Mes).",
  },
  {
    valor: "ALIADO",
    etiqueta: "Aliado",
    descripcion: "Cuota pensada para personas con menor disponibilidad (60€/Año).",
  },
] as const;

export type TipoSocioValor = (typeof TIPOS_SOCIO)[number]["valor"];

/**
 * Valida TODOS los campos del formulario de una vez.
 * Devuelve un objeto con los errores campo a campo; si está vacío,
 * el formulario es válido.
 */
export function validarFormularioSocio(formData: FormData) {
  const valores = {
    email: soloContenido(formData.get("email")),
    nombre: soloContenido(formData.get("nombre")),
    apellidos: soloContenido(formData.get("apellidos")),
    dniNie: soloContenido(formData.get("dniNie")),
    fechaNacimiento: soloContenido(formData.get("fechaNacimiento")),
    tipoSocio: soloContenido(formData.get("tipoSocio")),
    telefono: soloContenido(formData.get("telefono")),
    comoNosConociste: soloContenido(formData.get("comoNosConociste")),
    porqueQuieres: soloContenido(formData.get("porqueQuieres")),
    presentacion: soloContenido(formData.get("presentacion")),
  };

  const errores: Record<string, string> = {};
  const add = (campo: string, error: string | null) => {
    if (error) errores[campo] = error;
  };

  add("email", validarEmail(valores.email));
  add("nombre", validarTextoRequerido(valores.nombre, "El nombre"));
  add("apellidos", validarTextoRequerido(valores.apellidos, "Los apellidos"));
  add("dniNie", validarDniNie(valores.dniNie));
  add("fechaNacimiento", validarFechaNacimiento(valores.fechaNacimiento));
  add("telefono", validarTelefono(valores.telefono));

  // El desplegable solo admite las opciones conocidas.
  const tiposValidos = TIPOS_SOCIO.map((t) => t.valor);
  if (!tiposValidos.includes(valores.tipoSocio as TipoSocioValor)) {
    errores.tipoSocio = "Elige un tipo de socio.";
  }

  add(
    "comoNosConociste",
    validarPregunta(valores.comoNosConociste, "Esta pregunta", { min: 10 })
  );
  add(
    "porqueQuieres",
    validarPregunta(valores.porqueQuieres, "Esta pregunta", { min: 10 })
  );
  // La tercera es opcional: si la rellena, al menos que tenga sentido.
  add(
    "presentacion",
    validarPregunta(valores.presentacion, "Esta pregunta", {
      requerida: false,
      min: 10,
    })
  );

  return { valores, errores };
}

export { soloContenido };

// ---------------------------------------------------------------------------
// Formulario de registro de actividades
// ---------------------------------------------------------------------------

// Opciones del desplegable "Tipo de actividad".
// Mismo truco que con TIPOS_SOCIO: `valor` coincide con el enum de Prisma,
// así que lo que llegue a la base de datos ya viene sin tener que convertir.
//
// Para añadir un tipo nuevo: añádelo aquí Y en `enum TipoActividad` de
// prisma/schema.prisma, y luego `npx prisma migrate dev`.
export const TIPOS_ACTIVIDAD = [
  { valor: "JUEGOS_MESA", etiqueta: "Juegos de Mesa" },
  { valor: "WARGAME", etiqueta: "WarGame" },
  { valor: "ROL", etiqueta: "Juegos de Rol" },
  { valor: "TALLER", etiqueta: "Taller" },
  { valor: "LIMPIEZA", etiqueta: "Limpieza" },
  { valor: "REUNION", etiqueta: "Reunión" },
  { valor: "OTROS", etiqueta: "Otros" },
] as const;

export type TipoActividadValor = (typeof TIPOS_ACTIVIDAD)[number]["valor"];

/**
 * Valida la fecha de la ACTIVIDAD (no la de registro).
 *
 * Se acepta cualquier día real. Solo se rechazan fechas a más de 1 año en
 * el futuro: no es una regla de negocio, es una red de seguridad contra
 * erratas tipo "2996" que dejarían un registro huérfano en el histórico.
 */
export function validarFechaActividad(valor: string): string | null {
  if (!valor) return "La fecha de la actividad es obligatoria.";

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return "La fecha no es válida.";
  }

  // Un año por delante como máximo. Si tu asociación programa con más
  // antelación, sube este número.
  const limite = new Date();
  limite.setFullYear(limite.getFullYear() + 1);
  if (fecha > limite) {
    return "Esa fecha parece una errata (más de un año a futuro).";
  }

  return null;
}

/**
 * Valida TODOS los campos del formulario de actividad.
 * Devuelve los valores recortados y los errores campo a campo,
 * con la misma forma que `validarFormularioSocio`.
 */
// ---------------------------------------------------------------------------
// Formulario de reserva de sala
// ---------------------------------------------------------------------------
//
// Los espacios (SALAS) y las utilidades de hora/día se importan arriba
// del todo desde reservas.ts: ahí vive la lógica de negocio de las
// reservas. Este fichero solo se ocupa de decir qué campos están mal.

/**
 * Valida la fecha de una reserva.
 *
 * Reglas:
 *   - Ha de ser un día real.
 *   - No puede estar en el pasado (una reserva es algo que va a ocurrir).
 *   - Nada de erratas tipo "2996": como máximo un año por delante.
 */
export function validarFechaReserva(valor: string): string | null {
  if (!valor) return "El día de la reserva es obligatorio.";

  const dia = fechaADateUTC(valor);
  if (!dia) return "La fecha no es válida.";

  const hoy = fechaADateUTC(hoyISO())!;
  if (dia.getTime() < hoy.getTime()) {
    return "No se puede reservar un día que ya pasó.";
  }

  const limite = fechaADateUTC(hoyISO())!;
  limite.setUTCFullYear(limite.getUTCFullYear() + 1);
  if (dia.getTime() > limite.getTime()) {
    return "Esa fecha parece una errata (más de un año a futuro).";
  }

  return null;
}

/**
 * Valida la cantidad de PARTICIPANTES de una reserva.
 *
 * Es un dato informativo (no decide qué espacio cabe), pero tiene que
 * ser un número entero de 1 en adelante: no se guardan "dos" ni "-3".
 */
export function validarParticipantes(valor: string): string | null {
  if (!valor) return "Indica cuántos participantes sois.";

  if (!/^\d+$/.test(valor)) {
    return "La cantidad de participantes debe ser un número entero.";
  }

  const n = Number(valor);
  if (n < 1) return "Tiene que ser al menos 1 participante.";
  if (n > 999) return "Esa cantidad parece una errata (máximo 999).";

  return null;
}

/**
 * Valida TODOS los campos del formulario de reserva.
 *
 * Devuelve los valores recortados y los errores campo a campo, con la
 * misma forma que `validarFormularioSocio` y `validarFormularioActividad`.
 *
 * NOTA: aquí NO se comprueba si el horario choca con otra reserva ESO
 * vive en la server action (actions-reservas.ts), dentro de una
 * transacción, porque necesita leer la base de datos y dos personas
 * pueden enviar a la vez.
 */
export function validarFormularioReserva(formData: FormData) {
  const valores = {
    nombre: soloContenido(formData.get("nombre")),
    dia: soloContenido(formData.get("dia")),
    inicio: soloContenido(formData.get("inicio")),
    fin: soloContenido(formData.get("fin")),
    sala: soloContenido(formData.get("sala")),
    participantes: soloContenido(formData.get("participantes")),
  };

  const errores: Record<string, string> = {};
  const add = (campo: string, error: string | null) => {
    if (error) errores[campo] = error;
  };

  add("nombre", validarTextoRequerido(valores.nombre, "El nombre", 3));
  add("dia", validarFechaReserva(valores.dia));

  // --- Horas ---------------------------------------------------------
  // `type="time"` del navegador manda "HH:MM"; igual lo envían a mano,
  // así que el formato lo valida el servidor de todas formas.
  const inicio = textoAMinutos(valores.inicio);
  const fin = textoAMinutos(valores.fin);

  if (!valores.inicio) {
    errores.inicio = "Indica la hora de inicio.";
  } else if (inicio === null) {
    errores.inicio = "La hora de inicio no es válida (usa el formato 14:00).";
  }

  if (!valores.fin) {
    errores.fin = "Indica la hora de fin.";
  } else if (fin === null) {
    errores.fin = "La hora de fin no es válida (usa el formato 16:00).";
  }

  // Solo comprobamos el orden si las dos horas son buenas: si no, el
  // mensaje de arriba ya basta y este solo ensuciaría.
  if (inicio !== null && fin !== null && fin <= inicio) {
    errores.fin = "La hora de fin debe ser posterior a la de inicio.";
  }

  // Una reserva de HOY que ya terminó no tiene sentido.
  if (
    !errores.dia &&
    !errores.fin &&
    fin !== null &&
    valores.dia === hoyISO()
  ) {
    const ahora = new Date();
    const ahoraMinutos = ahora.getHours() * 60 + ahora.getMinutes();
    if (fin <= ahoraMinutos) {
      errores.fin = "Esa hora ya ha pasado hoy.";
    }
  }

  // --- Espacio -------------------------------------------------------
  // El desplegable solo admite los espacios conocidos: sin esto, quien
  // enviara el formulario a mano metería cualquier texto en el enum.
  const salasValidas = SALAS.map((s) => s.valor);
  if (!salasValidas.includes(valores.sala as SalaValor)) {
    errores.sala = "Elige qué espacio quieres reservar.";
  }

  // --- Participantes ------------------------------------------------
  add("participantes", validarParticipantes(valores.participantes));

  return { valores, errores };
}

export function validarFormularioActividad(formData: FormData) {
  const valores = {
    nombre: soloContenido(formData.get("nombre")),
    tipo: soloContenido(formData.get("tipo")),
    fecha: soloContenido(formData.get("fecha")),
    // El cuadro de invitados se recoge aquí (para no perder lo escrito
    // si hay un error), pero su FORMATO lo comprueba la server action,
    // que es quien puede mirar en la base de datos.
    invitados: soloContenido(formData.get("invitados")),
  };

  const errores: Record<string, string> = {};
  const add = (campo: string, error: string | null) => {
    if (error) errores[campo] = error;
  };

  add("nombre", validarTextoRequerido(valores.nombre, "El nombre", 3));
  add("fecha", validarFechaActividad(valores.fecha));

  // El desplegable solo admite las opciones conocidas. Esto es importante:
  // sin esta comprobación, quien envíe el formulario a mano podría meter
  // cualquier texto y ensuciar el enum de la base de datos.
  const tiposValidos = TIPOS_ACTIVIDAD.map((t) => t.valor);
  if (!tiposValidos.includes(valores.tipo as TipoActividadValor)) {
    errores.tipo = "Elige un tipo de actividad.";
  }

  return { valores, errores };
}

/**
 * Valida el formulario de una actividad ABierta al apuntarse
 * (/socios/actividades/abiertas).
 *
 * Es el "otro" formulario de actividades: aquí NO se eligen participantes
 * (se apuntan solos) y por eso se pide lo que el socio necesita leer
 * antes de apuntarse: descripción y tope de plazas.
 *
 * Diferencias con `validarFormularioActividad`:
 *   - `descripcion` es obligatoria: sin ella la tarjeta no explica nada.
 *   - `topePlazas` es OPCIONAL: vacío = sin límite de plazas. Si se
 *     escribe, ha de ser un entero razonable (nada de "2996" por errata).
 */
export function validarFormularioActividadAbierta(formData: FormData) {
  const valores = {
    nombre: soloContenido(formData.get("nombre")),
    descripcion: soloContenido(formData.get("descripcion")),
    tipo: soloContenido(formData.get("tipo")),
    fecha: soloContenido(formData.get("fecha")),
    topePlazas: soloContenido(formData.get("topePlazas")),
  };

  const errores: Record<string, string> = {};
  const add = (campo: string, error: string | null) => {
    if (error) errores[campo] = error;
  };

  add("nombre", validarTextoRequerido(valores.nombre, "El título", 3));
  add("descripcion", validarTextoRequerido(valores.descripcion, "La descripción", 10));
  add("fecha", validarFechaActividad(valores.fecha));

  // Mismo criterio que en el otro formulario: sin esto, quien enviara el
  // formulario a mano podría meter cualquier texto en el enum de la BD.
  const tiposValidos = TIPOS_ACTIVIDAD.map((t) => t.valor);
  if (!tiposValidos.includes(valores.tipo as TipoActividadValor)) {
    errores.tipo = "Elige un tipo de actividad.";
  }

  // --- Tope de plazas (opcional) --------------------------------------
  if (valores.topePlazas) {
    // Solo dígitos: `Number("12.5")` no falla, así que habría que
    // comprobarlo aparte; con esta regex el formato ya queda zanjado.
    if (!/^\d+$/.test(valores.topePlazas)) {
      errores.topePlazas = "Escribe un número entero de plazas (ejemplo: 12).";
    } else {
      const plazas = Number(valores.topePlazas);
      if (plazas < 1) {
        errores.topePlazas = "Un tope de 0 plazas no tiene sentido: deja el campo vacío o pon al menos 1.";
      } else if (plazas > 500) {
        errores.topePlazas = "Ese tope parece una errata: el máximo razonable es 500 plazas.";
      }
    }
  }

  return { valores, errores };
}

// ---------------------------------------------------------------------------
// Formulario de alta de INVITADOS (personas no socias)
// ---------------------------------------------------------------------------
//
// Un invitado se identifica por su DNI/NIE, no por un ID de Discord.
// Se da de alta en /socios/invitados y luego se apunta a una actividad
// escribiendo SOLO el DNI (nunca se elige de una lista: así no se
// filtran los DNI de los ya apuntados).

// Opciones del desplegable "Género". Mismo truco que TIPOS_SOCIO:
// `valor` coincide con el enum de Prisma, así que lo que llegue a la
// base de datos ya viene sin tener que convertir.
export const GENEROS_INVITADO = [
  { valor: "HOMBRE", etiqueta: "Hombre" },
  { valor: "MUJER", etiqueta: "Mujer" },
  { valor: "OTRO", etiqueta: "Otro" },
] as const;

export type GeneroInvitadoValor = (typeof GENEROS_INVITADO)[number]["valor"];

/**
 * Normaliza un DNI/NIE escrito a mano: sin espacios y en MAYÚSCULAS.
 * La letra se puede escribir en minúscula ("12345678a"); en la base de
 * datos SIEMPRE acaba en mayúscula, así las búsquedas coinciden.
 */
export function normalizarDniNie(valor: string): string {
  return valor.toUpperCase().replace(/\s/g, "");
}

/** Código postal español: exactamente 5 dígitos (01001, 28013...). */
export function validarCodigoPostal(valor: string): string | null {
  if (!valor) return "El código postal es obligatorio.";
  if (!/^\d{5}$/.test(valor)) {
    return "El código postal debe tener 5 dígitos (ejemplo: 28013).";
  }
  return null;
}

/**
 * Fecha de nacimiento de un INVITADO: solo que sea real y no futura.
 * A diferencia de `validarFechaNacimiento` (altas de socios), aquí NO
 * se exige edad mínima: una actividad puede traer a un menor.
 */
export function validarFechaNacimientoInvitado(valor: string): string | null {
  if (!valor) return "La fecha de nacimiento es obligatoria.";

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return "La fecha de nacimiento no es válida.";
  }
  if (fecha > new Date()) {
    return "La fecha de nacimiento no puede ser en el futuro.";
  }
  return null;
}

/** Valida TODOS los campos del formulario de alta de un invitado. */
export function validarFormularioInvitado(formData: FormData) {
  const valores = {
    dniNie: soloContenido(formData.get("dniNie")),
    nombreCompleto: soloContenido(formData.get("nombreCompleto")),
    fechaNacimiento: soloContenido(formData.get("fechaNacimiento")),
    genero: soloContenido(formData.get("genero")),
    codigoPostal: soloContenido(formData.get("codigoPostal")),
  };

  const errores: Record<string, string> = {};
  const add = (campo: string, error: string | null) => {
    if (error) errores[campo] = error;
  };

  add("dniNie", validarDniNie(valores.dniNie));
  add(
    "nombreCompleto",
    validarTextoRequerido(valores.nombreCompleto, "El nombre completo", 3)
  );
  add("fechaNacimiento", validarFechaNacimientoInvitado(valores.fechaNacimiento));
  add("codigoPostal", validarCodigoPostal(valores.codigoPostal));

  // El desplegable solo admite las opciones conocidas: sin esto, quien
  // enviara el formulario a mano metería cualquier texto en el enum.
  const generosValidos = GENEROS_INVITADO.map((g) => g.valor);
  if (!generosValidos.includes(valores.genero as GeneroInvitadoValor)) {
    errores.genero = "Elige el género del invitado.";
  }

  return { valores, errores };
}

/**
 * Lee el cuadro de texto de invitados de una actividad.
 *
 * Cada invitado se escribe SOLO con su DNI/NIE, uno por línea (también
 * se aceptan comas o punto y coma, por si pegan varios de golpe).
 * Devuelve los normalizados (mayúsculas), sin repetidos y en el orden
 * en que se escribieron.
 */
export function parsearDnisInvitados(texto: string): string[] {
  const dnis: string[] = [];

  for (const trozo of texto.split(/[\n\r,;]+/)) {
    const dni = normalizarDniNie(trozo);
    if (!dni) continue;
    // Set de paso: si repiten el mismo DNI dos veces, solo se apunta uno.
    if (!dnis.includes(dni)) dnis.push(dni);
  }

  return dnis;
}

/**
 * Comprueba el FORMATO de una lista de DNI/NIE ya escritos a mano.
 * Devuelve `null` si todos están bien, o el mensaje del primero que
 * falle. No toca la base de datos: eso lo hace la server action.
 */
export function validarListaDnis(dnis: string[]): string | null {
  for (const dni of dnis) {
    const error = validarDniNie(dni);
    if (error) return `El DNI/NIE "${dni}" no es válido. ${error}`;
  }
  return null;
}
