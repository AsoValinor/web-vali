-- Sincroniza el enum "TipoActividad" con TIPOS_ACTIVIDAD de
-- src/lib/validaciones.ts, que es lo que el formulario ofrece de verdad.
--
-- Antes:  EXCURSION, CHARLA, TALLER, LIMPIEZA, REUNION, EVENTO_SOCIAL
-- Ahora:  JUEGOS_MES, WARGAME, ROL, TALLER, LIMPIEZA, REUNION, OTROS
--
-- OJO: PostgreSQL NO deja borrar valores de un enum
-- ("dropping an enum value is not implemented"), así que no hay más
-- remedio que recrear el tipo entero:
--   1. Renombrar el viejo.
--   2. Crear el nuevo con los valores del formulario.
--   3. Convertir las filas existentes (con un CASE: lo que ya exista
--      sigue; lo que ya no exista acaba en OTROS en vez de reventar).
--   4. Borrar el viejo.
-- Todo ocurre en la MISMA transacción: si algo falla, no queda nada
-- a medias y la actividad sigue intacta.
--
-- (En el momento de escribir esto solo había una actividad, de tipo
--  TALLER, que además sigue existiendo: no se pierde ningún dato.)

ALTER TYPE "TipoActividad" RENAME TO "TipoActividad_old";

CREATE TYPE "TipoActividad" AS ENUM ('JUEGOS_MES', 'WARGAME', 'ROL', 'TALLER', 'LIMPIEZA', 'REUNION', 'OTROS');

ALTER TABLE "Actividad"
    ALTER COLUMN tipo TYPE "TipoActividad"
    USING (
        CASE
            WHEN tipo::text IN ('JUEGOS_MES', 'WARGAME', 'ROL', 'TALLER', 'LIMPIEZA', 'REUNION', 'OTROS')
                THEN tipo::text
            ELSE 'OTROS'
        END::"TipoActividad"
    );

DROP TYPE "TipoActividad_old";
