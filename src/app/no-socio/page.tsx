import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import BotonDiscord from "@/components/BotonDiscord";
import FormularioSocio from "@/components/FormularioSocio";
import { claseBoton } from "@/components/boton";
import Flecha from "@/components/Flecha";
import Cabecera from "@/components/Cabecera";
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
  const user = session?.user;

  // Quien YA es socio no debe ver el formulario de alta: si llega aquí
  // (por URL escrita a mano o por el botón "atrás"), le devolvemos a
  // su zona. Es la contrapartida del redirect de /socios.
  if (user?.isSocio) {
    redirect("/socios");
  }

  return (
    <div className={styles.page}>
      <Cabecera href="/" a="la portada" user={user} sinMenu />

      <main className={styles.content}>
        {/* ---- Tarjeta introductoria ---- */}
        <div className={styles.card}>
          <h1 className={styles.title}>
            {user ? `Hola, ${user.name}` : "Todavía no eres socio"}
          </h1>

          {user ? (
            <p className={styles.text}>
              Tu cuenta está conectada con Discord, pero todavía no tienes el
              rol <strong>Socio</strong> en el servidor. Si quieres darte de
              alta, ponte en contacto con un socio
            </p>
          ) : (
            <p className={styles.text}>
              Inicia sesión con tu cuenta de Discord y comprobaremos si tienes
              el rol <strong>Socio</strong> en el servidor. Si no lo tienes,
              podrás solicitar el alta.
            </p>
          )}

          {/*<div className={styles.steps}>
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
          </div>*/}

          <div className={styles.actions}>
            <Link href="/" className={claseBoton("secundario")}>
              <Flecha atras />
              Volver al inicio
            </Link>
            {user ? (
              <Link href="/socios" className={claseBoton("secundario")}>
                Reintentar acceso
              </Link>
            ) : (
              <BotonDiscord />
            )}
          </div>

          <p className={styles.help}>
            ¿Crees que es un error? Habla con un administrador del servidor.
          </p>
        </div>

        {/* ---- Formulario de alta (solo si ha iniciado sesión) ---- */}
        {/*{user ? (
          <FormularioSocio discordNombre={user.name ?? undefined} />
        ) : (
          <p className={styles.formHint}>
            Inicia sesión con Discord para poder rellenar el formulario.
          </p>
        )}*/}
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
