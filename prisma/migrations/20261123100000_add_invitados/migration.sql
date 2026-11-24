-- CreateEnum
CREATE TYPE "GeneroInvitado" AS ENUM ('HOMBRE', 'MUJER', 'OTRO');

-- CreateTable
CREATE TABLE "Invitado" (
    "id" TEXT NOT NULL,
    "dniNie" TEXT NOT NULL,
    "nombreCompleto" TEXT NOT NULL,
    "fechaNacimiento" TIMESTAMP(3) NOT NULL,
    "genero" "GeneroInvitado" NOT NULL,
    "codigoPostal" TEXT NOT NULL,
    "registradoPorId" TEXT NOT NULL,
    "registradoPorNombre" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invitado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParticipanteInvitado" (
    "id" TEXT NOT NULL,
    "actividadId" TEXT NOT NULL,
    "invitadoId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "dniNie" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParticipanteInvitado_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Invitado_dniNie_key" ON "Invitado"("dniNie");

-- CreateIndex
CREATE INDEX "ParticipanteInvitado_actividadId_idx" ON "ParticipanteInvitado"("actividadId");

-- CreateIndex
CREATE UNIQUE INDEX "ParticipanteInvitado_actividadId_invitadoId_key" ON "ParticipanteInvitado"("actividadId", "invitadoId");

-- AddForeignKey
ALTER TABLE "ParticipanteInvitado" ADD CONSTRAINT "ParticipanteInvitado_actividadId_fkey" FOREIGN KEY ("actividadId") REFERENCES "Actividad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParticipanteInvitado" ADD CONSTRAINT "ParticipanteInvitado_invitadoId_fkey" FOREIGN KEY ("invitadoId") REFERENCES "Invitado"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
