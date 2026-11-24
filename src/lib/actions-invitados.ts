"use server";

// Acciones de la sección de INVITADOS (personas no socias).
//
// Reglas:
//   - Cualquier socio puede dar de alta a un invitado.
//   - El DNI/NIE es la IDENTIDAD del invitado: se normaliza a MAYÚSCULAS
//     antes de guardar (se puede escribir la letra en minúscula) y no
//     puede repetirse: si ya existe otro invitado con ese DNI/NIE, no se
//     guarda y se avisa sin decir de quién es el registro existente.
//   - Quien lo registra sale de la sesión, nunca del formulario.

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  normalizarDniNie,
  validarFormularioInvitado,
} from "@/lib/validaciones";

/** Lo que la acción devuelve al formulario (lo consume useActionState). */
export type EstadoInvitado = {
  ok: boolean;
  /** Mensaje general: confirmación o error de la acción entera. */
  mensaje?: string;
  /** Errores campo a campo. Clave = nombre del input. */
  errores?: Record<string, string>;
  /** Lo que el usuario había escrito, para no perderlo si hay error. */
  valores?: Record<string, string>;
};

const ESTADO_INICIAL: EstadoInvitado = { ok: false };

/** Mensaje cuando el DNI/NIE ya está dado de alta. No revela de quién es. */
const MENSAJE_DUPLICADO =
  "Ya hay un invitado dado de alta con ese DNI/NIE: no se puede registrar dos veces. " +
  "Si necesitas corregir algún dato, habla con la junta.";

/**
 * Se ejecuta al enviar el formulario de alta de un invitado.
 *
 * Misma estructura que `guardarActividad`: TODO se valida en el servidor
 * y los errores vuelven como estado serializable para useActionState.
 */
export async function guardarInvitado(
  _prevState: EstadoInvitado,
  formData: FormData
): Promise<EstadoInvitado> {
  // ---- 1. ¿Quién es? (sale de la sesión, nunca del formulario) ----
  const session = await auth();
  const user = session?.user;

  if (!user?.discordId) {
    return {
      ...ESTADO_INICIAL,
      mensaje:
        "No hemos podido identificar tu cuenta de Discord. Cierra sesión y vuelve a entrar.",
    };
  }

  // Dar de alta invitados es cosa de socios.
  if (!user.isSocio) {
    return {
      ...ESTADO_INICIAL,
      mensaje: "Solo los socios pueden registrar invitados.",
    };
  }

  // ---- 2. Validar los campos del formulario ------------------------
  const { valores, errores } = validarFormularioInvitado(formData);
  if (Object.keys(errores).length > 0) {
    return { ok: false, errores, valores };
  }

  // ---- 3. Normalizar el DNI/NIE ------------------------------------
  // Letra en mayúscula y sin espacios: así la clave única de la BD
  // funciona aunque dos personas lo hayan escrito de forma distinta.
  const dniNie = normalizarDniNie(valores.dniNie);

  // ---- 4. ¿Ya existe? ---------------------------------------------
  // Comprobación previa para dar un mensaje claro. Aun así, la barrera
  // de verdad es la clave única de la tabla: si dos socios dan de alta
  // a la misma persona a la vez, el segundo recibe P2002 abajo.
  const yaExiste = await prisma.invitado.findUnique({ where: { dniNie } });
  if (yaExiste) {
    return { ...ESTADO_INICIAL, valores, mensaje: MENSAJE_DUPLICADO };
  }

  // ---- 5. Guardar ---------------------------------------------------
  try {
    await prisma.invitado.create({
      data: {
        dniNie,
        nombreCompleto: valores.nombreCompleto,
        fechaNacimiento: new Date(valores.fechaNacimiento),
        // El valor del desplegable ya coincide con el enum de Prisma.
        genero: valores.genero as "HOMBRE" | "MUJER" | "OTRO",
        codigoPostal: valores.codigoPostal,

        // Registrado por: de la sesión. Imposible de cambiar desde el form.
        registradoPorId: user.discordId,
        registradoPorNombre: user.name ?? null,
      },
    });
  } catch (err) {
    // P2002 = clave única pisada: otro socio acaba de registrar a la
    // misma persona en paralelo. No es un fallo del sistema.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return { ...ESTADO_INICIAL, valores, mensaje: MENSAJE_DUPLICADO };
    }

    console.error("Error al guardar el invitado:", err);
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        "No hemos podido guardar al invitado. Inténtalo de nuevo en unos minutos.",
    };
  }

  // Refresca la sección (y el listado de la junta) por si está abierta
  // en otra pestaña.
  revalidatePath("/socios/invitados");
  revalidatePath("/socios/invitados/listado");

  return {
    ok: true,
    valores,
    mensaje: `Invitado registrado: ${valores.nombreCompleto} (${dniNie}). Ya puedes apuntarlo a una actividad escribiendo su DNI/NIE.`,
  };
}
