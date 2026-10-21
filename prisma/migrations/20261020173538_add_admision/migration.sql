/*
  Migración: proceso de admisión.

  Añade:
    - `fechaLimite` a SolicitudSocio (createdAt + 7 días).
    - La tabla `VotoContra` (votos en contra anónimos).

  Nota: `fechaLimite` se añade en 3 pasos porque la tabla ya tenía datos
  (una solicitud de prueba). Si se añadiera directamente como NOT NULL,
  Postgres no sabría qué poner en las filas existentes y fallaría.
*/

-- 1) Añadimos la columna como anulable primero.
ALTER TABLE "SolicitudSocio" ADD COLUMN "fechaLimite" TIMESTAMP(3);

-- 2) Rellenamos las filas existentes: createdAt + 7 días.
UPDATE "SolicitudSocio"
SET "fechaLimite" = "createdAt" + INTERVAL '7 days'
WHERE "fechaLimite" IS NULL;

-- 3) Ya sí la marcamos como obligatoria.
ALTER TABLE "SolicitudSocio" ALTER COLUMN "fechaLimite" SET NOT NULL;

-- CreateTable
CREATE TABLE "VotoContra" (
    "id" TEXT NOT NULL,
    "solicitudId" TEXT NOT NULL,
    "discordIdVotante" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VotoContra_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VotoContra_solicitudId_idx" ON "VotoContra"("solicitudId");

-- CreateIndex
CREATE UNIQUE INDEX "VotoContra_solicitudId_discordIdVotante_key" ON "VotoContra"("solicitudId", "discordIdVotante");

-- AddForeignKey
ALTER TABLE "VotoContra" ADD CONSTRAINT "VotoContra_solicitudId_fkey" FOREIGN KEY ("solicitudId") REFERENCES "SolicitudSocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
