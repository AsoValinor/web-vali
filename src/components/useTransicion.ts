import { useRouter } from "next/navigation";
import { use, useEffect, useLayoutEffect } from "react";

/**
 * El viaje en marcha entre la portada y /socios. null = ninguno. Fuera de los
 * hooks porque lo empieza una página y lo termina la otra.
 */
let viaje: {
  hacia: string;
  /** Se cumple cuando el navegador ya tiene la foto de "antes". */
  foto?: Promise<void>;
  /** Avisa de que la página nueva está puesta: ya se puede animar. */
  llegar?: () => void;
} | null = null;

/**
 * Cambia de página con animación. Lo que tenga el mismo `view-transition-name`
 * en las dos (el carné) viaja de un sitio al otro; las animaciones están en
 * globals.css.
 *
 * Solo entre la portada y /socios: en el resto no hay nada que viaje. Si el
 * navegador no lo soporta, o con "reducir movimiento", cambia sin animar.
 */
export function useTransicion() {
  const router = useRouter();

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
    if (!sinMovimiento && "startViewTransition" in document) viaje = { hacia: href };
    // La animación no empieza aquí, sino en useLlegada: el navegador congela la
    // pantalla mientras la prepara, y así no se nota lo que tarde el servidor.
    router.push(href);
  };
}

/**
 * La otra mitad: lo usa la página a la que se llega. La primera vez que React
 * va a pintarla ya está descargada, pero en pantalla sigue la anterior. Ahí se
 * hace la foto de "antes", y `use` hace esperar a React hasta tenerla.
 *
 * @param href A dónde lleva esta página: si es el destino del viaje, es la que
 *   se está dejando y no tiene que esperar a nada.
 */
export function useLlegada(href: string) {
  const llegando = viaje !== null && viaje.hacia !== href ? viaje : null;
  if (llegando) use((llegando.foto ??= hacerFoto(llegando)));

  useLayoutEffect(() => {
    if (!viaje || viaje.hacia === href) return;
    viaje.llegar?.();
    viaje = null;
  }, [href]);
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
  });
}
