"use server";

// Acciones de RESERVAS DE SALAS.
//
// Reglas:
//   - Cualquier socio puede reservar.
//   - El socio responsable es SIEMPRE quien está rellenando el formulario
//     (se lee de la sesión; el formulario no lo pide, así que no se puede
//     firmar una reserva a nombre de otro).
//   - Las reservas NO se pisan: si el hueco ya está ocupado por otra
//     reserva compatible, se rechaza con un mensaje que dice qué lo
//     ocupa. Ver src/lib/reservas.ts para la tabla de espacios.
//
// OJO con la carrera entre dos envíos simultáneos:
//   comprobar que está libre y luego insertar NO es suficiente por sí solo:
//   dos personas pueden pasar la comprobación a la vez y luego escribir
//   las dos. Por eso TODO va dentro de una transacción con aislamiento
//   SERIALIZABLE: Postgres detecta que las dos transacciones se leen y
//   escriben lo mismo y aborta una (nosotros lo traducimos a un mensaje
//   amable en vez de dejar pasar las dos).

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

/** Reserva existente que impide crear la nueva. */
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

  // Los espacios que se pisan con el elegido (para SALA_GRANDE: la propia
  // sala grande y sus dos mesas; para LOCAL: absolutamente todo).
  const chocanCon = espaciosQueChocanCon(sala);

  // ---- 3. Comprobar choques y guardar EN UNA SOLA transacción -----
  try {
    await prisma.$transaction(
      async (tx) => {
        // Rango solapado: la existente empieza ANTES de que acabe la
        // nueva (`inicio < fin`) y termina DESPUÉS de que empiece
        // (`fin > inicio`). El `=` no está, así que una reserva que
        // acaba a las 15:00 y otra que empieza a las 15:00 conviven.
        const choques = await tx.reservaSala.findMany({
          where: {
            dia,
            sala: { in: chocanCon },
            inicio: { lt: fin },
            fin: { gt: inicio },
          },
          // La que empieza antes: es la que mejor explica el choque.
          orderBy: { inicio: "asc" },
          take: 1,
        });

        if (choques.length > 0) {
          throw new ReservaOcupada({
            nombre: choques[0].nombre,
            sala: choques[0].sala,
            inicio: choques[0].inicio,
            fin: choques[0].fin,
          });
        }

        // Responsable: de la sesión. Imposible de cambiar desde el form.
        await tx.reservaSala.create({
          data: {
            nombre: valores.nombre,
            dia,
            inicio,
            fin,
            sala,
            responsableId,
            responsableNombre,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (err) {
    // Nuestro propio aviso: el hueco estaba ocupado.
    if (err instanceof ReservaOcupada) {
      return { ...ESTADO_INICIAL, valores, mensaje: mensajeDeChoque(err.choque) };
    }

    // P2034 = Postgres ha abortado la transacción porque OTRA persona
    // estaba escribiendo lo mismo justo al mismo tiempo. Es el caso de
    // dos envíos simultáneos: alguien se nos ha colado por un instante,
    // pero NUNCA se guardan dos reservas pisadas. Se le pide que repita.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2034"
    ) {
      return {
        ...ESTADO_INICIAL,
        valores,
        mensaje:
          "Justo en este momento alguien estaba reservando ese mismo hueco. " +
          "Nadie ha quedado pisado: comprueba el listado y vuelve a intentarlo.",
      };
    }

    console.error("Error al guardar la reserva:", err);
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        "No hemos podido guardar la reserva. Inténtalo de nuevo en unos minutos.",
    };
  }

  // Refresca el listado para que, si está abierto en otra pestaña,
  // aparezca recién creada.
  revalidatePath("/socios/reservas");

  // "domingo, 15 de noviembre de 2026" con la primera mayúscula.
  const diaTxt = diaLegible(valores.dia);
  const diaFormateado = diaTxt.charAt(0).toUpperCase() + diaTxt.slice(1);

  return {
    ok: true,
    valores,
    mensaje: `Reserva hecha: ${valores.nombre} — ${diaFormateado}, de ${minutosATexto(
      inicio
    )} a ${minutosATexto(fin)}.`,
  };
}
