import styles from "./boton.module.css";

const TRAZOS = {
  actividad:
    "M9.5 3.5h-5A1.5 1.5 0 0 0 3 5v10.5A1.5 1.5 0 0 0 4.5 17H15a1.5 1.5 0 0 0 1.5-1.5v-5M14.5 2.9a1.6 1.6 0 0 1 2.3 2.3l-6.3 6.3-3 .8.8-3z",
  invitado:
    "M12.5 17v-1.5A3.5 3.5 0 0 0 9 12H5.5A3.5 3.5 0 0 0 2 15.5V17M7.25 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M15.5 7v5M18 9.5h-5",
  reserva:
    "M4.5 4h11A1.5 1.5 0 0 1 17 5.5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4M3 8h14M7 2.5v3M13 2.5v3M7.5 12.5l1.75 1.75 3.25-3.25",
  reservaNueva:
    "M4.5 4h11A1.5 1.5 0 0 1 17 5.5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4M3 8h14M7 2.5v3M13 2.5v3M10 10.5v4M8 12.5h4",
  grupo:
    "M2.5 17v-1.5A3.5 3.5 0 0 1 6 12h3.5a3.5 3.5 0 0 1 3.5 3.5V17M7.75 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M13 3.2a3 3 0 0 1 0 5.6M15 12.2a3.5 3.5 0 0 1 2.5 3.3V17",
  agenda: "M7.5 5h9.5M7.5 10h9.5M7.5 15h9.5M3.5 5v.01M3.5 10v.01M3.5 15v.01",
  buscar: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12M17 17l-3.75-3.75",
  info: "M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15M10 9.25v4.5M10 6.25v.01",
  brillo:
    "M8.5 4.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6zM15.5 2.5v4M13.5 4.5h4M16 14.5v2.5M14.75 15.75h2.5",
  salir: "M8 3H4.5A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17H8M13 6l4 4-4 4M17 10H8",
};

export type NombreIcono = keyof typeof TRAZOS;

/**
 * Iconos de línea. Decorativos: el botón necesita
 * texto o, si va solo el icono, `aria-label`.
 */
export default function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg className={styles.trazo} viewBox="0 0 20 20" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
