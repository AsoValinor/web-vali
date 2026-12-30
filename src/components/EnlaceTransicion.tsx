"use client";

// Componente de cliente porque la animación entre páginas la hace el navegador
// (ver useTransicion).
import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { useTransicion } from "@/components/useTransicion";

/** Enlace entre la portada y /socios: al pulsarlo, el carné viaja. */
export default function EnlaceTransicion({
  href,
  ...resto
}: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string }) {
  const irA = useTransicion();

  function navegar(e: MouseEvent<HTMLAnchorElement>) {
    // Abrir en otra pestaña sigue siendo cosa del navegador.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    irA(href);
  }

  // `prefetch`: la pantalla se queda quieta mientras llega la página nueva,
  // así que conviene tenerla ya descargada.
  return <Link href={href} prefetch onClick={navegar} {...resto} />;
}
