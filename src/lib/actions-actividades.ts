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
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSocios } from "@/lib/discord";
import {
  parsearDnisInvitados,
  soloContenido,
  validarFormularioActividad,
  validarFormularioActividadAbierta,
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
            // Se guarda el nombre VISIBLE (apodo del servidor →
            // nombre global → @usuario), que es lo que se ha mostrado
            // en la lista al marcarlo.
            nombre: mapaSocios.get(id)?.displayName ?? id,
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

// ---------------------------------------------------------------------------
// ACTIVIDADES ABIERTAS (/socios/actividades/abiertas)
// ---------------------------------------------------------------------------
//
// OJO: esta sección es la "otra cara" de las actividades. La de arriba
// (guardarActividad) REGISTRA algo hecho y elige a los participantes;
// esta PUBLICA una actividad con TOPE DE PLAZAS y deja que el resto de
// socios se apunten solos. Son dos flujos distintos sobre la MISMA tabla.
//
// Reglas de los apuntes:
//   - Cualquier socio puede apuntarse a cualquier actividad abierta.
//   - Solo mientras la actividad no haya pasado (se admite hasta el
//     final de su propio día: una actividad de hoy se puede apuntar hoy).
//   - Si tiene tope, el último hueco se lo lleva el primero que llegue:
//     la comprobación y la escritura van dentro de una transacción con
//     aislamiento SERIALIZABLE, igual que en las reservas. Dos socios
//     apuntándose a la vez para la última plaza: pasa UNO y el otro
//     recibe un mensaje amable (nunca se guarda de más).
//   - Un socio solo puede salir UNA vez en cada actividad: la restricción
//     única de la base de datos es la red de seguridad final.

/** Lo que devuelven las acciones de inscripción (las consume useActionState). */
export type EstadoInscripcion = {
  ok: boolean;
  /** Mensaje para el socio: confirmación o motivo del rechazo. */
  mensaje?: string;
};

const ESTADO_INSCRIPCION: EstadoInscripcion = { ok: false };

/**
 * Rechazo "normal" lanzado DENTRO de la transacción (actividad borrada,
 * ya pasó, ya estabas apuntado...). No es un fallo del sistema: hay que
 * devolvérselo al socio con calma, sin ensuciar la consola.
 */
class InscripcionRechazada extends Error {
  constructor(public mensaje: string) {
    super(mensaje);
  }
}

/** Lanzado cuando la actividad ya no tiene ningún hueco libre. */
class SinPlazas extends Error {
  constructor() {
    super("No quedan plazas");
  }
}

/** Último instante del día de una actividad (las 23:59:59.999). */
function finDeDia(fecha: Date): Date {
  const fin = new Date(fecha);
  fin.setHours(23, 59, 59, 999);
  return fin;
}

/** Mensaje por defecto cuando el fallo no es de negocio. */
function errorGenericoInscripcion(): EstadoInscripcion {
  return {
    ...ESTADO_INSCRIPCION,
    mensaje: "No hemos podido completar la operación. Inténtalo de nuevo en unos minutos.",
  };
}

/**
 * Se ejecuta al enviar el formulario de NUEVA actividad abierta.
 *
 * Igual que `guardarActividad`: todo se valida en el servidor y los
 * errores vuelven como estado serializable. La diferencia es el CONTENIDO
 * (descripción y tope de plazas en vez de lista de participantes).
 */
export async function crearActividadAbierta(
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

  if (!user.isSocio) {
    return {
      ...ESTADO_INICIAL,
      mensaje: "Solo los socios pueden crear actividades.",
    };
  }

  // ---- 2. Validar los campos del formulario ------------------------
  const { valores, errores } = validarFormularioActividadAbierta(formData);
  if (Object.keys(errores).length > 0) {
    return { ok: false, errores, valores };
  }

  // Vacío = sin límite de plazas (lo deja null en la base de datos).
  const topePlazas = valores.topePlazas ? Number(valores.topePlazas) : null;

  // ---- 3. ¿Es un doble envío? --------------------------------------
  // Mismo criterio que en guardarActividad: mismo título, tipo, día y
  // responsable = la misma actividad, no la guardamos dos veces.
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
        "Parece que ya creaste esta misma actividad. No se ha guardado dos veces.",
    };
  }

  // ---- 4. Guardar ---------------------------------------------------
  // Sin participantes: eso es lo que la hace "abierta". La gente se
  // apunta después, desde el listado.
  try {
    await prisma.actividad.create({
      data: {
        nombre: valores.nombre,
        descripcion: valores.descripcion,
        tipo: valores.tipo as never,
        // La fecha es la de la actividad, escrita a mano. Igual que en
        // el registro histórico: nada de `new Date()` del sistema.
        fecha: new Date(valores.fecha),
        topePlazas,

        // Responsable: de la sesión. Imposible de cambiar desde el form.
        responsableId: user.discordId,
        responsableNombre: user.name ?? null,
      },
    });
  } catch (err) {
    console.error("Error al crear la actividad abierta:", err);
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        "No hemos podido crear la actividad. Inténtalo de nuevo en unos minutos.",
    };
  }

  // Refresca el listado (y el histórico de la junta, que comparte tabla).
  revalidatePath("/socios/actividades/abiertas");
  revalidatePath("/socios/actividades");

  return {
    ok: true,
    valores,
    mensaje: "¡Actividad creada! Ya puede apuntarse el resto de socios.",
  };
}

/**
 * Apunta al socio de la sesión a una actividad.
 *
 * El id viaja en un campo oculto del formulario (`name="id"`): aunque
 * alguien lo cambie a mano, aquí solo se usa para buscar la actividad;
 * QUIÉN se apunta sale SIEMPRE de la sesión.
 *
 * Se ejecuta dentro de una transacción SERIALIZABLE para que dos
 * apuntes simultáneos por la última plaza no se salten el tope.
 */
export async function apuntarseActividad(
  _prevState: EstadoInscripcion,
  formData: FormData
): Promise<EstadoInscripcion> {
  const actividadId = String(formData.get("id") ?? "").trim();

  // ---- 1. ¿Quién es? ------------------------------------------------
  const session = await auth();
  const user = session?.user;

  if (!user?.discordId) {
    return {
      ...ESTADO_INSCRIPCION,
      mensaje:
        "No hemos podido identificar tu cuenta de Discord. Cierra sesión y vuelve a entrar.",
    };
  }

  if (!user.isSocio) {
    return { ...ESTADO_INSCRIPCION, mensaje: "Solo los socios pueden apuntarse." };
  }

  if (!actividadId) {
    return { ...ESTADO_INSCRIPCION, mensaje: "No hemos podido identificar la actividad." };
  }

  // Capturamos en constantes: el cierre del callback de la transacción
  // no ve el estrechamiento de tipos del `if` de arriba.
  const discordId = user.discordId;
  // Fotografía del nombre en este preciso instante (igual que en el
  // registro histórico): si mañana cambia de apodo, el listado sigue
  // leyéndose.
  const nombre = user.name ?? "Socio";

  try {
    await prisma.$transaction(
      async (tx) => {
        const actividad = await tx.actividad.findUnique({
          where: { id: actividadId },
        });

        if (!actividad) {
          throw new InscripcionRechazada(
            "Esa actividad ya no existe: puede que la hayan borrado."
          );
        }

        // Solo se puede apuntar mientras la actividad no haya pasado.
        // (Se admite hasta el final de su día: la de hoy sigue abierta.)
        if (finDeDia(actividad.fecha) < new Date()) {
          throw new InscripcionRechazada(
            "Esa actividad ya se celebró: no se puede apuntar a ella."
          );
        }

        // ¿Ya estaba apuntado? La restricción única de la base de datos
        // lo impediría igualmente; comprobarlo aquí da mejor mensaje.
        const yaApuntado = await tx.participanteActividad.findUnique({
          where: {
            actividadId_discordId: { actividadId, discordId },
          },
        });
        if (yaApuntado) {
          throw new InscripcionRechazada("Ya estás apuntado a esta actividad.");
        }

        // --- El tope ---------------------------------------------------
        // El conteo va DENTRO de la transacción: con aislamiento
        // SERIALIZABLE, si dos socios llegan a la vez por la última
        // plaza, Postgres deja pasar a uno y aborta al otro (que
        // traducimos a mensaje amable en el catch).
        if (actividad.topePlazas !== null) {
          const apuntados = await tx.participanteActividad.count({
            where: { actividadId },
          });
          if (apuntados >= actividad.topePlazas) {
            throw new SinPlazas();
          }
        }

        await tx.participanteActividad.create({
          data: { actividadId, discordId, nombre },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (err) {
    if (err instanceof InscripcionRechazada) {
      return { ...ESTADO_INSCRIPCION, mensaje: err.mensaje };
    }
    if (err instanceof SinPlazas) {
      return {
        ...ESTADO_INSCRIPCION,
        mensaje: "No quedan plazas para esa actividad: ya está completa.",
      };
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      // P2034 = otro socio se apuntaba a la vez y Postgres ha abortado
      // la transacción más lenta. Nadie ha quedado apuntado dos veces.
      if (err.code === "P2034") {
        return {
          ...ESTADO_INSCRIPCION,
          mensaje:
            "Justo en este momento otro socio se estaba apuntando a esa misma actividad. " +
            "Nadie ha quedado apuntado dos veces: vuelve a intentarlo.",
        };
      }
      // P2002 = ya salías en la lista (red de seguridad final).
      if (err.code === "P2002") {
        return {
          ...ESTADO_INSCRIPCION,
          mensaje: "Ya estás apuntado a esta actividad.",
        };
      }
    }
    console.error("Error al apuntarse a la actividad:", err);
    return errorGenericoInscripcion();
  }

  // Refresca el listado: el botón pasa a "Desapuntarse" y el contador
  // de plazas sube sin recargar a mano.
  revalidatePath("/socios/actividades/abiertas");

  return { ok: true, mensaje: "¡Apuntado! Ya sales en la lista de participantes." };
}

/**
 * Quita al socio de la sesión de una actividad.
 *
 * Igual que `cancelarReserva`: se usa como `action` de un formulario
 * normal (sin useActionState), así que no devuelve estado que mostrar.
 * La feedback es que el botón vuelve a "Apuntarse" y el contador baja
 * (revalidatePath). Si no hay sesión o no estaba apuntado, no se hace
 * NADA: nunca se lanza un error que dejaría una pantalla rota.
 *
 * Solo te puedes quitar A TI MISMO: el id de la actividad viaja en un
 * campo oculto, pero el discordId sale de la sesión, así que cambiarlo
 * a mano no sirve de nada.
 */
export async function desapuntarseActividad(formData: FormData): Promise<void> {
  const actividadId = String(formData.get("id") ?? "").trim();
  if (!actividadId) return;

  const session = await auth();
  const user = session?.user;

  if (!user?.discordId || !user.isSocio) {
    console.warn("Desapunte rechazado: sin sesión de socio.");
    return;
  }

  try {
    // deleteMany (y no delete): si ya no estabas apuntado simplemente
    // borra 0 filas, en vez de lanzar P2025 por no encontrar la fila.
    await prisma.participanteActividad.deleteMany({
      where: { actividadId, discordId: user.discordId },
    });
  } catch (err) {
    console.error("Error al desapuntarse de la actividad:", err);
    return;
  }

  revalidatePath("/socios/actividades/abiertas");
}
