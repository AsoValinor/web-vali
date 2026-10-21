# Guía: crear la aplicación de Discord

Esta guía crea las credenciales que usa la web. Son **dos piezas** en el mismo portal:

- La **aplicación** → permite "Entrar con Discord" (OAuth2).
- El **bot** → permite leer los roles del usuario en tu servidor.

> ⚠️ Todo lo que copies aquí (secret, token) es **una contraseña**. No la compartas
> ni la subas a GitHub. Va en `.env.local`, que ya está en `.gitignore`.

---

## Fase 1 — Crear la aplicación

1. Entra a <https://discord.com/developers/applications> (con tu cuenta de Discord).
2. Arriba a la derecha → **New Application**.
3. Dale un nombre (p. ej. `MiComunidad`) → acepta los términos → **Create**.

Ya tienes la aplicación. Ahora rellenamos los datos.

---

## Fase 2 — Copiar el Client ID y el Client Secret

1. En el menú de la izquierda → **OAuth2**.
2. En la sección *Client Information* verás:
   - **Client ID** → cópialo. Es tu `DISCORD_CLIENT_ID`.
   - **Client Secret** → pulsa **Reset Secret** (o *Reveal*) y cópialo.
     Es tu `DISCORD_CLIENT_SECRET`.
   > Si lo reseteas, deja de funcionar el anterior. Guarda el nuevo bien.

---

## Fase 3 — Añadir las Redirect URLs

Todavía en **OAuth2** → baja a **Redirects**. Añade estas dos URL y pulsa **Save Changes**:

```
http://localhost:3000/api/auth/callback/discord
https://TU-APP.vercel.app/api/auth/callback/discord
```

- La primera es para desarrollo **local**.
- La segunda es para cuando la subas a **Vercel** (cambia `TU-APP` por el nombre real).
- Deben escribirse **exactamente igual**, con el `/api/auth/callback/discord` al final.

---

## Fase 4 — Crear el bot

1. Menú izquierdo → **Bot**.
2. En *Build-A-Bot* → **Reset Token** → cópialo. Es tu `DISCORD_BOT_TOKEN`.
   > Guárdalo bien: es el que leerá los roles. Si lo reseteas, el anterior muere.
3. Baja a **Privileged Gateway Intents** → activa **SERVER MEMBERS INTENT**.
4. **Save Changes**.

---

## Fase 5 — Invitar el bot a tu servidor

El bot tiene que estar **dentro** de tu servidor para poder leer sus miembros.

1. Menú izquierdo → **OAuth2** → pestaña **URL Generator**.
2. En *Scopes* marca **bot**.
3. En *Bot Permissions* no hace falta nada especial (solo lee). Déjalo como está.
4. Copia la **Generated URL** de abajo → pégala en el navegador.
5. Elige tu servidor → **Authorize**.

> Necesitas permiso de *Gestionar servidor* en ese servidor para añadir el bot.

---

## Fase 6 — Copiar el ID del servidor (GUILD_ID)

1. En Discord: **Ajustes de usuario → Avanzado → activa el Modo desarrollador**.
2. Clic derecho en el **nombre de tu servidor** → **Copiar ID del servidor**.
3. Ese es tu `GUILD_ID`.

---

## Fase 7 — Copiar el ID del rol Socio (SOCIO_ROLE_ID)

1. Clic derecho en el servidor → **Ajustes del servidor → Roles**.
2. Clic derecho en el rol **Socio** → **Copiar ID del rol**.
3. Ese es tu `SOCIO_ROLE_ID`.

---

## Fase 8 — Rellenar `.env.local`

Abre `.env.local` en la raíz del proyecto y pega los valores:

```env
DISCORD_CLIENT_ID=123456789012345678
DISCORD_CLIENT_SECRET=abcDEF...
DISCORD_BOT_TOKEN=abcDEF...
GUILD_ID=123456789012345678
SOCIO_ROLE_ID=123456789012345678
AUTH_SECRET=generaUnoCon_openssl_rand_base64_32
```

Genera el `AUTH_SECRET` con:
```bash
openssl rand -base64 32
```

Guarda el archivo y **reinicia el servidor local** (`Ctrl + C` y otra vez `npm run dev`).

---

## Problemas comunes

| Sintoma | Causa y solución |
|---|---|
| `redirect_uri_mismatch` | La Redirect URL no coincide exactamente. Revisa Fase 3. |
| `invalid_client` | El Client ID o Secret es incorrecto o fue reseteado. |
| El botón de login no aparece o da error | Falta alguna variable en `.env.local`. |
| Nadie entra en /socios | El bot no está en el servidor (Fase 5) o `SOCIO_ROLE_ID` es el ID equivocado. |
| Cambié el rol Socio y la web no lo nota | Se re-lee al volver a iniciar sesión. |
