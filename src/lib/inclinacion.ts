/**
 * INCLINACIÓN DEL MÓVIL, para el brillo de los carnés.
 *
 * Este fichero es lógica PURA: no toca el navegador ni el sensor. Recibe los
 * ángulos que da `deviceorientation` y devuelve dónde cae la luz; de
 * escuchar el sensor se encarga HoloCarne.tsx.
 */

/** Cuánto está inclinado el móvil, en grados y tal como lo ve quien lo mira. */
export type Inclinacion = {
  /** Hacia la derecha (+) o hacia la izquierda (-). */
  lateral: number;
  /** Tumbado en la mesa = 0; de pie = 90. */
  frontal: number;
};

/** Dónde cae la luz sobre el carné, de 0 a 100 en cada eje. */
export type PosicionLuz = { x: number; y: number };

/** Grados desde la postura inicial con los que la luz llega al borde. */
const GRADOS_AL_BORDE = 22;

/**
 * Cuánto se acerca la postura de reposo a la actual en cada lectura. Así, si
 * alguien se tumba en el sofá, el brillo vuelve solo al centro.
 */
const AJUSTE_REPOSO = 0.005;

const aRadianes = (grados: number) => (grados * Math.PI) / 180;
const aGrados = (radianes: number) => (radianes * 180) / Math.PI;

/**
 * Pasa los ángulos del sensor a una inclinación.
 *
 * No se usan `beta` y `gamma` directamente porque con el móvil casi de pie
 * (justo como se sujeta para leer) `gamma` da saltos de 180 grados. La dirección de la
 * gravedad sale de los mismos datos y no salta.
 *
 * @param giroPantalla `screen.orientation.angle`: el sensor no sabe si la
 *   pantalla está en horizontal.
 */
export function medirInclinacion(
  beta: number,
  gamma: number,
  giroPantalla = 0
): Inclinacion {
  const b = aRadianes(beta);
  const g = aRadianes(gamma);
  const giro = aRadianes(giroPantalla);

  // Gravedad en los ejes del móvil...
  const mx = Math.cos(b) * Math.sin(g);
  const my = -Math.sin(b);
  const z = -Math.cos(b) * Math.cos(g);
  // ...y en los de la pantalla.
  const x = mx * Math.cos(giro) - my * Math.sin(giro);
  const y = mx * Math.sin(giro) + my * Math.cos(giro);

  return {
    lateral: aGrados(Math.asin(Math.min(1, Math.max(-1, x)))),
    frontal: aGrados(Math.atan2(-y, -z)),
  };
}

/**
 * Coloca la luz según lo que se ha movido el móvil desde `reposo`.
 *
 * Va AL REVÉS que el móvil: la lámpara está quieta, así que al bajar el lado
 * derecho del carné su reflejo resbala hacia el izquierdo.
 */
export function situarLuz(actual: Inclinacion, reposo: Inclinacion): PosicionLuz {
  const situar = (grados: number) =>
    Math.min(100, Math.max(0, 50 + (grados / GRADOS_AL_BORDE) * 50));

  return {
    x: situar(reposo.lateral - actual.lateral),
    y: situar(reposo.frontal - actual.frontal),
  };
}

/** La postura de reposo, un poco más cerca de la actual. */
export function ajustarReposo(reposo: Inclinacion, actual: Inclinacion): Inclinacion {
  return {
    lateral: reposo.lateral + (actual.lateral - reposo.lateral) * AJUSTE_REPOSO,
    frontal: reposo.frontal + (actual.frontal - reposo.frontal) * AJUSTE_REPOSO,
  };
}
