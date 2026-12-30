"use client";

// Componente de cliente solo para cargar el día nada más elegirlo, sin botón
// de enviar. Sin JavaScript sigue siendo un formulario normal: se envía con
// Intro, y las flechas son enlaces.
import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import { claseBoton } from "@/components/boton";
import estilosCampo from "./campo.module.css";
import Flecha from "@/components/Flecha";
import styles from "./listado-reservas.module.css";

/**
 * Día anterior, día (se elige y se carga solo) y día siguiente.
 * La página lee `dia` y `vista` de la URL.
 */
export default function SelectorDia({
  dia,
  anterior,
  siguiente,
  vista,
}: {
  /** "YYYY-MM-DD". */
  dia: string;
  /** Direcciones de los días de al lado. */
  anterior: string;
  siguiente: string;
  vista?: string;
}) {
  // Escribiendo la fecha con el teclado, el campo cambia a cada cifra: en ese
  // caso se espera a Intro o a salir del campo.
  const tecleando = useRef(false);

  return (
    <Form action="/socios/reservas" className={styles.dia}>
      <Link
        href={anterior}
        className={claseBoton("secundario", { icono: true })}
        aria-label="Día anterior"
        title="Día anterior"
      >
        <Flecha atras />
      </Link>
      <input
        // Al cambiar de día con las flechas, el campo tiene que seguirlo.
        key={dia}
        type="date"
        name="dia"
        aria-label="Día"
        required
        defaultValue={dia}
        className={estilosCampo.control}
        onKeyDown={() => { tecleando.current = true; }}
        onPointerDown={() => { tecleando.current = false; }}
        onChange={(e) => {
          if (!tecleando.current && e.target.value) e.target.form?.requestSubmit();
        }}
        onBlur={(e) => {
          const cambiado = e.target.value && e.target.value !== dia;
          if (tecleando.current && cambiado) e.target.form?.requestSubmit();
        }}
      />
      {vista && <input type="hidden" name="vista" value={vista} />}
      <Link
        href={siguiente}
        className={claseBoton("secundario", { icono: true })}
        aria-label="Día siguiente"
        title="Día siguiente"
      >
        <Flecha />
      </Link>
    </Form>
  );
}
