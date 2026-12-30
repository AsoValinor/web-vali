"use client";

// Componente de cliente porque limpia lo que se escribe o se pega, y dice al
// momento si la letra cuadra.
import { Geist_Mono } from "next/font/google";
import { useState, type ComponentProps, type CSSProperties, type InputEvent } from "react";
import { validarDniNie } from "@/lib/validaciones";
import estilosCampo from "./campo.module.css";
import styles from "./campo-dni.module.css";

// Se sirve desde nuestro dominio, como Inter (ver layout.tsx), y solo la
// descargan las páginas con este campo.
const mono = Geist_Mono({ subsets: ["latin"] });

/** 8 números y letra (DNI), o letra, 7 números y letra (NIE). */
const LARGO = 9;

/**
 * Campo de DNI/NIE con un hueco por carácter. Los huecos son solo dibujo: por
 * dentro es un campo de texto normal, y se puede pegar o autocompletar.
 *
 * El aviso de aquí es una ayuda: quien decide es el servidor, con la misma
 * función (validarDniNie).
 */
export default function CampoDni({
  id,
  defaultValue = "",
  error,
  intento,
  ...resto
}: Omit<
  ComponentProps<"input">,
  "type" | "className" | "defaultValue" | "onInput" | "onBlur" | "aria-invalid" | "aria-describedby"
> & {
  id: string;
  defaultValue?: string;
  /** El que devolvió el servidor. Se pinta aquí, debajo del campo. */
  error?: string;
  /** El estado de useActionState: cambia con cada envío. */
  intento: object;
}) {
  const [largo, setLargo] = useState(defaultValue.length);
  // undefined = a medio escribir; null = correcto; texto = qué falla.
  const [revision, setRevision] = useState<string | null>();
  // El error del servidor vale hasta que se toca el campo.
  const [corregido, setCorregido] = useState<object | null>(null);

  const fallo = (corregido !== intento && error) || revision || undefined;
  const estado = fallo ? "error" : revision === null ? "valido" : undefined;

  function escribir(e: InputEvent<HTMLInputElement>) {
    const campo = e.currentTarget;
    // Al pegar "12.345.678-Z" quedan los nueve caracteres. Con `maxLength` el
    // navegador lo cortaría antes de quitar los puntos.
    const limpio = campo.value.replace(/[^a-z0-9]/gi, "").slice(0, LARGO);
    // Solo si cambia: escribir el valor manda el cursor al final.
    if (limpio !== campo.value) campo.value = limpio;

    setLargo(limpio.length);
    setCorregido(intento);
    // Hasta que no está completo no se protesta.
    setRevision(limpio.length === LARGO ? validarDniNie(limpio) : undefined);
  }

  return (
    <>
      <span
        className={`${styles.dni} ${mono.className}`}
        data-estado={estado}
        style={{ "--escritos": largo } as CSSProperties}
      >
        <input
          {...resto}
          id={id}
          className={estilosCampo.control}
          type="text"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={defaultValue}
          onInput={escribir}
          // Al salir a medias, sí se avisa.
          onBlur={(e) => e.target.value && setRevision(validarDniNie(e.target.value))}
          aria-invalid={estado === "error"}
          aria-describedby={fallo && `${id}-error`}
        />
        {estado === "valido" && (
          <svg className={styles.visto} viewBox="0 0 20 20" role="img" aria-label="Correcto">
            <path d="M5.5 10.5l3 3 6-7" pathLength={1} />
          </svg>
        )}
      </span>
      {fallo && (
        <p className={estilosCampo.error} id={`${id}-error`} role="alert">
          {fallo}
        </p>
      )}
    </>
  );
}
