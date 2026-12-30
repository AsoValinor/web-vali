import { usePathname, useRouter } from "next/navigation";
import { use, useEffect, useLayoutEffect } from "react";

/**
 * El cambio de página en marcha. null = ninguno. Fuera de los hooks porque lo
 * empieza una página y lo termina la otra.
 */
let viaje: {
  desde: string;
  /** Se cumple cuando el navegador ya tiene la foto de "antes". */
  foto?: Promise<void>;
  /** Avisa de que la página nueva está puesta: ya se puede animar. */
  llegar?: () => void;
} | null = null;

/** Las dos páginas con carné: entre ellas viaja de un sitio al otro. */
const CON_CARNE = ["/", "/socios"];

/**
 * Cambia de página con animación. Hay dos (ver globals.css): entre la portada y
 * /socios viaja el carné; en el resto solo se funde el contenido.
 *
 * La página de destino tiene que llevar <Llegada> (Cabecera ya lo trae). Si el
 * navegador no lo soporta, o con "reducir movimiento", cambia sin animar.
 */
export function useTransicion() {
  const router = useRouter();
  const ruta = usePathname();

  // Al irse la página se acaba el viaje, aunque se haya terminado en otra.
  useEffect(
    () => () => {
      viaje?.llegar?.();
      viaje = null;
    },
    []
  );

  return function irA(href: string) {
    // Ya se está yendo: un doble toque no cuenta dos veces.
    if (viaje) return;

    const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Con otros filtros pero en la misma página no hay a dónde viajar.
    const mismaPagina = href.split(/[?#]/)[0] === ruta;
    if (!sinMovimiento && !mismaPagina && "startViewTransition" in document) {
      viaje = { desde: ruta };
      document.documentElement.dataset.viaje =
        CON_CARNE.includes(ruta) && CON_CARNE.includes(href) ? "carne" : "pagina";
    }
    // La animación no empieza aquí, sino en useLlegada: el navegador congela la
    // pantalla mientras la prepara, y así no se nota lo que tarde el servidor.
    router.push(href);
  };
}

/**
 * La otra mitad: lo usa la página a la que se llega. La primera vez que React
 * va a pintarla ya está descargada, pero en pantalla sigue la anterior. Ahí se
 * hace la foto de "antes", y `use` hace esperar a React hasta tenerla.
 */
export function useLlegada() {
  const ruta = usePathname();
  // La página que se está dejando no tiene que esperar a nada.
  const llegando = viaje !== null && viaje.desde !== ruta ? viaje : null;
  if (llegando) use((llegando.foto ??= hacerFoto(llegando)));

  useLayoutEffect(() => {
    if (!viaje || viaje.desde === ruta) return;
    viaje.llegar?.();
    viaje = null;
  }, [ruta]);
}

function hacerFoto(actual: NonNullable<typeof viaje>) {
  return new Promise<void>((hecha) => {
    const transicion = document.startViewTransition(() => {
      hecha();
      return new Promise<void>((llegar) => {
        actual.llegar = llegar;
      });
    });
    // Si no puede animar (la pestaña está oculta...), el navegador enseña la
    // página nueva sin más. No es un error.
    transicion.ready.catch(() => {});
    transicion.updateCallbackDone.catch(() => {});
    // Sin animación en marcha, las piezas no necesitan nombre.
    transicion.finished
      .catch(() => {})
      .then(() => {
        if (!viaje) delete document.documentElement.dataset.viaje;
      });
  });
}
