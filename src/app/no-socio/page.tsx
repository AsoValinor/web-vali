import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { signInWithDiscord } from "@/lib/actions";
import FormularioSocio from "@/components/FormularioSocio";
import styles from "./no-socio.module.css";

/**
 * Página que ve quien NO tiene el rol "Socio" en Discord.
 *
 * Tres estados:
 *  - Sin sesión           -> se le pide que inicie sesión con Discord.
 *  - Con sesión, sin rol  -> se le explica y se le ofrece el formulario
 *                            de solicitud de alta.
 *  - Con sesión y con rol -> redirect a /socios (redirección simétrica).
 *
 * El formulario solo aparece si has iniciado sesión, porque la server
 * action necesita tu ID de Discord (lo lee de la sesión) para guardar
 * la solicitud asociada a tu cuenta.
 */
export default async function NoSocioPage() {
  const session = await auth();
  const user = session?.user as
    | { name?: string; isSocio?: boolean; discordId?: string }
    | undefined;

  // Quien YA es socio no debe ver el formulario de alta: si llega aquí
  // (por URL escrita a mano o por el botón "atrás"), le devolvemos a
  // su zona. Es la contrapartida del redirect de /socios.
  if (user?.isSocio) {
    redirect("/socios");
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>
          Asociación<span> VALINOR </span>Elkartea
        </div>
        <Link href="/" className={styles.homeLink}>
          Inicio
        </Link>
      </header>

      <main className={styles.content}>
        {/* ---- Tarjeta introductoria ---- */}
        <div className={styles.card}>
          <span className={styles.icon}>🧾</span>

          <h1 className={styles.title}>
            {user ? `Hola, ${user.name}` : "Todavía no eres socio"}
          </h1>

          {user ? (
            <p className={styles.text}>
              Tu cuenta está conectada con Discord, pero todavía no tienes el
              rol <strong>Socio</strong> en el servidor. Si quieres darte de
              alta, rellena el formulario de abajo y los socios votaran tu acceso en el plazo de una semana.
            </p>
          ) : (
            <p className={styles.text}>
              Inicia sesión con tu cuenta de Discord y comprobaremos si tienes
              el rol <strong>Socio</strong> en el servidor. Si no lo tienes,
              podrás solicitar el alta.
            </p>
          )}

          <div className={styles.steps}>
            <h2 className={styles.stepsTitle}>¿Cómo hacerse socio?</h2>
            <ol className={styles.list}>
              <li>Inicia sesión con Discord (el botón de abajo).</li>
              <li>Rellena el formulario de solicitud de alta.</li>
              <li>
                Los socios lo revisan y, cuando te acepten, tendrás el rol en
                Discord.
              </li>
              <li>En el plazo de 1 semana alguien de la junta te escribrá para formalizar tu acceso</li>
            </ol>
          </div>

          <div className={styles.actions}>
            {user ? (
              <Link href="/socios" className={styles.ghost}>
                Reintentar acceso
              </Link>
            ) : (
              // Server action que dispara el login con Discord.
              <form action={signInWithDiscord}>
                <button type="submit" className={styles.primary}>
                  Iniciar sesión con Discord →
                </button>
              </form>
            )}
            <Link href="/" className={styles.ghost}>
              ← Volver al inicio
            </Link>
          </div>

          <p className={styles.help}>
            ¿Crees que es un error? Habla con un administrador del servidor.
          </p>
        </div>

        {/* ---- Formulario de alta (solo si ha iniciado sesión) ---- */}
        {user ? (
          <FormularioSocio discordNombre={user.name} />
        ) : (
          <p className={styles.formHint}>
            Inicia sesión con Discord para poder rellenar el formulario.
          </p>
        )}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
