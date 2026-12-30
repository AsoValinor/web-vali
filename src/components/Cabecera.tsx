import type { Session } from "next-auth";
import Menu from "@/components/Menu";
import Usuario from "@/components/Usuario";
import Volver from "@/components/Volver";
import styles from "./cabecera.module.css";

/**
 * Cabecera de todas las páginas menos la portada: volver, quién eres y el
 * menú flotante de las secciones.
 *
 * Aquí no se decide NADA de permisos: solo pinta la sesión que le pasa la
 * página, que es quien la comprueba.
 */
export default function Cabecera({
  href,
  a,
  user,
  sinMenu = false,
  animada = false,
}: {
  /** Página de la que cuelga la actual, y su nombre (ver Volver). */
  href: string;
  a: string;
  /** Sin usuario = nadie ha iniciado sesión: solo queda el botón de volver. */
  user?: Session["user"];
  /** Para /socios, que ya es un menú, y /no-socio, que no da acceso. */
  sinMenu?: boolean;
  /** Para /socios: al volver, el carné viaja hasta la portada. */
  animada?: boolean;
}) {
  return (
    <header className={styles.header}>
      <Volver href={href} a={a} animado={animada} />
      {user && (
        <Usuario
          nombre={user.name ?? undefined}
          imagen={user.image ?? undefined}
          isSocio={user.isSocio}
          esJunta={user.esJunta}
        />
      )}
      {user && !sinMenu && <Menu esJunta={user.esJunta} />}
    </header>
  );
}
