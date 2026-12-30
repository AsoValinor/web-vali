import type { Session } from "next-auth";

/**
 * Vista previa del rediseño: se entra sin pasar por Discord.
 *
 * Solo se activa en el despliegue de Vercel de esta rama. Las dos variables
 * las pone Vercel, no nosotros: en producción, en local y en las demás ramas
 * esto vale `false` aunque el archivo llegue a `main`.
 *
 * La dirección de la vista previa es pública, así que quien entra NO puede
 * ver datos reales: con esto activo, ni la base de datos (`db.ts`) ni la
 * lista de socios (`discord.ts`) devuelven nada, y no se puede guardar.
 */
export const VISTA_PREVIA =
  process.env.VERCEL_ENV === "preview" &&
  process.env.VERCEL_GIT_COMMIT_REF === "design/restyle";

/** De la junta, para que se vean todas las páginas. El ID no es de nadie. */
export const SESION_DE_PRUEBA: Session = {
  user: {
    name: "Socio de prueba",
    isSocio: true,
    esJunta: true,
    discordId: "100000000000000001",
  },
  expires: "2100-01-01T00:00:00.000Z",
};
