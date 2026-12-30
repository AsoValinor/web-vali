import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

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
  const terminar = useRef<(() => void) | null>(null);

  // Quien usa esto desaparece justo cuando Next pinta la página nueva: es la
  // señal de que el navegador ya puede hacer la foto de "después".
  useEffect(() => () => terminar.current?.(), []);

  return function irA(href: string) {
    // Ya se está yendo: un doble toque no cuenta dos veces.
    if (terminar.current) return;

    const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sinMovimiento || !document.startViewTransition) {
      router.push(href);
      return;
    }

    // Desde aquí el carné llega viajando: ya no hace falta su entrada
    // (ver "sacar" en carne.module.css).
    document.documentElement.dataset.navegado = "";

    const transicion = document.startViewTransition(
      () =>
        new Promise<void>((listo) => {
          terminar.current = listo;
          router.push(href);
        })
    );
    // Si la página tarda más de 4 segundos, el navegador renuncia a animar y
    // la enseña sin más. No es un error.
    transicion.ready.catch(() => {});
    transicion.updateCallbackDone.catch(() => {});
  };
}
