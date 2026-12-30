import Image from "next/image";
import Link from "next/link";
import { nombreRol } from "@/components/rol";
import styles from "./usuario.module.css";

/**
 * Nombre, tipo de socio y avatar de Discord, para las cabeceras. Lleva a la portada, donde
 * están el carné y el botón de salir: aquí no se puede cerrar sesión sin querer.
 */
export default function Usuario({
  nombre,
  imagen,
  isSocio,
  esJunta,
}: {
  nombre?: string;
  imagen?: string;
  isSocio?: boolean;
  esJunta?: boolean;
}) {
  return (
    <Link href="/" className={styles.usuario} title="Ver tu carné">
      <span className={styles.datos}>
        <span className={styles.nombre}>{nombre}</span>{" "}
        <span className={styles.rol}>{nombreRol({ isSocio, esJunta })}</span>
      </span>
      {imagen ? (
        <Image src={imagen} alt="" width={32} height={32} className={styles.avatar} />
      ) : (
        <svg className={styles.avatar} viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="12.5" r="5" />
          <path d="M6 28a10 8.5 0 0 1 20 0v4H6z" />
        </svg>
      )}
    </Link>
  );
}
