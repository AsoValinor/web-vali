"use client";

// Componente de cliente porque el brillo sigue al SENSOR de movimiento del
// móvil, que solo existe en el navegador. Sin sensor (ordenador), sin permiso
// o con "reducir movimiento" no pinta nada: queda el carné de siempre.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Icono from "@/components/Icono";
import {
  ajustarReposo,
  medirInclinacion,
  situarLuz,
  type Inclinacion,
} from "@/lib/inclinacion";
import styles from "./holo-carne.module.css";

/** iOS pide permiso para leer el sensor; el resto no tiene esta función. */
type SensorConPermiso = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** Parte del camino que recorre la luz en cada lectura: quita el temblor de la mano. */
const SUAVIZADO = 0.15;

/**
 * Dónde se quedó la luz. Fuera del componente a propósito: el carné se crea de
 * nuevo en cada página, y así al volver el brillo sigue encendido y en su sitio.
 * null = el sensor no ha dado ninguna lectura en esta visita.
 */
let ultimo: { luz: { x: number; y: number }; reposo: Inclinacion } | null = null;

/**
 * Brillo de nácar del carné. Va por debajo del texto, para que el nombre se
 * lea siempre.
 *
 * El navegador solo da el sensor en páginas HTTPS (o en localhost).
 */
export default function HoloCarne() {
  const capa = useRef<HTMLDivElement>(null);
  const [inicial] = useState(() => ultimo);
  const [activo, setActivo] = useState(inicial !== null);
  const [faltaPermiso, setFaltaPermiso] = useState(false);

  useEffect(() => {
    // `coarse` = se maneja con el dedo. Descarta portátiles con sensor.
    const esMovil = matchMedia("(hover: none) and (pointer: coarse)").matches;
    const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!esMovil || sinMovimiento || !("DeviceOrientationEvent" in window)) return;

    let reposo = ultimo?.reposo ?? null;
    let luz = ultimo?.luz ?? { x: 50, y: 50 };

    const mover = (e: DeviceOrientationEvent) => {
      // Sin sensor, algunos navegadores avisan una vez con los ángulos vacíos.
      if (e.beta === null || e.gamma === null) return;

      const actual = medirInclinacion(e.beta, e.gamma, screen.orientation?.angle);
      reposo = reposo ? ajustarReposo(reposo, actual) : actual;

      const destino = situarLuz(actual, reposo);
      luz = {
        x: luz.x + (destino.x - luz.x) * SUAVIZADO,
        y: luz.y + (destino.y - luz.y) * SUAVIZADO,
      };
      ultimo = { luz, reposo };
      // Directo al estilo y no al estado: llega unas 60 veces por segundo y
      // React no tiene nada que volver a pintar.
      capa.current?.style.setProperty("--x", luz.x.toFixed(1));
      capa.current?.style.setProperty("--y", luz.y.toFixed(1));
      setActivo(true);
    };
    // Al girar la pantalla cambia la postura: se empieza de cero.
    const recolocar = () => {
      reposo = null;
    };

    // Se escucha aunque falte el permiso: en cuanto se da (en este carné o en
    // otro de la página), empiezan a llegar lecturas.
    window.addEventListener("deviceorientation", mover);
    screen.orientation?.addEventListener("change", recolocar);

    // iOS solo pregunta tras un toque. Si ya se aceptó en esta visita, esto lo
    // resuelve sin preguntar; si no, falla y sale el botón.
    (DeviceOrientationEvent as SensorConPermiso)
      .requestPermission?.()
      .catch(() => setFaltaPermiso(true));

    return () => {
      window.removeEventListener("deviceorientation", mover);
      screen.orientation?.removeEventListener("change", recolocar);
    };
  }, []);

  async function pedirPermiso() {
    // Acepte o no, el botón ya no hace falta: iOS no vuelve a preguntar.
    await (DeviceOrientationEvent as SensorConPermiso).requestPermission?.().catch(() => null);
    setFaltaPermiso(false);
  }

  return (
    <>
      <div
        ref={capa}
        className={`${styles.holo} ${activo ? styles.activo : ""}`}
        style={inicial ? ({ "--x": inicial.luz.x, "--y": inicial.luz.y } as CSSProperties) : undefined}
        aria-hidden="true"
      />
      {faltaPermiso && !activo && (
        <button type="button" className={styles.permiso} onClick={pedirPermiso}>
          <Icono nombre="brillo" />
          Activar brillo
        </button>
      )}
    </>
  );
}
