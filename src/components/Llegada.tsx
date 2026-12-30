"use client";

// Componente de cliente porque la animación entre páginas la hace el navegador.
import { useLlegada } from "@/components/useTransicion";

/** No pinta nada: marca que a esta página se puede llegar con animación. */
export default function Llegada() {
  useLlegada();
  return null;
}
