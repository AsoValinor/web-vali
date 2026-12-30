/** Tipo de socio, tal como se enseña en el carné y en las cabeceras. */
export function nombreRol({
  isSocio,
  esJunta,
  esAliado,
}: {
  isSocio?: boolean;
  esJunta?: boolean;
  esAliado?: boolean;
}) {
  if (!isSocio) return "Todavía sin alta";
  if (esJunta) return "Junta directiva";
  return esAliado ? "Socio aliado" : "Socio";
}
