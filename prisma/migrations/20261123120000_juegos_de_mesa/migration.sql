-- Sincroniza el enum "TipoActividad" con TIPOS_ACTIVIDAD de
-- src/lib/validaciones.ts, que es lo que el formulario ofrece de verdad.
--
-- El valor "JUEGOS_MES" del formulario se escribía como "JUEGOS_MESA",
-- así que la BD rechazaba el guardar la actividad con ese tipo.
--
-- OJO: PostgreSQL NO deja borrar NI RENOMBRAR valores de un enum
-- ("dropping an enum value is not implemented"), así que no hay más
-- remedio que recrear el tipo entero:
--   1. Renombrar el viejo.
--   2. Crear el nuevo con los valores del formulario.
--   3. Convertir las filas existentes (con un CASE: lo que ya exista
--      sigue; JUEGOS_MES pasa a JUEGOS_MESA; lo que ya no exista
--      acaba en OTROS en vez de reventar).
--   4. Borrar el viejo.
-- Todo ocurre en la MISMA transacción: si algo falla, no queda nada
-- a medias y las actividades siguen intactas.

ALTER TYPE "TipoActividad" RENAME TO "TipoActividad_old";

CREATE TYPE "TipoActividad" AS ENUM ('JUEGOS_MESA', 'WARGAME', 'ROL', 'TALLER', 'LIMPIEZA', 'REUNION', 'OTROS');

ALTER TABLE "Actividad"
    ALTER COLUMN tipo TYPE "TipoActividad"
    USING (
        CASE
            WHEN tipo::text = 'JUEGOS_MES' THEN 'JUEGOS_MESA'
            WHEN tipo::text IN ('JUEGOS_MESA', 'WARGAME', 'ROL', 'TALLER', 'LIMPIEZA', 'REUNION', 'OTROS')
                THEN tipo::text
            ELSE 'OTROS'
        END::"TipoActividad"
    );

DROP TYPE "TipoActividad_old";
