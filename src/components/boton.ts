import styles from "./boton.module.css";

/**
 * Clase de los botones de la web. Es una clase y no un componente porque la
 * llevan por igual <button>, <Link> y <a>.
 *
 * Mientras se envía: `disabled` + `aria-busy` (sale el indicador de carga).
 */
export type VarianteBoton =
  | "principal"
  | "secundario"
  | "exito"
  | "aviso"
  | "peligro"
  | "discord";

export function claseBoton(variante: VarianteBoton, { ancho = false, icono = false } = {}): string {
  return [styles.boton, styles[variante], ancho && styles.ancho, icono && styles.icono]
    .filter(Boolean)
    .join(" ");
}
