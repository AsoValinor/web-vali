-- CreateEnum
CREATE TYPE "TipoActividad" AS ENUM ('EXCURSION', 'CHARLA', 'TALLER', 'LIMPIEZA', 'REUNION', 'EVENTO_SOCIAL');

-- CreateTable
CREATE TABLE "Actividad" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoActividad" NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "responsableId" TEXT NOT NULL,
    "responsableNombre" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Actividad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParticipanteActividad" (
    "id" TEXT NOT NULL,
    "actividadId" TEXT NOT NULL,
    "discordId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParticipanteActividad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Actividad_fecha_idx" ON "Actividad"("fecha");

-- CreateIndex
CREATE INDEX "Actividad_tipo_idx" ON "Actividad"("tipo");

-- CreateIndex
CREATE INDEX "ParticipanteActividad_actividadId_idx" ON "ParticipanteActividad"("actividadId");

-- CreateIndex
CREATE UNIQUE INDEX "ParticipanteActividad_actividadId_discordId_key" ON "ParticipanteActividad"("actividadId", "discordId");

-- AddForeignKey
ALTER TABLE "ParticipanteActividad" ADD CONSTRAINT "ParticipanteActividad_actividadId_fkey" FOREIGN KEY ("actividadId") REFERENCES "Actividad"("id") ON DELETE CASCADE ON UPDATE CASCADE;
