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
}: {
  href: string;
  a: string;
}) {
  return (
    <EnlaceTransicion
      href={href}
      // Más abajo de /socios se vuelve a listados: sin descargar antes, para
      // que no salgan con datos viejos.
      prefetch={href.startsWith("/socios/") ? undefined : true}
      className={claseBoton("secundario", { icono: true })}
      aria-label={`Volver a ${a}`}
      title={`Volver a ${a}`}
    >
      <Flecha atras />
    </EnlaceTransicion>
  );
}
