"use client";

// Los formularios se ven de uno en uno: comparten ids ("nombre", "fecha"...)
// y, si estuvieran todos a la vez, cada <label> enfocaría el campo de otro.
import { useState } from "react";
import FormularioActividad from "@/components/FormularioActividad";
import FormularioActividadAbierta from "@/components/FormularioActividadAbierta";
import FormularioInvitado from "@/components/FormularioInvitado";
import FormularioReserva from "@/components/FormularioReserva";
import FormularioSocio from "@/components/FormularioSocio";
import Muestra from "./Muestra";
import styles from "./ui.module.css";

const SOCIOS = ["Ainhoa", "Beñat", "Carla", "Diego", "Elene", "Fermín"].map(
  (nombre, i) => ({
    discordId: `ui-${i}`,
    username: `socio_${i + 1}`,
    displayName: nombre,
  })
);

const FORMULARIOS = [
  {
    nombre: "Nueva reserva",
    archivo: "FormularioReserva.tsx",
    nodo: <FormularioReserva discordNombre="Ainhoa" />,
  },
  {
    nombre: "Editar reserva",
    archivo: "FormularioReserva.tsx",
    nodo: (
      <FormularioReserva
        discordNombre="Ainhoa"
        reserva={{
          id: "ui",
          nombre: "Torneo de Magic",
          dia: "2026-11-15",
          inicio: "16:00",
          fin: "20:00",
          sala: "SALA_GRANDE",
          participantes: "16",
        }}
      />
    ),
  },
  {
    nombre: "Registrar actividad",
    archivo: "FormularioActividad.tsx",
    nodo: (
      <FormularioActividad
        socios={SOCIOS}
        miDiscordId="ui-0"
        discordNombre="Ainhoa"
      />
    ),
  },
  {
    nombre: "Registrar actividad (sin socios)",
    archivo: "FormularioActividad.tsx",
    nodo: <FormularioActividad socios={[]} discordNombre="Ainhoa" />,
  },
  {
    nombre: "Alta de invitado",
    archivo: "FormularioInvitado.tsx",
    nodo: <FormularioInvitado />,
  },
  {
    nombre: "Actividad abierta",
    archivo: "FormularioActividadAbierta.tsx",
    sinUso: true,
    nodo: <FormularioActividadAbierta discordNombre="Ainhoa" />,
  },
  {
    nombre: "Solicitud de alta",
    archivo: "FormularioSocio.tsx",
    sinUso: true,
    nodo: <FormularioSocio discordNombre="ainhoa_01" />,
  },
];

export default function Formularios() {
  const [activo, setActivo] = useState(0);
  const f = FORMULARIOS[activo];

  return (
    <>
      <div className={styles.selector} role="group" aria-label="Formulario">
        {FORMULARIOS.map((x, i) => (
          <button
            key={x.nombre}
            type="button"
            aria-pressed={i === activo}
            className={styles.selectorBtn}
            onClick={() => setActivo(i)}
          >
            {x.nombre}
          </button>
        ))}
      </div>
      {/* `key`: al cambiar de pestaña se monta un formulario limpio. */}
      <Muestra
        key={f.nombre}
        titulo={f.nombre}
        origen={`src/components/${f.archivo}`}
        sinUso={f.sinUso}
      >
        {f.nodo}
      </Muestra>
    </>
  );
}
