import { DefaultSession } from "next-auth";

// Extiende los tipos de Auth.js para que TypeScript conozca
// los campos que nosotros añadimos a la sesión.
declare module "next-auth" {
  interface Session {
    user: {
      isSocio?: boolean;
      // Miembro de la "Junta Directiva": puede reactivar votaciones
      // y marcar solicitudes como tramitadas.
      esJunta?: boolean;
      // ID real de Discord (los dígitos). Lo necesita el formulario
      // de alta para guardar la solicitud contra la cuenta correcta.
      discordId?: string;
    } & DefaultSession["user"];
  }

  interface User {
    isSocio?: boolean;
    esJunta?: boolean;
    discordId?: string;
  }
}

// El tipo JWT real se declara en @auth/core/jwt (next-auth/jwt solo lo
// reexporta), así que hay que ampliar ESE módulo para que funcione.
declare module "@auth/core/jwt" {
  interface JWT {
    isSocio?: boolean;
    esJunta?: boolean;
    discordId?: string;
  }
}
