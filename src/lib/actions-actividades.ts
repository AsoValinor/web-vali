"use server";

// Acciones del REGISTRO DE ACTIVIDADES.
//
// Reglas:
//   - Cualquier socio puede registrar una actividad.
//   - El responsable es SIEMPRE quien la está rellenando (se lee de la
//     sesión, no se pide en el formulario: así no se puede falsificar).
//   - La fecha es la de la ACTIVIDAD, escrita a mano. Puede ser de ayer
//     o de hace una semana: se guarda tal cual, sin tocarla.
//   - Los participantes vienen de la lista de socios del servidor de
//     Discord. Solo se aceptan IDs que realmente sean socios.

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSocios } from "@/lib/discord";
import {
  parsearDnisInvitados,
  soloContenido,
  validarFormularioActividad,
  validarListaDnis,
} from "@/lib/validaciones";

/** Lo que la acción devuelve al formulario (lo consume useActionState). */
export type EstadoActividad = {
  ok: boolean;
  /** Mensaje general: confirmación o error de la acción entera. */
  mensaje?: string;
  /** Errores campo a campo. Clave = nombre del input. */
  errores?: Record<string, string>;
  /** Lo que el usuario había escrito, para no perderlo si hay error. */
  valores?: Record<string, string>;
  /** Enlace a mostrar bajo el mensaje (p. ej. "ir a dar de alta al invitado"). */
  enlace?: { href: string; texto: string };
};

const ESTADO_INICIAL: EstadoActividad = { ok: false };

/**
 * Se ejecuta al enviar el formulario de nueva actividad.
 *
 * Misma estructura que `enviarSolicitudSocio`: se valida TODO en el
 * servidor y se devuelven los errores como estado serializable. Los server
 * actions no pueden lanzar errores sueltos sin capturar.
 */
export async function guardarActividad(
  _prevState: EstadoActividad,
  formData: FormData
): Promise<EstadoActividad> {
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

  // Solo los socios registran actividades.
  if (!user.isSocio) {
    return {
      ...ESTADO_INICIAL,
      mensaje: "Solo los socios pueden registrar actividades.",
    };
  }

  // ---- 2. Validar los campos del formulario ------------------------
  const { valores, errores } = validarFormularioActividad(formData);

  // ---- 3. Validar los participantes --------------------------------
  // `getAll` (no `get`) porque los checkboxes comparten el mismo nombre:
  // `get` devolvería solo el último marcado y se perdería el resto.
  const idsParticipantes = formData
    .getAll("participantes")
    .map(String)
    // .filter(Boolean): descarta vacíos que un navegador podría mandar.
    .filter(Boolean);

  if (idsParticipantes.length === 0) {
    errores.participantes =
      "Marca al menos un socio participante. (Si quieres dejarlo vacío de momento, quita esta comprobación en actions-actividades.ts.)";
  }

  // ---- 3b. Invitados: SOLO se escribe el DNI/NIE --------------------
  // No hay lista seleccionable: así no se leen los DNI de los ya
  // apuntados a otras actividades. Uno por línea (también comas o
  // punto y coma, por si pegan varios de golpe).
  const dnisInvitados = parsearDnisInvitados(soloContenido(formData.get("invitados")));

  // Formato de cada DNI/NIE, antes de mirar la base de datos.
  const errorDnis = validarListaDnis(dnisInvitados);
  if (errorDnis) errores.invitados = errorDnis;

  if (Object.keys(errores).length > 0) {
    return { ok: false, errores, valores };
  }

  // ---- 4. ¿Son socios de verdad? -----------------------------------
  // Esta parte es de SEGURIDAD, no cosmética: sin ella, quien mande el
  // formulario a mano podría escribir cualquier ID de Discord y meter en
  // la actividad a gente que no es socio (o IDs inventados).
  //
  // De paso, `getSocios()` nos da el nombre de cada uno para la foto.
  const socios = await getSocios();
  const mapaSocios = new Map(socios.map((s) => [s.discordId, s]));

  const idsValidos: string[] = [];
  const desconocidos = new Set<string>();

  for (const id of idsParticipantes) {
    if (mapaSocios.has(id)) {
      // Set para que, si marcan dos veces el mismo, solo se guarde uno.
      if (!idsValidos.includes(id)) idsValidos.push(id);
    } else {
      desconocidos.add(id);
    }
  }

  if (desconocidos.size > 0) {
    return {
      ok: false,
      valores,
      mensaje:
        "Alguno de los participantes seleccionados ya no es socio de Discord. Refresca la página y elige de nuevo.",
    };
  }

  // ---- 4b. ¿Están dados de alta los invitados? ----------------------
  // Seguridad análoga a la de arriba: quien mande el formulario a mano
  // no puede inventar invitados. Solo se aceptan DNI/NIE que existan
  // en la tabla Invitado.
  let invitadosRegistrados: {
    id: string;
    dniNie: string;
    nombreCompleto: string;
  }[] = [];

  if (dnisInvitados.length > 0) {
    invitadosRegistrados = await prisma.invitado.findMany({
      where: { dniNie: { in: dnisInvitados } },
      select: { id: true, dniNie: true, nombreCompleto: true },
    });

    const dadosDeAlta = new Set(invitadosRegistrados.map((i) => i.dniNie));
    const noRegistrados = dnisInvitados.filter((d) => !dadosDeAlta.has(d));

    if (noRegistrados.length > 0) {
      return {
        ok: false,
        valores,
        errores: {
          ...errores,
          invitados: `No hay ningún invitado dado de alta con: ${noRegistrados.join(
            ", "
          )}.`,
        },
        mensaje:
          "Un invitado hay que darlo de alta ANTES de apuntarlo a una actividad. " +
          "Regístralo y vuelve a rellenar el formulario.",
        enlace: {
          href: "/socios/invitados",
          texto: "Ir a dar de alta al invitado →",
        },
      };
    }

    // El orden lo manda la lista escrita, no el de la BD.
    invitadosRegistrados.sort(
      (a, b) => dnisInvitados.indexOf(a.dniNie) - dnisInvitados.indexOf(b.dniNie)
    );
  }

  // ---- 5. ¿Es un doble envío? --------------------------------------
  // Si el socio pulsa "Guardar" dos veces seguidas (o el navegador repite
  // la petición), saldrían dos filas idénticas. Comprobamos antes de crear.
  const duplicada = await prisma.actividad.findFirst({
    where: {
      nombre: valores.nombre,
      tipo: valores.tipo as never,
      fecha: new Date(valores.fecha),
      responsableId: user.discordId,
    },
  });

  if (duplicada) {
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        "Parece que ya registraste esta misma actividad. No se ha guardado dos veces.",
    };
  }

  // ---- 6. Guardar actividad + participantes en UNA sola operación ----
  try {
    // Todo va dentro de un `create`: si algo falla, no se queda a medias
    // (no tendremos la actividad sin participantes ni al revés).
    await prisma.actividad.create({
      data: {
        nombre: valores.nombre,
        tipo: valores.tipo as never,
        // La fecha es la de la actividad, escrita a mano por quien la
        // registra. Nada de `new Date()` del sistema.
        fecha: new Date(valores.fecha),

        // Responsable: de la sesión. Imposible de cambiar desde el form.
        responsableId: user.discordId,
        responsableNombre: user.name ?? null,

        participantes: {
          create: idsValidos.map((id) => ({
            discordId: id,
            // La FOTOGRAFÍA del nombre en este preciso instante.
            // Si mañana cambia de apodo o se va del servidor, el
            // histórico de actividades sigue leyéndose sin huecos.
            nombre: mapaSocios.get(id)?.username ?? id,
          })),
        },

        // Los NO socios apuntados escribiendo su DNI/NIE. Con su propia
        // fotografía de nombre y DNI, igual que los socios.
        ...(invitadosRegistrados.length > 0
          ? {
              invitados: {
                create: invitadosRegistrados.map((i) => ({
                  invitadoId: i.id,
                  nombre: i.nombreCompleto,
                  dniNie: i.dniNie,
                })),
              },
            }
          : {}),
      },
    });
  } catch (err) {
    console.error("Error al guardar la actividad:", err);
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        "No hemos podido guardar la actividad. Inténtalo de nuevo en unos minutos.",
    };
  }

  // Refresca la lista de actividades para que, si está abierta en otra
  // pestaña, aparezca recién creada.
  revalidatePath("/socios/actividades");

  return {
    ok: true,
    valores,
    mensaje:
      "¡Actividad registrada! La junta ya puede verla en el listado.",
  };
}
