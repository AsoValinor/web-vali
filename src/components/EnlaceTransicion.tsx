"use client";

// Componente de cliente porque la animación entre páginas la hace el navegador
// (ver useTransicion).
import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useTransicion } from "@/components/useTransicion";

/**
 * Enlace que cambia de página con animación (ver useTransicion).
 *
 * Con `prefetch` la página se descarga entera antes de pulsar y se guarda unos
 * minutos: para la portada, /socios y los formularios. Los listados no, porque
 * saldrían con datos viejos.
 */
export default function EnlaceTransicion({
  href,
  onClick,
  ...resto
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const irA = useTransicion();

  function navegar(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    // Abrir en otra pestaña sigue siendo cosa del navegador.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    irA(href);
  }

  return <Link href={href} onClick={navegar} {...resto} />;
}
