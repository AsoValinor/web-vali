import Link from "next/link";
import Image from "next/image";
import { auth } from "@/lib/auth";
import { signInWithDiscord, signOutAction } from "@/lib/actions";
import styles from "./page.module.css";

/* ============================================================
   PÁGINA DE INICIO (App Router de Next.js)
   - Server Component: se ejecuta en el servidor y puede leer
     la sesión sin exponer nada al navegador.
   - Tras iniciar sesión, Auth.js redirige a /socios o /no-socio
     según el rol (eso se decide en lib/auth.ts).
   ============================================================ */

export default async function Home() {
  const session = await auth();
  const user = session?.user as
    | { name?: string; image?: string; isSocio?: boolean }
    | undefined;

  const isSocio = Boolean(user?.isSocio);

  // Server Actions definidas en lib/actions.ts ("use server").
  const entrarConDiscord = signInWithDiscord;
  const salir = signOutAction;

  return (
    <div className={styles.page}>
      {/* ---------------- Cabecera ---------------- */}
      <header className={styles.header}>
        <div className={styles.logo}>
          Asociación<span> VALINOR </span>Elkartea
        </div>

        {user ? (
          <div className={styles.userBox}>
            {user.image && (
              <Image
                src={user.image}
                alt={user.name ?? "Avatar"}
                width={34}
                height={34}
                className={styles.avatar}
              />
            )}
            <span className={styles.username}>{user.name}</span>
            <form action={salir}>
              <button type="submit" className={`${styles.btn} ${styles.btnGhost}`}>
                Salir
              </button>
            </form>
          </div>
        ) : (
          <form action={entrarConDiscord}>
            <button type="submit" className={`${styles.btn} ${styles.btnDiscord}`}>
              Entrar con Discord
            </button>
          </form>
        )}
      </header>

      {/* ---------------- Hero ---------------- */}
      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>
          Todo Valinor, <span>en un solo lugar</span>
        </h1>
        <p className={styles.heroSub}>
          Inicia sesión con tu cuenta de Discord y, si tienes el rol de Socio,
          accede a la zona exclusiva de la asociación.
        </p>

        <div className={styles.heroActions}>
          {!user && (
            <form action={entrarConDiscord}>
              <button type="submit" className={`${styles.btn} ${styles.btnDiscord}`}>
                Entrar con Discord
              </button>
            </form>
          )}
          {user && isSocio && (
            <Link href="/socios">
              <button className={`${styles.btn} ${styles.btnPrimary}`}>
                Ir a la zona de socios →
              </button>
            </Link>
          )}
          {user && !isSocio && (
            <Link href="/no-socio">
              <button className={`${styles.btn} ${styles.btnGhost}`}>
                Ver por qué no eres socio
              </button>
            </Link>
          )}
        </div>
      </section>

      {/* --------- Estado de la membresía --------- */}
      {!user && (
        <div className={`${styles.status} ${styles.statusAnon}`}>
          <span className={styles.statusIcon}>👤</span>
          <div>
            <p className={styles.statusTitle}>No has iniciado sesión</p>
            <p className={styles.statusText}>
              Entra con Discord para comprobar si tienes el rol{" "}
              <strong>Socio</strong>.
            </p>
          </div>
        </div>
      )}

      {user && !isSocio && (
        <div className={`${styles.status} ${styles.statusNoVip}`}>
          <span className={styles.statusIcon}>🧾</span>
          <div>
            <p className={styles.statusTitle}>Todavía no eres socio</p>
            <p className={styles.statusText}>
              Tu cuenta está conectada, pero no tienes el rol{" "}
              <strong>Socio</strong> en el servidor.{" "}
              <Link href="/no-socio" className={styles.inlineLink}>
                Mira cómo hacerte socio →
              </Link>
            </p>
          </div>
        </div>
      )}

      {user && isSocio && (
        <div className={`${styles.status} ${styles.statusVip}`}>
          <span className={styles.statusIcon}>👥</span>
          <div>
            <p className={styles.statusTitle}>¡Eres Socio!</p>
            <p className={styles.statusText}>
              Tienes acceso a toda la zona de socios de la asociación.{" "}
              <Link href="/socios" className={styles.inlineLink}>
                Entrar →
              </Link>
            </p>
          </div>
        </div>
      )}

      {/* ---------------- Funcionalidades ---------------- */}
      <div className={styles.features}>
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>📅 Eventos</h3>
          <p className={styles.cardText}>
            Consulta las actividades de la asociación y apúntate en un clic.
          </p>
        </div>
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>📰 Novedades</h3>
          <p className={styles.cardText}>
            Las últimas noticias y anuncios, siempre al día.
          </p>
        </div>
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>👥 Zona de socios</h3>
          <p className={styles.cardText}>
            Documentos y contenido exclusivo para quienes tienen el rol.
          </p>
        </div>
      </div>

      {/* ---------------- Pie ---------------- */}
      <footer className={styles.footer}>
        © {new Date().getFullYear()} Asociación Valinor Elkartea
      </footer>
    </div>
  );
}
