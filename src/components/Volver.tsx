import Link from "next/link";
import { claseBoton } from "@/components/boton";
import EnlaceTransicion from "@/components/EnlaceTransicion";
import Flecha from "@/components/Flecha";

/**
 * Botón de volver de las cabeceras. Sube siempre a la página de la que cuelga
 * la actual, en vez de usar el historial: así funciona también si se ha
 * entrado con un enlace directo. `a` = nombre de esa página, para el lector.
 */
export default function Volver({
  href,
  a,
  animado = false,
}: {
  href: string;
  a: string;
  /** Solo de /socios a la portada (ver EnlaceTransicion). */
  animado?: boolean;
}) {
  const Enlace = animado ? EnlaceTransicion : Link;

  return (
    <Enlace
      href={href}
      className={claseBoton("secundario", { icono: true })}
      aria-label={`Volver a ${a}`}
      title={`Volver a ${a}`}
    >
      <Flecha atras />
    </Enlace>
  );
}
