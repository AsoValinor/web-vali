import { readFile } from "node:fs/promises";
import path from "node:path";
import styles from "./ui.module.css";

// La paleta en los dos modos a la vez. Los valores se leen de globals.css,
// así que no hay una segunda lista de colores que mantener.

const GRUPOS: [string, [string, string][]][] = [
  ["Marca", [
    ["brand", "Botones, enlaces, foco"],
    ["brand-hover", "Al pasar por encima"],
    ["brand-soft", "Selección"],
    ["on-fill", "Texto sobre un relleno"],
  ]],
  ["Discord (solo su botón)", [
    ["discord", "Fondo del botón"],
    ["discord-hover", "Al pasar por encima"],
    ["on-discord", "Texto e icono"],
  ]],
  ["Carnés", [
    ["carne-registrado", "Registrado: papel"],
    ["on-carne-registrado", "Texto y escudo"],
    ["carne-socio", "Socio: verdín"],
    ["on-carne-socio", "Texto y escudo"],
    ["carne-aliado", "Aliado: pátina clara"],
    ["on-carne-aliado", "Texto y escudo"],
    ["carne-junta", "Junta: tinta"],
    ["on-carne-junta", "Texto y escudo: oro"],
  ]],
  ["Brillo de los carnés", [
    ["holo-1", "Rojo"],
    ["holo-2", "Ámbar"],
    ["holo-3", "Verde"],
    ["holo-4", "Turquesa"],
    ["holo-5", "Azul"],
    ["holo-6", "Violeta"],
  ]],
  ["Estado", [
    ["status-success", "Ha ido bien"],
    ["status-success-soft", "Fondo de éxito"],
    ["status-warning", "Atención"],
    ["status-warning-soft", "Fondo de atención"],
    ["status-danger", "Error o acción destructiva"],
    ["status-danger-soft", "Fondo de error"],
  ]],
  ["Interfaz", [
    ["ui-bg", "Fondo de página y campos"],
    ["ui-surface", "Tarjetas"],
    ["ui-surface-alt", "Etiquetas y hover"],
    ["ui-border", "Separadores"],
    ["ui-border-strong", "Borde de controles"],
    ["ui-text", "Texto"],
    ["ui-text-muted", "Texto secundario"],
  ]],
];

/** Sobre qué color se mide el texto de los rellenos. */
const FONDO: Record<string, string> = {
  "on-fill": "brand",
  "on-discord": "discord",
  "on-carne-registrado": "carne-registrado",
  "on-carne-socio": "carne-socio",
  "on-carne-aliado": "carne-aliado",
  "on-carne-junta": "carne-junta",
};

/** Contraste WCAG entre dos hex de 6 cifras. */
function contraste(a: string, b: string): number {
  const luz = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [claro, oscuro] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

export default async function Paleta() {
  const css = await readFile(path.join(process.cwd(), "src/app/globals.css"), "utf8");
  const valores = new Map(
    // Un color puede ser light-dark(claro, oscuro) o un hex igual en ambos.
    [...css.matchAll(/--([\w-]+):\s*(?:light-dark\((#\w{6}),\s*(#\w{6})\)|(#\w{6}))/g)].map(
      ([, nombre, claro, oscuro, unico]) =>
        [nombre, [claro ?? unico, oscuro ?? unico]] as const
    )
  );

  return (
    <div className={`${styles.muestra} ${styles.modos}`}>
      {(["light", "dark"] as const).map((modo, i) => (
        // `colorScheme` en el contenedor basta para que light-dark() cambie.
        <div key={modo} className={styles.modo} style={{ colorScheme: modo }}>
          <h3>{i === 0 ? "Claro" : "Oscuro"}</h3>
          {GRUPOS.map(([grupo, tokens]) => (
            <div key={grupo}>
              <h4>{grupo}</h4>
              {tokens.map(([token, uso]) => {
                const hex = valores.get(token)?.[i];
                // Lo que se usa como texto se mide sobre la tarjeta, salvo
                // el texto de los rellenos (ver FONDO).
                const fondo = valores.get(FONDO[token] ?? "ui-surface")?.[i];
                const mide = /^(brand|on-|status-|ui-text|ui-border-strong)/.test(token);
                return (
                  <div key={token} className={styles.color}>
                    <span style={{ background: `var(--${token})` }} />
                    <div>
                      <code>--{token}</code>
                      <small>{uso}</small>
                    </div>
                    <small>
                      {hex ?? "derivado"}
                      {hex && fondo && mide && <> · {contraste(hex, fondo).toFixed(1)}:1</>}
                    </small>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
