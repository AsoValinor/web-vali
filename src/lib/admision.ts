// Constantes y tipos compartidos del proceso de ADMISIÓN.
//
// OJO: este archivo NO lleva "use server". Los archivos marcados así solo
// pueden exportar funciones async, así que las constantes y los tipos
// compartidos entre el servidor y el cliente viven aquí.
//
// Es un módulo normal: puede importarlo tanto un componente de servidor
// como uno de cliente, porque no contiene código sensible (solo números
// y tipos, que TypeScript borra del JavaScript final).

/** Votos en contra necesarios para rechazar una solicitud automáticamente. */
export const VOTOS_PARA_RECHAZAR = 3;

/** Días que dura la votación desde que se envía el formulario. */
export const DIAS_VOTACION = 7;

/** Lo que devuelven las acciones de voto al formulario. */
export type EstadoVoto = {
  ok: boolean;
  mensaje?: string;
  /** Solicitud a la que se aplica el mensaje (para saber dónde pintarlo). */
  solicitudId?: string;
};

/**
 * Lo mínimo que necesita la tarjeta de cada solicitud.
 *
 * Fíjate que NO incluye email, DNI, teléfono, fecha de nacimiento ni
 * discordId: esos campos no se leen siquiera de la BD para el panel,
 * así que no pueden acabar en el HTML ni en el JavaScript.
 */
export type SolicitudVisible = {
  id: string;
  nombre: string;
  apellidos: string;
  tipoSocio: string;
  comoNosConociste: string;
  porqueQuieres: string;
  presentacion: string | null;
  estado: string;
  fechaLimite: Date;
  /** Solo el motivo: jamás incluye quién votó. */
  votos: { motivo: string; createdAt: Date }[];
};

/** Etiquetas legibles para el enum de tipo de socio. */
export const ETIQUETAS_TIPO: Record<string, string> = {
  ORDINARIO: "Ordinario",
  ORDINARIO_EXENCION_LIMPIEZA: "Ordinario + exención de limpieza",
  ALIADO: "Aliado",
};
