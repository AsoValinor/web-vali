"use client";

// Componente de cliente porque sigue al dedo (o al ratón) mientras se arrastra.
import { useRef, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useLlegada, useTransicion } from "@/components/useTransicion";
import styles from "./arrastrar-carne.module.css";

/** Menos de esto es un toque, no un arrastre. */
const MINIMO = 8;
/** Arrastrándolo tanto, al soltar se cambia de página... */
const DISTANCIA = 90;
/** ...y también con un gesto corto pero rápido (píxeles por milisegundo). */
const VELOCIDAD = 0.5;
const DISTANCIA_RAPIDA = 30;

/**
 * El carné se agarra para ir de la portada a /socios (hacia arriba) y volver
 * (hacia abajo). Si se suelta antes de tiempo, regresa a su sitio.
 *
 * Es un atajo: en las dos páginas hay un enlace que hace lo mismo, y es el que
 * sirve con teclado o lector de pantalla.
 */
export default function ArrastrarCarne({
  href,
  hacia,
  pulsable = false,
  carne,
  className,
  children,
}: {
  /** A dónde lleva. */
  href: string;
  hacia: "arriba" | "abajo";
  /** También se va con un toque, sin arrastrar. */
  pulsable?: boolean;
  carne: ReactNode;
  /** Del hueco del carné: lleva el `view-transition-name`. */
  className: string;
  /** Lo que va debajo. Se apaga al arrastrarlo (ver --arrastre). */
  children: ReactNode;
}) {
  const irA = useTransicion();
  useLlegada(href);
  const caja = useRef<HTMLDivElement>(null);
  /** Dónde y cuándo empezó el gesto. null = no hay ninguno. */
  const inicio = useRef<{ y: number; hora: number } | null>(null);
  const arrastrado = useRef(false);
  const signo = hacia === "abajo" ? 1 : -1;

  // Directo al estilo y no al estado: cambia con cada movimiento del dedo.
  const colocar = (px: number) => caja.current?.style.setProperty("--arrastre", String(px));

  function agarrar(e: PointerEvent) {
    // Solo el primer dedo y el botón principal.
    if (!e.isPrimary || e.button !== 0) return;
    inicio.current = { y: e.clientY, hora: e.timeStamp };
    arrastrado.current = false;
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    if (!inicio.current) return;
    // Lo recorrido en el sentido bueno; en el contrario es negativo.
    const recorrido = (e.clientY - inicio.current.y) * signo;

    if (!arrastrado.current) {
      if (Math.abs(recorrido) < MINIMO) return;
      arrastrado.current = true;
      // A partir de aquí el gesto es nuestro aunque el dedo se salga del carné.
      e.currentTarget.setPointerCapture(e.pointerId);
      caja.current?.setAttribute("data-arrastrando", "");
    }
    // En el sentido contrario no se mueve: ahí no hay página.
    colocar(Math.max(0, recorrido) * signo);
  }

  function soltar(e: PointerEvent) {
    const desde = inicio.current;
    inicio.current = null;
    if (!desde || !arrastrado.current) return;
    caja.current?.removeAttribute("data-arrastrando");
    // Después del clic que llega al soltar (ver pulsar).
    setTimeout(() => {
      arrastrado.current = false;
    });

    const recorrido = (e.clientY - desde.y) * signo;
    const velocidad = recorrido / Math.max(1, e.timeStamp - desde.hora);
    const basta =
      recorrido > DISTANCIA || (recorrido > DISTANCIA_RAPIDA && velocidad > VELOCIDAD);

    // `pointercancel`: el sistema se ha quedado con el gesto (una llamada...).
    if (basta && e.type === "pointerup") {
      // Sin recolocar: el viaje sale de donde está el dedo.
      irA(href);
    } else {
      colocar(0);
    }
  }

  function pulsar(e: MouseEvent) {
    // Al soltar un arrastre también llega un clic, y no cuenta como toque.
    if (arrastrado.current) {
      e.stopPropagation();
      return;
    }
    // El botón del brillo está dentro del carné y hace lo suyo.
    if (pulsable && !(e.target as Element).closest("button")) irA(href);
  }

  return (
    <div ref={caja} className={styles.caja}>
      <div
        className={`${styles.asa} ${pulsable ? styles.pulsable : ""} ${className}`}
        onPointerDown={agarrar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onClickCapture={pulsar}
        // La foto de perfil es una imagen: sin esto, el ratón la arrastra a ella.
        onDragStart={(e) => e.preventDefault()}
      >
        {carne}
      </div>
      {children}
    </div>
  );
}
