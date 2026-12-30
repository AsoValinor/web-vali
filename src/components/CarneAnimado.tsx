"use client";

// Componente de cliente porque la posición de las animaciones solo la sabe el
// navegador.
import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Cuándo empezaron a moverse los dibujos en esta visita. Fuera del componente a
 * propósito: el carné se crea de nuevo en cada página, y esto tiene que durar.
 */
let origen: CSSNumberish | null = null;

/**
 * La caja del carné. Al llegar desde otra página de la web, el dibujo sigue por
 * donde iba y el carné no repite la entrada: si no, parpadea en cada vuelta.
 */
export default function CarneAnimado({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null);

  // `Layout`: antes de que se pinte, para que el salto no llegue a verse.
  useLayoutEffect(() => {
    for (const animacion of caja.current?.getAnimations({ subtree: true }) ?? []) {
      const enBucle = animacion.effect?.getTiming().iterations === Infinity;

      if (animacion.startTime !== null) {
        // Ya estaba en marcha: el carné venía en el HTML (se ha cargado la web
        // en esta página). Se deja como está y se apunta cuándo empezó.
        if (enBucle) origen = animacion.startTime;
      } else if (enBucle) {
        origen ??= document.timeline.currentTime;
        animacion.startTime = origen;
      } else {
        // La entrada, que solo se ve al cargar la web.
        animacion.cancel();
      }
    }
  }, []);

  return (
    <div ref={caja} className={className}>
      {children}
    </div>
  );
}
