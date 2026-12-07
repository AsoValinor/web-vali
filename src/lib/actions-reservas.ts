"use server";

// Acciones de RESERVAS DE SALAS: crear, MODIFICAR y CANCELAR.
//
// Reglas:
//   - Cualquier socio puede reservar.
//   - El socio responsable es SIEMPRE quien está rellenando el formulario
//     (se lee de la sesión; el formulario no lo pide, así que no se puede
//     firmar una reserva a nombre de otro).
//   - MODIFICAR: solo el socio que creó la reserva. Ni la junta.
//   - CANCELAR: el socio que la creó y la Junta Directiva.
//   - Las reservas NO se pisan: si el hueco ya está ocupado por otra
//     reserva compatible, se rechaza con un mensaje que dice qué lo
//     ocupa. Ver src/lib/reservas.ts para la tabla de espacios.
//
// OJO con la carrera entre dos envíos simultáneos:
//   comprobar que está libre y luego escribir NO es suficiente por sí
//   solo: dos personas pueden pasar la comprobación a la vez. Por eso
//   comprobación y escritura van SIEMPRE dentro de una transacción con
//   aislamiento SERIALIZABLE: Postgres detecta que las dos transacciones
//   se leen y escriben lo mismo y aborta una (nosotros lo traducimos a un
//   mensaje amable en vez de dejar pasar las dos).

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { validarFormularioReserva } from "@/lib/validaciones";
import {
  SALAS,
  diaLegible,
  espaciosQueChocanCon,
  fechaADateUTC,
  minutosATexto,
  textoAMinutos,
} from "@/lib/reservas";
import type { SalaValor } from "@/lib/reservas";

/** Lo que la acción devuelve al formulario (lo consume useActionState). */
export type EstadoReserva = {
  ok: boolean;
  /** Mensaje general: confirmación o error de la acción entera. */
  mensaje?: string;
  /** Errores campo a campo. Clave = nombre del input. */
  errores?: Record<string, string>;
  /** Lo que el usuario había escrito, para no perderlo si hay error. */
  valores?: Record<string, string>;
};

const ESTADO_INICIAL: EstadoReserva = { ok: false };

/** Reserva existente que impide crear/modificar la nueva. */
type Choque = {
  nombre: string;
  sala: string;
  inicio: number;
  fin: number;
};

/**
 * Se lanza DENTRO de la transacción cuando el hueco ya está ocupado.
 * Es un error "normal" (controlado): no hay que registrarlo como fallo
 * del sistema, solo devolvérselo al socio con calma.
 */
class ReservaOcupada extends Error {
  constructor(public choque: Choque) {
    super("El horario ya está ocupado");
  }
}

/** Traduce un choque a un mensaje que se pueda entender sin ser técnico. */
function mensajeDeChoque(choque: Choque): string {
  const sala = SALAS.find((s) => s.valor === choque.sala)?.etiqueta ?? choque.sala;
  return (
    `Ese hueco ya está ocupado: "${choque.nombre}" tiene reservada ` +
    `${sala} de ${minutosATexto(choque.inicio)} a ${minutosATexto(choque.fin)}. ` +
    "Elige otra hora u otro espacio."
  );
}

// ---------------------------------------------------------------------------
// Compartido por crear y modificar
// ---------------------------------------------------------------------------

/** El "tx" que entrega prisma.$transaction a su callback. */
type Tx = Prisma.TransactionClient;

/**
 * Busca UNA reserva que choque con la que queremos guardar.
 *
 * - Mismo día, espacio compatible y rangos que se cruzan.
 * - `excluida` deja fuera una reserva concreta: imprescindible al
 *   MODIFICAR, para que una reserva no choque consigo misma (si solo
 *   le cambias el nombre, su propio horario no debería bloquearla).
 *
 * Devuelve null si el hueco está libre. Se llama SIEMPRE dentro de la
 * transacción (nunca antes) para que no se cuele nadie entre la
 * comprobación y la escritura.
 */
async function buscarChoque(
  tx: Tx,
  datos: {
    dia: Date;
    inicio: number;
    fin: number;
    sala: SalaValor;
    excluida?: string;
  }
): Promise<Choque | null> {
  const choques = await tx.reservaSala.findMany({
    where: {
      ...(datos.excluida ? { id: { not: datos.excluida } } : {}),
      dia: datos.dia,
      sala: { in: espaciosQueChocanCon(datos.sala) },
      // Rango solapado: la existente empieza ANTES de que acabe la nueva
      // (`inicio < fin`) y termina DESPUÉS de que empiece (`fin > inicio`).
      // El `=` no está, así que una reserva que acaba a las 15:00 y otra
      // que empieza a las 15:00 conviven.
      inicio: { lt: datos.fin },
      fin: { gt: datos.inicio },
    },
    // La que empieza antes: es la que mejor explica el choque.
    orderBy: { inicio: "asc" },
    take: 1,
  });

  if (choques.length === 0) return null;

  return {
    nombre: choques[0].nombre,
    sala: choques[0].sala,
    inicio: choques[0].inicio,
    fin: choques[0].fin,
  };
}

/**
 * Traduce las excepciones esperadas a un estado que el formulario pueda
 * mostrar. Devuelve `null` si es un fallo verdadero (para que el que
 * llama lo registre en la consola).
 */
function estadoDeError(
  err: unknown,
  valores: Record<string, string>
): EstadoReserva | null {
  // Nuestro propio aviso: el hueco estaba ocupado.
  if (err instanceof ReservaOcupada) {
    return { ...ESTADO_INICIAL, valores, mensaje: mensajeDeChoque(err.choque) };
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // P2034 = Postgres ha abortado la transacción porque OTRA persona
    // estaba escribiendo lo mismo justo al mismo tiempo. Es el caso de
    // dos envíos simultáneos: alguien se nos ha colado por un instante,
    // pero NUNCA se guardan dos reservas pisadas. Se le pide que repita.
    if (err.code === "P2034") {
      return {
        ...ESTADO_INICIAL,
        valores,
        mensaje:
          "Justo en este momento alguien estaba reservando ese mismo hueco. " +
          "Nadie ha quedado pisado: comprueba el listado y vuelve a intentarlo.",
      };
    }

    // P2025 = la fila ya no existía al escribir: alguien la canceló
    // mientras la modificábamos.
    if (err.code === "P2025") {
      return {
        ...ESTADO_INICIAL,
        valores,
        mensaje:
          "Esa reserva ya no existe: parece que la han cancelado mientras la modificabas.",
      };
    }
  }

  return null;
}

/** Mensaje por defecto cuando el fallo no es de negocio. */
function errorGenerico(valores: Record<string, string>): EstadoReserva {
  return {
    ...ESTADO_INICIAL,
    valores,
    mensaje:
      "No hemos podido guardar la reserva. Inténtalo de nuevo en unos minutos.",
  };
}

/** "domingo, 15 de noviembre de 2026" -> "Domingo, 15 de noviembre...". */
function diaEnMayuscula(iso: string): string {
  const texto = diaLegible(iso);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// ---------------------------------------------------------------------------
// CREAR
// ---------------------------------------------------------------------------

/**
 * Se ejecuta al enviar el formulario de nueva reserva.
 *
 * Misma estructura que `guardarActividad`: se valida TODO en el servidor
 * y los errores vuelven como estado serializable para useActionState.
 */
export async function guardarReserva(
  _prevState: EstadoReserva,
  formData: FormData
): Promise<EstadoReserva> {
  // ---- 1. ¿Quién es? (responsable: sale de la sesión, nunca del form) ----
  const session = await auth();
  const user = session?.user;

  if (!user?.discordId) {
    return {
      ...ESTADO_INICIAL,
      mensaje:
        "No hemos podido identificar tu cuenta de Discord. Cierra sesión y vuelve a entrar.",
    };
  }

  if (!user.isSocio) {
    return {
      ...ESTADO_INICIAL,
      mensaje: "Solo los socios pueden reservar salas.",
    };
  }

  // Capturamos el responsable en constantes: la comprobación de arriba
  // ya garantiza que existe, y así el tipo sigue siendo `string` dentro
  // del callback de la transacción (TS no mantiene el estrechamiento de
  // tipos de un objeto dentro de un cierre).
  const responsableId = user.discordId;
  const responsableNombre = user.name ?? null;

  // ---- 2. Validar los campos del formulario ------------------------
  const { valores, errores } = validarFormularioReserva(formData);
  if (Object.keys(errores).length > 0) {
    return { ok: false, errores, valores };
  }

  const dia = fechaADateUTC(valores.dia)!;
  const inicio = textoAMinutos(valores.inicio)!;
  const fin = textoAMinutos(valores.fin)!;
  const sala = valores.sala as SalaValor;
  // La validación de arriba ya garantiza que es un entero >= 1.
  const participantes = Number(valores.participantes);

  // ---- 3. Comprobar choques y guardar EN UNA SOLA transacción -----
  try {
    await prisma.$transaction(
      async (tx) => {
        const choque = await buscarChoque(tx, { dia, inicio, fin, sala });
        if (choque) throw new ReservaOcupada(choque);

        // Responsable: de la sesión. Imposible de cambiar desde el form.
        await tx.reservaSala.create({
          data: {
            nombre: valores.nombre,
            dia,
            inicio,
            fin,
            sala,
            participantes,
            responsableId,
            responsableNombre,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (err) {
    const estado = estadoDeError(err, valores);
    if (estado) return estado;
    console.error("Error al guardar la reserva:", err);
    return errorGenerico(valores);
  }

  // Refresca el listado para que, si está abierto en otra pestaña,
  // aparezca recién creada.
  revalidatePath("/socios/reservas");

  return {
    ok: true,
    valores,
    mensaje: `Reserva hecha: ${valores.nombre} — ${diaEnMayuscula(
      valores.dia
    )}, de ${minutosATexto(inicio)} a ${minutosATexto(fin)}, ${participantes} ${
      participantes === 1 ? "participante" : "participantes"
    }.`,
  };
}

// ---------------------------------------------------------------------------
// MODIFICAR
// ---------------------------------------------------------------------------

/**
 * Cambia una reserva existente.
 *
 * PERMISO: solo el socio que la creó. La junta puede cancelar, pero no
 * modificar (así lo ha pedido la asociación). Se comprueba en el
 * SERVIDOR leyendo la BD: ocultar el botón en la página no basta,
 * cualquiera puede invocar una server action a mano.
 *
 * `id` llega atado con `.bind(null, id)` desde el formulario.
 */
export async function modificarReserva(
  id: string,
  _prevState: EstadoReserva,
  formData: FormData
): Promise<EstadoReserva> {
  // ---- 1. ¿Quién es? ------------------------------------------------
  const session = await auth();
  const user = session?.user;

  if (!user?.discordId) {
    return {
      ...ESTADO_INICIAL,
      mensaje:
        "No hemos podido identificar tu cuenta de Discord. Cierra sesión y vuelve a entrar.",
    };
  }

  if (!user.isSocio) {
    return {
      ...ESTADO_INICIAL,
      mensaje: "Solo los socios pueden modificar reservas.",
    };
  }

  // ---- 2. Validar los campos del formulario -------------------------
  const { valores, errores } = validarFormularioReserva(formData);
  if (Object.keys(errores).length > 0) {
    return { ok: false, errores, valores };
  }

  // ---- 3. ¿Existe y es SUYA? ---------------------------------------
  // Se comprueba ANTES de tocar nada, con la reserva tal cual está.
  const existente = await prisma.reservaSala.findUnique({ where: { id } });

  if (!existente) {
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje: "Esa reserva ya no existe: puede que la hayan cancelado.",
    };
  }

  if (existente.responsableId !== user.discordId) {
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje: "Solo puede modificar una reserva el socio que la creó.",
    };
  }

  // ---- 4. Comprobar choques y escribir EN UNA SOLA transacción -----
  const dia = fechaADateUTC(valores.dia)!;
  const inicio = textoAMinutos(valores.inicio)!;
  const fin = textoAMinutos(valores.fin)!;
  const sala = valores.sala as SalaValor;
  // La validación de arriba ya garantiza que es un entero >= 1.
  const participantes = Number(valores.participantes);

  try {
    await prisma.$transaction(
      async (tx) => {
        // `excluida: id`: su propio horario no puede bloquearla. Sin esto,
        // cambiar solo el nombre daría "ese hueco ya está ocupado" (por
        // ella misma).
        const choque = await buscarChoque(tx, {
          dia,
          inicio,
          fin,
          sala,
          excluida: id,
        });
        if (choque) throw new ReservaOcupada(choque);

        // OJO: en `update` solo van los campos editables. El responsable
        // (responsableId/responsableNombre) NO se toca: la reserva sigue
        // siendo de quien la creó.
        await tx.reservaSala.update({
          where: { id },
          data: {
            nombre: valores.nombre,
            dia,
            inicio,
            fin,
            sala,
            participantes,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (err) {
    const estado = estadoDeError(err, valores);
    if (estado) return estado;
    console.error("Error al modificar la reserva:", err);
    return errorGenerico(valores);
  }

  revalidatePath("/socios/reservas");
  revalidatePath(`/socios/reservas/editar/${id}`);

  return {
    ok: true,
    valores,
    mensaje: `Reserva modificada: ${valores.nombre} — ${diaEnMayuscula(
      valores.dia
    )}, de ${minutosATexto(inicio)} a ${minutosATexto(fin)}, ${participantes} ${
      participantes === 1 ? "participante" : "participantes"
    }.`,
  };
}

// ---------------------------------------------------------------------------
// CANCELAR
// ---------------------------------------------------------------------------

/**
 * Borra una reserva.
 *
 * PERMISO: el socio que la creó O la Junta Directiva.
 *
 * Se usa como `action` de un formulario normal (no de useActionState),
 * así que no devuelve estado que mostrar: la feedback es que la tarjeta
 * desaparece del listado (revalidatePath). Si no hay permiso, no se
 * hace NADA y se avisa por consola: nunca se lanza un error que dejaría
 * al socio en una pantalla rota.
 *
 * El `id` viene en un campo oculto del formulario; aunque alguien lo
 * cambiara a mano, la comprobación de permiso de arriba lo vuelve
 * inútil.
 */
export async function cancelarReserva(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const session = await auth();
  const user = session?.user;

  if (!user?.discordId || !user.isSocio) {
    console.warn("Cancelación rechazada: sin sesión de socio.");
    return;
  }

  const reserva = await prisma.reservaSala.findUnique({ where: { id } });

  // Ya no está (la canceló otro mientras pintábamos la página): no pasa
  // nada, el listado se refrescará igual.
  if (!reserva) return;

  const esSuya = reserva.responsableId === user.discordId;

  if (!esSuya && !user.esJunta) {
    console.warn(
      `Cancelación sin permiso rechazada: ${user.discordId} intentó cancelar la reserva ${id}.`
    );
    return;
  }

  try {
    await prisma.reservaSala.delete({ where: { id } });
  } catch (err) {
    // P2025 = otro la había borrado un milisegundo antes. No es un fallo.
    const yaBorrada =
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025";
    if (!yaBorrada) {
      console.error("Error al cancelar la reserva:", err);
    }
    return;
  }

  revalidatePath("/socios/reservas");
}
