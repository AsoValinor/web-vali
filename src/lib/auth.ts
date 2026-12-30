import { connection } from "next/server";
import NextAuth, { type Session } from "next-auth";
import Discord from "next-auth/providers/discord";
import { getMiembroDiscord } from "@/lib/discord";
import { SESION_DE_PRUEBA, VISTA_PREVIA } from "@/lib/vista-previa";

/**
 * Configuración de Auth.js (v5) con el provider de Discord.
 *
 * - La sesión es "jwt": el estado vive en una cookie firmada,
 *   no necesitamos base de datos para que el login funcione.
 * - Al iniciar sesión leemos los roles del usuario con el bot
 *   y guardamos si es Socio dentro del token.
 * - El callback `signIn` marca al usuario como Socio y devuelve `true`.
 *   La redirección según el rol la hace cada página destino.
 */
const {
  handlers,
  auth: authDiscord,
  signIn,
  signOut,
} = NextAuth({
  providers: [
    Discord({
      clientId: process.env.DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
      // Discord envía un parámetro "iss" en la respuesta OAuth que Auth.js
      // valida. Sin esta línea, next-auth 5.0.0-beta.25 rechaza el token con
      // el error "unexpected iss issuer value". Ver:
      // https://github.com/nextauthjs/next-auth/issues/12687
      issuer: "https://discord.com",
    }),
  ],

  session: { strategy: "jwt" },

  pages: {
    // Si quieres una página de login propia en vez de la de Discord/Auth.js:
    // signIn: "/login",
  },

  callbacks: {
    /**
     * Se ejecuta cuando el usuario acepta en Discord.
     *
     * Guardamos si es Socio en `user` (luego `jwt` lo copia al token).
     * Devolvemos `true` para permitir el login.
     *
     * NOTA IMPORTANTE: aquí NO se puede devolver una string con la URL
     * de destino. En Auth.js v5, si `signIn` devuelve una string, hace
     * `return { redirect }` ANTES de ejecutar `handleLoginOrRegister`,
     * es decir, se salta la creación de la cookie de sesión y el usuario
     * llegaría a la página SIN estar logueado. Por eso la redirección
     * según el rol la hace la propia página destino con `redirect()`.
     * Devolver `false` bloquearía el login.
     */
    async signIn({ user, account, profile }) {
      // El ID real de Discord NO está en `user.id` (sin adapter, Auth.js pone
      // ahí un UUID interno generado con crypto.randomUUID()). El ID de
      // Discord está en `account.providerAccountId` o en `profile.id`.
      const discordId = account?.providerAccountId ?? profile?.id;

      // Sin configuración mínima, no comprobamos nada y dejamos pasar.
      if (!discordId || !process.env.GUILD_ID || !process.env.SOCIO_ROLE_ID) {
        return true;
      }

      // Una sola llamada a Discord que devuelve si es Socio y si es Junta.
      const miembro = await getMiembroDiscord(discordId);
      user.isSocio = miembro.esSocio;
      user.esJunta = miembro.esJunta;
      return true;
    },

    // Guardamos el ID de Discord real y los flags dentro del token
    // (que es lo que viaja en la cookie).
    async jwt({ token, user, account }) {
      if (user) {
        token.isSocio = user.isSocio;
        token.esJunta = user.esJunta;
        // En el primer login, account lleva el ID de Discord real.
        if (account?.providerAccountId) {
          token.discordId = account.providerAccountId;
        }
      }
      return token;
    },

    // Copiamos los flags del token a la sesión que lees en tus páginas.
    async session({ session, token }) {
      if (session.user) {
        session.user.isSocio = token.isSocio;
        session.user.esJunta = token.esJunta;
        session.user.discordId = token.discordId;
      }
      return session;
    },
  },
});

export { handlers, signIn, signOut };

/** La sesión de quien visita la página, o null si no ha entrado. */
export async function auth(): Promise<Session | null> {
  if (VISTA_PREVIA) {
    // Leer la cookie es lo que hace que cada página se genere en cada visita.
    // Aquí no se lee, y sin esto Next las dejaría fijas al compilar.
    await connection();
    return SESION_DE_PRUEBA;
  }
  return authDiscord();
}
