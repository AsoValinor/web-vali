"use client";

// Fuerza el modo claro u oscuro mientras se está en /ui. No se guarda: al
// recargar vuelve a mandar el sistema, como en el resto de la web.
import styles from "./ui.module.css";

export default function SelectorTema() {
  return (
    <label className={styles.tema}>
      Modo
      <select
        defaultValue=""
        onChange={(e) => {
          const { dataset } = document.documentElement;
          if (e.target.value) dataset.theme = e.target.value;
          else delete dataset.theme;
        }}
      >
        <option value="">Sistema</option>
        <option value="light">Claro</option>
        <option value="dark">Oscuro</option>
      </select>
    </label>
  );
}
