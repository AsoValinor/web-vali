"use server";

// Acciones del panel de ADMISIONES.
//
// Reglas del negocio (las decide la asociación):
//   - La votación dura 7 días desde que se envía el formulario.
//   - 3 votos en contra -> la solicitud se RECHAZA sola.
//   - La "Junta Directiva" puede REACTIVAR una rechazada, pero solo
//     mientras no se cumplan los 7 días. Al reactivar se BORRAN los votos.
//   - La junta MARCA COMO TRAMITADA una solicitud cuando ya se ha puesto
//     en contacto con la persona y le ha dado el rol en Discord. Deja de
//     aparecer en el panel.

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { VOTOS_PARA_RECHAZAR, type EstadoVoto } from "@/lib/admision";

// ---------------------------------------------------------------------------
// Votar EN CONTRA
// ---------------------------------------------------------------------------

/**
 * Registra el voto en contra de un socio.
 * Es anónimo: se guarda quién votó SOLO para no permitir repetidos.
 * Ese dato nunca se muestra en la interfaz.
 */
export async function votarEnContra(
  _prevState: EstadoVoto,
  formData: FormData
): Promise<EstadoVoto> {
  const solicitudId = String(formData.get("solicitudId") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();

  // ---- 1. ¿Quién vota? ----
  const session = await auth();
  const user = session?.user;

  if (!user?.discordId) {
    return {
      ok: false,
      mensaje: "No hemos podido identificar tu cuenta de Discord.",
      solicitudId,
    };
  }

  // Solo los socios (o la junta, que también es socio) pueden votar.
  if (!user.isSocio) {
    return {
      ok: false,
      mensaje: "Solo los socios pueden votar en las admisiones.",
      solicitudId,
    };
  }

  // ---- 2. Validar el motivo ----
  if (motivo.length < 10) {
    return {
      ok: false,
      mensaje:
        "Tienes que explicar el motivo con al menos 10 caracteres. Es obligatorio para poder votar.",
      solicitudId,
    };
  }

  // ---- 3. Comprobar que la solicitud se puede votar ----
  const solicitud = await prisma.solicitudSocio.findUnique({
    where: { id: solicitudId },
  });

  if (!solicitud) {
    return {
      ok: false,
      mensaje: "Esta solicitud ya no existe.",
      solicitudId,
    };
  }

  if (solicitud.estado !== "PENDIENTE") {
    return {
      ok: false,
      mensaje: "Esta solicitud ya no está en votación.",
      solicitudId,
    };
  }

  if (solicitud.fechaLimite.getTime() <= Date.now()) {
    return {
      ok: false,
      mensaje: "El plazo de votación de esta solicitud ya se cerró.",
      solicitudId,
    };
  }

  // ---- 4. Registrar el voto y, si hace falta, rechazar ----
  try {
    // Transacción: o se hace todo o no se hace nada. Evita que dos
    // votos simultáneos dejen la cuenta a medias.
    await prisma.$transaction(async (tx) => {
      await tx.votoContra.create({
        data: {
          solicitudId,
          discordIdVotante: user.discordId!,
          motivo,
        },
      });

      const total = await tx.votoContra.count({ where: { solicitudId } });

      if (total >= VOTOS_PARA_RECHAZAR) {
        await tx.solicitudSocio.update({
          where: { id: solicitudId },
          data: { estado: "RECHAZADA" },
        });
      }
    });
  } catch (err) {
    // El índice único (solicitudId, discordIdVotante) dispara este error
    // si el mismo socio intenta votar dos veces.
    const repetido =
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002";

    return {
      ok: false,
      mensaje: repetido
        ? "Ya habías votado en contra de esta solicitud."
        : "No se pudo registrar el voto. Inténtalo de nuevo.",
      solicitudId,
    };
  }

  revalidatePath("/socios/admisiones");

  return {
    ok: true,
    mensaje: "Voto registrado. Es anónimo: nadie sabrá que has sido tú.",
    solicitudId,
  };
}

// ---------------------------------------------------------------------------
// Acciones SOLO para la Junta Directiva
// ---------------------------------------------------------------------------

/**
 * Reactiva una solicitud rechazada: vuelve a PENDIENTE y se borran sus
 * votos, para que vuelva a empezar la cuenta. Solo vale si aún no se han
 * cumplido los 7 días.
 */
export async function reactivarVotacion(solicitudId: string): Promise<void> {
  const session = await auth();
  const user = session?.user;

  // Doble comprobación de seguridad en el servidor: no confiamos solo
  // en esconder el botón en la interfaz.
  if (!user?.esJunta) {
    return;
  }

  const solicitud = await prisma.solicitudSocio.findUnique({
    where: { id: solicitudId },
  });

  if (!solicitud) return;
  if (solicitud.estado !== "RECHAZADA") return;

  // Respetamos SIEMPRE el límite de fecha: si ya pasaron los 7 días,
  // la junta ya no puede reactivar.
  if (solicitud.fechaLimite.getTime() <= Date.now()) {
    return;
  }

  await prisma.$transaction([
    // Borrar los votos: la reactivación los anula.
    prisma.votoContra.deleteMany({ where: { solicitudId } }),
    prisma.solicitudSocio.update({
      where: { id: solicitudId },
      data: { estado: "PENDIENTE" },
    }),
  ]);

  revalidatePath("/socios/admisiones");
}

/**
 * Marca una solicitud como ACEPTADA/TRAMITADA. La junta ya se ha puesto
 * en contacto con la persona y le ha dado el rol en Discord. Deja de
 * aparecer en el panel de admisiones.
 */
export async function marcarTramitada(solicitudId: string): Promise<void> {
  const session = await auth();
  const user = session?.user;

  if (!user?.esJunta) {
    return;
  }

  // Solo se puede tramitar lo que esté pendiente. Para una rechazada,
  // primero hay que reactivarla.
  const solicitud = await prisma.solicitudSocio.findUnique({
    where: { id: solicitudId },
  });

  if (!solicitud || solicitud.estado !== "PENDIENTE") {
    return;
  }

  await prisma.solicitudSocio.update({
    where: { id: solicitudId },
    data: { estado: "ACEPTADA" },
  });

  revalidatePath("/socios/admisiones");
}
