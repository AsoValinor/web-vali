-- CreateEnum
CREATE TYPE "SalaReserva" AS ENUM ('LOCAL', 'SALA_PEQUENA', 'SALA_GRANDE', 'MESA_GRANDE', 'MESA_PEQUENA');

-- CreateTable
CREATE TABLE "ReservaSala" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "dia" TIMESTAMP(3) NOT NULL,
    "inicio" INTEGER NOT NULL,
    "fin" INTEGER NOT NULL,
    "sala" "SalaReserva" NOT NULL,
    "responsableId" TEXT NOT NULL,
    "responsableNombre" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReservaSala_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReservaSala_dia_sala_idx" ON "ReservaSala"("dia", "sala");
