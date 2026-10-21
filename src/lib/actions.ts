"use server";

// Las "server actions" son funciones del servidor que un <form> puede
// ejecutar. Auth.js v5 las necesita marcadas con "use server" para poder
// usarse como `action` de un formulario.
import { auth, signIn, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { validarFormularioSocio } from "@/lib/validaciones";

export async function signInWithDiscord() {
  // Tras el login aterrizamos SIEMPRE en /socios. Esa página comprueba el
  // rol y, si el usuario no es socio, lo manda a /no-socio con redirect().
  // No podemos decidir el destino aquí porque el rol aún no se ha leído.
  await signIn("discord", { redirectTo: "/socios" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

// ---------------------------------------------------------------------------
// Formulario de alta de socios
// ---------------------------------------------------------------------------

/** Lo que la acción devuelve al formulario (lo consume useActionState). */
export type EstadoFormulario = {
  ok: boolean;
  /** Mensaje general: confirmación o error de la acción entera. */
  mensaje?: string;
  /** Errores campo a campo. Clave = nombre del input. */
  errores?: Record<string, string>;
  /** Lo que el usuario había escrito, para no perderlo si hay error. */
  valores?: Record<string, string>;
};

const ESTADO_INICIAL: EstadoFormulario = { ok: false };

/**
 * Se ejecuta al enviar el formulario de alta.
 *
 * `prevState` es el estado anterior (lo maneja useActionState) y
 * `formData` son los campos del formulario. Devolvemos siempre un objeto
 * serializable: los server actions no pueden devolver errores sueltos
 * sin capturar, así que validamos todo y lo devolvemos como estado.
 */
export async function enviarSolicitudSocio(
  _prevState: EstadoFormulario,
  formData: FormData
): Promise<EstadoFormulario> {
  // ---- 1. ¿Quién es? (el ID de Discord NO se pide en el formulario) ----
  const session = await auth();
  const user = session?.user;

  if (!user?.discordId) {
    return {
      ...ESTADO_INICIAL,
      mensaje:
        "No hemos podido identificar tu cuenta de Discord. Cierra sesión y vuelve a entrar.",
    };
  }

  // ---- 2. Validar todo en el servidor -------------------------------
  const { valores, errores } = validarFormularioSocio(formData);

  if (Object.keys(errores).length > 0) {
    // Devolvemos los errores Y lo que ya había escrito, para que el
    // formulario lo rellene de nuevo y el usuario solo corrija lo suyo.
    return { ok: false, errores, valores };
  }

  // ---- 3. ¿Ya había solicitado el alta antes? -----------------------
  const yaExiste = await prisma.solicitudSocio.findFirst({
    where: {
      discordId: user.discordId,
      estado: { in: ["PENDIENTE", "ACEPTADA"] },
    },
  });

  if (yaExiste) {
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        yaExiste.estado === "ACEPTADA"
          ? "¡Buenas! Ya constas como socio aceptado. No hace falta volver a enviarlo."
          : "Ya nos enviaste una solicitud anteriormente. La junta la está revisando; te avisaremos cuando haya novedades.",
    };
  }

  // ---- 4. Guardar en la base de datos -------------------------------
  try {
    // La votación se cierra 7 días después de enviar el formulario.
    // Se guarda el cálculo en la BD para que el límite sea estable.
    const SIETE_DIAS = 7 * 24 * 60 * 60 * 1000;

    await prisma.solicitudSocio.create({
      data: {
        discordId: user.discordId,
        discordNombre: user.name ?? null,
        email: valores.email,
        nombre: valores.nombre,
        apellidos: valores.apellidos,
        dniNie: valores.dniNie.toUpperCase(),
        fechaNacimiento: new Date(valores.fechaNacimiento),
        // El valor del desplegable ya coincide con el enum de Prisma.
        tipoSocio: valores.tipoSocio as
          | "ORDINARIO"
          | "ORDINARIO_EXENCION_LIMPIEZA"
          | "ALIADO",
        telefono: valores.telefono,
        comoNosConociste: valores.comoNosConociste,
        porqueQuieres: valores.porqueQuieres,
        // Si está vacío, guardamos null (la columna admite nulos).
        presentacion: valores.presentacion || null,
        // Cierre de la votación: hoy + 7 días.
        fechaLimite: new Date(Date.now() + SIETE_DIAS),
      },
    });
  } catch (err) {
    console.error("Error al guardar la solicitud:", err);
    return {
      ...ESTADO_INICIAL,
      valores,
      mensaje:
        "No hemos podido guardar tu solicitud. Inténtalo de nuevo en unos minutos.",
    };
  }

  return {
    ok: true,
    valores,
    mensaje:
      "¡Solicitud enviada! La junta la revisará y se pondrá en contacto contigo por Discord.",
  };
}
