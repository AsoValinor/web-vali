"use client";

// Componente de cliente por el ESTADO de abierto/cerrado, por los avisos de
// "han tocado fuera" y Escape, y por usePathname (para marcar en qué página
// estás).
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icono, { type NombreIcono } from "@/components/Icono";
import EnlaceTransicion from "@/components/EnlaceTransicion";
import styles from "./menu.module.css";

const ENLACES: { href: string; texto: string; icono: NombreIcono; junta?: boolean }[] = [
  { href: "/socios/reservas/nueva", texto: "Nueva reserva", icono: "reservaNueva" },
  { href: "/socios/reservas", texto: "Reservas", icono: "reserva" },
  { href: "/socios/actividades/nueva", texto: "Nueva actividad", icono: "actividad" },
  { href: "/socios/invitados", texto: "Nuevo invitado", icono: "invitado" },
  { href: "/socios/actividades", texto: "Actividades", icono: "buscar", junta: true },
  { href: "/socios/invitados/listado", texto: "Invitados", icono: "grupo", junta: true },
];

/**
 * Menú flotante de las secciones: un botón abajo a la derecha que crece hasta
 * ser una caja (de lado a lado en el móvil, de 400px con más sitio). Se cierra
 * con Escape, tocando fuera o al elegir.
 *
 * `esJunta` solo decide qué enlaces se pintan; cada página comprueba el
 * permiso por su cuenta.
 */
export default function Menu({ esJunta = false }: { esJunta?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const ruta = usePathname();
  const enlaces = ENLACES.filter((e) => esJunta || !e.junta);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div className={styles.hueco} style={{ "--n": enlaces.length } as React.CSSProperties}>
      <nav
        ref={caja}
        className={`${styles.caja} ${abierto ? styles.abierta : ""}`}
        aria-label="Secciones"
      >
        <button
          ref={boton}
          type="button"
          className={styles.boton}
          aria-expanded={abierto}
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setAbierto(!abierto)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14" />
            <path d="M3 10h14" />
            <path d="M3 15h14" />
          </svg>
        </button>
        {/* inert: cerrado, no se puede llegar a los enlaces con el teclado. */}
        <div className={styles.enlaces} inert={!abierto}>
          {enlaces.map(({ href, texto, icono }) => (
            <EnlaceTransicion
              key={href}
              href={href}
              className={styles.enlace}
              aria-current={ruta === href ? "page" : undefined}
              onClick={() => setAbierto(false)}
            >
              <Icono nombre={icono} />
              {texto}
            </EnlaceTransicion>
          ))}
        </div>
      </nav>
    </div>
  );
}
