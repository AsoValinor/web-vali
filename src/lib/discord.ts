/**
 * Llamadas a la API de Discord (SOLO en el servidor).
 * Nunca llames a estas funciones desde un componente "use client":
 * el token del bot no debe salir del servidor.
 */

/** Datos que nos interesan de un miembro del servidor. */
export type MiembroDiscord = {
  esSocio: boolean;
  esJunta: boolean;
};

/**
 * Devuelve los IDs de los roles que tiene el usuario dentro del servidor.
 * Si falta configuración o Discord falla, devuelve un array vacío
 * para no romper el login.
 */
export async function getMemberRoles(
  guildId: string,
  userId: string
): Promise<string[]> {
  // Si no tenemos IDs configurados, no hacemos nada.
  if (!guildId || !userId || !process.env.DISCORD_BOT_TOKEN) {
    return [];
  }

  try {
    const res = await fetch(
      `https://discord.com/api/guilds/${guildId}/members/${userId}`,
      {
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
        },
        // Cachea el resultado 5 minutos para no golpear el rate-limit de Discord.
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      console.warn(`Discord API ${res.status} al leer roles de ${userId}`);
      return [];
    }

    const data = await res.json();
    return data.roles ?? [];
  } catch (err) {
    console.error("Error leyendo roles de Discord:", err);
    return [];
  }
}

/**
 * Lee los roles del usuario UNA sola vez y devuelve si es Socio y si es
 * Junta Directiva. Hacer una sola petición en vez de dos es más rápido
 * y nos ahorra rate-limit de Discord.
 */
export async function getMiembroDiscord(discordId: string): Promise<MiembroDiscord> {
  const guildId = process.env.GUILD_ID;
  const socioRoleId = process.env.SOCIO_ROLE_ID;
  const juntaRoleId = process.env.JUNTA_ROLE_ID;

  // Sin configuración mínima, no comprobamos nada.
  if (!guildId || !discordId) {
    return { esSocio: false, esJunta: false };
  }

  const roles = await getMemberRoles(guildId, discordId);

  return {
    // Si no hay rol de Socio configurado, nadie es socio (fail-safe).
    esSocio: !!socioRoleId && roles.includes(socioRoleId),
    // Lo mismo para Junta: si no está configurado, nadie es junta.
    esJunta: !!juntaRoleId && roles.includes(juntaRoleId),
  };
}

/**
 * Comprueba si el usuario tiene el rol "Socio" en el servidor.
 * (Atajo para cuando solo hace falta el flag de socio.)
 */
export async function isSocioMember(discordId: string): Promise<boolean> {
  const { esSocio } = await getMiembroDiscord(discordId);
  return esSocio;
}
