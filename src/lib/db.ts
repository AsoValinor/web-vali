import { PrismaClient } from "@prisma/client";

// En desarrollo, Next.js recarga los módulos en cada guardado. Sin este
// truco se crearía un PrismaClient nuevo cada vez y agotarías las
// conexiones de Postgres. En producción solo existe una instancia.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
