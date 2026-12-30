import Image from "next/image";
import CarneAnimado from "./CarneAnimado";
import Escudo from "./Escudo";
import FondoCarne, { type Diseno } from "./FondoCarne";
import HoloCarne from "./HoloCarne";
import { nombreRol } from "./rol";
import styles from "./carne.module.css";

/**
 * El carné de la asociación, con las medidas de una tarjeta de crédito. Hay un
 * diseño por tipo de socio y otro, más sencillo y sin brillo, para quien ha
 * entrado pero no es socio. Sin sesión sale en blanco, con el borde a trazos.
 *
 * Es decorativo respecto a los permisos: no da acceso a nada.
 */
export default function Carne({
  nombre,
  imagen,
  isSocio = false,
  esJunta = false,
  esAliado = false,
}: {
  /** Sin nombre = nadie ha iniciado sesión. */
  nombre?: string;
  imagen?: string;
  isSocio?: boolean;
  esJunta?: boolean;
  /** La sesión todavía no lo sabe: de momento solo se usa en /ui. */
  esAliado?: boolean;
}) {
  const diseno: Diseno | null = !nombre
    ? null
    : !isSocio
      ? "registrado"
      : esJunta
        ? "junta"
        : esAliado
          ? "aliado"
          : "socio";

  return (
    <CarneAnimado
      className={
        diseno
          ? `${styles.carne} ${styles.activo} ${styles[diseno]}`
          : styles.carne
      }
    >
      {diseno && (
        <>
          <FondoCarne diseno={diseno} />
          {/* El brillo se gana con el alta. */}
          {isSocio && <HoloCarne />}
        </>
      )}
      <Escudo className={styles.escudo} />
      <p className={styles.tipo}>
        {nombre ? nombreRol({ isSocio, esJunta, esAliado }) : "Aquí irá tu carné"}
      </p>
      <div className={styles.titular}>
        {imagen && (
          <Image src={imagen} alt="" width={44} height={44} className={styles.avatar} />
        )}
        <p className={styles.nombre}>{nombre ?? "Tu nombre"}</p>
      </div>
    </CarneAnimado>
  );
}
