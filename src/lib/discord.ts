import { VISTA_PREVIA } from "@/lib/vista-previa";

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

// ---------------------------------------------------------------------------
// Listado de socios (para el formulario de actividades)
// ---------------------------------------------------------------------------

/**
 * Un socio, con los nombres que le da Discord.
 *
 * Discord tiene TRES nombres por persona y este proyecto usa los tres:
 *   1. `nick`      → el apodo que se pone en ESTE servidor (el más
 *                    identificativo: "María López" en vez de "user1234").
 *   2. `global_name` → el nombre global de la cuenta (se cambia en
 *                    Ajustes de usuario, vale para todos los servidores).
 *   3. `username`  → el @usuario: único e inmutable.
 */
export type SocioDiscord = {
  /** El ID real: lo único inmutable. Es con lo que se guarda en la BD. */
  discordId: string;
  /** Nombre de usuario (@): no se puede cambiar nunca. */
  username: string;
  /**
   * Lo que se pinta en pantalla. Prioridad:
   * apodo del servidor → nombre global → @usuario.
   */
  displayName: string;
};

/**
 * Devuelve TODOS los miembros con rol de Socio, ordenados alfabéticamente.
 *
 * Diferencia con `getMemberRoles`: esa lee UN miembro concreto
 * (/members/{id}); esta lista el servidor entero (/members?limit=1000).
 *
 * Se cachea 5 minutos (`revalidate: 300`): un socio que acaba de ganar el
 * rol tardará hasta ese tiempo en aparecer. A cambio no machacamos a la API
 * de Discord, que tiene límite de peticiones (rate-limit).
 *
 * SOLO se llama desde el servidor: el token del bot nunca sale de él.
 */
export async function getSocios(): Promise<SocioDiscord[]> {
  // La vista previa es pública: no enseña quién es socio.
  if (VISTA_PREVIA) return [];

  const guildId = process.env.GUILD_ID;
  const socioRoleId = process.env.SOCIO_ROLE_ID;

  // Sin configuración mínima, devolvemos lista vacía en vez de fallar:
  // la página seguirá funcionando, solo que sin participantes que elegir.
  if (!guildId || !socioRoleId || !process.env.DISCORD_BOT_TOKEN) {
    return [];
  }

  try {
    const res = await fetch(
      `https://discord.com/api/guilds/${guildId}/members?limit=1000`,
      {
        headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      console.warn(`Discord API ${res.status} al listar miembros`);
      return [];
    }

    const miembros: {
      roles?: string[];
      // `nick` es el apodo DENTRO de este servidor (editar perfil del
      // servidor). `global_name` es el nombre global de la cuenta.
      nick?: string | null;
      user: { id: string; username: string; global_name?: string | null };
    }[] = await res.json();

    return miembros
      // Solo los que tengan el rol de Socio.
      .filter((m) => m.roles?.includes(socioRoleId))
      .map((m) => ({
        discordId: m.user.id,
        username: m.user.username,
        // Prioridad: apodo del servidor (lo que se ve en el servidor,
        // que es donde se usa esta lista) → nombre global → @usuario,
        // para no mostrar nunca un hueco.
        displayName:
          m.nick?.trim() || m.user.global_name?.trim() || m.user.username,
      }))
      // Se ordena por lo que SE MUESTRA (el nombre visible), no por el
      // @usuario: si no, la lista saldría en un orden que no coincide
      // con lo que lee quien la abre.
      .sort((a, b) => a.displayName.localeCompare(b.displayName, "es"));
  } catch (err) {
    console.error("Error listando socios de Discord:", err);
    return [];
  }
}
