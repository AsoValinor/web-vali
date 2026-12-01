// Constantes y utilidades COMPARTIDAS por las páginas de actividades:
//
//   /socios/actividades            -> histórico con filtros (junta)
//   /socios/actividades/abiertas   -> crear y apuntarse (todos los socios)
//
// Vive en un módulo normal (sin "use server") porque es puro dato: las
// constantes no pueden ir en un fichero de server actions, y así cada
// página no se inventa su propia copia de los colores (que es la forma
// clásica de que dos listados acaben pintando el mismo tipo de dos
// maneras distintas).

import { TIPOS_ACTIVIDAD } from "@/lib/validaciones";

// Etiquetas legibles para cada tipo (para mostrarlas y para el
// desplegable). Mismas claves que TIPOS_ACTIVIDAD.
export const ETIQUETAS_TIPO: Record<string, string> = Object.fromEntries(
  TIPOS_ACTIVIDAD.map((t) => [t.valor, t.etiqueta])
);

// Colores por tipo, para que el listado se lea de un vistazo.
// Tiene las MISMAS claves que TIPOS_ACTIVIDAD (los 7 tipos del
// desplegable); si añades uno nuevo, píntale aquí su color.
export const COLOR_TIPO: Record<string, string> = {
  JUEGOS_MESA: "#2e9e5a",
  WARGAME: "#e05252",
  ROL: "#b06ff2",
  TALLER: "#f0b232",
  LIMPIEZA: "#4bb3d6",
  REUNION: "#5865f2",
  OTROS: "#9a9aad",
};

/** "12 de octubre de 2026" — la fecha de la actividad, en castellano. */
export function fechaLegible(fecha: Date): string {
  return new Date(fecha).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Cuántos huecos quedan en una actividad.
 *
 *   null -> no tiene tope (se puede apuntar todo el que quiera).
 *   0    -> llena.
 *   n    -> quedan n.
 *
 * Cuenta SOCIOS apuntados. Los invitados van aparte (se apuntan
 * escribiendo su DNI) y no ocupan plaza de este tope.
 */
export function plazasLibres(
  topePlazas: number | null,
  apuntados: number
): number | null {
  if (topePlazas === null) return null;
  return Math.max(0, topePlazas - apuntados);
}
