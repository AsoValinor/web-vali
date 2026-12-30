# Asociación Valinor Elkartea — plataforma web

Web interna de la asociación: acceso con **Discord**, zona de socios con
actividades, invitados, reservas de salas y admisiones.

Este documento está pensado para que alguien que llegue nuevo al proyecto
entienda **cómo funciona la plataforma** y sea capaz de **crear una pestaña
nueva** con su formulario o su tabla de datos.

---

## 1. Qué hace la plataforma

| Sección | Ruta | Quién puede entrar | Qué se hace ahí |
| --- | --- | --- | --- |
| Portada | `/` | cualquiera | Informa del estado de tu cuenta y da el botón de login con Discord. |
| No socio | `/no-socio` | cualquiera | Explica por qué no eres socio y permite **solicitar el alta** (formulario). |
| Zona de socios | `/socios` | socios | Menú con las secciones. |
| Registro de actividad | `/socios/actividades/nueva` | socios | Crea una actividad apuntando **socios** (lista) e **invitados** (DNI a mano). |
| Listado de actividades | `/socios/actividades` | **solo junta** | Histórico con filtros por tipo y rango de fechas. |
| Invitados | `/socios/invitados` | socios | Da de alta a personas **no socias** (DNI/NIE, nombre, nacimiento, género, CP). |
| Censo de invitados | `/socios/invitados/listado` | **solo junta** | Tabla con DNI y nombre de todos los invitados. |
| Reservas | `/socios/reservas` | socios | Listado por día y reserva de local/salas/mesas. |
| Nueva reserva | `/socios/reservas/nueva` | socios | Reserva un hueco (rechaza solapes). |
| Editar reserva | `/socios/reservas/editar/[id]` | el creador | Modifica una reserva propia. |
| Admisiones | `/socios/admisiones` | socios (acciones de junta) | Votar en contra de solicitudes, tramitarlas o reactivarlas. |

**Roles**: en Discord hay dos roles que interesan, `SOCIO_ROLE_ID` y
`JUNTA_ROLE_ID`. Se leen al hacer login y quedan guardados en la sesión
como `user.isSocio` y `user.esJunta`.

---

## 2. Stack tecnológico

- **Next.js 15 (App Router)** — páginas en `src/app/**`, React 19.
- **Server Actions** — no hay API REST: los formularios llaman a funciones
  `"use server"` de `src/lib/actions-*.ts`.
- **Auth.js v5 (next-auth)** con provider **Discord**. Sesión en cookie JWT
  (`strategy: "jwt"`), sin tabla de usuarios: los roles se leen del API de
  Discord con el bot.
- **Prisma + PostgreSQL** — esquema en `prisma/schema.prisma`, migraciones
  en `prisma/migrations/`, cliente en `src/lib/db.ts`.
- **CSS Modules** — un `*.module.css` por sección/componente; sin
  frameworks externos. La paleta (marca, estado e interfaz, en
  claro y oscuro) son variables en `src/app/globals.css`: usa siempre
  `var(--...)`, nunca un color suelto. Ahí está también la
  escala tipográfica (`--text-*`, `--weight-*`) y la de espacios
  (`--space-*`). Fuente: Inter.
  Los botones y enlaces con forma de botón llevan `claseBoton("principal")`
  (`src/components/boton.ts`; variantes en `/ui`). Los demás enlaces,
  `claseEnlace` (`src/components/enlace.ts`). Nada de píldoras
  para tipos, nombres o cantidades: solo para un estado excepcional.
  Los campos usan `src/components/campo.module.css`; se marcan los
  opcionales, no los obligatorios.
- **Docker** — PostgreSQL local con `docker-compose.yml`.
- **Vercel** — despliegue de producción.

---

## 3. Puesta en marcha

```bash
# 1. Dependencias
npm install

# 2. Base de datos (PostgreSQL en Docker)
docker compose up -d

# 3. Variables de entorno
#    El archivo ".env" lo leen TANTO Next.js COMO el CLI de Prisma:
#    con copiarlo basta. Si prefieres separar secretos, usa .env.local
#    (solo Next.js) y deja en .env al menos DATABASE_URL para Prisma.
cp .env.example .env
$EDITOR .env        # rellena claves de Discord, AUTH_SECRET y DATABASE_URL

# 4. Migraciones + cliente de Prisma
npx prisma migrate dev
npx prisma generate

# 5. Arrancar
npm run dev                   # http://localhost:3000
```

Variables necesarias (`.env` / `.env.local`):

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL (en `.env`; lo leen Next.js y Prisma). |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | Aplicación de Discord (OAuth). |
| `DISCORD_BOT_TOKEN` | Token del bot: lee los roles de cada miembro. |
| `GUILD_ID` | ID del servidor de Discord. |
| `SOCIO_ROLE_ID` / `JUNTA_ROLE_ID` | IDs de los roles que abren la zona de socios / los permisos de junta. |
| `AUTH_SECRET` | Firma de la cookie de sesión (`openssl rand -base64 32`). |

Comandos útiles:

```bash
npm run dev                    # desarrollo
npm run build && npm start     # producción
npx tsc --noEmit               # comprobar tipos sin compilar
npx prisma migrate dev         # aplicar una migración nueva (SOLO local)
npx prisma migrate deploy      # aplicar pendientes sin tocar datos (producción)
npx prisma migrate status      # ver qué falta
npx prisma studio              # explorar la BD en el navegador
npx prisma validate            # validar el esquema
```

---

## 4. Estructura del proyecto

```
prisma/
  schema.prisma            ← modelos, enums y relaciones (la fuente de verdad)
  migrations/              ← SQL versionado; una carpeta por cambio

src/
  app/                     ← PÁGINAS (App Router). Una carpeta = una ruta.
    layout.tsx             ← marco común (título, <html lang="es">, globals.css)
    page.tsx               ← portada pública  → /
    no-socio/page.tsx      ← /no-socio
    api/auth/[...nextauth]/route.ts ← rutas de login de Auth.js
    socios/
      page.tsx             ← menú de la zona de socios
      actividades/
        page.tsx           ← listado (junta)         /socios/actividades
        nueva/page.tsx     ← registro                /socios/actividades/nueva
        actividades.module.css
      invitados/
        page.tsx           ← alta de invitados       /socios/invitados
        listado/page.tsx   ← censo (junta)           /socios/invitados/listado
      reservas/
        page.tsx           ← listado por día
        nueva/page.tsx     ← nueva reserva
        editar/[id]/page.tsx ← editar una concreta
      admisiones/page.tsx  ← panel de votación

  components/              ← piezas comunes; solo llevan "use client" las que lo necesitan
    Hecho.tsx              ← confirmación cuando un formulario se ha guardado
    HistorialActividades.tsx ← el histórico de la junta, por meses
    CampoDni.tsx           ← el DNI/NIE por huecos, con aviso al completarlo
    FormularioSocio.tsx / FormularioActividad.tsx / FormularioInvitado.tsx
    FormularioReserva.tsx / TarjetaAdmision.tsx / BotonCancelarReserva.tsx
    EnlaceTransicion.tsx / Llegada.tsx ← cambio de página animado: el enlace y la página
                             a la que se llega (useTransicion.ts)
    ArrastrarCarne.tsx     ← el carné se arrastra entre la portada y /socios
    Cabecera.tsx           ← volver + usuario + menú flotante (Volver, Usuario, Menu)
    SelectorDia.tsx / CambioVista.tsx       ← día y vista de las reservas
    AgendaReservas.tsx / CalendarioReservas.tsx ← las dos vistas del día
    Carne.tsx              ← el carné de la portada
    FondoCarne.tsx / HoloCarne.tsx ← su dibujo y su brillo (sensor del móvil)
    CarneAnimado.tsx       ← su caja: el dibujo no se reinicia al cambiar de página
    MasInfo.tsx / Plazas.tsx / Icono.tsx / Flecha.tsx / Escudo.tsx
    boton.ts / enlace.ts   ← clases de botones y enlaces
    *.module.css           ← estilos de cada componente

  lib/                     ← lógica compartida
    auth.ts                ← configuración de Auth.js (login con Discord)
    db.ts                  ← instancia única de Prisma
    discord.ts             ← llamadas al API de Discord (SOLO servidor)
    validaciones.ts        ← validaciones PURAS (sin BD, sin sesión)
    actions.ts             ← server actions de la portada y el alta de socios
    actions-actividades.ts ← server action: guardar actividad
    actions-invitados.ts   ← server action: guardar invitado
    actions-reservas.ts    ← server actions: crear/modificar/cancelar reserva
    actions-admision.ts    ← server actions: votar / tramitar / reactivar
    admision.ts            ← constantes y tipos de la admisión (sin "use server")
    reservas.ts            ← lógica de espacios y horarios (pura)
    inclinacion.ts         ← de los ángulos del móvil a la posición de la luz (pura)
    vista-previa.ts        ← entrar sin Discord y sin datos, solo en la vista previa del rediseño

  types/next-auth.d.ts     ← extiende la sesión con isSocio/esJunta/discordId
```

**Regla de oro**: si un archivo empieza por `"use server"` solo puede
exportar `async` (server actions). Las constantes, tipos y funciones puras
viven en módulos normales (`validaciones.ts`, `admision.ts`, `reservas.ts`).

---

## 5. Autenticación y permisos

El flujo de login está en `src/lib/auth.ts`:

1. El usuario pulsa **"Entrar con Discord"** → `signInWithDiscord()`
   (`src/lib/actions.ts`) → `signIn("discord", { redirectTo: "/socios" })`.
2. En el callback `signIn`, Auth.js llama a `getMiembroDiscord(discordId)`
   (`src/lib/discord.ts`) y guarda `isSocio` y `esJunta` en `user`.
3. Los callbacks `jwt` y `session` copian esos flags (y `discordId`) a la
   cookie y luego a `session.user`.
4. Cada página decide a dónde va:
   - Sin sesión → `redirect("/")`.
   - Sesión sin rol Socio → `redirect("/no-socio")`.
   - `esJunta` para secciones exclusivas (el listado de actividades, el censo
     de invitados).

> **Ojo:** ocultar un enlace **no es seguridad**: es cortesía visual. La comprobación
> de verdad es SIEMPRE el `redirect`/`if` dentro de la página o de la server
> action, porque cualquiera puede escribir la URL a mano o invocar la action.

El tipo de sesión está declarado en `src/types/next-auth.d.ts`; si añades un
flag nuevo (p. ej. `esTesorero`), decláralo ahí **y** en los callbacks.

---

## 6. Base de datos

Esquema completo y documentado campo a campo en **`prisma/schema.prisma`**.
Resumen:

| Modelo | Una fila es… | Campos clave |
| --- | --- | --- |
| `SolicitudSocio` | una solicitud de alta enviada desde `/no-socio` | `discordId`, `email`, `nombre`, `apellidos`, `dniNie`, `fechaNacimiento`, `tipoSocio`, `telefono`, 3 preguntas, `estado`, `fechaLimite` |
| `VotoContra` | un voto anónimo en contra de una solicitud | `solicitudId`, `discordIdVotante` (solo para no repetir), `motivo` |
| `Actividad` | una actividad registrada | `nombre`, `tipo`, `fecha` (escrita a mano), `responsableId/Nombre`, relaciones `participantes` e `invitados` |
| `ParticipanteActividad` | un **socio** apuntado a una actividad | `actividadId`, `discordId`, `nombre` (foto del momento) · único por `(actividadId, discordId)` |
| `Invitado` | una persona **no socia** dada de alta | `dniNie` (**único**, en mayúsculas), `nombreCompleto`, `fechaNacimiento`, `genero`, `codigoPostal`, `registradoPorId/Nombre` |
| `ParticipanteInvitado` | un invitado apuntado a una actividad | `actividadId`, `invitadoId`, `nombre`, `dniNie` · único por `(actividadId, invitadoId)` |
| `ReservaSala` | una reserva de un espacio | `nombre`, `dia`, `inicio`/`fin` (minutos desde medianoche), `sala`, `participantes`, `responsableId/Nombre` |

Enums: `TipoSocio`, `EstadoSolicitud` (PENDIENTE/ACEPTADA/RECHAZADA),
`TipoActividad` (los 7 tipos del formulario), `GeneroInvitado`,
`SalaReserva` (jerarquía de espacios).

### Convenciones de datos

- **Identificador estable**: los socios se identifican por `discordId` (no
  cambia nunca); los invitados por `dniNie` (clave única, guardada en
  MAYÚSCULAS aunque se escriba en minúscula).
- **Fotografía de los datos**: al apuntar a alguien a una actividad se guarda
  también su `nombre` (y `dniNie` en los invitados). Si mañana cambia de
  apodo, el histórico sigue leyéndose.
- **Responsable de la sesión**: `responsableId` / `registradoPorId` se leen de
  la sesión en la server action, **nunca** del formulario.
- **No exponer lo que no hace falta**: en las listas se usa `select` para
  pedir solo los campos visibles (ver `camposVisibles` en
  `src/app/socios/admisiones/page.tsx`). Un dato privado que no se lee no
  puede acabar en el HTML.

---

## 7. Cómo funciona una página (pestaña)

Toda pestaña es un **componente de servidor** en `src/app/.../page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Cabecera from "@/components/Cabecera";
import styles from "./mi-seccion.module.css";

export default async function MiSeccionPage() {
  // 1) Sesión y permisos (¡siempre aquí, en el servidor!)
  const session = await auth();
  const user = session?.user;
  if (!user) redirect("/");
  if (!user.isSocio) redirect("/no-socio");

  // 2) Datos de la base de datos
  const filas = await prisma.algo.findMany({ orderBy: { createdAt: "desc" } });

  // 3) Estructura: cabecera → contenido → pie
  return (
    <div className={styles.page}>
      <Cabecera href="/socios" a="la zona de socios" user={user} />
      <main className={styles.content}>…</main>
      <footer className={styles.footer}>…</footer>
    </div>
  );
}
```

Los estilos van en un `*.module.css` junto a la página; se importan como
`import styles from "./mi-seccion.module.css"` y se usan como
`className={styles.algo}`. Las clases de un módulo **no** se mezclan con las
de otro: por eso todas las secciones pueden repetir nombres como `.content`
o `.title`.

---

## 8. Cómo funciona un formulario

Es el patrón de `FormularioSocio`, `FormularioActividad`,
`FormularioInvitado`, `FormularioReserva` y `TarjetaAdmision`:

```
   componente de cliente                servidor
   ─────────────────────                ────────
   <form action={formAction}>   ──▶  server action ("use server")
   useActionState(accion, init)       │ 1. auth() → sesión y permisos
   state = { ok, errores, valores }   │ 2. validarFormularioX(formData)
                                      │ 3. comprobar duplicados / choques
                                      │ 4. prisma...create / update
                                      │ 5. revalidatePath(...)
   pinta errores o confirmación  ◀──  └ devolver estado serializable
```

Puntos que NO se pueden saltar:

1. **Validar siempre en el servidor** (`src/lib/validaciones.ts`). El
   `required` del navegador es cosmético: cualquiera envía el formulario a
   mano.
2. **La sesión manda**: lo identitario (quién crea algo) sale de `auth()`,
   no de un campo oculto.
3. **Devolver estado, no lanzar errores**: las actions devuelven
   `{ ok, mensaje?, errores?, valores? }` para `useActionState`.
4. **`revalidatePath("/ruta")`** tras escribir, para refrescar el listado.
5. **Evitar dobles envíos**: deshabilitar el botón con `pending` y, si hace
   falta, comprobar duplicados antes de crear.

---

## 9. Tutorial: crear una pestaña NUEVA

Vamos a crear la sección **"Préstamos de material"** en
`/socios/prestamos`, con formulario de alta **y** tabla con los datos de la
BD. Los pasos son los mismos para cualquier otra sección.

### Paso 1 — Modelo en la base de datos

Añade en `prisma/schema.prisma`:

```prisma
// Una fila = un material prestado a un socio.
model Prestamo {
  id String @id @default(cuid())

  concepto String          // "Trípode", "Caja de micrófonos"...
  fechaPrestamo DateTime
  devuelto Boolean @default(false)
  observaciones String?

  // Quién lo registra: de la sesión, nunca del formulario.
  prestadoPorId String
  prestadoPorNombre String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([fechaPrestamo])
}
```

Y crea la migración:

```bash
npx prisma migrate dev --name add_prestamos
```

> `migrate dev` solo se usa **en local**. En producción es
> `npx prisma migrate deploy` (aplica lo pendiente sin tocar datos).

Si el modelo cambia en adelante, repite `migrate dev` con un nombre nuevo:
nunca se editan migraciones ya aplicadas.

### Paso 2 — Validación (`src/lib/validaciones.ts`)

```ts
export function validarFormularioPrestamo(formData: FormData) {
  const valores = {
    concepto: soloContenido(formData.get("concepto")),
    fechaPrestamo: soloContenido(formData.get("fechaPrestamo")),
    observaciones: soloContenido(formData.get("observaciones")),
  };

  const errores: Record<string, string> = {};
  const add = (campo: string, error: string | null) => {
    if (error) errores[campo] = error;
  };

  add("concepto", validarTextoRequerido(valores.concepto, "El concepto", 3));
  add("fechaPrestamo", validarFechaActividad(valores.fechaPrestamo));

  return { valores, errores };
}
```

Funciones ya disponibles: `validarTextoRequerido`, `validarDniNie`,
`validarEmail`, `validarTelefono`, `validarFechaActividad`,
`validarCodigoPostal`, `normalizarDniNie`… Si necesitas una regla nueva,
escríbela aquí (pura, sin BD) para poder reutilizarla.

### Paso 3 — Server action (`src/lib/actions-prestamos.ts`)

```ts
"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { validarFormularioPrestamo } from "@/lib/validaciones";

export type EstadoPrestamo = {
  ok: boolean;
  mensaje?: string;
  errores?: Record<string, string>;
  valores?: Record<string, string>;
};

const ESTADO_INICIAL: EstadoPrestamo = { ok: false };

export async function guardarPrestamo(
  _prevState: EstadoPrestamo,
  formData: FormData
): Promise<EstadoPrestamo> {
  // 1) ¿Quién es? (de la sesión)
  const session = await auth();
  const user = session?.user;
  if (!user?.discordId || !user.isSocio) {
    return { ...ESTADO_INICIAL, mensaje: "Solo los socios pueden registrar préstamos." };
  }

  // 2) Validar en el servidor
  const { valores, errores } = validarFormularioPrestamo(formData);
  if (Object.keys(errores).length > 0) return { ok: false, errores, valores };

  // 3) Guardar
  try {
    await prisma.prestamo.create({
      data: {
        concepto: valores.concepto,
        fechaPrestamo: new Date(valores.fechaPrestamo),
        observaciones: valores.observaciones || null,
        prestadoPorId: user.discordId,       // <- de la sesión
        prestadoPorNombre: user.name ?? null,
      },
    });
  } catch (err) {
    console.error("Error al guardar el préstamo:", err);
    return { ...ESTADO_INICIAL, valores, mensaje: "No se ha podido guardar. Inténtalo en unos minutos." };
  }

  revalidatePath("/socios/prestamos");   // refresca el listado
  return { ok: true, valores, mensaje: "¡Préstamo registrado!" };
}
```

### Paso 4 — Componente del formulario (`src/components/FormularioPrestamo.tsx`)

```tsx
"use client";

import { useActionState } from "react";
import { guardarPrestamo } from "@/lib/actions-prestamos";
import type { EstadoPrestamo } from "@/lib/actions-prestamos";
import { claseBoton } from "./boton";
import estilosCampo from "./campo.module.css";
import styles from "./formulario-prestamo.module.css";

const ESTADO_INICIAL: EstadoPrestamo = { ok: false };

export default function FormularioPrestamo() {
  const [state, formAction, pending] = useActionState(guardarPrestamo, ESTADO_INICIAL);

  if (state.ok) {
    return <p className={styles.exito} aria-live="polite">{state.mensaje}</p>;
  }

  const v = state.valores ?? {};
  const e = state.errores ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      {state.mensaje && <p className={styles.formError} role="alert">{state.mensaje}</p>}

      <label className={estilosCampo.etiqueta} htmlFor="concepto">Concepto</label>
      <input
        className={estilosCampo.control}
        id="concepto"
        name="concepto"
        defaultValue={v.concepto ?? ""}      {/* no controlado */}
        aria-invalid={!!e.concepto}
      />
      {e.concepto && <p className={estilosCampo.error} role="alert">{e.concepto}</p>}

      <label className={estilosCampo.etiqueta} htmlFor="fechaPrestamo">Fecha</label>
      <input
        className={estilosCampo.control}
        id="fechaPrestamo"
        name="fechaPrestamo"
        type="date"
        defaultValue={v.fechaPrestamo ?? ""}
        aria-invalid={!!e.fechaPrestamo}
      />
      {e.fechaPrestamo && <p className={estilosCampo.error} role="alert">{e.fechaPrestamo}</p>}

      <button className={claseBoton("principal", { ancho: true })} type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Guardando…" : "Registrar préstamo"}
      </button>
    </form>
  );
}
```

Crea también `src/components/formulario-prestamo.module.css` (puedes copiar
`formulario-actividad.module.css` y dejar solo las clases que uses).

### Paso 5 — La pestaña (`src/app/socios/prestamos/page.tsx`)

Aquí conviven el **formulario** y la **tabla** con los datos de la BD:

```tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import FormularioPrestamo from "@/components/FormularioPrestamo";
import Cabecera from "@/components/Cabecera";
import styles from "./prestamos.module.css";

export default async function PrestamosPage() {
  const session = await auth();
  const user = session?.user;

  if (!user) redirect("/");
  if (!user.isSocio) redirect("/no-socio");

  // --- Datos de la tabla ----------------------------------------
  // `select` pide SOLO los campos que se van a pintar: lo que no se
  // pide no puede filtrarse al HTML.
  const prestamos = await prisma.prestamo.findMany({
    select: {
      id: true,
      concepto: true,
      fechaPrestamo: true,
      devuelto: true,
      prestadoPorNombre: true,
    },
    orderBy: { fechaPrestamo: "desc" },
    take: 100,                 // corta la lista: sin esto, con el tiempo
                               // la página se haría infinita
  });

  const fmt = (f: Date) =>
    new Date(f).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className={styles.page}>
      <Cabecera href="/socios" a="la zona de socios" user={user} />

      <main className={styles.content}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Préstamos de material</h1>
          <p className={styles.subtitle}>Registra qué material sale y quién lo lleva.</p>
        </div>

        {/* --- Formulario de alta --- */}
        <FormularioPrestamo />

        {/* --- Tabla con la BD --- */}
        <p className={styles.contador}>
          {prestamos.length} {prestamos.length === 1 ? "préstamo" : "préstamos"}
        </p>

        {prestamos.length === 0 ? (
          <p className={styles.vacio}>Todavía no hay préstamos registrados.</p>
        ) : (
          <div className={styles.tablaEnvoltura}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th scope="col">Concepto</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Registrado por</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {prestamos.map((p) => (
                  <tr key={p.id}>
                    <td className={styles.concepto}>{p.concepto}</td>
                    <td>{fmt(p.fechaPrestamo)}</td>
                    <td>{p.prestadoPorNombre ?? "—"}</td>
                    <td>{p.devuelto ? "Devuelto" : "Prestado"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
```

Crea `src/app/socios/prestamos/prestamos.module.css` (copia el de
`src/app/socios/invitados/invitados.module.css`, que ya trae cabecera, pie,
tabla y estados vacíos).

### Paso 6 — Enlaces (para que se pueda llegar)

1. **Opción en el menú**: añade un enlace en `src/app/socios/page.tsx`,
   dentro de `<nav className={styles.menu}>`. Solo icono y nombre de
   la acción, sin texto explicativo (si falta el icono, añádelo en
   `src/components/Icono.tsx`):

   ```tsx
   <Link href="/socios/prestamos" className={opcion}>
     <Icono nombre="prestamo" />
     Ver préstamos
   </Link>
   ```

2. **Opcional**: añádelo también al menú flotante de las páginas interiores
   (`ENLACES` en `src/components/Menu.tsx`).

### Paso 7 — Comprobar

```bash
npx tsc --noEmit     # tipos
npm run build        # compila y genera las rutas
npm run dev          # probar en el navegador
```

En producción: haz `git add/commit/push` (Vercel despliega) y, si hubo
migración, aplica antes `npx prisma migrate deploy` contra la `DATABASE_URL`
de Vercel (Settings → Environment Variables).

---

## 10. Variantes habituales

### 10.1 Pestaña SOLO para la junta

```tsx
if (!user.esJunta) redirect("/socios");   // o la sección que corresponda
```

Y, para no enseñar la puerta a nadie, pinta el enlace condicionado:

```tsx
{user.esJunta && <Link href="/socios/mi-listado">Abrir listado →</Link>}
```

Recuerda: lo primero protege, lo segundo es solo cortesía visual.

### 10.2 Listado con filtros (sin JavaScript)

Patrón de `/socios/actividades` y `/socios/reservas`: el formulario usa
`method="GET"`, los parámetros llegan en la URL y Next.js los entrega en
`searchParams` (**que es una Promesa en Next 15: hay que `await`**):

```tsx
export default async function Listado({ searchParams }: {
  searchParams: Promise<{ tipo?: string; desde?: string }>;
}) {
  const { tipo, desde } = await searchParams;

  const where: Record<string, unknown> = {};
  // Guarda SIEMPRE: sin ella, cualquiera mandaría cualquier texto por la URL.
  const tiposValidos = TIPOS_ACTIVIDAD.map((t) => t.valor);
  if (tipo && tiposValidos.includes(tipo as (typeof tiposValidos)[number])) {
    where.tipo = tipo;
  }

  const filas = await prisma.actividad.findMany({ where, orderBy: { fecha: "desc" } });
  // ...pintar el <form method="GET"> con defaultValue={tipo ?? ""}
}
```

### 10.3 Tabla con paginación o búsqueda

```ts
const q = (searchParams.q ?? "").trim();
const filas = await prisma.invitado.findMany({
  where: q
    ? { OR: [{ nombreCompleto: { contains: q, mode: "insensitive" } },
             { dniNie: { contains: q.toUpperCase() } }] }
    : {},
  orderBy: { nombreCompleto: "asc" },
  take: 50,
});
```

### 10.4 Relaciones (varios modelos a la vez)

```ts
// Una sola consulta con lo que haga falta (evita el "problema de las N+1").
const actividades = await prisma.actividad.findMany({
  include: { participantes: true, invitados: true },
  orderBy: { fecha: "desc" },
});
```

### 10.5 Añadir un campo a un modelo existente

1. Edita `prisma/schema.prisma`.
2. `npx prisma migrate dev --name add_campo_x` (si es obligatorio y puede
   haber filas, decide en la migración un valor por defecto con
   `ALTER TABLE ... ADD COLUMN ... DEFAULT ...`).
3. Actualiza `validaciones.ts`, la server action y el formulario.
4. `npx tsc --noEmit && npm run build`.

### 10.6 Cambiar los tipos/valores de un desplegable

Los desplegables se llenan desde constantes de `validaciones.ts`
(`TIPOS_SOCIO`, `TIPOS_ACTIVIDAD`, `GENEROS_INVITADO`, `SALAS` en
`reservas.ts`) y sus `valor` coinciden con los enums de Prisma. Si cambias
uno, cámbialo en **los dos sitios** y crea la migración correspondiente
(OJO: PostgreSQL no deja renombrar/borrar valores de un enum; hay que
recrear el tipo, como hace `20261123120000_juegos_de_mesa`).

---

## 11. Convenciones del proyecto

- **Todo en español**, tanto el código como los comentarios. Los comentarios
  explican el **por qué**, no el qué; los nombres ya dicen el qué.
- **Un archivo, una responsabilidad**: `actions-*.ts` (servidor),
  `validaciones.ts` (puras), `*.tsx` (UI), `*.module.css` (estilos).
- **Sin secretos en el cliente**: el token del bot solo viaja por
  `src/lib/discord.ts`, que jamás se importa en un `"use client"`.
- **CSS Modules por sección**, misma paleta; sin frameworks de estilos.
- **Campos no controlados** (`defaultValue`) en los formularios.
- **`aria-invalid`, `role="alert"` y labels con `htmlFor`**: accesibilidad
  mínima en todos los campos.
- **Errores amables**: nunca se lanza una excepción sin capturar al usuario;
  se devuelve un mensaje que se pueda entender.
- **Auditoría**: quién creó qué y cuándo (`responsableId`, `registradoPorId`,
  `createdAt`) siempre queda registrado.

---

## 12. Despliegue en Vercel

1. Sube el repositorio y crea el proyecto en Vercel (framework: Next.js).
2. En **Settings → Environment Variables** copia todas las variables del
   punto 3 (usando la `DATABASE_URL` de Neon/Vercel Postgres).
3. Despliega. El build ejecuta `next build`; el cliente de Prisma se genera
   solo.
4. Si hay migraciones nuevas, aplícalas **antes o justo después** del
   despliegue:

   ```bash
   DATABASE_URL="postgresql://..." npx prisma migrate deploy
   ```

   Nunca `migrate dev` ni `db push` en producción.

---

## 13. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `Invalid value for argument 'tipo'. Expected TipoActividad` | El valor del formulario no coincide con el enum de la BD | Sincronizar `validaciones.ts` ↔ `schema.prisma` y migrar. |
| `P2002` al guardar | Clave única pisada (DNI duplicado, etc.) | Mostrar "ya existe" (ver `actions-invitados.ts`). |
| Error 401 / login falla | Faltan `DISCORD_*` o `AUTH_SECRET` | Revisar `.env.local`. |
| Los roles no se marcan (`isSocio` siempre false) | Bot sin el rol o `SOCIO_ROLE_ID` mal | Comprobar `GUILD_ID`/roles con el bot en el servidor. |
| `P1001: Can't reach database server` | PostgreSQL parado | `docker compose up -d`. |
| `Can't resolve './x.module.css'` | Ruta de importación mal (carpetas anidadas) | Usar `../` cuando el archivo está en el directorio padre. |
| La página de producción no ve los cambios de Prisma | Cliente desactualizado | `npx prisma generate` y reiniciar `npm run dev`. |
| Migración modificada tras aplicarse | Se editó una migración ya ejecutada | No editarla: crear una migración nueva. |
