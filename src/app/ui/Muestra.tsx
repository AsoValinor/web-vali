"use client";

// Marco de cada muestra de /ui. Los componentes son los REALES, con sus
// server actions y enlaces reales, así que aquí se frenan los envíos y la
// navegación: se puede pulsar todo sin escribir en la BD ni salir de /ui.
import { useState } from "react";
import styles from "./ui.module.css";

export default function Muestra({
  titulo,
  origen,
  sinUso,
  children,
}: {
  titulo: string;
  /** Archivo donde vive el estilo o componente de verdad. */
  origen: string;
  /** true si existe en el código pero ahora mismo no se llega a él. */
  sinUso?: boolean;
  children: React.ReactNode;
}) {
  const [aviso, setAviso] = useState("");

  return (
    <article className={styles.muestra}>
      <header className={styles.muestraCabecera}>
        <h3 className={styles.muestraTitulo}>{titulo}</h3>
        {sinUso && <span className={styles.sinUso}>sin enlazar</span>}
        <code className={styles.origen}>{origen}</code>
        <span className={styles.aviso} role="status">
          {aviso}
        </span>
      </header>
      <div
        className={styles.lienzo}
        // Fase de captura: se ejecuta antes que la action del formulario,
        // que React no lanza si el evento ya está cancelado.
        onSubmitCapture={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setAviso("Envío bloqueado en /ui");
        }}
        onClickCapture={(e) => {
          const enlace = (e.target as HTMLElement).closest("a");
          if (!enlace) return;
          e.preventDefault();
          setAviso(`Enlace a ${enlace.getAttribute("href")}`);
        }}
      >
        {children}
      </div>
    </article>
  );
}
