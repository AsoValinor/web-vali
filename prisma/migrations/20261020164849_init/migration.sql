-- CreateEnum
CREATE TYPE "TipoSocio" AS ENUM ('ORDINARIO', 'ORDINARIO_EXENCION_LIMPIEZA', 'ALIADO');

-- CreateEnum
CREATE TYPE "EstadoSolicitud" AS ENUM ('PENDIENTE', 'ACEPTADA', 'RECHAZADA');

-- CreateTable
CREATE TABLE "SolicitudSocio" (
    "id" TEXT NOT NULL,
    "discordId" TEXT NOT NULL,
    "discordNombre" TEXT,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "dniNie" TEXT NOT NULL,
    "fechaNacimiento" TIMESTAMP(3) NOT NULL,
    "tipoSocio" "TipoSocio" NOT NULL,
    "telefono" TEXT NOT NULL,
    "comoNosConociste" TEXT NOT NULL,
    "porqueQuieres" TEXT NOT NULL,
    "presentacion" TEXT,
    "estado" "EstadoSolicitud" NOT NULL DEFAULT 'PENDIENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SolicitudSocio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SolicitudSocio_estado_idx" ON "SolicitudSocio"("estado");

-- CreateIndex
CREATE INDEX "SolicitudSocio_discordId_idx" ON "SolicitudSocio"("discordId");
