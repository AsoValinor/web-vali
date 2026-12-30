import CampoDni from "@/components/CampoDni";
import Muestra from "./Muestra";
import styles from "@/components/campo.module.css";
import ui from "./ui.module.css";

function Campo({
  id,
  etiqueta,
  error,
  opcional,
  children,
}: {
  id: string;
  etiqueta: string;
  error?: string;
  opcional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.campo}>
      <label className={styles.etiqueta} htmlFor={id}>
        {etiqueta}
        {opcional && <span className={styles.opcional}> (opcional)</span>}
      </label>
      {children}
      {error && <p className={styles.error} id={`${id}-error`}>{error}</p>}
    </div>
  );
}

function Lista({ id, error }: { id: string; error?: boolean }) {
  return (
    <span className={styles.lista}>
      <select
        id={id}
        className={styles.control}
        defaultValue={error ? "" : "grande"}
        aria-invalid={error}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        <option value="" disabled>Elige un espacio</option>
        <option value="grande">Sala grande</option>
        <option value="pequena">Sala pequeña</option>
      </select>
    </span>
  );
}

/** Aquí no se envía nada (ver `intento` en CampoDni). */
const SIN_ENVIAR = {};
const FALLO = "Escribe al menos 3 letras.";

export default function Campos() {
  return (
    <Muestra titulo="Campos y estados" origen="src/components/campo.module.css">
      <div className={ui.campos}>
        <Campo id="ui-c-nombre" etiqueta="Texto">
          <input id="ui-c-nombre" className={styles.control} placeholder="Torneo de Magic" />
        </Campo>
        <Campo id="ui-c-dni" etiqueta="DNI/NIE">
          <CampoDni id="ui-c-dni" intento={SIN_ENVIAR} />
        </Campo>
        <Campo id="ui-c-dni-mal" etiqueta="DNI/NIE con error">
          <CampoDni
            id="ui-c-dni-mal"
            intento={SIN_ENVIAR}
            defaultValue="12345678A"
            error="El DNI/NIE no es correcto."
          />
        </Campo>
        <Campo id="ui-c-sala" etiqueta="Lista">
          <Lista id="ui-c-sala" />
        </Campo>
        <Campo id="ui-c-dia" etiqueta="Día">
          <input id="ui-c-dia" className={styles.control} type="date" defaultValue="2026-11-15" />
        </Campo>
        <Campo id="ui-c-hora" etiqueta="Hora">
          <input id="ui-c-hora" className={styles.control} type="time" defaultValue="17:00" />
        </Campo>
        <Campo id="ui-c-numero" etiqueta="Número" opcional>
          <input id="ui-c-numero" className={styles.control} type="number" min={1} defaultValue={4} />
        </Campo>
        <Campo id="ui-c-apagado" etiqueta="Desactivado">
          <input id="ui-c-apagado" className={styles.control} defaultValue="Torneo" disabled />
        </Campo>
        <Campo id="ui-c-error" etiqueta="Con error" error={FALLO}>
          <input id="ui-c-error" className={styles.control} defaultValue="A" aria-invalid aria-describedby="ui-c-error-error" />
        </Campo>
        <Campo id="ui-c-sala-error" etiqueta="Lista con error" error="Elige un espacio.">
          <Lista id="ui-c-sala-error" error />
        </Campo>
        <Campo id="ui-c-notas" etiqueta="Texto largo">
          <textarea id="ui-c-notas" className={styles.control} rows={3} placeholder="Qué vais a hacer" />
        </Campo>
        <div className={styles.campo}>
          {["Ainhoa", "Beñat"].map((nombre, i) => (
            <label key={nombre} className={styles.casilla}>
              <input type="checkbox" defaultChecked={i === 0} />
              {nombre}
            </label>
          ))}
        </div>
      </div>
    </Muestra>
  );
}
